import { redirect } from "next/navigation";
import { GraduationCeremony } from "@/components/graduation-ceremony";
import { requireChild } from "@/lib/auth";
import { BRAND } from "@/lib/brand";
import { createPublicClient } from "@/lib/supabase/server";

export const metadata = { title: "Graduation" };

/** Opens only for a child who has reached the Gold level. */
export default async function GraduationPage() {
  const { token, child } = await requireChild();
  const db = createPublicClient();
  const [{ data: g }, { data: certs }] = await Promise.all([db.rpc("child_graduation", { token }), db.rpc("child_certificates", { token })]);
  if (!(g as { graduated?: boolean } | null)?.graduated) redirect("/student/place/graduation-auditorium");
  const diploma = ((certs ?? []) as { kind: string; issued_at: string; serial: string | null }[]).find((c) => c.kind === "academy");
  return (
    <GraduationCeremony
      nickname={child.nickname}
      pledge={BRAND.pledge}
      quote={BRAND.msGraceQuote}
      issuedOn={diploma ? new Date(diploma.issued_at).toLocaleDateString("en-US", { dateStyle: "long" }) : null}
      serial={diploma?.serial ?? null}
    />
  );
}
