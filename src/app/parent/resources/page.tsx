import Link from "next/link";
import { Container, Notice, SampleLabel } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Parent resources" };

const LABELS: Record<string, string> = {
  guide: "Guide",
  conversation_starters: "Conversation starters",
  worksheet: "Worksheet",
  household_challenge: "Household challenge",
  activity_guide: "Activity guide",
};

export default async function ResourcesPage() {
  await requireParent();
  const supabase = await createClient();
  const { data } = await supabase.from("parent_resources").select("slug, title, summary, category, is_sample").eq("status", "published").order("created_at");
  return (
    <Container className="max-w-4xl space-y-6 py-10">
      <h1 className="text-4xl">Parent resource center</h1>
      <p className="text-ink-soft">Ideas to continue each lesson at home.</p>
      {(data ?? []).length === 0 && <Notice>New resources are on the way.</Notice>}
      <ul className="grid gap-4 sm:grid-cols-2">
        {(data ?? []).map((r) => (
          <li key={r.slug}>
            <Link href={`/parent/resources/${r.slug}`} className="block h-full rounded-2xl bg-white p-5 shadow-card ring-1 ring-navy/5 hover:ring-royal/40">
              <p className="text-sm font-bold text-gold-deep">{LABELS[r.category] ?? r.category}</p>
              <h2 className="mt-1 text-xl">{r.title}</h2>
              {r.is_sample && <div className="mt-2"><SampleLabel /></div>}
            </Link>
          </li>
        ))}
      </ul>
    </Container>
  );
}
