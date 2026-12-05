import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { AdminNav, AdminNavList } from "@/components/gua/admin-nav";
import { Logo } from "@/components/logo";

/** Staff area shell: the shared design system, compact and calm (redesign phase 6). */
export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <div data-admin-root className="gua gua-admin min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="border-b-[3px] border-gua-baby/60 bg-white/95 p-4 lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:border-b-0 lg:border-r-[3px]">
        <Link href="/admin" aria-label="Admin overview" className="block"><Logo width={120} /></Link>
        <p className="mt-2 text-sm text-gua-academy-soft">Admin center</p>
        <Suspense fallback={<AdminNavList />}>
          <AdminNav />
        </Suspense>
      </aside>
      <main id="main" className="min-w-0 p-5 sm:p-8">
        <Suspense fallback={<p className="text-ink-soft">Loading…</p>}>{children}</Suspense>
      </main>
    </div>
  );
}
