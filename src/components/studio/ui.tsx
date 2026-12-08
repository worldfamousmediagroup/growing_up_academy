import type { ReactNode } from "react";

/**
 * Animation Studio workspace pieces: a dark, professional surface for judging
 * video, with Growing Up Academy baby blue, sunshine yellow and white accents
 * (master prompt section 34). Deliberately not the children's look.
 */

export const studioInput =
  "min-h-10 w-full rounded-lg border border-white/15 bg-[#0e1626] px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-gua-baby focus:outline-none focus:ring-2 focus:ring-gua-baby/40";
export const studioButton =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-gua-baby px-4 py-2 text-sm font-bold text-[#0b1730] hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gua-sun disabled:cursor-not-allowed disabled:opacity-50";
export const studioButtonQuiet =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/20 px-4 py-2 text-sm font-bold text-white hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50";
export const studioLabel = "block text-xs font-bold uppercase tracking-wide text-white/70";

export function StudioTitle({ title, eyebrow, children }: { title: string; eyebrow?: string; children?: ReactNode }) {
  return (
    <div className="mb-6">
      {eyebrow && <p className="text-xs font-bold uppercase tracking-[0.2em] text-gua-sun">{eyebrow}</p>}
      <h1 className="text-3xl text-white">{title}</h1>
      {children && <p className="mt-1 max-w-3xl text-white/75">{children}</p>}
    </div>
  );
}

export function Panel({ title, children, className = "", actions }: { title?: string; children: ReactNode; className?: string; actions?: ReactNode }) {
  return (
    <section className={`rounded-xl border border-white/10 bg-[#131d31] p-5 ${className}`}>
      {(title || actions) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="text-lg font-bold text-white">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#131d31] p-4">
      <p className="text-sm text-white/70">{label}</p>
      <p className="mt-1 text-3xl font-bold text-gua-sun">{value}</p>
      {hint && <p className="mt-1 text-xs text-white/60">{hint}</p>}
    </div>
  );
}

const tones: Record<string, string> = {
  good: "bg-emerald-400/15 text-emerald-200 ring-emerald-300/40",
  warn: "bg-gua-sun/15 text-gua-sun ring-gua-sun/40",
  info: "bg-gua-baby/15 text-gua-baby ring-gua-baby/40",
  muted: "bg-white/5 text-white/70 ring-white/15",
  bad: "bg-red-400/15 text-red-200 ring-red-300/40",
};

export function Pill({ tone = "muted", children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ${tones[tone]}`}>{children}</span>;
}

export function StudioNotice({ tone = "info", children }: { tone?: "info" | "warn" | "good" | "bad"; children: ReactNode }) {
  return (
    <div role={tone === "bad" ? "alert" : "status"} className={`rounded-lg px-4 py-3 text-sm ring-1 ${tones[tone]}`}>
      {children}
    </div>
  );
}

/** Saved / error messages passed back from actions in the URL. */
export function ActionMessage({ saved, error }: { saved?: string; error?: string }) {
  if (error) return <div className="mb-4"><StudioNotice tone="bad">{error}</StudioNotice></div>;
  if (saved) return <div className="mb-4"><StudioNotice tone="good">{saved}</StudioNotice></div>;
  return null;
}

export function StudioTable({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-white/10">
      <table className="w-full text-left text-sm text-white/90">
        <thead className="bg-white/5 text-xs uppercase tracking-wide text-white/70">
          <tr>{head.map((h) => <th key={h} scope="col" className="px-4 py-3">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-white/10">{children}</tbody>
      </table>
    </div>
  );
}
