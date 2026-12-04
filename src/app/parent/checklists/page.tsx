import { PrintButton } from "@/components/print-button";
import { Container, Notice } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { ORIGINAL_BADGES } from "@/lib/brand";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Printable checklists" };

/** Printable badge checklists. Uses published achievements; until those are approved it prints the badge list. */
export default async function ChecklistsPage() {
  await requireParent();
  const supabase = await createClient();
  const { data: badges } = await supabase
    .from("badges")
    .select("slug, name, achievements(number, title, status)")
    .eq("status", "published")
    .order("sort_order");
  const published = (badges ?? []).filter((b) => (b.achievements ?? []).length > 0);
  return (
    <Container className="max-w-3xl space-y-6 py-10 print:py-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl">Printable checklists</h1>
        <PrintButton />
      </div>
      {published.length === 0 ? (
        <>
          <Notice>The Handbook&apos;s challenges are still being reviewed. Until they are approved, here is the badge list to print.</Notice>
          <ol className="space-y-3">
            {ORIGINAL_BADGES.map(([name, meaning]) => (
              <li key={name} className="flex items-start gap-3 rounded-xl bg-white p-4 ring-1 ring-navy/10">
                <span aria-hidden="true" className="mt-1 size-5 shrink-0 rounded border-2 border-navy/40" />
                <span><strong>{name}</strong>: {meaning}</span>
              </li>
            ))}
          </ol>
        </>
      ) : (
        published.map((b) => (
          <section key={b.slug} className="break-inside-avoid">
            <h2 className="text-2xl">{b.name}</h2>
            <ol className="mt-2 space-y-2">
              {(b.achievements ?? [])
                .filter((a) => a.status === "published")
                .sort((x, y) => x.number - y.number)
                .map((a) => (
                  <li key={a.number} className="flex gap-3">
                    <span aria-hidden="true" className="mt-1 size-5 shrink-0 rounded border-2 border-navy/40" />
                    {a.number}. {a.title}
                  </li>
                ))}
            </ol>
          </section>
        ))
      )}
    </Container>
  );
}
