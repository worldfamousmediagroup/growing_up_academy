import Link from "next/link";
import { Logo } from "@/components/logo";
import { ButtonLink, Container } from "@/components/ui";
import { BRAND } from "@/lib/brand";

const nav = [
  { href: "/programs", label: "Programs" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/charm-school-kids", label: "Charm School Kids" },
  { href: "/parents", label: "For Parents" },
  { href: "/schools", label: "For Schools" },
  { href: "/pricing", label: "Pricing" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 bg-midnight/95 text-white backdrop-blur supports-[backdrop-filter]:bg-midnight/85">
      <Container className="flex items-center justify-between gap-4 py-2">
        <Link href="/" className="shrink-0 rounded-md" aria-label="Growing Up Academy home">
          <Logo width={108} priority />
        </Link>
        <nav aria-label="Main" className="hidden xl:block">
          <ul className="flex items-center gap-1">
            {nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="whitespace-nowrap rounded-full px-3 py-2 text-[0.95rem] text-platinum hover:bg-white/10 hover:text-white">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/sign-in" className="hidden whitespace-nowrap rounded-full px-4 py-2 font-bold text-platinum hover:text-white sm:inline-flex">
            Sign In
          </Link>
          <ButtonLink href="/get-started" variant="gold" className="hidden whitespace-nowrap sm:inline-flex">
            Start Learning
          </ButtonLink>
          <details className="relative xl:hidden">
            <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-full px-4 font-bold ring-1 ring-white/25 [&::-webkit-details-marker]:hidden">
              Menu
            </summary>
            <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white p-2 text-ink shadow-lift">
              {[...nav, { href: "/sign-in", label: "Sign In" }, { href: "/get-started", label: "Start Learning" }].map((item) => (
                <Link key={item.href} href={item.href} className="block rounded-xl px-4 py-3 font-bold hover:bg-ivory">
                  {item.label}
                </Link>
              ))}
            </div>
          </details>
        </div>
      </Container>
    </header>
  );
}

const footerGroups = [
  {
    title: "The Academy",
    links: [
      ["/about", "About Growing Up Academy"],
      ["/how-it-works", "How It Works"],
      ["/programs", "Educational Programs"],
      ["/divisions", "Age Divisions"],
      ["/free-activities", "Free Activities"],
    ],
  },
  {
    title: "Charm School Kids",
    links: [
      ["/charm-school-kids", "Charm School Kids"],
      ["/charm-crew", "Meet the Charm Crew"],
      ["/books", "Storybook Collection"],
      ["/handbook", "Achievement Handbook"],
      ["/badges", "Achievement Badges"],
    ],
  },
  {
    title: "Families and schools",
    links: [
      ["/parents", "For Parents"],
      ["/schools", "For Schools"],
      ["/pricing", "Pricing"],
      ["/faq", "Questions"],
      ["/contact", "Contact"],
    ],
  },
  {
    title: "Privacy and terms",
    links: [
      ["/privacy", "Privacy Policy"],
      ["/childrens-privacy", "Children's Privacy Notice"],
      ["/terms", "Terms of Service"],
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="bg-midnight text-platinum">
      <Container className="grid gap-10 py-14 md:grid-cols-[1.2fr_repeat(4,1fr)]">
        <div>
          <Logo width={180} />
          <p className="mt-4 max-w-xs text-sm">{BRAND.mission}</p>
        </div>
        {footerGroups.map((group) => (
          <div key={group.title}>
            <h2 className="font-sans text-sm font-bold uppercase tracking-widest text-gold-light">{group.title}</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {group.links.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="hover:text-white hover:underline">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Container>
      <Container className="border-t border-white/10 py-6 text-xs text-silver">
        <p>
          Growing Up Academy is in development. Content marked as sample is not final. No trademark registration is
          claimed.
        </p>
      </Container>
    </footer>
  );
}
