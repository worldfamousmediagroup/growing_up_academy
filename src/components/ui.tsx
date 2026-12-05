import Link from "next/link";
import { Meadow } from "@/components/gua/scenery";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "gold" | "secondary" | "ghost" | "danger" | "onDark";

const variants: Record<Variant, string> = {
  primary: "bg-royal text-white hover:bg-royal-soft shadow-card",
  gold: "bg-metallic-gold text-navy hover:brightness-105 shadow-card",
  secondary: "bg-white text-navy ring-1 ring-navy/15 hover:ring-navy/35",
  ghost: "text-navy hover:bg-navy/5",
  danger: "bg-white text-red-700 ring-1 ring-red-300 hover:bg-red-50",
  onDark: "bg-transparent text-white ring-1 ring-white/40 hover:ring-white hover:bg-white/5",
};

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2.5 font-bold transition disabled:cursor-not-allowed disabled:opacity-60";

export function Button({ variant = "primary", className = "", ...props }: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={`${base} ${variants[variant]} ${className}`} {...props} />;
}

export function ButtonLink({ variant = "primary", className = "", ...props }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={`${base} ${variants[variant]} ${className}`} {...props} />;
}

export function Container({ className = "", ...props }: ComponentProps<"div">) {
  return <div className={`mx-auto w-full max-w-6xl px-5 sm:px-8 ${className}`} {...props} />;
}

export function Card({ className = "", ...props }: ComponentProps<"div">) {
  return <div className={`rounded-(--radius-card) bg-white p-6 shadow-card ring-1 ring-navy/5 ${className}`} {...props} />;
}

export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`text-sm font-bold uppercase tracking-[0.18em] text-gold-deep ${className}`}>{children}</p>;
}

export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <header className="relative bg-midnight pb-12 text-white">
      <Meadow className="absolute inset-x-0 bottom-0 h-14 w-full" />
      <Container className="relative py-14 sm:py-20">
        {eyebrow && <p className="text-sm font-bold uppercase tracking-[0.18em] text-gold-light">{eyebrow}</p>}
        <h1 className="mt-3 max-w-3xl text-4xl sm:text-5xl">{title}</h1>
        {children && <div className="mt-5 max-w-2xl text-lg text-platinum">{children}</div>}
      </Container>
    </header>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warning" | "success" | "error"; children: ReactNode }) {
  const tones = {
    info: "bg-sky/10 text-navy ring-sky/30",
    warning: "bg-sun/15 text-ink ring-sun/40",
    success: "bg-leaf/15 text-ink ring-leaf/40",
    error: "bg-red-50 text-red-800 ring-red-200",
  };
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-xl px-4 py-3 ring-1 ${tones[tone]}`}>
      {children}
    </div>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="block font-bold text-ink">{label}</span>
      {hint && <span className="mt-0.5 block text-sm text-ink-soft">{hint}</span>}
      <span className="mt-2 block">{children}</span>
      {error && <span className="mt-1 block text-sm font-bold text-red-700">{error}</span>}
    </label>
  );
}

export const inputClass =
  "w-full min-h-11 rounded-xl border border-navy/20 bg-white px-4 py-2.5 text-ink shadow-sm focus:border-royal focus:outline-none focus:ring-2 focus:ring-royal/30";

export function StatusPill({ status }: { status: string }) {
  const tones: Record<string, string> = {
    published: "bg-leaf/15 text-green-900",
    available: "bg-leaf/15 text-green-900",
    approved: "bg-leaf/15 text-green-900",
    draft: "bg-platinum text-ink",
    proposed: "bg-sun/20 text-ink",
    in_review: "bg-sky/15 text-navy",
    scheduled: "bg-royal/10 text-royal",
    archived: "bg-navy/10 text-ink-soft",
    coming_later: "bg-royal/10 text-royal",
    hidden: "bg-navy/10 text-ink-soft",
  };
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${tones[status] ?? "bg-platinum text-ink"}`}>
      {status.replace(/_/g, " ")}
    </span>
  );
}

/** A clearly visible label for content that is not final. */
export function SampleLabel({ children = "Sample content, not final" }: { children?: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full bg-coral/15 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-[#9a3b26]">
      {children}
    </span>
  );
}
