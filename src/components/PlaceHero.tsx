import { Camera, LayoutGrid, MapPin } from "lucide-react";
import type { ReactNode } from "react";
import type { PublicPhotoCredit } from "@/lib/api";
import { CoverPhotoZoom } from "@/components/CoverPhotoZoom";
import { PhotoCreditLink } from "@/components/PhotoCreditLink";
import { PlacePhoto } from "@/components/PlacePhoto";
import { ShareButton } from "@/components/PlaceDetailClient";
import { glassPill } from "@/components/place-tones";
import { coverColumn, pageWidth } from "@/components/place-width";
import { cn } from "@/lib/utils";

// The top of a place page under its nav: the cover photo, the name and the
// quick facts (moved out of PlaceDetail.tsx, code review 2026-11-30).

// The cover photo, with Share / All photos in its top-right corner, and the
// chips, the name, the address and the photo credit under it.
//
// Change 2026-11-30 (team request, a Facebook-style cover): the photo box
// is the size of the team's reference, 1250 x 463, never wider than 1250 px
// and centred. It is 463 px tall on every screen, as on a laptop (team
// request the same day: phones and tablets had a much smaller strip); its
// width follows the screen, so a phone shows the middle of the photo
// (343 x 463 on a 375 px phone). The chips, name, address and credit sit
// just under it. coverColumn is shared with QuickFacts so both line up.
// Clicking the photo opens it in the photo viewer (CoverPhotoZoom).
export function PlaceHero({
  photoUrl,
  name,
  chips,
  address,
  photoCredit,
  photoCount = 0,
}: {
  // null: the splash art (ticket 138).
  photoUrl: string | null;
  name: string;
  chips: string[];
  address: string;
  // Who took the photo (ticket 135); nothing shows without one.
  photoCredit?: PublicPhotoCredit | null;
  // The place's other photos (ticket 146): "All N photos" jumps to them.
  photoCount?: number;
}) {
  return (
    <header className={cn("relative mt-5", pageWidth)}>
      <div className={coverColumn}>
        <div className="relative h-[463px] overflow-hidden rounded-2xl border border-white/20 shadow-2xl sm:rounded-[32px]">
          {/* The splash art (ticket 138) is kept to its top edge so the art's
              own title is not cut; a real photo fills the frame at full size
              (team request 2026-11-19). */}
          <PlacePhoto
            src={photoUrl}
            alt={name}
            size="hero"
            fullSize={true}
            className={cn("absolute inset-0 h-full w-full", photoUrl ? "object-cover" : "object-cover object-top")}
          />
          {photoUrl && <CoverPhotoZoom photoUrl={photoUrl} placeName={name} credit={photoCredit} />}
          <div className="absolute top-3 right-3 flex gap-2 sm:top-5 sm:right-5">
            <ShareButton title={name} />
            {photoCount > 0 && (
              <a
                href="#photos"
                className="glass inline-flex h-11 items-center gap-2 rounded-full border border-white/30 bg-black/30 px-4 text-sm font-semibold text-white transition-colors hover:bg-black/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <LayoutGrid aria-hidden="true" className="size-4" />
                All {photoCount} photos
              </a>
            )}
          </div>
        </div>

        <div className="px-1 pt-6 sm:px-2">
          <div className="max-w-3xl">
            {/* Chips, then title, then address rise one after another. */}
            <div className="mb-4 flex flex-wrap gap-2 motion-safe:animate-fade-up">
              {chips.map((chip) => (
                <span key={chip} className={cn(glassPill, "glass px-3 py-1 text-xs font-semibold")}>
                  {chip}
                </span>
              ))}
            </div>
            <div className="motion-safe:animate-fade-up" style={{ animationDelay: "90ms" }}>
              <PlaceTitle name={name} />
            </div>
            <p
              className="mt-4 flex items-start gap-2 text-sm text-white/90 sm:text-[17px] motion-safe:animate-fade-up"
              style={{ animationDelay: "180ms" }}
            >
              <MapPin aria-hidden="true" className="mt-0.5 size-4.5 shrink-0" />
              {address}
            </p>
            {photoCredit && <PhotoCreditLine credit={photoCredit} />}
          </div>
        </div>
      </div>
    </header>
  );
}

// The photo's credit line (ticket 135): "Photo: Riyan0721 / Wikimedia
// Commons, CC BY-SA 4.0", linking to the original photo when the team saved
// its address (PhotoCreditLink).
function PhotoCreditLine({ credit }: { credit: PublicPhotoCredit }) {
  return (
    <p
      className="mt-2.5 flex items-start gap-1.5 text-xs text-white/80 motion-safe:animate-fade-up"
      style={{ animationDelay: "240ms" }}
    >
      <Camera aria-hidden="true" className="mt-px size-3.5 shrink-0" />
      <PhotoCreditLink credit={credit} className="hover:decoration-amber-300" />
    </p>
  );
}

// The name in big Fraunces letters, with the last word in italics:
// "Seda *Atria*". A one-word name stays upright. A word longer than a
// 320 px phone ("Kabanwahanan") breaks instead of running off the screen.
function PlaceTitle({ name }: { name: string }) {
  const words = name.trim().split(/\s+/);
  const last = words.length > 1 ? words.pop() : null;
  return (
    <h1 className="font-fraunces text-[2.75rem] font-medium leading-[0.95] tracking-tight wrap-break-word text-white sm:text-6xl lg:text-[5.75rem] lg:leading-[0.92] lg:tracking-[-0.03em]">
      {words.join(" ")}
      {last && (
        <>
          {" "}
          <em className="font-normal italic">{last}</em>
        </>
      )}
    </h1>
  );
}

// The glass strip of quick facts, under the name and address (it used to
// overlap the photo's foot; change 2026-11-30, see PlaceHero).
export function QuickFacts({ children }: { children: ReactNode }) {
  return (
    <div className={cn("relative", pageWidth)}>
      <div className={cn(coverColumn, "glass relative mt-6 grid grid-cols-2 overflow-hidden rounded-[22px] border border-white/25 bg-white/12 shadow-2xl md:grid-cols-4")}>
        {children}
      </div>
    </div>
  );
}

// One fact in the strip: "CATEGORY / Heritage Site".
export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 border-b border-white/15 p-4 text-white even:border-l sm:px-5 sm:py-4.5 md:border-b-0 md:border-l md:first:border-l-0">
      <p className="font-mono-label text-[11px] text-white/80">{label}</p>
      {/* hyphens-auto + wrap-break-word: one long word ("Condominium")
          breaks instead of spilling into the next fact on a 320 px phone. */}
      <div className="mt-1.5 wrap-break-word hyphens-auto text-[15px] font-semibold sm:text-[17px]">{children}</div>
    </div>
  );
}

// The old small glass tile ("TYPE / Hotel"). Kept for RatingTile and any
// page not yet moved to QuickFacts.
export function StatTile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-xl border border-white/20 bg-white/10 p-3 sm:p-4">
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-white/60">{label}</p>
      <div className="mt-1 wrap-break-word hyphens-auto text-sm font-semibold text-white sm:text-base">{children}</div>
    </div>
  );
}
