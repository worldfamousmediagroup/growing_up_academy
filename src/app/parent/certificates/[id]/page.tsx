import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/print-button";
import { requireParent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Certificate" };

/** A printable certificate. The child's nickname only; nothing else about the child is printed. */
export default async function CertificatePage({ params }: { params: Promise<{ id: string }> }) {
  const adult = await requireParent();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data: cert } = await supabase
    .from("certificates")
    .select("id, kind, title, issued_at, serial, child:child_profiles(nickname)")
    .eq("id", id)
    .eq("household_id", adult.householdId)
    .maybeSingle();
  if (!cert) notFound();
  const nickname = (cert.child as unknown as { nickname: string } | null)?.nickname ?? "";
  const diploma = cert.kind === "academy";
  const reading = cert.kind === "book";
  return (
    <div className="mx-auto max-w-4xl space-y-4 px-4 py-8">
      <div className="flex items-center justify-between print:hidden">
        <Link href="/parent/certificates" className="font-bold text-royal">← All certificates</Link>
        <PrintButton label="Print certificate" />
      </div>
      <article className="aspect-[11/8.5] rounded-3xl border-[12px] border-double border-gold bg-ivory p-10 text-center print:rounded-none print:shadow-none">
        <p className="text-sm font-bold uppercase tracking-[0.3em] text-gold-deep">Growing Up Academy · Ready for Life.</p>
        <p className="mt-6 font-display text-5xl text-royal">{diploma ? "Charm School Diploma" : "Certificate of Achievement"}</p>
        <p className="mt-6 text-lg">This certifies that</p>
        <p className="mt-2 font-display text-6xl text-ink">{nickname}</p>
        <p className="mt-6 text-lg">{diploma ? "has completed every challenge of the Official Achievement Handbook and is a" : reading ? "has read from the first page to the last, and tried every activity in" : "has earned"}</p>
        <p className="mt-2 font-display text-4xl text-gold-deep">{diploma ? "Charm School Graduate" : cert.title}</p>
        <p className="mt-8 text-sm text-ink-soft">
          {reading ? "" : "Verified by a parent or guardian · "}{new Date(cert.issued_at).toLocaleDateString("en-US", { dateStyle: "long" })}
          {cert.serial ? ` · No. ${cert.serial}` : ""}
        </p>
        <p className="mt-2 font-display text-lg text-royal">My character is my greatest achievement.</p>
      </article>
    </div>
  );
}
