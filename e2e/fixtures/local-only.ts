// The local Playwright tests run against this computer only, never staging
// or production (team rule 2026-11-30). A localhost address is not enough:
// `npm run dev:staging` also serves on localhost:3000, but uses staging's
// backend and Supabase. The website names the Supabase project it uses in
// its Content-Security-Policy, so that is what is checked.
//
// Not seen from here: which database a backend on localhost:5000 uses. That
// is backend/.env.local, which points at the local stack.
export async function requireLocalStack(baseUrl: string) {
  const answer = await fetch(`${baseUrl.replace(/\/+$/, "")}/login`).catch(() => null);
  if (!answer) throw new Error(`No website at ${baseUrl}. Start it first (npm run dev).`);
  const policy = answer.headers.get("content-security-policy") ?? "";
  if (/\.supabase\.(co|in)\b/.test(policy) || !/http:\/\/(127\.0\.0\.1|localhost):\d+/.test(policy)) {
    throw new Error(
      `The website at ${baseUrl} does not use the local Supabase stack. Stop \`npm run dev:staging\` and use \`npm run dev\`: these tests never run on staging or production.`,
    );
  }
}
