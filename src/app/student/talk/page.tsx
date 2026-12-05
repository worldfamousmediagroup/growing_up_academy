import Link from "next/link";
import { EmptyState, PageTitle } from "@/components/gua/ui";
import { TalkBoard } from "@/components/talk-board";
import { requireChild } from "@/lib/auth";
import { getChildLearning } from "@/lib/student";
import { createPublicClient } from "@/lib/supabase/server";
import { readChildTalkBoards } from "@/lib/talk-boards";

export const metadata = { title: "My Talk Board" };

/** Free on every plan. What the child taps stays on the device. */
export default async function MyTalkBoardPage() {
  const { token } = await requireChild();
  const [{ profile }, { data }] = await Promise.all([getChildLearning(token), createPublicClient().rpc("child_talk_boards", { token })]);
  const boards = readChildTalkBoards(data);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href="/student" className="gua-btn gua-btn-white gua-btn-sm">← Back home</Link>
      <PageTitle icon="wave" title="My Talk Board">Tap pictures to say what you want to say. Every way of talking counts.</PageTitle>
      {boards.length === 0 ? (
        <EmptyState icon="wave" title="No talk board yet">Your grown-up can make one for you.</EmptyState>
      ) : (
        <TalkBoard boards={boards} readAloud={profile.read_aloud && !profile.mute_all} narrationRate={profile.narration_rate} />
      )}
    </div>
  );
}
