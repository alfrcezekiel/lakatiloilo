import type { PublicPhotoCredit } from "@/lib/api";
import { cn } from "@/lib/utils";

// A photo's credit, for example "Photo: Riyan0721 / Wikimedia Commons, CC
// BY-SA 4.0": a link to the original photo when the team saved its address,
// plain text otherwise. A pasted address may break anywhere (wrap-anywhere).
// Used under a place's name, in the cover's viewer and in the Photos
// gallery's (one copy since the code review of 2026-11-30).
export function PhotoCreditLink({
  credit,
  className,
}: {
  credit: Pick<PublicPhotoCredit, "credit_line" | "source_url">;
  className?: string;
}) {
  if (!credit.source_url) return <span className="min-w-0 wrap-anywhere">{credit.credit_line}</span>;
  return (
    <a
      href={credit.source_url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "min-w-0 wrap-anywhere underline decoration-white/40 underline-offset-2 hover:text-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
        className,
      )}
    >
      {credit.credit_line}
      <span className="sr-only"> (opens the original photo in a new tab)</span>
    </a>
  );
}
