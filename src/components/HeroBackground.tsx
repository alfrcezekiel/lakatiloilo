import { cn } from "@/lib/utils";

// The aerial photo of Iloilo City and Province behind the home hero, the
// log-in pages (/login, Forgot password, Set new password), the team's
// sign-in (/admin/login) and the admin dashboard (team request,
// 2026-11-29; it replaces the misty mountain photo from Unsplash).
//
// Phones held upright get a PORTRAIT copy: the middle of the same photo, as
// sharp there as the wide one (both are 1080 px tall) and a fraction of its
// size (code review 2026-11-30: phones downloaded all of the 233 KB wide
// copy and showed only its middle).
//
// The photo: "Iloilo River, Taytay Forbes, Bonifacio Drive SB, Iloilo
// Provincial Capitol drone" by Patrickroque01, CC BY-SA 4.0, from Wikimedia
// Commons (team choice 2026-11-30; the photo the team first supplied was a
// Shutterstock image we have no licence for). We cut its centre to 16:9
// (1920 x 1080; the original is 4000 x 3000) and resized it, which the
// licence lets us do with credit; the credit is on the Credits page.
//
// public/iloilo-river-aerial.jpg is that 1920 x 1080 crop. It is centred
// (object-center) and cropped to fill its box (object-cover). The browser
// picks the smallest WebP copy that is sharp enough (960, 1280 or 1920 px
// wide, made with sharp); the JPEG itself is the fallback.
// "sizes": on a screen taller than 16:9 (a phone, a tablet held upright)
// the photo is as tall as the screen, so it is shown about 1.78 times the
// screen's height wide (178vh), not just the screen's width.
//
// Credits: docs/PHOTO-CREDITS.md.
const BACKGROUND_SRCSET = [960, 1280, 1920]
  .map((width) => `/iloilo-river-aerial-${width}.webp ${width}w`)
  .join(", ");

export function HeroBackground({ className }: { className?: string }) {
  return (
    // "contents": the <picture> wrapper adds no box of its own.
    <picture className="contents">
      <source
        media="(max-width: 639px) and (orientation: portrait)"
        srcSet="/iloilo-river-aerial-portrait.webp"
        width={608}
        height={1080}
      />
      <img
        src="/iloilo-river-aerial.jpg"
        srcSet={BACKGROUND_SRCSET}
        sizes="(max-aspect-ratio: 16/9) 178vh, 100vw"
        width={1920}
        height={1080}
        // Decoration behind the page's own heading: screen readers skip it.
        alt=""
        fetchPriority="high"
        className={cn("h-full w-full object-cover object-center", className)}
      />
    </picture>
  );
}
