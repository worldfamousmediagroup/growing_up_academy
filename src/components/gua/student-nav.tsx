"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/gua/icons";

type Item = { href: string; label: string; short: string; icon: IconName; match: (p: string) => boolean };

/**
 * The student area's navigation, in one place. Desktop: the sidebar from the
 * approved dashboard. Tablet: an icon bar along the top. Phone: a bottom bar
 * with the four most-used places. The Calm Corner is always one tap away.
 */
export const STUDENT_NAV: Item[] = [
  { href: "/student", label: "Home", short: "Home", icon: "home", match: (p) => p === "/student" },
  { href: "/student/learning", label: "My Learning", short: "Learn", icon: "learning", match: (p) => p.startsWith("/student/learning") || p.startsWith("/student/place") || p.startsWith("/student/lesson") || p.startsWith("/student/book") },
  { href: "/student/goals", label: "My Goals", short: "Goals", icon: "star", match: (p) => p.startsWith("/student/goals") || p.startsWith("/student/achievements") },
  { href: "/student/trophies", label: "My Achievements", short: "Achievements", icon: "trophy", match: (p) => p.startsWith("/student/trophies") || p.startsWith("/student/graduation") },
  { href: "/student/family", label: "My Family", short: "My Family", icon: "family", match: (p) => p.startsWith("/student/family") || p.startsWith("/student/grown-up") },
  { href: "/student/settings", label: "Settings", short: "Settings", icon: "settings", match: (p) => p.startsWith("/student/settings") },
];

/** Phone bottom bar: the brief's four (Home, Learn, Achievements, My Family). */
const PHONE = ["/student", "/student/learning", "/student/trophies", "/student/family"];

export function SidebarNav({ familyDot = false, currentPath }: { familyDot?: boolean; currentPath?: string }) {
  const routePath = usePathname();
  const path = currentPath ?? routePath;
  return (
    <nav aria-label="Student" className="gua-card p-3">
      <ul className="space-y-2.5 py-1">
        {STUDENT_NAV.map((item) => (
          <li key={item.href}>
            <Link href={item.href} className="gua-nav-item desk:min-h-[3.9rem]" aria-current={item.match(path) ? "page" : undefined}>
              <Icon name={item.icon} size={42} />
              <span className="flex-1">{item.label}</span>
              {familyDot && item.href === "/student/family" && (
                <span className="grid size-6 place-items-center rounded-full bg-[#e5293f] text-xs font-extrabold text-white" aria-label="Something is waiting">!</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function CalmCornerButton({ className = "" }: { className?: string }) {
  const path = usePathname();
  const from = encodeURIComponent(path);
  return (
    <Link href={`/student/calm?from=${from}`} className={`gua-calm-btn ${className}`} aria-current={path.startsWith("/student/calm") ? "page" : undefined}>
      <Icon name="lotus" size={36} />
      The Calm Corner
    </Link>
  );
}

/** Tablet: a row of icon buttons under the logo. */
export function TabletNav({ currentPath }: { currentPath?: string }) {
  const routePath = usePathname();
  const path = currentPath ?? routePath;
  return (
    <nav aria-label="Student" className="hidden tab:block desk:hidden">
      <ul className="flex flex-wrap justify-center gap-2">
        {STUDENT_NAV.map((item) => (
          <li key={item.href}>
            <Link href={item.href} aria-current={item.match(path) ? "page" : undefined} className="gua-nav-item min-h-12 gap-2 bg-white/85 px-4 py-1 text-lg shadow-[0_3px_0_rgb(135_215_250/0.7)]">
              <Icon name={item.icon} size={30} />
              {item.short}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Phone: a fixed bottom bar with large targets. */
export function PhoneNav({ currentPath }: { currentPath?: string }) {
  const routePath = usePathname();
  const path = currentPath ?? routePath;
  return (
    <nav aria-label="Student" className="fixed inset-x-0 bottom-0 z-40 border-t-[3px] border-gua-baby/70 bg-white/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 shadow-[0_-6px_20px_rgb(16_45_128/0.12)] tab:hidden">
      <ul className="grid grid-cols-4 gap-1">
        {STUDENT_NAV.filter((i) => PHONE.includes(i.href)).map((item) => {
          const active = item.match(path);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-2xl text-sm font-extrabold ${active ? "bg-gua-sun text-gua-academy" : "text-gua-academy"}`}
              >
                <Icon name={item.icon} size={30} />
                {item.short}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
