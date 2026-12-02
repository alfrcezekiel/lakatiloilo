import Link from "next/link";
import { ViewDetails } from "@/components/ViewDetails";
import { CardRating, type RatingsByPlace } from "@/components/CardRating";
import { Reveal } from "@/components/Reveal";
import type { Accommodation, Destination, FeaturedPlace } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { PlacePhoto } from "@/components/PlacePhoto";

interface FeaturedCardsProps {
  // Which places, in the order to show them (GET /v1/featured).
  featured: FeaturedPlace[];
  destinations: Destination[];
  accommodations: Accommodation[];
  // Every reviewed place's rating, for the line under each name.
  ratings: RatingsByPlace;
  // True while the home page is still waiting for the backend.
  loading: boolean;
}

// The card's outer box, shared by the real cards and their skeletons so
// both are exactly the same size and nothing jumps when the data arrives.
// No shadow and no backdrop blur: a blur on a card that fades in and lifts
// on hover was painted in pieces, which showed as light bands on the card
// (found by the team, 2026-11-01). The background behind is a smooth
// gradient, so the blur added almost nothing.
const cardClass =
  "flex min-w-0 items-center gap-4 sm:gap-5 rounded-3xl border border-white/25 bg-white/10 p-3 sm:p-4";
// Fixed aspect ratio for alignment; original photo at full resolution
// (team request 2026-11-19).
const photoClass =
  "aspect-3/2 w-24 shrink-0 min-[400px]:w-32 overflow-hidden rounded-2xl sm:w-48";

// The featured cards: the destinations and accommodations travelers rate and
// engage with most, chosen by the backend (featured by travelers round,
// ticket 186; the ranking is in docs/SPEC.md, Screens 36). While the places
// are loading, four skeletons show. A place that is not in the loaded lists
// is left out, so visitors never see a broken card.
export function FeaturedCards({
  featured,
  destinations,
  accommodations,
  ratings,
  loading,
}: FeaturedCardsProps) {
  if (loading) {
    return (
      <div className="grid gap-5 lg:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={cardClass}>
            <Skeleton className={photoClass} />
            <div className="min-w-0 flex-1">
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton className="mt-3 h-7 w-3/4 sm:h-9" />
              {/* The rating line. */}
              <Skeleton className="mt-1 h-5 w-28" />
              {/* The amber "View details" button (44 px tall). */}
              <Skeleton className="mt-3 h-11 w-40 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const cards = featured.flatMap(({ place_type, place_id, ranked }) => {
    const places: (Destination | Accommodation)[] =
      place_type === "destination" ? destinations : accommodations;
    const place = places.find(({ id }) => id === place_id);
    return place ? [{ place, place_type, ranked }] : [];
  });

  if (cards.length === 0) return null;

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {/* The cards' names are level-3 headings; this hidden level 2 sits
          between them and the page title (evaluation 2026-11-12, WCAG
          1.3.1). Hidden on screen, it takes no space. */}
      <h2 className="sr-only">Featured places</h2>
      {cards.map(({ place, place_type, ranked }, index) => (
        <Reveal key={`${place_type}:${place.id}`} className="grid" delay={(index % 2) * 0.12}>
          <Link
            href={`/${place_type}s/${place.id}`}
            className={`group ${cardClass} transition duration-300 motion-safe:hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white`}
          >
            <div className={photoClass}>
              <PlacePhoto
                src={place.photo_url}
                alt={place.name}
                size="thumb"
                fullSize={true}
                className="h-full w-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-105"
              />
            </div>
            <div className="min-w-0">
              <span
                className={`inline-block rounded-full px-3 py-1 text-[11px] font-semibold whitespace-nowrap uppercase min-[425px]:tracking-widest ${
                  ranked ? "bg-yellow-300 text-yellow-950" : "bg-white/90 text-teal-900"
                }`}
              >
                {ranked ? "Traveler favorite" : "Featured"}
              </span>
              <h3 className="font-fraunces mt-2 line-clamp-2 text-xl font-medium text-white sm:text-3xl">
                {place.name}
              </h3>
              <div className="mt-1">
                <CardRating ratings={ratings} placeType={place_type} placeId={place.id} />
              </div>
              <ViewDetails className="mt-3" />
            </div>
          </Link>
        </Reveal>
      ))}
    </div>
  );
}
