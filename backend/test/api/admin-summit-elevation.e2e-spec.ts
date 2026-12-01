import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import { NotFoundException, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AdminPlacesService } from '../../src/v1/admin/admin-places.service';
import { placeChangesFrom } from '../../src/v1/admin/place-changes';
import { PlacePhotosService } from '../../src/v1/admin/place-photos.service';
import { TravelerTransactions } from '../../src/v1/traveler-transactions';
import { createTestApp } from '../helpers/create-test-app';
import { TOKENS, UNKNOWN_ID, bearer } from '../fixtures/people';

// Ticket 182: a mountain's summit elevation on Edit. The refusals without a
// login (401) and for a traveler (403) are in refusals.e2e-spec.ts, which
// covers every /v1/admin route.

const MOUNTAIN = {
  name: 'Mount Pretend',
  description: 'A pretend hike.',
  address: 'Igbaras, Iloilo',
  kind: 'mountain',
  location_type: 'iloilo_province',
  latitude: 10.756,
  longitude: 122.215,
};

describe('PATCH /v1/admin/places/destination/:id, summit elevation', () => {
  let app: INestApplication;
  const patch = (body: object) =>
    request(app.getHttpServer())
      .patch(`/v1/admin/places/destination/${UNKNOWN_ID}`)
      .set(bearer(TOKENS.admin))
      .send(body);

  beforeAll(async () => {
    ({ app } = await createTestApp());
  });
  afterAll(async () => app.close());

  it.each([0, 3001, 1.5, 'tall'])('refuses %p with 400 and a plain sentence', async (summit_elevation_m) => {
    const res = await patch({ ...MOUNTAIN, summit_elevation_m });

    expect(res.status).toBe(400);
    expect((res.body as { message: string }).message).toBe(
      'Please write the summit elevation as a whole number from 1 to 3000, or leave it empty.',
    );
  });
});

describe('saving the summit elevation', () => {
  // Remembers the last "update" the service sent. The place itself is then
  // not found, which ends the call: only what was sent matters here.
  async function sentFor(type: 'destination' | 'accommodation', body: Record<string, unknown>) {
    let sent: { sql: string; params: unknown[] } | undefined;
    let refusal: unknown;
    const testingModule = await Test.createTestingModule({
      providers: [
        AdminPlacesService,
        { provide: PlacePhotosService, useValue: {} },
        {
          provide: TravelerTransactions,
          useValue: {
            run: (_token: string, work: (r: unknown) => Promise<unknown>) =>
              work({
                query: async (sql: string, params: unknown[]) => {
                  sent = { sql, params };
                  return [[], 0];
                },
              }),
          },
        },
      ],
    }).compile();

    await testingModule
      .get(AdminPlacesService)
      .update(TOKENS.admin, type, UNKNOWN_ID, placeChangesFrom(type, body))
      .catch((error: unknown) => (refusal = error));
    if (!sent) throw new Error('nothing was sent');
    return { ...sent, refusal };
  }

  it.each([
    ['saves a new one', { summit_elevation_m: 1234 }, [true, 1234]],
    ['clears it', { summit_elevation_m: '' }, [true, null]],
    ['keeps the saved one when it is left out', {}, [false, null]],
    ['keeps it when the category changes', { kind: 'nature' }, [false, null]],
  ])('%s', async (_what, extra, expected) => {
    const sent = await sentFor('destination', { ...MOUNTAIN, ...extra });

    expect(sent.sql).toMatch(/summit_elevation_m = case when \$9::boolean then \$10::integer else summit_elevation_m end/);
    expect(sent.params.slice(8)).toEqual(expected);
  });

  it('answers 404 for a place that does not exist', async () => {
    const { refusal } = await sentFor('destination', { ...MOUNTAIN, summit_elevation_m: 1234 });

    expect(refusal).toBeInstanceOf(NotFoundException);
  });

  it('never touches an accommodation', async () => {
    const sent = await sentFor('accommodation', { ...MOUNTAIN, kind: 'hotel', summit_elevation_m: 1234 });

    expect(sent.sql).not.toContain('summit_elevation_m');
    expect(sent.params).not.toContain(1234);
  });
});
