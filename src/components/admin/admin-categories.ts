"use client";

import { useQuery } from "@tanstack/react-query";
import { adminQuerySettings } from "@/components/admin/admin-ui";
import { getAdminCategories } from "@/lib/api";
import { freshToken } from "@/lib/login";

// Shared by the Categories screen's pieces (split in the code review of
// 2026-11-30): the list from the backend and the small buttons' look.

export const ADMIN_CATEGORIES_KEY = ["admin", "categories"] as const;

export function useAdminCategories() {
  return useQuery({
    queryKey: ADMIN_CATEGORIES_KEY,
    queryFn: async () => {
      const token = await freshToken();
      if (!token) throw new Error("Please log in again, then try again.");
      return getAdminCategories(token);
    },
    ...adminQuerySettings(),
  });
}

export const smallButton =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-default disabled:opacity-60";
