import { describe, expect, it } from '@jest/globals';
import { featuredOf, scoreOf, type PlaceToRank } from './featured-ranking';

// The featured ranking (docs/SPEC.md, Screens 36).

const place = (name: string, changes: Partial<PlaceToRank> = {}): PlaceToRank => ({
  id: name,
  name,
  has_photo: false,
  review_count: 0,
  stars: 0,
  travelers: 0,
  ...changes,
});
// n reviews adding up to `stars`, by n travelers unless told otherwise.
const reviewed = (name: string, review_count: number, stars: number, travelers = review_count) =>
  place(name, { review_count, stars, travelers });
const ids = (places: PlaceToRank[]) => featuredOf(places).map(({ id }) => id);

describe('the score', () => {
  it('holds one 5-star review below ten reviews averaging 4.6', () => {
    expect(scoreOf(reviewed('one', 1, 5, 0))).toBeCloseTo(3.875, 5);
    expect(scoreOf(reviewed('ten', 10, 46, 0))).toBeCloseTo(4.346154, 5);
    expect(ids([reviewed('one', 1, 5), reviewed('ten', 10, 46)])).toEqual(['ten', 'one']);
  });

  it('adds 0.05 per traveler and stops at 20 (ticket 188)', () => {
    const base = scoreOf(reviewed('a', 1, 5, 0));
    expect(scoreOf(reviewed('a', 1, 5, 1)) - base).toBeCloseTo(0.05, 5);
    expect(scoreOf(reviewed('a', 1, 5, 10)) - base).toBeCloseTo(0.5, 5);
    expect(scoreOf(reviewed('a', 1, 5, 20)) - base).toBeCloseTo(1, 5);
    expect(scoreOf(reviewed('a', 1, 5, 500))).toBe(scoreOf(reviewed('a', 1, 5, 20)));
  });

  it('lets popularity outweigh a small difference in stars, not a poor rating (ticket 188)', () => {
    const loved = reviewed('loved', 10, 48, 10); // 4.8 stars, 10 travelers
    const busy = reviewed('busy', 25, 105, 40); // 4.2 stars, 40 travelers
    const veryBusy = reviewed('very busy', 60, 216, 100); // 3.6 stars, 100 travelers
    expect(featuredOf([loved, veryBusy, busy]).map(({ id }) => id)).toEqual(['busy', 'loved']);
  });

  it('lets engagement decide between equal stars', () => {
    expect(ids([reviewed('quiet', 2, 9), reviewed('lively', 2, 9, 6)])).toEqual(['lively', 'quiet']);
  });
});

describe('ties', () => {
  it('go to more travelers, even past the bonus limit', () => {
    expect(ids([reviewed('a', 25, 110, 25), reviewed('b', 25, 110, 30)])).toEqual(['b', 'a']);
  });

  it('then to more reviews', () => {
    // Both score 3.5 + 0.25.
    expect(ids([reviewed('a', 2, 7, 5), reviewed('b', 4, 14, 5)])).toEqual(['b', 'a']);
  });

  it('then by name, with ñ next to n', () => {
    const tied = ['Peza', 'Peñafrancia', 'Penablanca'].map((name) => reviewed(name, 1, 5));
    expect(ids(tied)).toEqual(['Penablanca', 'Peñafrancia']);
  });

  it('then by id, whatever order they arrive in', () => {
    const a = { ...reviewed('Same', 1, 5), id: '1' };
    const b = { ...reviewed('Same', 1, 5), id: '2' };
    expect(ids([b, a])).toEqual(['1', '2']);
    expect(ids([a, b])).toEqual(['1', '2']);
  });
});

describe('which places', () => {
  it('are at most two', () => {
    expect(featuredOf(['a', 'b', 'c'].map((n) => reviewed(n, 1, 5)))).toHaveLength(2);
  });

  it('never average under 3 stars, not even to fill a spot', () => {
    expect(featuredOf([reviewed('bad', 10, 29)])).toEqual([]);
    expect(featuredOf([reviewed('just', 10, 30)])).toEqual([{ id: 'just', ranked: true }]);
  });

  it('without reviews fill empty spots: those with a photo first, then by name', () => {
    const fillers = [place('Ana'), place('Zoe', { has_photo: true }), place('Ñusta', { has_photo: true })];
    expect(featuredOf(fillers)).toEqual([
      { id: 'Ñusta', ranked: false },
      { id: 'Zoe', ranked: false },
    ]);
    expect(featuredOf([...fillers, reviewed('low', 1, 3)])).toEqual([
      { id: 'low', ranked: true },
      { id: 'Ñusta', ranked: false },
    ]);
  });

  it('are none when there are no places, and the list passed in is left alone', () => {
    expect(featuredOf([])).toEqual([]);
    const places = [reviewed('b', 1, 4), reviewed('a', 1, 5)];
    featuredOf(places);
    expect(places.map(({ id }) => id)).toEqual(['b', 'a']);
  });
});
