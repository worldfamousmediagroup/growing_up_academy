import { FamilyEventForm } from "@/components/parent-forms";
import { Card, Container, Notice } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { deleteFamilyEvent } from "../actions";

export const metadata = { title: "Family calendar" };

export default async function CalendarPage() {
  const adult = await requireParent();
  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);
  const [{ data: events }, { data: children }] = await Promise.all([
    supabase.from("family_events").select("id, title, starts_on, remind, child:child_profiles(nickname)").eq("household_id", adult.householdId).gte("starts_on", today).order("starts_on").limit(60),
    supabase.from("child_profiles").select("id, nickname").eq("household_id", adult.householdId),
  ]);
  return (
    <Container className="max-w-4xl space-y-8 py-10">
      <div>
        <h1 className="text-4xl">Family activity calendar</h1>
        <p className="mt-2 text-ink-soft">Plan real-world challenges together, like hosting a guest or helping cook dinner.</p>
      </div>
      <Card><FamilyEventForm kids={children ?? []} /></Card>
      <section>
        <h2 className="text-2xl">Coming up</h2>
        {(events ?? []).length === 0 ? (
          <div className="mt-3"><Notice>No activities planned yet.</Notice></div>
        ) : (
          <ul className="mt-3 divide-y divide-navy/10 rounded-2xl bg-white shadow-card">
            {(events ?? []).map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-bold">{e.title}</p>
                  <p className="text-sm text-ink-soft">
                    {new Date(`${e.starts_on}T12:00:00`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
                    {" · "}
                    {(e.child as unknown as { nickname: string } | null)?.nickname ?? "Whole family"}
                    {e.remind && " · Reminder on"}
                  </p>
                </div>
                <form action={deleteFamilyEvent}>
                  <input type="hidden" name="id" value={e.id} />
                  <button className="min-h-11 rounded-full px-4 font-bold text-red-700 hover:bg-red-50">Remove</button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-sm text-ink-soft">Reminder emails are not sent yet; they arrive with email delivery in a later phase.</p>
      </section>
    </Container>
  );
}
