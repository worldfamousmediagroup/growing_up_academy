import { notFound } from "next/navigation";
import { PrintButton } from "@/components/print-button";
import { requireParent } from "@/lib/auth";
import { PICTURES } from "@/lib/routines";
import { createClient } from "@/lib/supabase/server";
import { TALK_PICTURES } from "@/lib/talk-boards";

export const metadata = { title: "Print picture cards" };

/** Every picture card from the builders, to cut out. Emoji stand in until the licensed symbol set is approved. */
export default async function PrintPictureCardsPage({ params }: { params: Promise<{ id: string }> }) {
  const adult = await requireParent();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data: child } = await supabase.from("child_profiles").select("id").eq("id", id).eq("household_id", adult.householdId).maybeSingle();
  if (!child) notFound();
  const seen = new Set<string>();
  const cards = [...TALK_PICTURES, ...PICTURES].filter((c) => (seen.has(c.label) ? false : (seen.add(c.label), true)));
  return (
    <div className="print-sheet mx-auto max-w-3xl space-y-6 bg-white p-8">
      <div className="flex items-center justify-between gap-4 print:hidden">
        <p className="text-ink-soft">Print, then cut along the borders. {cards.length} cards.</p>
        <PrintButton />
      </div>
      <h1 className="text-center font-display text-4xl text-navy">Picture cards</h1>
      <ul className="grid grid-cols-4 gap-3">
        {cards.map((c) => (
          <li key={c.label} className="flex aspect-square flex-col items-center justify-center rounded-2xl border-4 border-dashed border-navy p-2 text-center">
            <span aria-hidden="true" className="text-5xl">{c.icon}</span>
            <span className="mt-1 text-base font-bold leading-tight">{c.label}</span>
          </li>
        ))}
      </ul>
      <p className="text-center text-sm">Growing Up Academy · Every Ability</p>
    </div>
  );
}
