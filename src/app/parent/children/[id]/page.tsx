import { notFound } from "next/navigation";
import { ChildForm, DeleteChildForm } from "@/components/parent-forms";
import { Card, Container } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { readAvatar } from "@/lib/avatars";
import { createClient } from "@/lib/supabase/server";
import { birthYears } from "@/lib/divisions";

export const metadata = { title: "Edit child profile" };

export default async function EditChildPage({ params }: { params: Promise<{ id: string }> }) {
  const adult = await requireParent();
  const { id } = await params;
  const supabase = await createClient();
  const { data: child } = await supabase
    .from("child_profiles")
    .select("id, nickname, birth_year, avatar, interests")
    .eq("id", id)
    .eq("household_id", adult.householdId)
    .maybeSingle();
  if (!child) notFound();
  return (
    <Container className="max-w-4xl space-y-6 py-10">
      <h1 className="text-4xl">{child.nickname}&apos;s profile</h1>
      <Card><ChildForm years={birthYears()} child={{ ...child, avatar: readAvatar(child.avatar) }} /></Card>
      <Card className="space-y-3 ring-red-200">
        <h2 className="text-2xl">Delete this profile</h2>
        <p className="text-ink-soft">This permanently deletes {child.nickname}&apos;s profile, progress, challenges and badges. It cannot be undone.</p>
        <DeleteChildForm id={child.id} nickname={child.nickname} />
      </Card>
    </Container>
  );
}
