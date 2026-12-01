// eslint-disable-next-line @typescript-eslint/no-require-imports -- the same import as photo-webp.ts
import sharp = require('sharp');
import { describe, expect, it } from '@jest/globals';
import { toSmallerWebp } from './photo-webp';

// Test photos are drawn here with sharp itself: no real photo, no network.

// A smooth, photo-like picture (colour gradients with a little texture),
// so it compresses like a real photo rather than a flat colour.
function photoPixels(width: number, height: number, channels: 3 | 4) {
  const raw = Buffer.alloc(width * height * channels);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * channels;
      const texture = ((x * 7 + y * 13) % 17) - 8;
      raw[i] = Math.max(0, Math.min(255, Math.round((x / width) * 255) + texture));
      raw[i + 1] = Math.max(0, Math.min(255, Math.round((y / height) * 200) + texture));
      raw[i + 2] = Math.max(0, Math.min(255, 120 + Math.round(Math.sin(x / 40) * 60)));
      if (channels === 4) raw[i + 3] = x < width / 2 ? 255 : Math.round((y / height) * 255);
    }
  }
  return sharp(raw, { raw: { width, height, channels } });
}

describe('toSmallerWebp', () => {
  it('saves a JPG photo as a smaller WebP of the same size in pixels', async () => {
    const jpg = await photoPixels(800, 600, 3).jpeg({ quality: 95 }).toBuffer();

    const stored = await toSmallerWebp({ buffer: jpg, contentType: 'image/jpeg', extension: 'jpg' });

    expect(stored.contentType).toBe('image/webp');
    expect(stored.extension).toBe('webp');
    expect(stored.buffer.length).toBeLessThan(jpg.length);
    const meta = await sharp(stored.buffer).metadata();
    expect([meta.format, meta.width, meta.height]).toEqual(['webp', 800, 600]);
  });

  it('turns a sideways phone photo upright and drops its GPS location', async () => {
    const sideways = await photoPixels(800, 600, 3)
      .jpeg({ quality: 95 })
      .withMetadata({ orientation: 6 })
      .withExif({ IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '10/1 41/1 30/1' } })
      .toBuffer();
    expect((await sharp(sideways).metadata()).exif).toBeDefined();

    const stored = await toSmallerWebp({ buffer: sideways, contentType: 'image/jpeg', extension: 'jpg' });

    const meta = await sharp(stored.buffer).metadata();
    expect([meta.width, meta.height]).toEqual([600, 800]);
    expect(meta.orientation).toBeUndefined();
    expect(meta.exif).toBeUndefined();
  });

  it('keeps every visible pixel of a see-through PNG exactly (lossless)', async () => {
    const png = await photoPixels(200, 150, 4).png().toBuffer();

    const stored = await toSmallerWebp({ buffer: png, contentType: 'image/png', extension: 'png' });

    expect(stored.contentType).toBe('image/webp');
    const before = await sharp(png).raw().toBuffer();
    const after = await sharp(stored.buffer).ensureAlpha().raw().toBuffer();
    // Fully transparent pixels never show, so their hidden colour may
    // change; every other pixel, and every transparency value, may not.
    let changedVisible = 0;
    for (let i = 0; i < before.length; i += 4) {
      if (before[i + 3] !== after[i + 3]) changedVisible++;
      else if (before[i + 3] > 0 && !before.subarray(i, i + 3).equals(after.subarray(i, i + 3))) changedVisible++;
    }
    expect(changedVisible).toBe(0);
  });

  it('saves a PNG photo with no see-through parts as a smaller WebP', async () => {
    const png = await photoPixels(600, 400, 3).png().toBuffer();

    const stored = await toSmallerWebp({ buffer: png, contentType: 'image/png', extension: 'png' });

    expect(stored.contentType).toBe('image/webp');
    expect(stored.buffer.length).toBeLessThan(png.length);
  });

  it('keeps a hard-squeezed JPG as uploaded when the WebP would not be smaller', async () => {
    // Busy detail saved at JPG quality 30: WebP at quality 90 would be
    // about three times bigger (measured 2026-11-22), so it is kept.
    const raw = Buffer.alloc(400 * 300 * 3);
    let seed = 1;
    for (let i = 0; i < raw.length; i++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      raw[i] = seed & 255;
    }
    const squeezed = await sharp(raw, { raw: { width: 400, height: 300, channels: 3 } }).jpeg({ quality: 30 }).toBuffer();

    const stored = await toSmallerWebp({ buffer: squeezed, contentType: 'image/jpeg', extension: 'jpg' });

    expect(stored.contentType).toBe('image/jpeg');
    expect(stored.buffer.equals(squeezed)).toBe(true); // it had no metadata to cut
  });

  it('keeps a photo uploaded as WebP as it is (nothing to cut, so byte for byte)', async () => {
    const webp = await photoPixels(300, 200, 3).webp({ quality: 80 }).toBuffer();

    const stored = await toSmallerWebp({ buffer: webp, contentType: 'image/webp', extension: 'webp' });

    expect(stored.contentType).toBe('image/webp');
    expect(stored.buffer.equals(webp)).toBe(true);
  });

  // Code review 2026-11-23.

  it('refuses a small file that would open as more than 50 million pixels (memory safety)', async () => {
    // 758 KB on disk, 732 MB of pixels once opened.
    const bomb = await sharp({ create: { width: 16000, height: 16000, channels: 3, background: '#115e59' } })
      .png({ compressionLevel: 9 })
      .toBuffer();

    await expect(toSmallerWebp({ buffer: bomb, contentType: 'image/png', extension: 'png' })).rejects.toThrow();
    // Making the big picture takes longer than Jest's 5 s on a busy computer.
  }, 30_000);

  it('saves a PNG with a transparency channel but no see-through pixel as a normal WebP, not lossless', async () => {
    const solid = await photoPixels(400, 300, 3).ensureAlpha(1).png().toBuffer();
    expect((await sharp(solid).metadata()).hasAlpha).toBe(true);

    const stored = await toSmallerWebp({ buffer: solid, contentType: 'image/png', extension: 'png' });

    expect(stored.contentType).toBe('image/webp');
    expect(stored.buffer.includes(Buffer.from('VP8L'))).toBe(false); // VP8L = lossless
  });

  it('cuts the GPS out of a JPG it keeps, leaves the picture byte for byte, and keeps it upright', async () => {
    const raw = Buffer.alloc(400 * 300 * 3);
    let seed = 1;
    for (let i = 0; i < raw.length; i++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      raw[i] = seed & 255;
    }
    const withGps = await sharp(raw, { raw: { width: 400, height: 300, channels: 3 } })
      .jpeg({ quality: 30 })
      .withMetadata({ orientation: 6 })
      .withExif({ IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '10/1 41/1 30/1' } })
      .toBuffer();
    const sosOf = (b: Buffer) => b.subarray(b.indexOf(Buffer.from([0xff, 0xda])));

    const stored = await toSmallerWebp({ buffer: withGps, contentType: 'image/jpeg', extension: 'jpg' });

    expect(stored.contentType).toBe('image/jpeg'); // kept: WebP would be bigger
    expect(sosOf(stored.buffer).equals(sosOf(withGps))).toBe(true);
    expect(stored.buffer.includes(Buffer.from('GPS'))).toBe(false);
    const meta = await sharp(stored.buffer).metadata();
    expect(meta.orientation).toBe(6);
    expect(meta.exif!.length).toBeLessThan(60); // orientation only
  });

  it("cuts a PNG's text notes and a WebP's camera data, keeping the pictures the same", async () => {
    const png = await photoPixels(60, 40, 4).png().withMetadata().withExif({ IFD0: { Copyright: 'Someone' } }).toBuffer();
    const webp = await photoPixels(60, 40, 3).webp({ quality: 80 }).withExif({ IFD3: { GPSLatitudeRef: 'N' } }).toBuffer();
    expect((await sharp(webp).metadata()).exif).toBeDefined();

    const keptWebp = await toSmallerWebp({ buffer: webp, contentType: 'image/webp', extension: 'webp' });

    expect((await sharp(keptWebp.buffer).metadata()).exif).toBeUndefined();
    expect((await sharp(keptWebp.buffer).raw().toBuffer()).equals(await sharp(webp).raw().toBuffer())).toBe(true);
    const { stripPng } = await import('./strip-metadata');
    const cleanPng = stripPng(png);
    expect(cleanPng.includes(Buffer.from('Someone'))).toBe(false);
    expect((await sharp(cleanPng).raw().toBuffer()).equals(await sharp(png).raw().toBuffer())).toBe(true);
  });
});
