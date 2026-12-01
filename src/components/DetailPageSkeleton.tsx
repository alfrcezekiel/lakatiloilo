import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { tones } from "@/components/place-tones";
import { BackLink, PlaceBody } from "@/components/PlaceDetail";
import { coverColumn, pageWidth } from "@/components/place-width";

const glass = "rounded-[22px] border border-white/20 bg-white/10";

// What a destination or accommodation page looks like while it waits for
// the backend: the same Back link, rounded photo, quick-facts strip, tabs
// and side panel as the real page (src/components/PlaceDetail.tsx, glass
// detail pages round), with grey blocks where the text will go.
export function DetailPageSkeleton({
  kind,
}: {
  kind: "destination" | "accommodation";
}) {
  return (
    <main className={cn("min-h-screen", tones[kind].page)}>
      {/* The only thing screen readers hear while the page loads. */}
      <p role="status" className="sr-only">
        Loading places
      </p>

      {/* The top of the page, with the real Back link at the top-left so
          travelers can leave before the page finishes. */}
      <div className={cn("sticky top-0 z-50 flex items-center gap-3 pt-4", pageWidth)}>
        <BackLink className={cn("border-white/25 hover:bg-black/45", tones[kind].bar)} />
        <Skeleton className="hidden h-11 w-72 rounded-full lg:block" />
      </div>

      {/* The cover (463 px tall, at most 1250 px wide), then chips, title
          and address under it, as on the page (change 2026-11-30). */}
      <div className={cn("mt-5", pageWidth)}>
        <div className={coverColumn}>
          <div className="relative h-[463px] overflow-hidden rounded-2xl border border-white/20 sm:rounded-[32px]">
            <Skeleton className="absolute inset-0 h-full w-full rounded-none" />
          </div>
          <div className="px-1 pt-6 sm:px-2">
            <div className="mb-4 flex gap-2">
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton className="h-6 w-24 rounded-full" />
            </div>
            <Skeleton className="h-14 w-3/4 max-w-xl sm:h-20" />
            <Skeleton className="mt-4 h-5 w-1/2 max-w-xs" />
          </div>
        </div>
      </div>

      {/* Quick facts strip */}
      <div className={pageWidth}>
        <div className={cn(coverColumn, "relative mt-6 grid grid-cols-2 md:grid-cols-4", glass)}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="p-4 sm:px-5">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="mt-2 h-5 w-3/4" />
            </div>
          ))}
        </div>
      </div>

      <div className={cn("mt-8", pageWidth)}>
        <Skeleton className="h-13 w-full max-w-md rounded-full" />
      </div>

      <PlaceBody
        animate={false}
        main={
          <section className="space-y-3">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mb-4 h-10 w-40" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </section>
        }
        aside={
          <div className="space-y-3 rounded-[28px] border border-white/30 bg-white/14 p-6">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-7 w-4/5" />
            <Skeleton className="mt-4 h-12 w-full rounded-full" />
            <Skeleton className="h-12 w-full rounded-full" />
          </div>
        }
        reviews={
          <section className="space-y-3">
            <Skeleton className="mb-4 h-10 w-36" />
            <Skeleton className="h-32 w-full rounded-3xl" />
          </section>
        }
      />
    </main>
  );
}
