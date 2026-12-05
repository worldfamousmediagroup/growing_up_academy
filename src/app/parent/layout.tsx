import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { Container } from "@/components/ui";
import { ParentNav, ParentNavList } from "@/components/gua/parent-nav";
import { signOut } from "@/app/auth/actions";

/**
 * The parent area: the same baby blue, white and sunshine yellow design system
 * as the student academy, in a calmer, more grown-up layout (redesign phase 4).
 */
export default function ParentLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-parent-root className="gua gua-parent min-h-dvh">
      <header className="border-b-[3px] border-gua-baby/60 bg-white/95">
        <Container className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-2">
          <Link href="/parent" aria-label="Parent overview">
            <Logo width={132} />
          </Link>
          <form action={signOut}>
            <button className="gua-btn gua-btn-white gua-btn-sm">Sign out</button>
          </form>
          <div className="w-full">
            <Suspense fallback={<ParentNavList />}>
              <ParentNav />
            </Suspense>
          </div>
        </Container>
      </header>
      <main id="main">
        <Suspense fallback={<Container className="py-14 text-gua-academy-soft">Loading…</Container>}>{children}</Suspense>
      </main>
    </div>
  );
}
