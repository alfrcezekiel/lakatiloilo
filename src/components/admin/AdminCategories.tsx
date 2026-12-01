"use client";

import { Check } from "lucide-react";
import { useId, useRef, useState } from "react";
import { AddCategory } from "@/components/admin/AddCategory";
import { CategoryRow } from "@/components/admin/AdminCategoryRow";
import { useAdminCategories } from "@/components/admin/admin-categories";
import { adminGlass } from "@/components/admin/AdminFrame";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminLoadError } from "@/components/admin/admin-ui";
import { Skeleton } from "@/components/ui/skeleton";
import { type PlaceCategoryWithCount } from "@/lib/api";
import { cn } from "@/lib/utils";

// The "Categories and kinds" screen (/admin/categories, full admin
// management round, ticket 116; its own page in the sidebar since the
// team's request of 2026-11-11, it was at the bottom of Places): the destination categories and the
// accommodation kinds, each with how many places use it. The team adds a
// new one by name and deletes one that no place uses. The database checks
// everything again (supabase/sql/047): only admins, a name used once, and
// never deleting one in use.

function CategoryList({
  heading,
  categories,
  onDone,
}: {
  heading: string;
  categories: PlaceCategoryWithCount[];
  onDone: (message: string) => void;
}) {
  const headingId = useId();
  return (
    <div className="min-w-0">
      {/* Level 2: right under the page title since Categories has its own
          page (evaluation 2026-11-12, WCAG 1.3.1). */}
      <h2 id={headingId} className="text-sm font-semibold text-white/90">
        {heading} ({categories.length})
      </h2>
      <ul aria-labelledby={headingId} className="mt-2 space-y-2">
        {categories.map((category) => (
          <CategoryRow key={category.id} category={category} onDone={onDone} />
        ))}
      </ul>
    </div>
  );
}

export function AdminCategories() {
  const categories = useAdminCategories();
  // What the last Add or Delete did; the focus moves to it, so keyboard
  // and screen reader users are told.
  const [done, setDone] = useState<string | null>(null);
  const doneLine = useRef<HTMLParagraphElement>(null);
  const announce = (message: string) => {
    setDone(message);
    requestAnimationFrame(() => doneLine.current?.focus());
  };

  return (
    <section aria-label="Categories and kinds" className={cn(adminGlass, "space-y-4 p-4 sm:p-5")}>
      <p className="text-sm text-white/80">
        Destinations have a category; accommodations have a kind. One that places use cannot be deleted.
      </p>

      {categories.isPending ? (
        <div className="space-y-2">
          <p role="status" className="sr-only">
            Loading categories
          </p>
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      ) : categories.isError ? (
        <AdminLoadError
          what="the categories"
          error={categories.error}
          onRetry={() => void categories.refetch()}
        />
      ) : (
        <>
          {done && (
            <p
              ref={doneLine}
              tabIndex={-1}
              role="status"
              className="flex items-start gap-2 rounded-xl border border-emerald-300/50 px-4 py-3 text-emerald-100 focus-visible:outline-2 focus-visible:outline-white"
            >
              <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              {done}
            </p>
          )}
          <div className="grid gap-5 lg:grid-cols-2">
            <CategoryList
              heading="Destination categories"
              categories={categories.data.filter((c) => c.applies_to === "destination")}
              onDone={announce}
            />
            <CategoryList
              heading="Accommodation kinds"
              categories={categories.data.filter((c) => c.applies_to === "accommodation")}
              onDone={announce}
            />
          </div>
          <AddCategory onDone={announce} />
        </>
      )}
    </section>
  );
}

function CategoriesSkeleton() {
  return (
    <div>
      <p role="status" className="sr-only">
        Loading categories
      </p>
      {/* The same shape as the panel while its list loads. */}
      <div className={cn(adminGlass, "space-y-4 p-4 sm:p-5")}>
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    </div>
  );
}

// The page itself (/admin/categories).
export function AdminCategoriesPage() {
  useAdminCategories();
  return (
    <AdminShell title="Categories and kinds" skeleton={<CategoriesSkeleton />}>
      <AdminCategories />
    </AdminShell>
  );
}
