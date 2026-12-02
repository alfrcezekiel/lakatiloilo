// Which places the home page features (featured by travelers round, ticket
// 185; the rules are in docs/SPEC.md, Screens 36). Only the arithmetic, kept
// apart from the database so every rule can be unit-tested.

// Every place starts with three pretend reviews of 3.5 stars, so one 5-star
// review does not beat ten good ones.
const PRETEND_REVIEWS = 3;
const PRETEND_STARS = 3.5;
// Each different traveler adds a little, up to twenty of them (one star;
// it was ten, half a star, until ticket 188, team request 2026-12-02).
const BONUS_PER_TRAVELER = 0.05;
const MOST_TRAVELERS = 20;
// A place averaging under this is never featured.
const LOWEST_AVERAGE = 3;
// How many of each kind.
export const FEATURED_OF_EACH = 2;

export interface PlaceToRank {
  id: string;
  name: string;
  // It has a photo of its own that travelers may see.
  has_photo: boolean;
  review_count: number;
  // All its stars added up.
  stars: number;
  // Different travelers who reviewed it, marked a review Helpful or replied.
  travelers: number;
}

export interface RankedPlace {
  id: string;
  // false: a place without reviews, filling an empty spot.
  ranked: boolean;
}

export function scoreOf(place: PlaceToRank): number {
  const adjustedStars =
    (PRETEND_REVIEWS * PRETEND_STARS + place.stars) / (PRETEND_REVIEWS + place.review_count);
  const bonus = BONUS_PER_TRAVELER * Math.min(place.travelers, MOST_TRAVELERS);
  // Rounded, so a tie is a tie whatever tiny error the decimals bring.
  return Math.round((adjustedStars + bonus) * 1e6) / 1e6;
}

// By name ("Peñafrancia" next to "Penafrancia"), then id, so two places
// with one name never swap.
const byName = (a: PlaceToRank, b: PlaceToRank) =>
  a.name.localeCompare(b.name, 'en') || (a.id < b.id ? -1 : 1);

// The featured places of one kind, best first.
export function featuredOf(places: PlaceToRank[]): RankedPlace[] {
  const ranked = places
    .filter((place) => place.review_count > 0 && place.stars / place.review_count >= LOWEST_AVERAGE)
    .sort(
      (a, b) =>
        scoreOf(b) - scoreOf(a) ||
        b.travelers - a.travelers ||
        b.review_count - a.review_count ||
        byName(a, b),
    );
  const fillers = places
    .filter((place) => place.review_count === 0)
    .sort((a, b) => Number(b.has_photo) - Number(a.has_photo) || byName(a, b));

  return [
    ...ranked.map(({ id }) => ({ id, ranked: true })),
    ...fillers.map(({ id }) => ({ id, ranked: false })),
  ].slice(0, FEATURED_OF_EACH);
}
