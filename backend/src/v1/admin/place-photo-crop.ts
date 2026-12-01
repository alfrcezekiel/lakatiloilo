// eslint-disable-next-line @typescript-eslint/no-require-imports -- the same import as photo-webp.ts
import sharp = require('sharp');
import { MAX_INPUT_PIXELS, WEBP_PHOTO_QUALITY, type StoredPhoto } from '../reviews/photo-webp';
import { MAX_PHOTO_BYTES } from '../reviews/review-photos.service';

// A place photo the team uploads in /admin (a new place, a replaced photo or
// an extra gallery photo) is saved in the same shape as the site's
// background photo (team request, 2026-11-30): 16:9, at most 1920 x 1080,
// as WebP. Review photos are not changed: they keep their own size
// (photo-webp.ts).
//
// - The photo is turned upright first (a phone's orientation note), then
//   its centre is cut to 16:9: a tall or square photo loses some of its top
//   and bottom, a very wide one some of its sides.
// - Bigger than 1920 x 1080, it is made smaller to exactly that. Smaller
//   than that, it keeps its pixels (never enlarged, so it never turns
//   blurry); it is only cut to 16:9.
// - Always saved as WebP at the photo quality the site uses (90), or a little
//   lower when the file would otherwise grow (code review 2026-11-30: a
//   449 KB see-through WebP became 2.5 MB, over the place-photos bucket's
//   2 MB, so the upload failed). See-through parts stay see-through; a PNG
//   stays lossless only while that does not make it bigger.
// - Only the colour profile is kept: camera details and a phone's GPS
//   location are left out.
// - The same pixel limit as every upload: a file that would open as more
//   than 50 million pixels is refused before it is decoded.
//
// The place pages' cover is another shape (463 px tall on every screen,
// PlaceHero): it shows the middle of the 16:9 photo. The cover's viewer and
// the Photos gallery's show all of it (team choice 2026-11-30).
const PLACE_PHOTO_WIDTH = 1920;

// Tried from the best down, until the file is small enough.
const QUALITIES = [WEBP_PHOTO_QUALITY, 85, 80, 75, 70, 60, 50];

// The 16:9 size a photo of this size is cut and shrunk to.
export function placePhotoSize(width: number, height: number) {
  // The biggest 16:9 area in the centre of the photo.
  let cropWidth = width;
  let cropHeight = Math.round((width * 9) / 16);
  if (cropHeight > height) {
    cropHeight = height;
    cropWidth = Math.round((height * 16) / 9);
  }
  // Never bigger than 1920 x 1080, never enlarged.
  const scale = Math.min(1, PLACE_PHOTO_WIDTH / cropWidth);
  return {
    width: Math.max(1, Math.round(cropWidth * scale)),
    height: Math.max(1, Math.round(cropHeight * scale)),
  };
}

export async function toPlacePhoto(original: StoredPhoto): Promise<StoredPhoto> {
  const image = sharp(original.buffer, { failOn: 'error', limitInputPixels: MAX_INPUT_PIXELS });
  // Reads only the file's header: the pixel limit is checked here, before
  // anything big is decoded.
  const { hasAlpha, width = 0, height = 0, orientation = 1 } = await image.metadata();
  if (width * height > MAX_INPUT_PIXELS) throw new Error('Too many pixels');
  if (width < 1 || height < 1) throw new Error('No picture');

  // Orientations 5 to 8 turn the photo a quarter: its width and height swap.
  const upright = orientation >= 5 ? { width: height, height: width } : { width, height };
  const size = placePhotoSize(upright.width, upright.height);

  const cut = image.rotate().resize({ ...size, fit: 'cover', position: 'centre' }).keepIccProfile();
  const saved = (buffer: Buffer): StoredPhoto => ({ buffer, contentType: 'image/webp', extension: 'webp' });
  const limit = Math.min(original.buffer.length, MAX_PHOTO_BYTES);

  // A PNG with some pixel that really is see-through (a logo).
  if (original.contentType === 'image/png' && hasAlpha && !(await sharp(original.buffer).stats()).isOpaque) {
    const lossless = await cut.clone().webp({ lossless: true, effort: 4 }).toBuffer();
    if (lossless.length <= limit) return saved(lossless);
  }

  let webp: Buffer | undefined;
  for (const quality of QUALITIES) {
    webp = await cut.clone().webp({ quality, smartSubsample: true, effort: 4 }).toBuffer();
    if (webp.length <= limit) break;
  }
  // Already squeezed harder than the lowest quality: still well under the
  // bucket's limit at this size, so it is saved.
  return saved(webp as Buffer);
}
