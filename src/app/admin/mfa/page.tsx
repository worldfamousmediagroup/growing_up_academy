import { redirect } from "next/navigation";
import { MfaForm } from "@/components/mfa-forms";
import { Card, Container } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Two-step sign-in" };

export default async function MfaPage() {
  await requireParent();
  const supabase = await createClient();
  const { data: roles } = await supabase.rpc("my_staff_roles");
  if (!roles?.length) redirect("/parent");
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel === "aal2") redirect("/admin");
  const { data: factors } = await supabase.auth.mfa.listFactors();
  const verified = factors?.totp?.find((f) => f.status === "verified");
  return (
    <Container className="max-w-lg py-14">
      <h1 className="text-4xl">Two-step sign-in</h1>
      <Card className="mt-6"><MfaForm factorId={verified?.id} /></Card>
    </Container>
  );
}
