import Link from "next/link";
import { Card, Container } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Certificates" };

/** Certificates are issued by the database when a badge or level is earned. Parents print them here. */
export default async function CertificatesPage() {
  const adult = await requireParent();
  const supabase = await createClient();
  const { data } = await supabase
    .from("certificates")
    .select("id, kind, title, issued_at, child:child_profiles(nickname)")
    .eq("household_id", adult.householdId)
    .order("issued_at", { ascending: false });
  const certs = data ?? [];
  return (
    <Container className="max-w-4xl space-y-6 py-10">
      <h1 className="text-4xl">Certificates</h1>
      <p className="text-ink-soft">A certificate appears here each time your child earns a badge or a level, or reads an illustrated book to the end and tries all of its activities. Graduates also receive the Charm School Diploma.</p>
      {certs.length === 0 ? (
        <Card><p>No certificates yet. They arrive when your child finishes an illustrated book, or when you approve enough challenges for a badge.</p></Card>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {certs.map((c) => (
            <li key={c.id}>
              <Link href={`/parent/certificates/${c.id}`} className="block rounded-2xl bg-white p-5 shadow-card ring-2 ring-transparent hover:ring-royal/30">
                <p className="text-sm font-bold text-gold-deep">{(c.child as unknown as { nickname: string } | null)?.nickname}</p>
                <p className="font-display text-xl">{c.title}</p>
                <p className="text-sm text-ink-soft">{new Date(c.issued_at).toLocaleDateString("en-US", { dateStyle: "long" })}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Container>
  );
}
