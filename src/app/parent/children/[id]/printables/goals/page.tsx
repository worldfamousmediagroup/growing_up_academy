import { notFound } from "next/navigation";
import { PrintButton } from "@/components/print-button";
import { requireParent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Print goal steps" };

/** A printable chart of the child's active goals and their small steps. Ticks are filled in by hand. */
export default async function PrintGoalsPage({ params }: { params: Promise<{ id: string }> }) {
  const adult = await requireParent();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data: child } = await supabase.from("child_profiles").select("id, nickname").eq("id", id).eq("household_id", adult.householdId).maybeSingle();
  if (!child) notFound();
  const [{ data: goals }, { data: steps }] = await Promise.all([
    supabase.from("learning_goals").select("id, title").eq("child_id", child.id).eq("status", "active").order("rank", { nullsFirst: false }).order("created_at"),
    supabase.from("goal_milestones").select("goal_id, title, reached_at").eq("child_id", child.id).order("sort_order").order("created_at"),
  ]);
  return (
    <div className="print-sheet mx-auto max-w-3xl space-y-6 bg-white p-8">
      <div className="flex items-center justify-between gap-4 print:hidden">
        <p className="text-ink-soft">Print this page, or save it as a PDF from the print window.</p>
        <PrintButton />
      </div>
      <h1 className="text-center font-display text-5xl text-navy">{child.nickname}&apos;s goals</h1>
      {(goals ?? []).length === 0 && <p className="text-center text-xl">No active goals yet. Add goals in Learning settings.</p>}
      {(goals ?? []).map((g) => {
        const mine = (steps ?? []).filter((s) => s.goal_id === g.id);
        return (
          <section key={g.id} className="space-y-3 rounded-3xl border-4 border-navy p-5">
            <h2 className="text-3xl font-bold">{g.title}</h2>
            {mine.length === 0 ? (
              <p className="text-lg">One step at a time.</p>
            ) : (
              <ol className="space-y-2">
                {mine.map((s, i) => (
                  <li key={i} className="flex items-center gap-4 text-2xl">
                    <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-lg border-4 border-navy font-bold">{s.reached_at ? "✓" : ""}</span>
                    <span>{s.title}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        );
      })}
      <p className="text-center text-sm">Growing Up Academy · Every Ability · Any help still counts.</p>
    </div>
  );
}
