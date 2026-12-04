import Link from "next/link";
import { CaregiverInviteForm } from "@/components/caregiver-invite-form";
import { Button, Card, Container, Notice } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { type CaregiverChild, permissionLabel, relationshipLabel } from "@/lib/caregivers";
import { createClient } from "@/lib/supabase/server";
import { cancelInvite, removeCaregiver } from "./actions";

export const metadata = { title: "Family access" };

const SAVED: Record<string, string> = { cancelled: "Invite cancelled. The link no longer works.", removed: "Removed. They can no longer see your children.", left: "You no longer help with that family." };
const date = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** Invite grandparents, sitters and other helpers, and see who has access. */
export default async function FamilyAccessPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const adult = await requireParent();
  const { saved } = await searchParams;
  const supabase = await createClient();
  const [{ data: kids }, { data: invites }, { data: helpers }, { data: helping }] = await Promise.all([
    supabase.from("child_profiles").select("id, nickname").eq("household_id", adult.householdId).order("created_at"),
    supabase.from("household_invites").select("id, email, relationship, child_ids, expires_at")
      .eq("household_id", adult.householdId).is("accepted_at", null).is("revoked_at", null).gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }),
    supabase.from("household_caregivers").select("id, relationship, child_ids, permissions, created_at, invite:household_invites(email)")
      .eq("household_id", adult.householdId).is("revoked_at", null).order("created_at"),
    supabase.rpc("caregiver_children"),
  ]);
  const names = (ids: string[]) => ids.map((id) => (kids ?? []).find((k) => k.id === id)?.nickname).filter(Boolean).join(", ");
  const families = new Map<string, CaregiverChild[]>();
  for (const c of (helping ?? []) as CaregiverChild[]) families.set(c.caregiver_id, [...(families.get(c.caregiver_id) ?? []), c]);

  return (
    <Container className="max-w-4xl space-y-8 py-10">
      <div>
        <h1 className="text-4xl">Family access</h1>
        <p className="mt-2 text-ink-soft">Invite a grandparent, sitter or another grown-up to follow along and cheer your child on. You choose what they can see, and you can remove them at any time.</p>
      </div>
      {saved && SAVED[saved] && <Notice tone="success">{SAVED[saved]}</Notice>}

      <Card className="space-y-4">
        <h2 className="text-2xl">Invite a helper</h2>
        {(kids ?? []).length === 0 ? <p className="text-ink-soft">Add a child first, then invite helpers.</p> : <CaregiverInviteForm kids={kids ?? []} />}
      </Card>

      <section className="space-y-3" aria-labelledby="helpers">
        <h2 id="helpers" className="text-2xl">Helpers</h2>
        {(helpers ?? []).length === 0 && (invites ?? []).length === 0 && <p className="text-ink-soft">No one else has access yet.</p>}
        <ul className="divide-y divide-navy/10 rounded-2xl bg-white shadow-card">
          {(helpers ?? []).map((h) => (
            <li key={h.id} className="flex flex-wrap items-center gap-3 p-4">
              <span className="flex-1">
                <b>{(h.invite as unknown as { email: string } | null)?.email ?? "Helper"}</b> · {relationshipLabel(h.relationship)}
                <span className="block text-sm text-ink-soft">{names(h.child_ids)} · {h.permissions.map(permissionLabel).join(", ")}</span>
              </span>
              <form action={removeCaregiver}><input type="hidden" name="id" value={h.id} /><Button variant="secondary" aria-label={`Remove ${(h.invite as unknown as { email: string } | null)?.email ?? "helper"}`}>Remove</Button></form>
            </li>
          ))}
          {(invites ?? []).map((i) => (
            <li key={i.id} className="flex flex-wrap items-center gap-3 p-4">
              <span className="flex-1">
                <b>{i.email}</b> · {relationshipLabel(i.relationship)} <span className="rounded-full bg-gold/30 px-2 text-xs font-bold">Invite sent</span>
                <span className="block text-sm text-ink-soft">{names(i.child_ids)} · link works until {date(i.expires_at)}</span>
              </span>
              <form action={cancelInvite}><input type="hidden" name="id" value={i.id} /><Button variant="secondary" aria-label={`Cancel invite for ${i.email}`}>Cancel invite</Button></form>
            </li>
          ))}
        </ul>
      </section>

      {families.size > 0 && (
        <section className="space-y-3" aria-labelledby="helping">
          <h2 id="helping" className="text-2xl">Families you help</h2>
          <ul className="divide-y divide-navy/10 rounded-2xl bg-white shadow-card">
            {[...families.entries()].map(([id, list]) => (
              <li key={id} className="flex flex-wrap items-center gap-3 p-4">
                <span className="flex-1"><b>{list[0].family}</b>: {list.map((c) => <Link key={c.child_id} href={`/parent/helping/${c.child_id}`} className="mr-2 text-royal underline">{c.nickname}</Link>)}</span>
                <form action={removeCaregiver}><input type="hidden" name="id" value={id} /><input type="hidden" name="leave" value="1" /><Button variant="secondary">Stop helping</Button></form>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Container>
  );
}
