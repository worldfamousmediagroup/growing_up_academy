import { SpeechBubble } from "@/components/crew";
import { requireChild } from "@/lib/auth";
import { createPublicClient } from "@/lib/supabase/server";
import { PageTitle } from "@/components/gua/ui";

export const metadata = { title: "Trophy room" };

export default async function TrophiesPage() {
  const { token } = await requireChild();
  const db = createPublicClient();
  const [{ data }, { data: certData }] = await Promise.all([db.rpc("child_trophies", { token }), db.rpc("child_certificates", { token })]);
  const certificates = (certData ?? []) as { id: string; kind: string; title: string; issued_at: string }[];
  const trophies = (data ?? { badges: [], levels: [] }) as {
    badges: { name: string; signature_color: string; awarded_at: string }[];
    levels: { name: string; title: string; awarded_at: string }[];
  };
  const earned = trophies.badges;
  const levels = trophies.levels;
  return (
    <div className="space-y-6">
      <PageTitle icon="trophy" title="My trophy room" />
      {earned.length === 0 && levels.length === 0 ? (
        <SpeechBubble slug="sofia" size={140}>Your first badge will shine here. Finish challenges with your grown-up to earn it!</SpeechBubble>
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {earned.map((b) => (
            <li key={b.name} className="rounded-3xl bg-white p-5 text-center shadow-card">
              <span aria-hidden="true" className="mx-auto grid size-20 place-items-center rounded-full text-4xl text-white" style={{ background: b.signature_color }}>★</span>
              <p className="mt-3 font-display text-lg font-bold">{b.name}</p>
            </li>
          ))}
          {levels.map((level) => (
            <li key={level.name} className="rounded-3xl bg-midnight p-5 text-center text-white shadow-card">
              <p className="text-sm uppercase tracking-widest text-gold-light">{level.name}</p>
              <p className="mt-2 font-display text-lg">{level.title}</p>
            </li>
          ))}
        </ul>
      )}
      {certificates.length > 0 && (
        <section aria-labelledby="certs" className="space-y-3">
          <h2 id="certs" className="font-display text-2xl text-royal">My certificates</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {certificates.map((c) => (
              <li key={c.id} className="rounded-2xl border-4 border-double border-gold bg-white p-4 text-center shadow-card">
                <p className="text-xs font-bold uppercase tracking-widest text-gold-deep">{c.kind === "academy" ? "Diploma" : "Certificate"}</p>
                <p className="font-display text-xl">{c.title}</p>
              </li>
            ))}
          </ul>
          <p className="text-ink-soft">Your grown-up can print these from the parent area.</p>
        </section>
      )}
    </div>
  );
}
