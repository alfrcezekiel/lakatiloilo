import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { ENGAGEMENT_SQL, FeaturedService } from '../../src/v1/featured/featured.service';
import { createTestApp } from '../helpers/create-test-app';

// GET /v1/featured over the real API (ticket 185), with pretend tables given
// to its service: the shared pretend database is empty.

const STAY = { id: 's1', name: 'Balay Peña', photo_url: null };
const PARK = { id: 'd1', name: 'Parke', photo_url: null };

describe('GET /v1/featured (API)', () => {
  let app: INestApplication;
  let working: { find: () => Promise<object[]>; manager: { query: (sql: string) => Promise<object[]> } };

  // Gives the running service these pretend tables.
  const use = (destinations: object, accommodations: object) =>
    Object.assign(app.get(FeaturedService, { strict: false }), { destinations, accommodations });

  beforeAll(async () => {
    ({ app } = await createTestApp());
    working = {
      find: async () => [PARK],
      manager: {
        query: async (sql) =>
          sql === ENGAGEMENT_SQL
            ? [{ place_type: 'accommodation', place_id: 's1', review_count: 1, stars: 5, travelers: 2 }]
            : [],
      },
    };
  });
  afterAll(async () => app.close());

  it('answers an empty list when there are no places', async () => {
    const res = await request(app.getHttpServer()).get('/v1/featured');

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('answers the places without a login, and nothing about travelers or scores', async () => {
    use(working, { find: async () => [STAY] });

    const res = await request(app.getHttpServer()).get('/v1/featured');

    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      { place_type: 'destination', place_id: 'd1', ranked: false },
      { place_type: 'accommodation', place_id: 's1', ranked: true },
    ]);
  });

  it('answers 503 with a plain sentence, never the database error', async () => {
    const broken = { find: async () => Promise.reject(new Error('select secret from x')) };
    use({ ...working, ...broken }, broken);

    const res = await request(app.getHttpServer()).get('/v1/featured');

    expect(res.status).toBe(503);
    expect(res.body.message).toBe('Could not load featured places right now.');
    expect(JSON.stringify(res.body)).not.toContain('secret');
  });

  it.each(['post', 'put', 'patch', 'delete'] as const)('%s is not an address', async (method) => {
    const res = await request(app.getHttpServer())[method]('/v1/featured');

    expect(res.status).toBe(404);
  });
});
