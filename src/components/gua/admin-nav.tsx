"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/gua/icons";
import { STUDIO_PAUSED } from "@/lib/studio/constants";

/** Staff navigation: the design-system pills in a compact sidebar. The current page is sunshine yellow. */
const ALL_ADMIN_NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/admin", label: "Overview", icon: "home" },
  { href: "/admin/programs", label: "Curriculum", icon: "learning" },
  { href: "/admin/onboarding", label: "Onboarding builder", icon: "target" },
  { href: "/admin/campus", label: "Campus", icon: "mountain" },
  { href: "/admin/characters", label: "Characters", icon: "family" },
  { href: "/admin/media", label: "Media queue", icon: "play" },
  { href: "/admin/studio", label: "Animation Studio", icon: "controller" },
  { href: "/admin/brand", label: "Brand assets", icon: "star" },
  { href: "/admin/design-system", label: "Design system", icon: "storybook" },
  { href: "/admin/qr", label: "QR codes", icon: "check" },
  { href: "/admin/plans", label: "Plans", icon: "trophy" },
  { href: "/admin/flags", label: "Feature flags", icon: "settings" },
  { href: "/admin/support", label: "Support", icon: "wave" },
  { href: "/admin/audit", label: "Audit log", icon: "books" },
];

/** The Animation Studio link is left out while the Studio is paused. */
export const ADMIN_NAV = ALL_ADMIN_NAV.filter((item) => !(STUDIO_PAUSED && item.href === "/admin/studio"));

const isCurrent = (href: string, path: string) =>
  href === "/admin" ? path === "/admin" : path === href || path.startsWith(`${href}/`) || (href === "/admin/programs" && path.startsWith("/admin/lessons"));

/** The nav with the current page marked. Wrap in Suspense: it reads the URL. */
export function AdminNav() {
  return <AdminNavList path={usePathname()} />;
}

/** The same nav with nothing marked: the Suspense fallback while the URL is read. */
export function AdminNavList({ path = "" }: { path?: string }) {
  return (
    <nav aria-label="Admin" className="gua-admin-nav mt-4 overflow-x-auto">
      <ul className="flex gap-1 pb-1 lg:flex-col">
        {ADMIN_NAV.map((item) => (
          <li key={item.href}>
            <Link href={item.href} aria-current={isCurrent(item.href, path) ? "page" : undefined} className="gua-nav-item min-h-10 gap-2 px-3 py-1 text-[0.98rem]">
              <Icon name={item.icon} size={24} />
              {item.label}
            </Link>
          </li>
        ))}
        <li>
          <Link href="/parent" className="gua-nav-item min-h-10 gap-2 px-3 py-1 text-[0.9rem] text-gua-academy-soft">← Parent area</Link>
        </li>
      </ul>
    </nav>
  );
}
