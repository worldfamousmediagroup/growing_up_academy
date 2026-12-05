import Link from "next/link";
import { notFound } from "next/navigation";
import { TalkBoardEditor } from "@/components/talk-board-editor";
import { Card, Container, Notice } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import type { TalkCell } from "@/lib/talk-boards";
import { createClient } from "@/lib/supabase/server";
import { saveTalkBoard } from "../../../../talk-board-actions";

export const metadata = { title: "Talk board builder" };

export default async function TalkBoardBuilderPage({ params, searchParams }: { params: Promise<{ id: string; boardId: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  const adult = await requireParent();
  const [{ id, boardId }, { saved, error }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id) || (boardId !== "new" && !/^[0-9a-f-]{36}$/i.test(boardId))) notFound();
  const supabase = await createClient();
  const { data: child } = await supabase.from("child_profiles").select("id, nickname").eq("id", id).eq("household_id", adult.householdId).maybeSingle();
  if (!child) notFound();
  let initial = { title: "", cells: [] as TalkCell[], columns: 3, read_aloud: true, template: null as string | null };
  if (boardId !== "new") {
    const { data: b } = await supabase.from("talk_boards").select("title, cells, columns, read_aloud, template").eq("id", boardId).eq("child_id", child.id).maybeSingle();
    if (!b) notFound();
    initial = { title: b.title, cells: b.cells as TalkCell[], columns: b.columns, read_aloud: b.read_aloud, template: b.template };
  }
  return (
    <Container className="max-w-3xl space-y-6 py-10">
      <Link href={`/parent/children/${child.id}/talk-boards`} className="font-bold text-royal">← {child.nickname}&apos;s talk boards</Link>
      <h1 className="text-4xl">{boardId === "new" ? "Build a talk board" : `Edit: ${initial.title}`}</h1>
      {saved === "created" && <Notice tone="success">Added. Change any picture, then save.</Notice>}
      {error && <Notice tone="error">{error.slice(0, 120)}</Notice>}
      <Card>
        <TalkBoardEditor action={saveTalkBoard} childId={child.id} boardId={boardId === "new" ? undefined : boardId} initial={initial} />
      </Card>
    </Container>
  );
}
