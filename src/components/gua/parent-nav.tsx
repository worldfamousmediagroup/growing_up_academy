"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/gua/icons";

/**
 * Parent navigation: the same pill style as the student sidebar, smaller and
 * calmer. The current page is sunshine yellow. Labels follow the redesign
 * brief (Overview, Achievements, Schedule...) while keeping the existing pages.
 */
export const PARENT_NAV: { href: string; label: string; icon: IconName; match: (p: string) => boolean }[] = [
  { href: "/parent", label: "Overview", icon: "home", match: (p) => p === "/parent" || p.startsWith("/parent/children") || p.startsWith("/parent/journey") },
  { href: "/parent/achievements", label: "Achievements", icon: "trophy", match: (p) => p.startsWith("/parent/achievements") || p.startsWith("/parent/certificates") || p.startsWith("/parent/checklists") },
  { href: "/parent/calendar", label: "Schedule", icon: "check", match: (p) => p.startsWith("/parent/calendar") },
  { href: "/parent/resources", label: "Resources", icon: "books", match: (p) => p.startsWith("/parent/resources") },
  { href: "/parent/family-access", label: "Family access", icon: "family", match: (p) => p.startsWith("/parent/family-access") || p.startsWith("/parent/helping") },
  { href: "/parent/billing", label: "Membership", icon: "star", match: (p) => p.startsWith("/parent/billing") },
  { href: "/parent/settings", label: "Settings", icon: "settings", match: (p) => p.startsWith("/parent/settings") || p.startsWith("/parent/consent") },
];

/** The nav with the current page marked. Wrap in Suspense: it reads the URL. */
export function ParentNav() {
  return <ParentNavList path={usePathname()} />;
}

/** The same nav with nothing marked: the Suspense fallback while the URL is read. */
export function ParentNavList({ path = "" }: { path?: string }) {
  return (
    <nav aria-label="Parent" className="gua-parent-nav w-full">
      {/* Wraps onto a second line on small screens instead of sliding sideways. */}
      <ul className="flex flex-wrap gap-1.5 pb-2">
        {PARENT_NAV.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={item.match(path) ? "page" : undefined}
              className="gua-nav-item"
            >
              <Icon name={item.icon} size={24} />
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
