import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/logo";

const NAV = [
  ["/admin", "Overview"],
  ["/admin/programs", "Curriculum"],
  ["/admin/onboarding", "Onboarding builder"],
  ["/admin/campus", "Campus"],
  ["/admin/characters", "Characters"],
  ["/admin/media", "Media queue"],
  ["/admin/brand", "Brand assets"],
  ["/admin/design-system", "Design system"],
  ["/admin/qr", "QR codes"],
  ["/admin/plans", "Plans"],
  ["/admin/flags", "Feature flags"],
  ["/admin/support", "Support"],
  ["/admin/audit", "Audit log"],
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-[#f3f8fc] lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="bg-midnight p-4 text-white">
        <Link href="/admin" aria-label="Admin overview" className="block"><Logo width={120} /></Link>
        <p className="mt-2 text-xs font-bold uppercase tracking-widest text-gold-light">Admin center</p>
        <nav aria-label="Admin" className="mt-4 flex gap-1 overflow-x-auto lg:flex-col">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} className="whitespace-nowrap rounded-lg px-3 py-2 text-platinum hover:bg-white/10 hover:text-white">{label}</Link>
          ))}
          <Link href="/parent" className="mt-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm text-platinum/70 hover:text-white">← Parent area</Link>
        </nav>
      </aside>
      <main id="main" className="min-w-0 p-5 sm:p-8">
        <Suspense fallback={<p className="text-ink-soft">Loading…</p>}>{children}</Suspense>
      </main>
    </div>
  );
}
