import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from '@jest/globals';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { getDataSourceToken } from '@nestjs/typeorm';
import { Test } from '@nestjs/testing';
import { QueryFailedError } from 'typeorm';
import { TravelerTransactions } from '../traveler-transactions';
import {
  CATEGORY_ICONS,
  CategoriesService,
  categoryChangesFrom,
  categoryIdFrom,
  newCategoryFrom,
} from './categories.service';

// Categories (tickets 116, 141, 142, and the museum icon of ticket 174).
// Pretend database only.

describe('categoryIdFrom', () => {
  it.each([
    ['Beaches', 'beaches'],
    ['Bed & Breakfast', 'bed_and_breakfast'],
    ['  Café  Row ', 'cafe_row'],
    ['***', ''],
  ])('makes %j into %j', (name, id) => {
    expect(categoryIdFrom(name)).toBe(id);
  });

  // Found by this test on 2026-11-30: it was "sen_or_nin_o_shrines".
  it.each([
    ['Señor Niño Shrines', 'senor_nino_shrines'],
    ['CAFÉS', 'cafes'],
    // The same ñ typed as n and a mark, as some phones and Macs send it.
    ['Pen\u0303a', 'pena'],
  ])('keeps ñ and accents as their plain letters inside a word: %s', (name, id) => {
    expect(categoryIdFrom(name)).toBe(id);
  });

  it('keeps to 40 characters and never ends with _', () => {
    const id = categoryIdFrom(`${'a'.repeat(39)} b`);

    expect(id).toBe('a'.repeat(39));
  });
});

describe('a new category', () => {
  it('is tidied', () => {
    expect(newCategoryFrom({ name: '  Surf   Spots ', applies_to: 'destination' })).toEqual({
      id: 'surf_spots',
      name: 'Surf Spots',
      applies_to: 'destination',
    });
  });

  it.each([
    [{ name: 'Beaches', applies_to: 'planet' }, 'Please choose destinations or accommodations.'],
    [{ name: 'B', applies_to: 'destination' }, 'Please write a name of 2 to 30 characters.'],
    [{ name: 'b'.repeat(31), applies_to: 'destination' }, 'Please write a name of 2 to 30 characters.'],
    [{ name: '***', applies_to: 'destination' }, 'Please use letters or numbers in the name.'],
    [undefined, 'Please choose destinations or accommodations.'],
  ])('refuses %j with a plain sentence', (body, message) => {
    expect(() => newCategoryFrom(body)).toThrow(new BadRequestException(message));
  });
});

describe('what Edit sends', () => {
  it('takes the museum icon (ticket 174), and null for the default one', () => {
    expect(categoryChangesFrom({ icon: 'museum' })).toEqual({ icon: 'museum' });
    expect(categoryChangesFrom({ icon: null })).toEqual({ icon: null });
  });

  it.each([
    [{ icon: 'rocket' }, 'Please choose an icon from the list.'],
    [{ photo_place_id: 'not-an-id' }, "Please choose a photo of one of this category's own places."],
    [{ name: ' ' }, 'Please write a name of 2 to 30 characters.'],
    [{}, 'Nothing to change.'],
  ])('refuses %j', (body, message) => {
    expect(() => categoryChangesFrom(body)).toThrow(new BadRequestException(message));
  });

  it('knows the same icons as the newest rule in the database', () => {
    const folder = join(__dirname, '../../../../supabase/migrations');
    const rules = readdirSync(folder)
      .sort()
      .map((file) => /constraint place_categories_icon_check check \(([\s\S]*?)\]\)/.exec(readFileSync(join(folder, file), 'utf8'))?.[1])
      .filter((rule): rule is string => rule !== undefined);

    const inDatabase = [...(rules.at(-1) ?? '').matchAll(/'([a-z]+)'/g)].map(([, icon]) => icon);

    expect(inDatabase.sort()).toEqual([...CATEGORY_ICONS].sort());
  });
});

describe('what the database refuses', () => {
  async function service(answer: () => unknown) {
    const testingModule = await Test.createTestingModule({
      providers: [
        CategoriesService,
        { provide: getDataSourceToken(), useValue: {} },
        {
          provide: TravelerTransactions,
          useValue: {
            run: async (_token: string, work: (r: unknown) => Promise<unknown>, toHttpError: (e: unknown) => Error) => {
              try {
                return await work({ query: async () => answer() });
              } catch (error) {
                throw toHttpError(error);
              }
            },
          },
        },
      ],
    }).compile();
    return testingModule.get(CategoriesService);
  }
  const refusal = (code: string, message = 'refused') => () => {
    throw new QueryFailedError('', [], Object.assign(new Error(message), { code }));
  };
  const BEACHES = { id: 'beaches', name: 'Beaches', applies_to: 'destination' as const };

  it('a name used twice answers 409', async () => {
    const categories = await service(refusal('23505'));

    await expect(categories.add('token', BEACHES)).rejects.toThrow(new ConflictException('That name is already used.'));
  });

  it('deleting one a place still uses answers 409', async () => {
    const categories = await service(refusal('23503'));

    await expect(categories.remove('token', 'mountain')).rejects.toThrow(new ConflictException('Some places still use it.'));
  });

  it('an icon outside the list answers 400 about the icon, not the name', async () => {
    const categories = await service(refusal('23514', 'violates check constraint "place_categories_icon_check"'));

    await expect(categories.update('token', 'cultural', { icon: 'museum' })).rejects.toThrow(
      new BadRequestException('Please choose an icon from the list.'),
    );
  });

  it("editing or deleting one that isn't there answers 404", async () => {
    const categories = await service(() => [[], 0]);

    await expect(categories.update('token', 'nowhere', { name: 'New' })).rejects.toBeInstanceOf(NotFoundException);
    await expect(categories.remove('token', 'nowhere')).rejects.toBeInstanceOf(NotFoundException);
  });
});
