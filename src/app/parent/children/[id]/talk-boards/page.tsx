import Link from "next/link";
import { notFound } from "next/navigation";
import { Button, Card, Container, Notice } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { TALK_TEMPLATES, type TalkCell } from "@/lib/talk-boards";
import { createClient } from "@/lib/supabase/server";
import { addTalkBoardFromTemplate, deleteTalkBoard, setTalkBoardActive } from "../../../talk-board-actions";

export const metadata = { title: "Talk boards" };

const SAVED: Record<string, string> = {
  board: "Saved. It shows in child mode the next time a page opens.",
  deleted: "Removed.",
};
const ERRORS: Record<string, string> = {
  template: "Please choose one of the starting points.",
  limit: "We could not add that. Each child can have up to 12 talk boards.",
  save: "We could not save that. Please try again.",
};

export default async function TalkBoardsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  const adult = await requireParent();
  const [{ id }, { saved, error }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data: child } = await supabase.from("child_profiles").select("id, nickname").eq("id", id).eq("household_id", adult.householdId).maybeSingle();
  if (!child) notFound();
  const { data: boards } = await supabase.from("talk_boards").select("id, title, cells, is_active").eq("child_id", child.id).order("sort_order").order("created_at");
  const name = child.nickname;
  const hidden = <input type="hidden" name="childId" value={child.id} />;

  return (
    <Container className="max-w-4xl space-y-6 py-10">
      <Link href={`/parent/children/${child.id}`} className="font-bold text-royal">← {name}&apos;s profile</Link>
      <div className="space-y-2">
        <p className="text-sm font-bold uppercase tracking-wide text-royal">Every Ability · Different Abilities. Endless Possibilities.</p>
        <h1 className="text-4xl">{name}&apos;s talk boards</h1>
        <p className="text-lg text-ink-soft">
          A talk board is a set of pictures {name} can tap to say something. The device reads the message aloud with its own voice.
          Every way of communicating counts. What {name} taps is never saved or sent anywhere.
        </p>
      </div>
      {saved && SAVED[saved] && <Notice tone="success">{SAVED[saved]}</Notice>}
      {error && ERRORS[error] && <Notice tone="error">{ERRORS[error]}</Notice>}

      <Card className="space-y-4">
        <h2 className="text-2xl">Boards</h2>
        {(boards ?? []).length === 0 && <p className="text-ink-soft">None yet. Start from one below.</p>}
        <ul className="space-y-3">
          {(boards ?? []).map((b) => {
            const cells = (b.cells ?? []) as TalkCell[];
            return (
              <li key={b.id} className={`space-y-3 rounded-2xl p-4 ring-2 ${b.is_active ? "bg-white ring-sky/30" : "bg-ivory ring-navy/10"}`}>
                <h3 className="text-xl font-bold text-navy">{b.title} {!b.is_active && <span className="text-sm text-ink-soft">(hidden from {name})</span>}</h3>
                <p className="text-2xl" aria-label={cells.map((c) => c.label).join(", ")}>{cells.map((c) => c.icon).join(" ")}</p>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/parent/children/${child.id}/talk-boards/${b.id}`} className="rounded-full bg-royal px-4 py-2 font-bold text-white">Edit</Link>
                  <Link href={`/parent/children/${child.id}/talk-boards/${b.id}/print`} className="rounded-full bg-sky/15 px-4 py-2 font-bold text-navy">Print</Link>
                  <form action={setTalkBoardActive}>{hidden}<input type="hidden" name="boardId" value={b.id} /><input type="hidden" name="active" value={String(!b.is_active)} />
                    <Button variant="secondary">{b.is_active ? `Hide from ${name}` : `Show to ${name}`}</Button></form>
                  <form action={deleteTalkBoard}>{hidden}<input type="hidden" name="boardId" value={b.id} /><Button variant="secondary">Remove</Button></form>
                </div>
              </li>
            );
          })}
        </ul>
        <h3 className="pt-2 text-xl">Start from</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {TALK_TEMPLATES.map((t) => (
            <form key={t.slug} action={addTalkBoardFromTemplate}>
              {hidden}
              <input type="hidden" name="template" value={t.slug} />
              <button className="flex min-h-20 w-full flex-col items-start rounded-2xl bg-white p-4 text-left ring-2 ring-navy/10 hover:bg-sky/10">
                <span className="font-bold text-navy">{t.title}</span>
                <span className="text-xl" aria-hidden="true">{t.cells.map((c) => c.icon).join(" ")}</span>
              </button>
            </form>
          ))}
          <Link href={`/parent/children/${child.id}/talk-boards/new`} className="flex min-h-20 items-center rounded-2xl bg-white p-4 font-bold text-navy ring-2 ring-navy/10 hover:bg-sky/10">+ Build your own from a blank page</Link>
        </div>
      </Card>
    </Container>
  );
}
