"use client";

import { Maximize2 } from "lucide-react";
import { useRef, useState } from "react";
import { PhotoCreditLink } from "@/components/PhotoCreditLink";
import { PhotoViewer } from "@/components/PhotoViewer";
import type { PublicPhotoCredit } from "@/lib/api";

// Opens a place's cover photo in the full-screen photo viewer (team request
// 2026-11-30), the same viewer as the Photos gallery and review photos: the
// photo shows at the size it was uploaded, only made smaller when it is
// bigger than the screen, with its credit line under it.
//
// It is a see-through button over the whole cover (PlaceHero); Share and All
// photos sit above it and keep working. An "enlarge" mark shows in the
// cover's top-left corner on hover or keyboard focus. The splash art is not
// the place's own photo, so PlaceHero leaves this out when there is no photo.
export function CoverPhotoZoom({
  photoUrl,
  placeName,
  credit,
}: {
  photoUrl: string;
  placeName: string;
  credit?: PublicPhotoCredit | null;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setIndex(0);
          dialog.current?.showModal();
        }}
        aria-label={`Cover photo of ${placeName}, open larger`}
        className="group absolute inset-0 cursor-zoom-in rounded-[inherit] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
      >
        <span
          aria-hidden="true"
          className="absolute top-3 left-3 flex size-9 items-center justify-center rounded-full bg-black/55 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 sm:top-5 sm:left-5"
        >
          <Maximize2 className="size-4" />
        </span>
      </button>

      <PhotoViewer
        dialogRef={dialog}
        label={`Cover photo of ${placeName}`}
        photos={[{ id: "cover", url: photoUrl, alt: `Cover photo of ${placeName}` }]}
        index={index}
        onIndexChange={setIndex}
        caption={
          credit
            ? () => (
                <p className="text-sm text-white/85">
                  <PhotoCreditLink credit={credit} />
                </p>
              )
            : undefined
        }
      />
    </>
  );
}
