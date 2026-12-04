import { redirect } from "next/navigation";
import { ChildForm } from "@/components/parent-forms";
import { Card, Container } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { birthYears } from "@/lib/divisions";

export const metadata = { title: "Add a child" };

export default async function NewChildPage() {
  const adult = await requireParent();
  const supabase = await createClient();
  const { data } = await supabase.rpc("has_active_consent", { target: adult.householdId });
  if (!data) redirect("/parent/consent");
  return (
    <Container className="max-w-4xl py-10">
      <h1 className="text-4xl">Add a child</h1>
      <Card className="mt-6"><ChildForm years={birthYears()} /></Card>
    </Container>
  );
}
