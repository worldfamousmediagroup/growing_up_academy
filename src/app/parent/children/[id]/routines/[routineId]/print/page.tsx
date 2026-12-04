import { notFound } from "next/navigation";
import { PrintButton } from "@/components/print-button";
import { requireParent } from "@/lib/auth";
import type { RoutineStep } from "@/lib/routines";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Print routine" };

/** A printable picture schedule: big cards and tick boxes, no colors needed to understand it. */
export default async function PrintRoutinePage({ params }: { params: Promise<{ id: string; routineId: string }> }) {
  const adult = await requireParent();
  const { id, routineId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^[0-9a-f-]{36}$/i.test(routineId)) notFound();
  const supabase = await createClient();
  const { data: r } = await supabase.from("routines").select("kind, title, steps, household_id").eq("id", routineId).eq("child_id", id).eq("household_id", adult.householdId).maybeSingle();
  if (!r) notFound();
  const steps = r.steps as RoutineStep[];
  const firstThen = r.kind === "first_then";
  return (
    <div className="print-sheet mx-auto max-w-3xl space-y-6 bg-white p-8">
      <div className="flex items-center justify-between gap-4 print:hidden">
        <p className="text-ink-soft">Print this page, or save it as a PDF from the print window.</p>
        <PrintButton />
      </div>
      <h1 className="text-center font-display text-5xl text-navy">{r.title}</h1>
      {firstThen ? (
        <div className="grid grid-cols-2 gap-6">
          {steps.slice(0, 2).map((s, i) => (
            <div key={i} className="rounded-3xl border-4 border-navy p-6 text-center">
              <p className="text-3xl font-bold">{i === 0 ? "First" : "Then"}</p>
              <p aria-hidden="true" className="my-4 text-8xl">{s.icon}</p>
              <p className="text-2xl font-bold">{s.label}</p>
            </div>
          ))}
        </div>
      ) : (
        <ol className="space-y-3">
          {steps.map((s, i) => (
            <li key={i} className="flex items-center gap-5 rounded-3xl border-4 border-navy p-4">
              <span className="text-2xl font-bold">{i + 1}</span>
              <span aria-hidden="true" className="text-6xl">{s.icon}</span>
              <span className="flex-1"><span className="block text-2xl font-bold">{s.label}</span>{s.note && <span className="text-lg">{s.note}</span>}</span>
              <span aria-hidden="true" className="size-12 shrink-0 rounded-xl border-4 border-navy" />
            </li>
          ))}
        </ol>
      )}
      <p className="text-center text-sm">Growing Up Academy · Every Ability</p>
    </div>
  );
}
