"use client";

import { useRef, useState } from "react";
import { reviewPhotoThumb } from "@/lib/photo-url";
import { PhotoViewer } from "@/components/PhotoViewer";

// A review's photos (review extras round, ticket 81; up to four since
// ticket 113; the gallery since ticket 114).
//
// Under the review they sit in one row of equal squares (ticket 176, the
// team's screenshot of 2026-11-29, matching the review form's photo row):
// each photo fills its square, with the edges trimmed and the centre kept,
// whether it is portrait or landscape. Each square is 112 px (7rem) at
// most; on a narrow phone the four share the row equally and shrink, so
// they never wrap onto a second line. The viewer below still shows the
// whole, untrimmed photo.
//
// The viewer (team request 2026-11-28): clicking a photo opens it in the
// same full-screen viewer as a place's Photos gallery (PhotoViewer.tsx:
// arrows at the middle of the screen's left and right edges, "2 of 4" at
// the bottom), without a credit line, because review photos are the
// traveler's own. One photo shows no arrows and no count.
//
// Used under reviews on place pages, on traveler profiles and on the
// team's Reports screen. Everyone can see review photos.
export function ReviewPhotos({
  photos,
  reviewerName,
}: {
  photos: { id: string; url: string }[] | undefined;
  reviewerName: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(0);

  if (!photos || photos.length === 0) return null;
  const count = photos.length;
  const altOf = (index: number) =>
    count > 1
      ? `Photo ${index + 1} of ${count} from ${reviewerName}'s review`
      : `Photo from ${reviewerName}'s review`;

  return (
    <>
      <ul
        aria-label={`Photos from ${reviewerName}'s review`}
        className="grid grid-cols-[repeat(4,minmax(0,7rem))] gap-2 sm:gap-3"
      >
        {photos.map((photo, index) => (
          <li key={photo.id}>
            <button
              type="button"
              onClick={() => {
                setOpen(index);
                dialog.current?.showModal();
              }}
              className="block aspect-square w-full cursor-zoom-in overflow-hidden rounded-lg border border-white/20 transition-colors hover:border-white/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              aria-label={`${altOf(index)}, open larger`}
            >
              <img
                src={reviewPhotoThumb(photo.url)}
                alt=""
                loading="lazy"
                className="size-full object-cover"
              />
            </button>
          </li>
        ))}
      </ul>

      <PhotoViewer
        dialogRef={dialog}
        label={`Photos from ${reviewerName}'s review`}
        photos={photos.map((photo, index) => ({ id: photo.id, url: photo.url, alt: altOf(index) }))}
        index={open}
        onIndexChange={setOpen}
      />
    </>
  );
}
