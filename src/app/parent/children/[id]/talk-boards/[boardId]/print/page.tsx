import { notFound } from "next/navigation";
import { PrintButton } from "@/components/print-button";
import { requireParent } from "@/lib/auth";
import type { TalkCell } from "@/lib/talk-boards";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Print talk board" };

const GRID: Record<number, string> = { 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4", 5: "grid-cols-5", 6: "grid-cols-6" };

/** A printable talk board: big picture cells with words, to point at or cut out. */
export default async function PrintTalkBoardPage({ params }: { params: Promise<{ id: string; boardId: string }> }) {
  const adult = await requireParent();
  const { id, boardId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^[0-9a-f-]{36}$/i.test(boardId)) notFound();
  const supabase = await createClient();
  const { data: b } = await supabase.from("talk_boards").select("title, cells, columns").eq("id", boardId).eq("child_id", id).eq("household_id", adult.householdId).maybeSingle();
  if (!b) notFound();
  const cells = b.cells as TalkCell[];
  return (
    <div className="print-sheet mx-auto max-w-3xl space-y-6 bg-white p-8">
      <div className="flex items-center justify-between gap-4 print:hidden">
        <p className="text-ink-soft">Print this page, or save it as a PDF from the print window. The cells can be cut out as picture cards.</p>
        <PrintButton />
      </div>
      <h1 className="text-center font-display text-5xl text-navy">{b.title}</h1>
      <ul className={`grid gap-4 ${GRID[b.columns] ?? "grid-cols-3"}`}>
        {cells.map((c, i) => (
          <li key={i} className="flex flex-col items-center justify-center rounded-3xl border-4 border-navy p-4 text-center">
            <span aria-hidden="true" className="text-6xl">{c.icon}</span>
            <span className="mt-2 text-xl font-bold">{c.label}</span>
          </li>
        ))}
      </ul>
      <p className="text-center text-sm">Growing Up Academy · Every Ability</p>
    </div>
  );
}
