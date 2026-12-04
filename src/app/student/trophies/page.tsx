import { requireChild } from "@/lib/auth";
import { createPublicClient } from "@/lib/supabase/server";

export const metadata = { title: "Trophy room" };

export default async function TrophiesPage() {
  const { token } = await requireChild();
  const { data } = await createPublicClient().rpc("child_trophies", { token });
  const trophies = (data ?? { badges: [], levels: [] }) as {
    badges: { name: string; signature_color: string; awarded_at: string }[];
    levels: { name: string; title: string; awarded_at: string }[];
  };
  const earned = trophies.badges;
  const levels = trophies.levels;
  return (
    <div className="space-y-6">
      <h1 className="font-display text-4xl text-royal">My trophy room</h1>
      {earned.length === 0 && levels.length === 0 ? (
        <p className="rounded-3xl bg-white p-8 text-center text-xl shadow-card">Your first badge will shine here. Finish challenges with your grown-up to earn it!</p>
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
    </div>
  );
}
