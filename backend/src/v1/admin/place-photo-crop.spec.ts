// eslint-disable-next-line @typescript-eslint/no-require-imports -- the same import as photo-webp.ts
import sharp = require('sharp');
import { describe, expect, it } from '@jest/globals';
import { placePhotoSize, toPlacePhoto } from './place-photo-crop';

// Test pictures are drawn here with sharp itself: no real photo, no network.
// Left half red, right half blue, top quarter green: the crop's position
// can be read back from the colours.
function picture(width: number, height: number, channels: 3 | 4 = 3, seeThrough = false) {
  const raw = Buffer.alloc(width * height * channels);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * channels;
      const top = y < height / 4;
      raw[i] = top ? 0 : x < width / 2 ? 220 : 20;
      raw[i + 1] = top ? 200 : 30;
      raw[i + 2] = top ? 0 : x < width / 2 ? 20 : 220;
      if (channels === 4) raw[i + 3] = seeThrough && x < 10 ? 0 : 255;
    }
  }
  return sharp(raw, { raw: { width, height, channels } });
}

const sizeOf = async (buffer: Buffer) => {
  const meta = await sharp(buffer).metadata();
  return [meta.format, meta.width, meta.height];
};

describe('placePhotoSize', () => {
  it('cuts a 4:3 photo to 16:9 and shrinks it to 1920 x 1080', () => {
    expect(placePhotoSize(4000, 3000)).toEqual({ width: 1920, height: 1080 });
  });

  it('cuts a very wide photo at its sides', () => {
    expect(placePhotoSize(3000, 1000)).toEqual({ width: 1778, height: 1000 });
  });

  it('never enlarges a small photo, only cuts it to 16:9', () => {
    expect(placePhotoSize(800, 600)).toEqual({ width: 800, height: 450 });
  });
});

describe('toPlacePhoto', () => {
  it('saves a big 4:3 JPG as a 1920 x 1080 WebP', async () => {
    const jpg = await picture(2400, 1800).jpeg({ quality: 90 }).toBuffer();

    const stored = await toPlacePhoto({ buffer: jpg, contentType: 'image/jpeg', extension: 'jpg' });

    expect([stored.contentType, stored.extension]).toEqual(['image/webp', 'webp']);
    expect(await sizeOf(stored.buffer)).toEqual(['webp', 1920, 1080]);
  });

  it('keeps the centre of a tall photo: its top quarter is cut away', async () => {
    const tall = await picture(900, 1600).png().toBuffer();

    const stored = await toPlacePhoto({ buffer: tall, contentType: 'image/png', extension: 'png' });

    expect(await sizeOf(stored.buffer)).toEqual(['webp', 900, 506]);
    // The green top quarter (rows 0-399) is outside the centre 506 rows
    // (547-1053), so the top-left corner is red, not green.
    const { data } = await sharp(stored.buffer).extract({ left: 5, top: 5, width: 1, height: 1 }).raw().toBuffer({ resolveWithObject: true });
    expect(data[0]).toBeGreaterThan(150);
    expect(data[1]).toBeLessThan(80);
  });

  it('turns a sideways phone photo upright before cutting it', async () => {
    // Stored 1600 x 900 with "turn a quarter" (6): upright it is 900 x 1600.
    const sideways = await picture(1600, 900).jpeg({ quality: 90 }).withMetadata({ orientation: 6 }).toBuffer();

    const stored = await toPlacePhoto({ buffer: sideways, contentType: 'image/jpeg', extension: 'jpg' });

    expect(await sizeOf(stored.buffer)).toEqual(['webp', 900, 506]);
  });

  it('drops the camera details and keeps no orientation note', async () => {
    const withExif = await picture(1280, 720)
      .jpeg({ quality: 90 })
      .withExifMerge({ IFD0: { Make: 'PretendCam', Model: 'Test 1' } })
      .toBuffer();

    const stored = await toPlacePhoto({ buffer: withExif, contentType: 'image/jpeg', extension: 'jpg' });

    const meta = await sharp(stored.buffer).metadata();
    expect(meta.exif).toBeUndefined();
    expect(meta.orientation).toBeUndefined();
    expect([meta.width, meta.height]).toEqual([1280, 720]);
  });

  it('keeps a PNG with see-through parts see-through', async () => {
    const png = await picture(1920, 1080, 4, true).png().toBuffer();

    const stored = await toPlacePhoto({ buffer: png, contentType: 'image/png', extension: 'png' });

    const meta = await sharp(stored.buffer).metadata();
    expect([meta.format, meta.hasAlpha]).toEqual(['webp', true]);
  });

  // Code review 2026-11-30: lossless made a small see-through WebP bigger
  // than the place-photos bucket's 2 MB, so the upload failed.
  it('keeps a grainy see-through WebP see-through without making it bigger', async () => {
    const raw = Buffer.alloc(1920 * 1080 * 4);
    let seed = 1;
    for (let i = 0; i < 1920 * 1080; i++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const grain = ((seed >> 8) % 41) - 20;
      raw[i * 4] = 128 + grain;
      raw[i * 4 + 1] = 110 + grain;
      raw[i * 4 + 2] = 90 + grain;
      raw[i * 4 + 3] = i % 1920 < 40 ? 0 : 255;
    }
    const webp = await sharp(raw, { raw: { width: 1920, height: 1080, channels: 4 } }).webp({ quality: 75 }).toBuffer();

    const stored = await toPlacePhoto({ buffer: webp, contentType: 'image/webp', extension: 'webp' });

    expect(stored.buffer.length).toBeLessThanOrEqual(webp.length);
    expect((await sharp(stored.buffer).metadata()).hasAlpha).toBe(true);
  }, 30_000);

  it('does not make an already small JPG bigger', async () => {
    const jpg = await picture(1920, 1080).jpeg({ quality: 60 }).toBuffer();

    const stored = await toPlacePhoto({ buffer: jpg, contentType: 'image/jpeg', extension: 'jpg' });

    expect(stored.buffer.length).toBeLessThanOrEqual(jpg.length);
  });

  it('refuses a file that is not a readable picture', async () => {
    const broken = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);

    await expect(toPlacePhoto({ buffer: broken, contentType: 'image/jpeg', extension: 'jpg' })).rejects.toThrow();
  });
});
