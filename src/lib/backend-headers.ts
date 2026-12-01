import { env } from "@/env";

// The pass that lets the website's SERVER reach a backend protected by
// Vercel's login screen (staging only). A visitor's browser is logged in to
// nothing, and the website's server isn't either, so without this pass every
// call from the staging website to the staging backend is stopped.
//
// BACKEND_PROTECTION_BYPASS is a secret. It has no NEXT_PUBLIC_ prefix, so
// Next.js never copies it into the JavaScript a visitor downloads, and this
// function also returns nothing when it runs in a browser. It is set only for
// the staging branch on Vercel. Production and localhost do not have it.
//
// Wherever it is sent, a redirect to another site must not carry it along
// (2026-12-01): api.ts names it in axios's sensitiveHeaders, and proxy.ts and
// the /api proxy do not follow redirects.
export const BACKEND_PASS_HEADER = "x-vercel-protection-bypass";

export const backendPassHeaders = (): Record<string, string> => {
  if (typeof window !== "undefined") return {};
  const secret = env.BACKEND_PROTECTION_BYPASS;
  return secret ? { [BACKEND_PASS_HEADER]: secret } : {};
};
