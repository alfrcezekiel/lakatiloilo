"use client";

import { ChevronDown, Plus } from "lucide-react";
import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ADMIN_CATEGORIES_KEY } from "@/components/admin/admin-categories";
import { errorMessage } from "@/components/admin/admin-ui";
import { Spinner } from "@/components/ui/spinner";
import { addAdminCategory, CATEGORY_NAME, type AdminPlaceType, type PlaceCategoryWithCount } from "@/lib/api";
import { freshToken } from "@/lib/login";

// "Add a new one" on the Categories screen (moved out of
// AdminCategories.tsx, code review 2026-11-30).
export function AddCategory({ onDone }: { onDone: (message: string) => void }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [appliesTo, setAppliesTo] = useState<AdminPlaceType>("destination");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nameInput = useRef<HTMLInputElement>(null);

  const add = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < CATEGORY_NAME.min || trimmed.length > CATEGORY_NAME.max) {
      setError(`Please write a name of ${CATEGORY_NAME.min} to ${CATEGORY_NAME.max} characters.`);
      nameInput.current?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const token = await freshToken();
      if (!token) throw new Error("Please log in again, then try again.");
      const added = await addAdminCategory(token, trimmed, appliesTo);
      queryClient.setQueryData<PlaceCategoryWithCount[]>(ADMIN_CATEGORIES_KEY, (list) =>
        [...(list ?? []), added].sort((a, b) => a.name.localeCompare(b.name)),
      );
      void queryClient.invalidateQueries({ queryKey: ADMIN_CATEGORIES_KEY });
      setName("");
      onDone(`"${added.name}" was added. Give a place this ${appliesTo === "destination" ? "category" : "kind"} and it shows on the site.`);
    } catch (e) {
      setError(errorMessage(e));
      nameInput.current?.focus();
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={add} noValidate className="rounded-xl border border-white/20 p-4">
      <p className="text-sm font-semibold">Add a new one</p>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <label htmlFor="category-name" className="text-xs font-semibold uppercase tracking-widest text-white/80">
            Name
          </label>
          <input
            ref={nameInput}
            id="category-name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            maxLength={CATEGORY_NAME.max + 10}
            placeholder="For example, Beaches"
            autoComplete="off"
            aria-invalid={!!error}
            aria-describedby={error ? "category-name-error" : undefined}
            className="mt-1 min-h-11 w-full rounded-xl border border-white/45 bg-transparent px-3 text-base text-white placeholder:text-white/70 focus:border-white/90 focus:outline-none"
          />
        </div>
        <div className="sm:w-64 sm:shrink-0">
          <label htmlFor="category-for" className="text-xs font-semibold uppercase tracking-widest text-white/80">
            For
          </label>
          {/* Drawn like the Name box (team report 2026-11-10: the browser's
              own dropdown was a solid block with its arrow against the
              edge, drawn differently on each device). appearance-none
              removes the browser's look; the arrow is our own icon. The
              open list stays the device's own, with dark options. */}
          <div className="relative mt-1">
            <select
              id="category-for"
              value={appliesTo}
              onChange={(e) => setAppliesTo(e.target.value as AdminPlaceType)}
              className="block min-h-11 w-full cursor-pointer appearance-none rounded-xl border border-white/45 bg-transparent py-2 pr-10 pl-3 text-base text-white focus:border-white/90 focus:outline-none [&>option]:bg-teal-950 [&>option]:text-white"
            >
              <option value="destination">Destinations (a category)</option>
              <option value="accommodation">Accommodations (a kind)</option>
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-white/80"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-white px-5 font-semibold text-teal-900 hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-default disabled:opacity-60"
        >
          {busy ? <Spinner /> : <Plus aria-hidden="true" className="size-4" />}
          {busy ? "Adding…" : "Add"}
        </button>
      </div>
      {error && (
        <p id="category-name-error" role="alert" className="mt-2 text-sm font-medium text-amber-200">
          {error}
        </p>
      )}
    </form>
  );
}
