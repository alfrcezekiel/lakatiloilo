"use client";

import { ImagePlus, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { pillButton } from "@/components/ui/button";
import { MAX_REVIEW_PHOTOS, type ReviewPhoto } from "@/lib/api";
import { fitPhoto, PHOTO_MESSAGE, PHOTO_TYPES } from "@/lib/shrink-photo";
import { useObjectUrls } from "@/lib/object-url";
export const TOO_MANY_PHOTOS = `A review can have up to ${MAX_REVIEW_PHOTOS} photos.`;

// "Add photos" in the review form (ticket 113; one photo since ticket 81):
// up to 4 photos in all, each JPG, PNG or WebP up to 2 MB, each with a
// preview and its own Remove button.
//
// Ticket 177 (team's screenshot, 2026-11-29): the photos sit in one row of
// 4 equal columns, each at most 112 px, like the photo row under a posted
// review (ReviewPhoto.tsx), so on a phone they shrink instead of wrapping.
// Below the sm width a column is too narrow for the word, so Remove shows
// only its X, 44 px tall to stay easy to tap; its name ("Remove photo 3")
// is the same everywhere.
//
//   - `current`: photos the review already has (when editing). Remove
//     calls onRemoveCurrent; the form removes them when it is saved.
//   - `files`: photos chosen now, not uploaded yet. The form uploads them
//     one by one when it is saved.
//
// The browser checks the type, size and number first, so a wrong file
// gets a message at once without being uploaded; the backend, the Storage
// bucket and the database check everything again. A photo over 2 MB is
// made smaller in the browser first (fitPhoto, team request 2026-11-22).
export function ReviewPhotoPicker({
  current,
  onRemoveCurrent,
  files,
  onFilesChange,
  disabled,
}: {
  current: ReviewPhoto[];
  onRemoveCurrent: (id: string) => void;
  files: File[];
  onFilesChange: (files: File[]) => void;
  disabled?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const [error, setError] = useState<string | null>(null);
  // True while a photo over 2 MB is being made smaller.
  const [preparing, setPreparing] = useState(false);
  const total = current.length + files.length;
  const room = MAX_REVIEW_PHOTOS - total;

  // Temporary addresses for the chosen files, so they can be shown before
  // they are uploaded; released again when the files change or the form
  // closes.
  const previews = useObjectUrls(files);

  const choose = async (chosen: FileList | null) => {
    const picked = Array.from(chosen ?? []);
    if (picked.length === 0) return;
    // Lets the same file be chosen again after Remove.
    if (input.current) input.current.value = "";
    setError(null);
    setPreparing(true);
    // One at a time, so a phone never holds several big photos at once.
    const fitting: File[] = [];
    for (const file of picked) {
      const fitted = await fitPhoto(file);
      if (fitted) fitting.push(fitted);
    }
    setPreparing(false);
    const kept = fitting.slice(0, Math.max(room, 0));
    const messages: string[] = [];
    if (fitting.length < picked.length) {
      messages.push(
        picked.length === 1
          ? PHOTO_MESSAGE
          : `${picked.length - fitting.length} of them could not be added. ${PHOTO_MESSAGE}`,
      );
    }
    if (kept.length < fitting.length) messages.push(`${TOO_MANY_PHOTOS} Remove one to add another.`);
    setError(messages.length > 0 ? messages.join(" ") : null);
    if (kept.length > 0) onFilesChange([...files, ...kept]);
  };

  const removeButton = (label: string, onClick: () => void) => (
    <button
      type="button"
      onClick={() => {
        setError(null);
        onClick();
      }}
      disabled={disabled}
      aria-label={label}
      className={cn(pillButton({ kind: "glass" }), "h-11 w-full justify-center px-2 text-sm sm:h-9")}
    >
      <X aria-hidden="true" />
      <span className="hidden sm:inline">Remove</span>
    </button>
  );

  return (
    <div className="space-y-2">
      <input
        ref={input}
        id={inputId}
        type="file"
        multiple
        accept={PHOTO_TYPES.join(",")}
        className="sr-only"
        disabled={disabled || room <= 0 || preparing}
        onChange={(e) => void choose(e.target.files)}
      />

      {total > 0 && (
        <ul aria-label="Your photos" className="grid grid-cols-[repeat(4,minmax(0,7rem))] gap-2 sm:gap-3">
          {/* Numbered across both kinds, so "Remove photo 3" is the third
              one shown. */}
          {current.map((photo, index) => {
            const number = index + 1;
            return (
              <li key={photo.id} className="min-w-0 space-y-1.5">
                <img
                  src={photo.url}
                  alt={`Your photo ${number}`}
                  className="aspect-square w-full rounded-lg border border-white/20 object-cover"
                />
                {removeButton(`Remove photo ${number}`, () => onRemoveCurrent(photo.id))}
              </li>
            );
          })}
          {files.map((file, index) => {
            const number = current.length + index + 1;
            return (
              <li key={previews[index]} className="min-w-0 space-y-1.5">
                <img
                  src={previews[index]}
                  alt={`New photo ${number}, ${file.name}`}
                  className="aspect-square w-full rounded-lg border border-amber-300/60 object-cover"
                />
                {removeButton(`Remove photo ${number}`, () =>
                  onFilesChange(files.filter((_, i) => i !== index)),
                )}
              </li>
            );
          })}
        </ul>
      )}

      {room > 0 ? (
        <div className="space-y-1">
          {/* The visible "button" that opens the file chooser: a label for the
              hidden file input, so it works with a click, a tap or the keyboard. */}
          <label
            htmlFor={inputId}
            className={cn(
              pillButton({ kind: "glass" }),
              // Never wider than the form (fix 2026-11-29): it may wrap onto
              // two lines on a narrow phone instead of sticking out.
              "h-auto min-h-9 max-w-full cursor-pointer whitespace-normal px-3.5 py-1.5 text-sm has-focus-visible:outline-2 has-focus-visible:outline-white",
              disabled && "pointer-events-none opacity-60",
            )}
          >
            <ImagePlus aria-hidden="true" />
            {total === 0 ? "Add photos" : "Add more photos"}
            <span className="font-normal text-white/70">
              ({total} of {MAX_REVIEW_PHOTOS}
              {/* On phones "optional" sits under the button instead. */}
              {total === 0 && <span className="hidden sm:inline">, optional</span>})
            </span>
          </label>
          {total === 0 && <p className="text-sm text-white/70 sm:hidden">Optional.</p>}
        </div>
      ) : (
        <p className="text-sm text-white/75">{MAX_REVIEW_PHOTOS} of {MAX_REVIEW_PHOTOS} photos. Remove one to add another.</p>
      )}

      {preparing && (
        <p role="status" className="text-sm text-white/85">
          Making your photo smaller…
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-amber-200">
          {error}
        </p>
      )}
    </div>
  );
}
