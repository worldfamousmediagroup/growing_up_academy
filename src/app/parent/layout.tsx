import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { Container } from "@/components/ui";
import { signOut } from "@/app/auth/actions";

const NAV = [
  ["/parent", "Dashboard"],
  ["/parent/achievements", "Approvals"],
  ["/parent/certificates", "Certificates"],
  ["/parent/calendar", "Calendar"],
  ["/parent/resources", "Resources"],
  ["/parent/family-access", "Family access"],
  ["/parent/billing", "Membership"],
  ["/parent/settings", "Settings"],
];

export default function ParentLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-ivory">
      <header className="bg-midnight text-white">
        <Container className="flex flex-wrap items-center justify-between gap-3 py-2">
          <Link href="/parent" aria-label="Parent dashboard">
            <Logo width={96} />
          </Link>
          <nav aria-label="Parent" className="order-last w-full overflow-x-auto lg:order-none lg:w-auto">
            <ul className="flex gap-1">
              {NAV.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="block whitespace-nowrap rounded-full px-3 py-2 text-platinum hover:bg-white/10 hover:text-white">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <form action={signOut}>
            <button className="min-h-11 rounded-full px-4 font-bold text-platinum ring-1 ring-white/25 hover:text-white">Sign out</button>
          </form>
        </Container>
      </header>
      <main id="main">
        <Suspense fallback={<Container className="py-14 text-ink-soft">Loading…</Container>}>{children}</Suspense>
      </main>
    </div>
  );
}
