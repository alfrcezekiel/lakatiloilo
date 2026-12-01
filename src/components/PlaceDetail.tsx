import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import Link from "next/link";
import type { PublicPlacePhoto } from "@/lib/api";
import { PlacePhotoGallery } from "@/components/PlacePhotoGallery";
import { Reveal } from "@/components/Reveal";
import { tones, type Tone } from "@/components/place-tones";
import { pageWidth } from "@/components/place-width";
import { pillButton } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// The building blocks of the destination and accommodation detail pages.
// Glass detail pages round (2026-11-22, design canvas "Lakat Iloilo —
// Destination & Accommodation Detail Pages"): a glass nav with a
// breadcrumb, the photo in a rounded frame, a glass strip of quick facts,
// sticky section tabs, numbered section headings, a
// glass side panel with the one main action, and the map. Both pages share
// them so they always look like one family. Each page picks a "tone": blue
// for places to stay, teal for places to visit.
// The cover, name and quick facts are in PlaceHero.tsx, the side panel in
// SidePanel.tsx, the colours in place-tones.ts.

// The address that opens directions in Google Maps (Get directions).
export { googleDirectionsUrl as directionsUrl } from "@/lib/map-route";

export function BackLink({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn(pillButton({ kind: "glass" }), className)}>
      <ArrowLeft aria-hidden="true" />
      Back to Home
    </Link>
  );
}

// The top of a detail page (team request 2026-11-22): only "Back to Home"
// at the top-left corner and, on a laptop, where the traveler is
// (breadcrumb). No logo, no menu links, no bell or profile menu: the page
// is about the place. Sticky, so leaving never means scrolling back up.
export function PlaceNav({
  tone,
  crumbs,
}: {
  tone: Tone;
  // The last crumb (the place itself) has no href.
  crumbs: { label: string; href?: string }[];
}) {
  return (
    // pointer-events-none: the see-through part of the bar never blocks a
    // click on the page under it; only the back link and breadcrumb take one.
    <header className={cn("pointer-events-none sticky top-0 z-50 pt-4", pageWidth)}>
      <nav aria-label="Main" className="flex min-w-0 items-center gap-3 *:pointer-events-auto">
        <BackLink className={cn("shrink-0 border-white/25 hover:bg-black/45", tones[tone].bar)} />
        <ol
          aria-label="Breadcrumb"
          className={cn(
            "glass hidden h-11 min-w-0 items-center gap-1.5 rounded-full border border-white/20 px-4 text-[13px] text-white/80 lg:flex",
            tones[tone].bar,
          )}
        >
          {crumbs.map((crumb, index) => (
            <li key={`${crumb.label}-${index}`} className="flex min-w-0 items-center gap-1.5">
              {index > 0 && <span aria-hidden="true">/</span>}
              {crumb.href ? (
                <Link
                  href={crumb.href}
                  className="whitespace-nowrap hover:text-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span aria-current="page" className="truncate font-semibold text-white">
                  {crumb.label}
                </span>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </header>
  );
}

// A section heading in the same serif as the title, with an optional
// numbered label above it ("01 — About") in the accent colour.
export function SectionHeading({
  id,
  eyebrow,
  children,
}: {
  id?: string;
  eyebrow?: string;
  children: ReactNode;
}) {
  return (
    <div className="mb-5">
      {eyebrow && <p className="font-mono-label mb-2.5 text-xs text-accent">{eyebrow}</p>}
      <h2
        id={id}
        className="font-fraunces text-3xl font-medium leading-[1.05] tracking-[-0.02em] text-white sm:text-[2.75rem]"
      >
        {children}
      </h2>
    </div>
  );
}

// A place's other photos (ticket 146) as a mosaic that opens a full-screen
// viewer with each photo's credit line (PlacePhotoGallery). Nothing shows
// when there are none. id="photos": the hero's "All photos" and the
// section tabs jump here.
export function PlacePhotosSection({
  name,
  photos,
  eyebrow,
}: {
  name: string;
  photos: PublicPlacePhoto[] | undefined;
  eyebrow?: string;
}) {
  if (!photos || photos.length === 0) return null;
  return (
    <Reveal>
      <section id="photos" className="scroll-mt-36" aria-labelledby="place-photos" aria-describedby="place-photos-hint">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
          <SectionHeading id="place-photos" eyebrow={eyebrow}>
            Photos
          </SectionHeading>
          <span className="mb-5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-white/90">
            {photos.length} {photos.length === 1 ? "photo" : "photos"}
          </span>
        </div>
        <p id="place-photos-hint" className="-mt-2 mb-4 text-sm leading-relaxed text-white/80">
          Tap a photo to see it larger. Each photo shows its photographer&apos;s credit.
        </p>
        <PlacePhotoGallery photos={photos} placeName={name} />
      </section>
    </Reveal>
  );
}

// The page body under the tabs. On a laptop the side panel sits on the
// right and sticks while the main column scrolls; on a phone it comes
// straight after the main sections, before the (long) reviews. The side
// panel and Reviews fade in as they scroll into view (see Reveal). The
// loading skeleton passes animate={false}, so it stays still.
export function PlaceBody({
  main,
  aside,
  reviews,
  animate = true,
}: {
  main: ReactNode;
  aside: ReactNode;
  reviews: ReactNode;
  animate?: boolean;
}) {
  const Wrap = animate ? Reveal : "div";
  return (
    <div className={cn("relative pb-20 pt-8", pageWidth)}>
      {/* grid-cols-1 on phones: one long word in a review can't make the
          page scroll sideways. */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_400px] xl:gap-14">
        <div className="space-y-14 lg:col-start-1">{main}</div>
        <aside className="relative z-10 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          {/* Reveal goes inside the sticky part, so the panel still sticks. */}
          <div className="lg:sticky lg:top-36">
            <Wrap>{aside}</Wrap>
          </div>
        </aside>
        {/* "some": the reviews can be far taller than the screen. */}
        {animate ? (
          <Reveal className="lg:col-start-1" amount="some">
            {reviews}
          </Reveal>
        ) : (
          <div className="lg:col-start-1">{reviews}</div>
        )}
      </div>
    </div>
  );
}

// The soft colour glows behind the body: glass only looks like glass when
// there is colour behind it to blur.
export function PageGlow({ tone }: { tone: Tone }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className={cn("absolute top-[900px] -left-40 size-130 rounded-full blur-[120px]", tones[tone].glow)} />
      <div className="absolute top-[1700px] -right-30 size-140 rounded-full bg-amber-400/12 blur-[140px]" />
    </div>
  );
}

// Shown when the backend has no place with this id. "failed": the backend
// could not be reached. Either way a friendly sentence, never the technical
// error (evaluation B1, 2026-11-04).
export function PlaceNotFound({ tone, what, failed = false }: { tone: Tone; what: string; failed?: boolean }) {
  return (
    <main className={cn("min-h-screen", tones[tone].page)}>
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h1 className="font-fraunces text-4xl font-medium text-white">
          {failed ? `We couldn't load this ${what.toLowerCase()}` : `${what} not found`}
        </h1>
        <p className="mt-2 text-sm text-white/80">
          {failed
            ? "Please check your connection and try again in a moment."
            : "This link may be old or mistyped. Try finding it from the home page."}
        </p>
        <div className="mt-6">
          <BackLink />
        </div>
      </div>
    </main>
  );
}
