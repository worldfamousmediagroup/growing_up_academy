import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { Card, Container, Notice } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { readAvatar } from "@/lib/avatars";
import { type CaregiverChild, permissionLabel } from "@/lib/caregivers";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Children you help with" };

/** Every child the signed-in adult was invited to help with. */
export default async function HelpingPage({ searchParams }: { searchParams: Promise<{ joined?: string }> }) {
  await requireParent();
  const { joined } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.rpc("caregiver_children");
  const list = (data ?? []) as CaregiverChild[];
  return (
    <Container className="max-w-4xl space-y-6 py-10">
      <h1 className="text-4xl">Children you help with</h1>
      {joined && <Notice tone="success">You&apos;re in! You can now follow along and cheer them on.</Notice>}
      {list.length === 0 && <Notice>You are not helping with any family right now. A parent can invite you from their Family access page.</Notice>}
      <div className="grid gap-5 md:grid-cols-2">
        {list.map((c) => (
          <Card key={c.child_id} className="flex items-center gap-4">
            <Avatar avatar={readAvatar(c.avatar)} size={72} label={c.nickname} />
            <div className="flex-1">
              <h2 className="text-2xl"><Link href={`/parent/helping/${c.child_id}`} className="hover:underline">{c.nickname}</Link></h2>
              <p className="text-sm text-ink-soft">{c.family} · {c.permissions.map(permissionLabel).join(", ")}</p>
              {c.waiting > 0 && <p className="mt-1 font-bold text-gold-deep">{c.waiting} challenge{c.waiting === 1 ? "" : "s"} waiting for approval</p>}
            </div>
          </Card>
        ))}
      </div>
    </Container>
  );
}
