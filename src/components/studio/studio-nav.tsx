"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** The Studio's own section menu. Only sections that work today are links. */
export const STUDIO_NAV = [
  { href: "/admin/studio", label: "Production Dashboard" },
  { href: "/admin/studio/series", label: "Series & Episodes" },
  { href: "/admin/studio/director", label: "AI Director" },
  { href: "/admin/studio/assets", label: "Asset Library" },
  { href: "/admin/studio/queue", label: "Render Queue" },
  { href: "/admin/studio/costs", label: "Cost Management" },
  { href: "/admin/studio/settings", label: "Settings" },
];

const current = (href: string, path: string) =>
  href === "/admin/studio" ? path === href : path === href || path.startsWith(`${href}/`) || (href === "/admin/studio/series" && path.startsWith("/admin/studio/episodes"));

export function StudioNav() {
  const path = usePathname();
  return <StudioNavList path={path} />;
}

export function StudioNavList({ path = "" }: { path?: string }) {
  return (
    <nav aria-label="Animation Studio" className="overflow-x-auto">
      <ul className="flex gap-1 pb-1">
        {STUDIO_NAV.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={current(item.href, path) ? "page" : undefined}
              className="inline-flex min-h-10 items-center whitespace-nowrap rounded-lg px-3 py-1 text-sm font-bold text-white/80 hover:bg-white/10 hover:text-white aria-[current=page]:bg-gua-sun aria-[current=page]:text-[#0b1730]"
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
