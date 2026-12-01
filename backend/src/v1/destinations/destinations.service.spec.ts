import { describe, expect, it, jest } from '@jest/globals';
import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Destination } from '../../entities/destination.entity';
import { DestinationsService } from './destinations.service';

// What travelers get of a destination: its summit elevation (ticket 182) and
// its photo only once the credits allow it (ticket 138). Pretend repository.

const MOUNTAIN = { id: 'm', name: 'Mount Pretend', category: 'mountain', photo_url: 'https://x.test/m.jpg', summit_elevation_m: 1234 };
const PARK = { id: 'p', name: 'Peñafrancia Park', category: 'nature', photo_url: 'https://x.test/p.jpg', summit_elevation_m: null };
const CREDIT = { credit_line: 'Photo: Juan', licence: 'cc0', source_url: '' };

async function setUp({ credit = CREDIT as object | null, more = [] as object[] } = {}) {
  const find = jest.fn(async () => [MOUNTAIN, PARK]);
  const repository = {
    find,
    findOneBy: async ({ id }: { id: string }) => [MOUNTAIN, PARK].find((place) => place.id === id) ?? null,
    manager: {
      query: async (sql: string) => {
        if (sql.includes('select pp.place_id')) return [{ place_id: 'm' }];
        if (sql.includes('pp.position > 1')) return more;
        return credit ? [credit] : [];
      },
    },
  };
  const testingModule = await Test.createTestingModule({
    providers: [DestinationsService, { provide: getRepositoryToken(Destination), useValue: repository }],
  }).compile();
  return { service: testingModule.get(DestinationsService), find };
}

describe('the list of destinations', () => {
  it('has each summit elevation, a number or null', async () => {
    const { service } = await setUp();

    const places = await service.findAll();

    expect(places.map((place) => place.summit_elevation_m)).toEqual([1234, null]);
  });

  it('hides a photo without allowed credits, and only that', async () => {
    const { service } = await setUp();

    const [mountain, park] = await service.findAll();

    expect(mountain.photo_url).toBe(MOUNTAIN.photo_url);
    expect(park).toEqual({ ...PARK, photo_url: null });
  });

  it('filters by what was asked, and by nothing else', async () => {
    const { service, find } = await setUp();

    await service.findAll('cultural', 'iloilo_city');
    await service.findAll();

    expect(find.mock.calls).toEqual([
      [{ where: { category: 'cultural', location_type: 'iloilo_city' }, order: { name: 'ASC' } }],
      [{ where: {}, order: { name: 'ASC' } }],
    ]);
  });
});

describe('one destination', () => {
  it('has its elevation, credit line and other photos', async () => {
    const more = [{ id: 'x', url: 'https://x.test/2.jpg', ...CREDIT }];
    const { service } = await setUp({ more });

    const place = await service.findOne('m');

    expect(place).toMatchObject({ summit_elevation_m: 1234, photo_url: MOUNTAIN.photo_url, photo_credit: CREDIT, photos: more });
  });

  it('has no photo and no credit line before its credits are allowed', async () => {
    const { service } = await setUp({ credit: null });

    const place = await service.findOne('m');

    expect(place).toMatchObject({ photo_url: null, photo_credit: null, photos: [] });
  });

  it('answers 404 with a plain sentence when there is none', async () => {
    const { service } = await setUp();

    await expect(service.findOne('nowhere')).rejects.toThrow(
      new NotFoundException("We couldn't find that destination."),
    );
  });
});
