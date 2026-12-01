import { afterAll, beforeAll, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { BadRequestException, Logger, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { QueryFailedError } from 'typeorm';
import request from 'supertest';
import { AdminPlacesService } from '../../src/v1/admin/admin-places.service';
import { photoCreditsFrom } from '../../src/v1/admin/photo-credits';
import { placeChangesFrom } from '../../src/v1/admin/place-changes';
import { PlacePhotosService } from '../../src/v1/admin/place-photos.service';
import { TravelerTransactions } from '../../src/v1/traveler-transactions';
import { createTestApp } from '../helpers/create-test-app';
import { TOKENS, bearer } from '../fixtures/people';

// Add a place (tickets 120, 133) with a summit elevation (182). No login
// (401) and a traveler (403) are in refusals.e2e-spec.ts. Pretend database
// and Storage: nothing is saved anywhere.

const PLACE = {
  name: 'Mount Peñas',
  description: 'A pretend hike.',
  address: 'Igbaras, Iloilo',
  kind: 'mountain',
  location_type: 'iloilo_province',
  latitude: '10.756',
  longitude: '122.215',
};
const CREDITS = {
  photographer: 'Juan dela Cruz',
  publisher: '',
  source_url: '',
  licence: 'own_photo',
  authorization_status: 'own_photo',
  credit_line: 'Photo: Juan dela Cruz',
};

describe('POST /v1/admin/places/:type, the refusals', () => {
  let app: INestApplication;
  let reachedStorage: () => number;
  beforeAll(async () => {
    const made = await createTestApp();
    app = made.app;
    reachedStorage = () => made.supabase.travelerClient.mock.calls.length;
  });
  afterAll(async () => app.close());

  // As the form sends it: every value as text, and maybe a file.
  const add = (fields: Record<string, string>, { type = 'destination', photo = true } = {}) => {
    let sent = request(app.getHttpServer()).post(`/v1/admin/places/${type}`).set(bearer(TOKENS.admin));
    for (const [key, value] of Object.entries(fields)) sent = sent.field(key, value);
    return photo ? sent.attach('photo', Buffer.from([0xff, 0xd8, 0xff, 0xe0]), 'photo.jpg') : sent;
  };

  it.each([
    ['a summit that is not a whole number', { ...PLACE, ...CREDITS, summit_elevation_m: '12.5' }, {}, 'Please write the summit elevation as a whole number from 1 to 3000, or leave it empty.'],
    ['a summit too high', { ...PLACE, ...CREDITS, summit_elevation_m: '3001' }, {}, 'Please write the summit elevation as a whole number from 1 to 3000, or leave it empty.'],
    ['no photo', { ...PLACE, ...CREDITS }, { photo: false }, 'Please choose a photo of the place (JPG, PNG or WebP, up to 2 MB).'],
    ['no photographer', { ...PLACE, ...CREDITS, photographer: '' }, {}, "Please enter the photographer's name."],
    ['a place outside Iloilo', { ...PLACE, ...CREDITS, latitude: '14.6' }, {}, 'Please write a latitude inside Iloilo, from 10.4 to 11.7.'],
  ])('refuses %s with 400, before Storage is reached', async (_what, fields, options, message) => {
    const res = await add(fields, options);

    expect(res.status).toBe(400);
    expect((res.body as { message: string }).message).toBe(message);
    expect(reachedStorage()).toBe(0);
  });

  it('answers 404 for a type that does not exist', async () => {
    const res = await add({ ...PLACE, ...CREDITS }, { type: 'planet' });

    expect(res.status).toBe(404);
  });
});

describe('adding a place', () => {
  // The failures below are on purpose: keep them out of the output.
  beforeAll(() => Logger.overrideLogger(false));

  const URL = 'https://storage.example.test/place-photos/new.webp';
  const photo = { buffer: Buffer.alloc(1), size: 1, mimetype: 'image/jpeg', originalname: 'x.jpg' };
  let inserts: { sql: string; params: unknown[] }[];
  let removed: unknown[];
  let failOn: RegExp | null;

  beforeEach(() => {
    inserts = [];
    removed = [];
    failOn = null;
  });

  async function add(body: Record<string, unknown>, type: 'destination' | 'accommodation' = 'destination') {
    const testingModule = await Test.createTestingModule({
      providers: [
        AdminPlacesService,
        {
          provide: PlacePhotosService,
          useValue: { check: jest.fn(), upload: async () => URL, remove: async (_t: string, url: string) => removed.push(url) },
        },
        {
          provide: TravelerTransactions,
          useValue: {
            run: async (_token: string, work: (r: unknown) => Promise<unknown>, toHttpError: (e: unknown) => Error) => {
              try {
                return await work({
                  query: async (sql: string, params: unknown[] = []) => {
                    if (/^\s*insert into public\.(destinations|accommodations)/.test(sql)) inserts.push({ sql, params });
                    if (failOn?.test(sql)) throw new QueryFailedError(sql, [], Object.assign(new Error('refused'), { code: '23514' }));
                    return [{ id: 'x', photo_url: URL }];
                  },
                });
              } catch (error) {
                throw toHttpError(error);
              }
            },
          },
        },
      ],
    }).compile();
    return testingModule
      .get(AdminPlacesService)
      .create(TOKENS.admin, type, placeChangesFrom(type, body), photo, photoCreditsFrom(CREDITS));
  }

  it.each([
    ['saves the summit elevation as a number', { summit_elevation_m: '1234' }, 1234],
    ['saves none when the box is empty', { summit_elevation_m: '' }, null],
    ['saves none when it is left out', {}, null],
  ])('%s', async (_what, extra, expected) => {
    await add({ ...PLACE, ...extra });

    expect(inserts).toHaveLength(1);
    expect(inserts[0].sql).toContain('summit_elevation_m');
    expect(inserts[0].params.at(-1)).toBe(expected);
    expect(inserts[0].params).toHaveLength((inserts[0].sql.match(/\$\d+/g) ?? []).length);
    expect(removed).toEqual([]);
  });

  it('never sends one for an accommodation', async () => {
    await add({ ...PLACE, kind: 'hotel', summit_elevation_m: '1234' }, 'accommodation');

    expect(inserts[0].sql).not.toContain('summit_elevation_m');
    expect(inserts[0].params).not.toContain(1234);
    expect(inserts[0].params).toHaveLength((inserts[0].sql.match(/\$\d+/g) ?? []).length);
  });

  it.each([
    ['the place', /insert into public\.destinations/],
    ['its photo credits', /place_photo_credits/],
  ])('removes the uploaded photo again when the database refuses %s', async (_what, sql) => {
    failOn = sql;

    await expect(add(PLACE)).rejects.toBeInstanceOf(BadRequestException);

    expect(removed).toEqual([URL]);
  });
});
