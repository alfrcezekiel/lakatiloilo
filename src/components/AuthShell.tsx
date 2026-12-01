import Link from "next/link";
import { Logo } from "@/components/Logo";
import { HeroBackground } from "@/components/HeroBackground";

// The look of option 1a from the "Lakat Auth" design, shared by the log-in,
// Forgot password and Set new password pages, in two pieces:
//   AuthFrame - the page: aerial Iloilo background, logo at the top, footer
//   AuthCard  - the frosted glass card in the middle, with its title
// AuthShell puts the two together for pages whose title never changes.

export function AuthFrame({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative flex min-h-svh flex-col text-white">
      {/* Pinned to the screen, not to the page (fix 2026-11-30, team report:
          a dark strip under the photo on iPhone 15 to 15 Pro Max). There,
          the page's 100vh was about 50 px less than what is visible, so a
          background as tall as the page stopped short and the page's dark
          colour showed. min-h-lvh: the screen's height with the browser's
          bars hidden, so it also reaches behind Safari's bottom bar. The
          colours sit here too, under the see-through photo. */}
      <div
        aria-hidden="true"
        className="fixed inset-0 min-h-lvh bg-linear-to-br from-teal-800 via-emerald-700 to-green-600"
      >
        <HeroBackground className="absolute inset-0 opacity-40" />
        <div className="absolute inset-0 bg-linear-to-br from-teal-900/60 via-emerald-800/60 to-green-700/60" />
      </div>

      <div className="relative z-10 flex flex-1 flex-col">
        {/* Top bar: the logo, which also links home. Its 82 px (py-6)
            balances the footer below, so the card sits in the middle of
            what the traveler sees (team request 2026-11-30). */}
        <header className="flex items-center justify-between px-4 py-6 sm:px-8">
          <Link href="/" className="hover:opacity-80 transition-opacity">
            <Logo width={163} height={34} />
          </Link>
        </header>

        <div className="flex flex-1 items-center justify-center px-4 sm:py-6">{children}</div>

        {/* pb-24 on phones: Safari's floating bar covers about the last 75 px
            of the screen (fix 2026-11-30, team request). min-h-svh above is
            the screen's height with the browser's bars showing. From 640 px
            up the footer is as tall as the header (82 px). */}
        <footer className="px-4 pt-4 pb-24 text-center text-xs text-white/70 sm:flex sm:min-h-20.5 sm:items-end sm:px-8 sm:pt-0 sm:pb-6 sm:text-left">
          © {new Date().getFullYear()} Lakat Iloilo. All rights reserved.
        </footer>
      </div>
    </main>
  );
}

export function AuthCard({
  title,
  children,
}: {
  title: React.ReactNode;
  children: React.ReactNode;
}) {
  // Dark glass (teal-950/40), not light glass: on the mountain photo the
  // old bg-white/15 made small white text too faint to read (evaluation B6,
  // 2026-11-05; WCAG 1.4.3 asks for 4.5:1).
  return (
    <div className="w-full max-w-md rounded-3xl border border-white/25 bg-teal-950/40 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-white/80">
        Iloilo City · Iloilo Province
      </p>
      {/* A little smaller under 430 px, so "Welcome back, lakat." stays on one
          line and leaves room for the copyright line. */}
      <h1 className="font-fraunces mt-2 mb-6 text-3xl leading-tight min-[430px]:text-4xl font-medium tracking-tight">
        {title}
      </h1>
      {children}
    </div>
  );
}

export function AuthShell({
  title,
  children,
}: {
  title: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <AuthFrame>
      <AuthCard title={title}>{children}</AuthCard>
    </AuthFrame>
  );
}

// The white, rounded main button of the log-in, Forgot password and Set
// new password pages and their pop-ups. Works on <button>, <Button> and
// <Link>; each place adds its own spacing (for example "mt-3").
export const authButtonClass =
  "flex h-12 w-full items-center justify-center rounded-full bg-white text-base font-semibold text-teal-900 shadow-lg hover:bg-white/90 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
