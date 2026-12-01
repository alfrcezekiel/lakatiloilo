import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import Link from "next/link";
import { CopyButton } from "@/components/PlaceDetailClient";
import { pillButton } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// A place page's side panel and its "Keep exploring" links (moved out of
// PlaceDetail.tsx, code review 2026-11-30).

// An action in the side panel ("Get directions", "Call the front desk"):
// a real link styled as a pill (tel: opens the dialer, mailto: the email app).
export type PanelAction = { label: string; href: string; icon: ReactNode; external?: boolean };

function ActionLink({ action, kind }: { action: PanelAction; kind: "main" | "glass" }) {
  return (
    <a
      href={action.href}
      {...(action.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={cn(pillButton({ kind }), "h-12 w-full")}
    >
      {action.icon}
      {action.label}
      {action.external && <span className="sr-only"> (opens in a new tab)</span>}
    </a>
  );
}

// The glass side panel: a small label (with a green "Live" dot: the page
// refreshes itself when the place changes, ticket 91), a serif title, the
// actions, then the facts. It keeps its blur, so whatever scrolls behind it
// never shows sharply behind the white text (.claude/rules/frontend.md).
export function SidePanel({
  eyebrow,
  title,
  primary,
  secondary,
  children,
}: {
  eyebrow: string;
  title: string;
  primary?: PanelAction;
  secondary?: PanelAction;
  children: ReactNode;
}) {
  const hasActions = Boolean(primary || secondary);
  return (
    <div className="glass-strong rounded-[28px] border border-white/30 bg-white/14 p-6 text-white shadow-2xl sm:p-6.5">
      <div className="flex items-center justify-between gap-3">
        <p className="font-mono-label text-[11px] text-white/80">{eyebrow}</p>
        <span className="inline-flex items-center gap-1.5 text-xs text-white/85">
          <span aria-hidden="true" className="size-2 rounded-full bg-green-400 shadow-[0_0_0_4px_rgb(74_222_128/0.2)]" />
          Live
        </span>
      </div>
      <p className="mt-1.5 font-fraunces text-[1.75rem] font-medium leading-tight">{title}</p>
      {hasActions && (
        <div className="mt-5 flex flex-col gap-2.5">
          {primary && <ActionLink action={primary} kind="main" />}
          {secondary && <ActionLink action={secondary} kind="glass" />}
        </div>
      )}
      <dl className={cn("space-y-4", hasActions ? "mt-6 border-t border-white/20 pt-5" : "mt-5")}>{children}</dl>
    </div>
  );
}

// "Address / M.H. del Pilar Street" inside the side panel; with `copy`, a
// Copy button sits beside it (coordinates).
export function PanelFact({
  label,
  copy,
  mono = false,
  children,
}: {
  label: string;
  copy?: string;
  mono?: boolean;
  children: ReactNode;
}) {
  return (
    // A <dl> group may hold only <dt> and <dd> directly (WCAG 1.3.1, found by
    // axe 2026-11-23), so a grid places them instead of a wrapper <div>.
    <div className={cn("grid", copy ? "grid-cols-[minmax(0,1fr)_auto] gap-x-3" : "grid-cols-1")}>
      <dt className="col-start-1 text-xs text-white/80">{label}</dt>
      <dd
        className={cn(
          "col-start-1 mt-0.5 wrap-break-word text-[15px] font-medium text-white",
          mono && "[font-family:var(--font-plex-mono)] text-sm",
        )}
      >
        {children}
      </dd>
      {copy && (
        <dd className="col-start-2 row-span-2 row-start-1 self-end">
          <CopyButton value={copy} label={`Copy ${label.toLowerCase()}`} />
        </dd>
      )}
    </div>
  );
}

// "Keep exploring": links under the side panel, to more places like this
// one and to the other kind of place.
export function KeepExploring({
  links,
}: {
  links: { label: string; hint: string; href: string }[];
}) {
  return (
    <div
      className={cn(
        "glass rounded-3xl border border-white/20 p-5.5",
        "bg-teal-950/35",
      )}
    >
      <p className="font-mono-label mb-3 text-[11px] text-white/80">Keep exploring</p>
      <ul className="space-y-2">
        {links.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              className="flex items-center justify-between gap-3 rounded-2xl border border-white/20 bg-white/5 px-4 py-3.5 text-white transition duration-200 hover:border-white/45 motion-safe:hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold">{l.label}</span>
                <span className="text-[13px] text-white/80">{l.hint}</span>
              </span>
              <ChevronRight aria-hidden="true" className="size-4.5 shrink-0" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
