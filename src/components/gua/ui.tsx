/**
 * Growing Up Academy design system components. Pages build from these and
 * never set their own colors, fonts, radii or shadows. Documented on the
 * internal preview page (/admin/design-system) and in
 * GROWING_UP_ACADEMY_DESIGN_SYSTEM.md.
 */
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Icon, type IconName } from "@/components/gua/icons";

type Tone = "sun" | "blue" | "white";
const TONE: Record<Tone, string> = { sun: "gua-btn", blue: "gua-btn gua-btn-blue", white: "gua-btn gua-btn-white" };

/** The academy button. Sunshine yellow is the page's one primary action. */
export function AcademyButton({ tone = "sun", size = "md", icon, children, className = "", ...props }: ComponentProps<typeof Link> & { tone?: Tone; size?: "sm" | "md"; icon?: IconName }) {
  return (
    <Link className={`${TONE[tone]} ${size === "sm" ? "gua-btn-sm" : ""} ${className}`} {...props}>
      {icon && <Icon name={icon} size={size === "sm" ? 22 : 28} />}
      {children}
    </Link>
  );
}

export function AcademyActionButton({ tone = "sun", size = "md", icon, children, className = "", ...props }: ComponentProps<"button"> & { tone?: Tone; size?: "sm" | "md"; icon?: IconName }) {
  return (
    <button className={`${TONE[tone]} ${size === "sm" ? "gua-btn-sm" : ""} disabled:cursor-not-allowed disabled:opacity-60 ${className}`} {...props}>
      {icon && <Icon name={icon} size={size === "sm" ? 22 : 28} />}
      {children}
    </button>
  );
}

/** White glass card with the baby blue rim. */
export function GlassCard({ as: Tag = "section", className = "", children, ...props }: { as?: "section" | "div" | "article"; className?: string; children: ReactNode } & Record<string, unknown>) {
  return (
    <Tag className={`gua-card ${className}`} {...props}>
      {children}
    </Tag>
  );
}

/** The yellow tab header on top of a card ("Continue Learning", "My Goals"). */
export function TabHeader({ icon, id, children, level = 2 }: { icon: IconName; id?: string; children: ReactNode; level?: 2 | 3 }) {
  const H = level === 2 ? "h2" : "h3";
  return (
    <div className="-mt-1 mb-3">
      <span className="gua-tab">
        <Icon name={icon} size={50} />
        <H id={id} className="text-[1.7rem] tab:text-[2.15rem]">{children}</H>
      </span>
    </div>
  );
}

/** Blue-to-yellow progress bar with the numbers in words for screen readers. */
export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max > 0 ? Math.round((Math.min(value, max) / max) * 100) : 0;
  return (
    <div className="gua-progress" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(value, max)} aria-valuetext={`${value} of ${max}`}>
      <span style={{ width: `${Math.max(pct, value > 0 ? 6 : 0)}%` }} />
    </div>
  );
}

/** The star count pill in the top corner. */
export function StarBalance({ stars }: { stars: number }) {
  return (
    <p className="flex min-h-14 items-center gap-2 rounded-full border-[3px] border-white bg-white/95 py-1 pl-2 pr-5 shadow-[0_4px_0_rgb(135_215_250/0.7),0_8px_18px_rgb(16_45_128/0.12)]" title="One star for every lesson, book and approved challenge you finish">
      <Icon name="star" size={48} />
      <span className="gua-display font-[family-name:var(--font-gua-display)] text-[1.8rem] font-bold">{stars.toLocaleString("en-US")}</span>
      <span className="sr-only">{stars === 1 ? "star" : "stars"} earned</span>
    </p>
  );
}

/** A big illustrated shortcut tile. */
export function ShortcutTile({ href, icon, label, tone = "blue" }: { href: string; icon: IconName; label: string; tone?: "blue" | "yellow" }) {
  return (
    <Link href={href} className={`gua-tile gua-tile-${tone} min-h-40 px-3 py-3 text-center tab:min-h-[9.75rem]`}>
      <Icon name={icon} size={110} className="h-20 w-20 tab:h-[6.5rem] tab:w-[6.5rem]" />
      <span className="font-[family-name:var(--font-gua-display)] text-[1.5rem] font-bold leading-tight tab:text-[1.95rem]">{label}</span>
    </Link>
  );
}

/** A checklist row: a green check (done) or an empty ring (not yet), always with words too. */
export function CheckRow({ done, children }: { done: boolean; children: ReactNode }) {
  return (
    <li className="flex min-h-14 items-center gap-4 border-b-2 border-gua-soft-blue py-2 last:border-b-0">
      {done ? (
        <Icon name="check" size={44} />
      ) : (
        <span aria-hidden="true" className="size-11 shrink-0 rounded-full border-[3px] border-[#b9d3ea] bg-white shadow-[inset_0_2px_4px_rgb(16_45_128/0.12)]" />
      )}
      <span className="text-[1.2rem] font-semibold leading-snug tab:text-[1.45rem]">
        {children}
        <span className="sr-only">{done ? " (done)" : " (working on it)"}</span>
      </span>
    </li>
  );
}

/** Page title used on every student page that is not the dashboard. */
export function PageTitle({ icon, title, children }: { icon: IconName; title: string; children?: ReactNode }) {
  return (
    <header className="mb-6 flex items-center gap-4">
      <span className="grid size-20 place-items-center rounded-[1.5rem] border-[3px] border-white bg-white/90 shadow-[var(--shadow-gua-card)]">
        <Icon name={icon} size={56} />
      </span>
      <div>
        <h1 className="text-[2.2rem] tab:text-[2.8rem]">{title}</h1>
        {children && <p className="mt-1 text-lg text-gua-academy-soft tab:text-xl">{children}</p>}
      </div>
    </header>
  );
}

/** Friendly empty state: a character line and one next step. */
export function EmptyState({ icon = "star", title, children, action }: { icon?: IconName; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="gua-card flex flex-col items-center gap-3 px-6 py-10 text-center">
      <Icon name={icon} size={72} />
      <h2 className="text-2xl">{title}</h2>
      {children && <p className="max-w-md text-lg text-gua-academy-soft">{children}</p>}
      {action}
    </div>
  );
}
