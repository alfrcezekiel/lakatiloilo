import { beforeAll, describe, expect, it, jest } from '@jest/globals';
import { Logger, ServiceUnavailableException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
// eslint-disable-next-line @typescript-eslint/no-require-imports -- the same import as photo-webp.ts
import sharp = require('sharp');
import { SupabaseService } from '../../supabase/supabase.service';
import { ReviewPhotosService, type UploadedPhoto } from '../reviews/review-photos.service';
import { PlacePhotosService } from './place-photos.service';

// When Storage says no (tickets 119, 144). The happy paths, WebP and 16:9
// are in test/api/photo-uploads-webp.e2e-spec.ts. Pretend Storage only.

const ID = '99999999-9999-4999-8999-999999999999';
const ADDRESS = 'https://storage.example.test/place-photos/';
let photo: UploadedPhoto;

beforeAll(async () => {
  // The failures below are on purpose: keep them out of the output.
  Logger.overrideLogger(false);
  const buffer = await sharp({ create: { width: 32, height: 18, channels: 3, background: '#FF6F59' } }).jpeg().toBuffer();
  photo = { buffer, size: buffer.length, mimetype: 'image/jpeg', originalname: 'photo.jpg' };
});

async function setUp(answer: () => Promise<{ error: { message: string } | null }> = async () => ({ error: null })) {
  const upload = jest.fn(answer as (...args: unknown[]) => ReturnType<typeof answer>);
  const remove = jest.fn(answer as (...args: unknown[]) => ReturnType<typeof answer>);
  const travelerClient = jest.fn<(token: string) => unknown>(() => ({ storage: { from: () => ({ upload, remove }) } }));
  const testingModule = await Test.createTestingModule({
    providers: [
      PlacePhotosService,
      ReviewPhotosService,
      { provide: SupabaseService, useValue: { travelerClient, publicFileUrl: (b: string, p: string) => `https://storage.example.test/${b}/${p}` } },
    ],
  }).compile();
  return { photos: testingModule.get(PlacePhotosService), upload, remove, travelerClient };
}

describe('uploading a place photo', () => {
  it("goes into the place's own folder, as the admin", async () => {
    const { photos, upload, travelerClient } = await setUp();

    const address = await photos.upload('admin-token', 'destination', ID, photo);

    expect(travelerClient).toHaveBeenCalledWith('admin-token');
    expect(upload.mock.calls[0][0]).toMatch(new RegExp(`^destination/${ID}/[0-9a-f-]{36}\\.webp$`));
    expect(address).toBe(ADDRESS + String(upload.mock.calls[0][0]));
  });

  it('answers 503 with a plain sentence when Storage refuses it', async () => {
    const { photos } = await setUp(async () => ({ error: { message: 'row-level security' } }));

    await expect(photos.upload('token', 'destination', ID, photo)).rejects.toThrow(
      new ServiceUnavailableException("We couldn't save the photo. Please try again."),
    );
  });
});

describe('deleting a place photo', () => {
  it('deletes a file of our own bucket, reading its address back', async () => {
    const { photos, remove } = await setUp();

    await photos.remove('token', `${ADDRESS}destination/${ID}/a%20b.webp`);

    expect(remove).toHaveBeenCalledWith([`destination/${ID}/a b.webp`]);
  });

  it.each([null, undefined, '', 'https://upload.wikimedia.org/x.jpg', 'https://storage.example.test/review-photos/x.webp'])(
    'leaves %p alone',
    async (address) => {
      const { photos, remove } = await setUp();

      await photos.remove('token', address);

      expect(remove).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['refuses', async () => ({ error: { message: 'no' } })],
    ['cannot be reached', async () => Promise.reject(new Error('offline'))],
  ])('never fails the request when Storage %s', async (_what, answer) => {
    const { photos } = await setUp(answer);

    await expect(photos.remove('token', `${ADDRESS}x.webp`)).resolves.toBeUndefined();
  });
});
