import type { Metadata } from "next";
import { connection } from "next/server";
import { Fraunces, IBM_Plex_Mono, Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { StagingBadge } from "@/components/StagingBadge";
import { env } from "@/env";

const fraunces = Fraunces({
  subsets: ["latin"],
  // Italic is loaded too, for the "Iloilo." in the hero headline.
  style: ["normal", "italic"],
  variable: "--font-fraunces",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

// The small uppercase labels on the detail pages (glass detail pages round).
const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["500"],
  variable: "--font-plex-mono",
  display: "swap",
});

// TODO: change these to your app's name and description.
export const metadata: Metadata = {
  title: "Lakat Iloilo",
  description: "Your guide to exploring Iloilo City and Iloilo Province",
  // The staging site is for testing: ask search engines not to list it or
  // follow its links (<meta name="robots" content="noindex, nofollow">).
  // src/proxy.ts sends the same as an X-Robots-Tag header, for files too.
  ...(env.isStaging && { robots: { index: false, follow: false } }),
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Build every page per visit, never ahead of time (ZAP baseline
  // 2026-11-20). The Content-Security-Policy gives each page view a new
  // one-time code (a nonce, src/proxy.ts) that Next.js stamps on the
  // page's scripts; a page built ahead of time would carry no code and
  // its scripts would be refused. Side effect: Vercel no longer serves
  // pre-built pages such as /login with "Access-Control-Allow-Origin: *".
  await connection();

  return (
    <html lang="en" className="h-full antialiased">
      <head>
        {/* Before the first paint: marks a logged-in browser, so the
            navbar's bell and profile icon never pop in after a refresh. */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts -- it must run before the navbar is drawn */}
        <script src="/signed-in.js" />
      </head>
      <body className={`${fraunces.variable} ${inter.variable} ${plexMono.variable} min-h-full flex flex-col`}>
        <Providers>{children}</Providers>
        {env.isStaging && <StagingBadge />}
      </body>
    </html>
  );
}
