import { describe, expect, it, jest } from '@jest/globals';
import { Logger, ServiceUnavailableException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Accommodation } from '../../entities/accommodation.entity';
import { Destination } from '../../entities/destination.entity';
import { ENGAGEMENT_SQL, FeaturedService, type Engagement } from './featured.service';

// GET /v1/featured's answer, with pretend repositories. What the SQL itself
// leaves out is checked against the local database (ticket 185).

const photo = 'https://x.test/p.jpg';
const DESTINATIONS = [
  { id: 'd1', name: 'Parke Uno', photo_url: photo },
  { id: 'd2', name: 'Peñafrancia Park', photo_url: photo },
  { id: 'd3', name: 'Ulihi', photo_url: null },
];
const STAYS = [{ id: 's1', name: 'Balay Ñ', photo_url: null }];

async function setUp(engagement: Engagement[], fail = false) {
  const manager = {
    query: async (sql: string) => {
      if (fail) throw new Error('the database said: secret detail');
      // Only d2's photo has allowed credits.
      return sql === ENGAGEMENT_SQL ? engagement : [{ place_id: 'd2' }];
    },
  };
  const testingModule = await Test.createTestingModule({
    providers: [
      FeaturedService,
      { provide: getRepositoryToken(Destination), useValue: { find: async () => DESTINATIONS, manager } },
      { provide: getRepositoryToken(Accommodation), useValue: { find: async () => STAYS, manager } },
    ],
  }).compile();
  return testingModule.get(FeaturedService);
}

const row = (place_type: Engagement['place_type'], place_id: string): Engagement => ({
  place_type,
  place_id,
  review_count: 1,
  stars: 5,
  travelers: 1,
});

describe('featured places', () => {
  it('are destinations first, then accommodations, with nothing but the place and ranked', async () => {
    const service = await setUp([row('accommodation', 's1'), row('destination', 'd3')]);

    expect(await service.findAll()).toEqual([
      { place_type: 'destination', place_id: 'd3', ranked: true },
      { place_type: 'destination', place_id: 'd2', ranked: false },
      { place_type: 'accommodation', place_id: 's1', ranked: true },
    ]);
  });

  it('fill with a place whose photo may be shown before one whose photo may not', async () => {
    const service = await setUp([]);

    expect((await service.findAll()).map((place) => place.place_id)).toEqual(['d2', 'd1', 's1']);
  });

  it('leave out a reviewed place that is no longer listed (in the Trash)', async () => {
    const service = await setUp([row('destination', 'gone')]);

    expect((await service.findAll()).map((place) => place.place_id)).not.toContain('gone');
  });

  it('never mix a destination with an accommodation that has the same id', async () => {
    const service = await setUp([row('accommodation', 'd1')]);

    expect((await service.findAll()).every((place) => !place.ranked)).toBe(true);
  });

  it('answer 503 with a plain sentence when the database fails', async () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const service = await setUp([], true);

    await expect(service.findAll()).rejects.toThrow(
      new ServiceUnavailableException('Could not load featured places right now.'),
    );
  });
});
