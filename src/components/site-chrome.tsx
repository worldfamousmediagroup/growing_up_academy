import Link from "next/link";
import { Logo } from "@/components/logo";
import { Container } from "@/components/ui";
import { BRAND } from "@/lib/brand";

/** Main links per the redesign brief: Home, Programs, For Parents, Pricing. */
const nav = [
  { href: "/", label: "Home" },
  { href: "/programs", label: "Programs" },
  { href: "/parents", label: "For Parents" },
  { href: "/pricing", label: "Pricing" },
];

/** Shown in the menu on smaller screens, with the main links. */
const more = [
  { href: "/how-it-works", label: "How It Works" },
  { href: "/charm-school-kids", label: "Charm School Kids" },
  { href: "/schools", label: "For Schools" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b-[3px] border-[rgb(135_215_250/0.75)] bg-white/95 backdrop-blur">
      <Container className="flex items-center justify-between gap-4 py-2">
        <Link href="/" className="shrink-0 rounded-md" aria-label="Growing Up Academy home">
          <Logo width={126} priority />
        </Link>
        <nav aria-label="Main" className="gua-site-nav hidden lg:block">
          <ul className="flex items-center gap-1">
            {nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="gua-nav-item px-4">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-3 desk:flex">
            <Link href="/kids" className="gua-btn gua-btn-blue gua-btn-sm whitespace-nowrap">
              Kids
            </Link>
          </span>
          <span className="hidden items-center gap-3 tab:flex">
            <Link href="/sign-in" className="gua-btn gua-btn-white gua-btn-sm whitespace-nowrap">
              Log In
            </Link>
            <Link href="/get-started" className="gua-btn gua-btn-sm whitespace-nowrap">
              Get Started
            </Link>
          </span>
          <details className="relative lg:hidden">
            <summary className="gua-btn gua-btn-white gua-btn-sm cursor-pointer list-none [&::-webkit-details-marker]:hidden">
              Menu
            </summary>
            <div className="gua-card gua-site-nav absolute right-0 mt-3 w-64 p-2">
              {[...nav, ...more, { href: "/sign-in", label: "Log In" }, { href: "/kids", label: "Kids sign in" }, { href: "/get-started", label: "Get Started" }].map((item) => (
                <Link key={item.href} href={item.href} className="gua-nav-item w-full px-4">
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
            <h2 className="text-lg text-gold-light">{group.title}</h2>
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
      <Container className="border-t border-white/15 py-6 text-sm text-platinum">
        <p>
          Growing Up Academy is in development. Content marked as sample is not final. No trademark registration is
          claimed.
        </p>
      </Container>
    </footer>
  );
}
