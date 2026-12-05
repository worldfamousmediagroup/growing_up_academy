import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { HomeView, type HomeViewData } from "@/components/site/home-view";
import { requireDesignFixtures } from "@/lib/design-fixtures";

export const metadata = { title: "Design fixture: homepage", robots: { index: false } };

const program = (slug: string, name: string, summary: string, accent_color: string, sort_order: number) => ({
  id: slug, slug, name, summary, description: null, topics: [], campus_location: null, accent_color,
  release_state: "available" as const, requires_premium: sort_order > 1, sort_order, divisions: [],
});
const plan = (slug: string, name: string, description: string, is_free: boolean, amount_cents: number, interval: string, sort_order: number) => ({
  id: slug, slug, name, description, features: [], max_children: 1, is_free, is_public: true, sort_order,
  plan_prices: [{ id: slug, interval, amount_cents, currency: "usd", is_active: true }],
});

/** Catalog copied from supabase/seed.sql, for screenshots only (DESIGN_FIXTURES=on). */
const DATA = {
  programs: [
    program("charm-school", "Charm School", "Manners, etiquette, respect, generosity, confidence and character.", "#1F8FE5", 1),
    program("money-masters", "Money Masters", "How money works and how to build responsible money habits.", "#2E9C93", 2),
    program("confidence-academy", "Confidence Academy", "Believing in yourself without becoming arrogant.", "#E8735A", 3),
    program("emotional-intelligence", "Emotional Intelligence", "Understanding and managing feelings, without hiding them.", "#7DB462", 4),
    program("digital-citizenship", "Digital Citizenship", "Using technology safely, kindly and responsibly.", "#6FB7E8", 5),
    program("everyday-independence", "Everyday Independence", "Practical life skills for home and school.", "#D9A441", 6),
    program("leadership-academy", "Leadership Academy", "Responsibility, integrity, teamwork and positive leadership.", "#0B3A7E", 7),
  ],
  divisions: [
    { id: "j", slug: "junior", name: "Junior Division", tagline: "Building Foundations", min_age: 7, max_age: 9, theme: "junior", is_launched: true, sort_order: 1 },
    { id: "i", slug: "intermediate", name: "Intermediate Division", tagline: "Building Character", min_age: 10, max_age: 13, theme: "intermediate", is_launched: true, sort_order: 2 },
    { id: "s", slug: "senior", name: "Senior Division", tagline: "Preparing for Life", min_age: 14, max_age: 17, theme: "senior", is_launched: false, sort_order: 3 },
  ],
  plans: [
    plan("free", "Free Membership", "Try the academy with your family.", true, 0, "month", 0),
    plan("premium", "Premium Membership", "Everything released so far, for one child.", false, 999, "month", 1),
    plan("family", "Family Membership", "Premium for up to five children.", false, 1499, "month", 2),
    plan("annual-premium", "Annual Premium", "Premium for one child, billed yearly.", false, 7999, "year", 3),
  ],
} as unknown as HomeViewData;

export default function HomeFixture() {
  requireDesignFixtures();
  return (
    <div data-site-root className="gua gua-site">
      <SiteHeader />
      <main id="main"><HomeView data={DATA} /></main>
      <SiteFooter />
    </div>
  );
}
