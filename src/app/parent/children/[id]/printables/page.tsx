import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, Container } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Printables" };

/** One place for every printable resource for one child. */
export default async function PrintablesPage({ params }: { params: Promise<{ id: string }> }) {
  const adult = await requireParent();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data: child } = await supabase.from("child_profiles").select("id, nickname").eq("id", id).eq("household_id", adult.householdId).maybeSingle();
  if (!child) notFound();
  const [{ data: routines }, { data: boards }] = await Promise.all([
    supabase.from("routines").select("id, title, kind").eq("child_id", child.id).order("sort_order").order("created_at"),
    supabase.from("talk_boards").select("id, title").eq("child_id", child.id).order("sort_order").order("created_at"),
  ]);
  const name = child.nickname;
  const base = `/parent/children/${child.id}`;
  const link = "rounded-full bg-sky/15 px-4 py-2 font-bold text-navy";
  return (
    <Container className="max-w-4xl space-y-6 py-10">
      <Link href={base} className="font-bold text-royal">← {name}&apos;s profile</Link>
      <div className="space-y-2">
        <p className="text-sm font-bold uppercase tracking-wide text-royal">Every Ability · Different Abilities. Endless Possibilities.</p>
        <h1 className="text-4xl">Printables for {name}</h1>
        <p className="text-lg text-ink-soft">Big, clear pages to use away from the screen: on the fridge, in a school bag or at a new place. Each one opens a print-ready page you can also save as a PDF.</p>
      </div>
      <Card className="space-y-3">
        <h2 className="text-2xl">Goal steps chart</h2>
        <p className="text-ink-soft">{name}&apos;s goals with their small steps and tick boxes.</p>
        <Link href={`${base}/printables/goals`} className={link}>Print the goal steps chart</Link>
      </Card>
      <Card className="space-y-3">
        <h2 className="text-2xl">Picture cards</h2>
        <p className="text-ink-soft">Every picture from the routine and talk board builders, ready to cut out.</p>
        <Link href={`${base}/printables/picture-cards`} className={link}>Print picture cards</Link>
      </Card>
      <Card className="space-y-3">
        <h2 className="text-2xl">Routines and First–Then boards</h2>
        {(routines ?? []).length === 0 ? (
          <p className="text-ink-soft">None yet. <Link href={`${base}/routines`} className="font-bold text-royal">Make a routine</Link></p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {(routines ?? []).map((r) => <li key={r.id}><Link href={`${base}/routines/${r.id}/print`} className={link}>{r.title}</Link></li>)}
          </ul>
        )}
      </Card>
      <Card className="space-y-3">
        <h2 className="text-2xl">Talk boards</h2>
        {(boards ?? []).length === 0 ? (
          <p className="text-ink-soft">None yet. <Link href={`${base}/talk-boards`} className="font-bold text-royal">Make a talk board</Link></p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {(boards ?? []).map((b) => <li key={b.id}><Link href={`${base}/talk-boards/${b.id}/print`} className={link}>{b.title}</Link></li>)}
          </ul>
        )}
      </Card>
    </Container>
  );
}
