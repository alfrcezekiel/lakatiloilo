import { describe, expect, it } from '@jest/globals';
import { BadRequestException } from '@nestjs/common';
import { PLACE_LIMITS, placeChangesFrom } from './place-changes';

// A place the admin form could send, inside Iloilo. Pretend data only.
const body = (description: string) => ({
  name: 'Breakthrough Restaurant',
  description,
  address: 'Villa de Arevalo, Iloilo City',
  kind: 'food',
  location_type: 'iloilo_city',
  latitude: '10.6798',
  longitude: '122.5173',
});

describe('placeChangesFrom: description length (team request 2026-11-28)', () => {
  it('allows up to 3000 characters', () => {
    expect(PLACE_LIMITS.description).toBe(3000);
    expect(placeChangesFrom('destination', body('a'.repeat(3000))).description).toHaveLength(3000);
    expect(placeChangesFrom('accommodation', body('a'.repeat(3000))).description).toHaveLength(3000);
  });

  it('refuses 3001 characters with a plain sentence', () => {
    expect(() => placeChangesFrom('destination', body('a'.repeat(3001)))).toThrow(BadRequestException);
    expect(() => placeChangesFrom('destination', body('a'.repeat(3001)))).toThrow(
      'Please write a description of 1 to 3000 characters.',
    );
  });

  it('keeps the paragraphs and counts without the spaces at the ends', () => {
    const typed = `  ${'a'.repeat(1500)}\n\n${'b'.repeat(1498)}  `;
    expect(placeChangesFrom('destination', body(typed)).description).toBe(typed.trim());
  });
});

describe('placeChangesFrom: summit elevation (ticket 182)', () => {
  const MESSAGE = 'Please write the summit elevation as a whole number from 1 to 3000, or leave it empty.';
  const mountain = (extra: Record<string, unknown> = {}) => ({ ...body('A hike.'), kind: 'mountain', ...extra });
  const saved = (value: unknown) =>
    placeChangesFrom('destination', mountain({ summit_elevation_m: value })).summit_elevation_m;

  it('takes a whole number from 1 to 3000, as a number or as text from a form', () => {
    expect([1, 3000, '1234', ' 560 '].map(saved)).toEqual([1, 3000, 1234, 560]);
  });

  it('keeps the saved one when it is left out', () => {
    expect(placeChangesFrom('destination', mountain()).summit_elevation_m).toBeUndefined();
  });

  it.each([['an empty box', ''], ['spaces', '  '], ['null', null]])('clears it with %s', (_what, value) => {
    expect(saved(value)).toBeNull();
  });

  it.each([0, -5, 3001, 12.5, '12.5', 'tall', '1,234', '1e3', NaN, true, [], {}])('refuses %p with a plain sentence', (value) => {
    expect(() => saved(value)).toThrow(BadRequestException);
    expect(() => saved(value)).toThrow(MESSAGE);
  });

  it('ignores it for an accommodation', () => {
    const stay = placeChangesFrom('accommodation', { ...mountain({ summit_elevation_m: 'tall' }), kind: 'hotel' });

    expect(stay).not.toHaveProperty('summit_elevation_m');
  });
});
