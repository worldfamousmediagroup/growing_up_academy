import Link from "next/link";
import { SetPasswordForm } from "@/components/auth-forms";
import { DeleteAccountForm, DisplayNameForm, NotificationForm } from "@/components/parent-forms";
import { Button, Card, Container } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { revokeConsent } from "../actions";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const adult = await requireParent();
  const supabase = await createClient();
  const [{ data: prefs }, { data: consents }, { data: children }] = await Promise.all([
    supabase.from("notification_preferences").select("approval_emails, weekly_report, product_news").eq("user_id", adult.id).maybeSingle(),
    supabase.from("consent_records").select("id, notice_version, method, signer_name, granted_at, revoked_at").eq("household_id", adult.householdId).order("granted_at", { ascending: false }),
    supabase.from("child_profiles").select("id, nickname").eq("household_id", adult.householdId),
  ]);
  const date = (d: string) => new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  return (
    <Container className="max-w-3xl space-y-6 py-10">
      <h1 className="text-4xl">Settings</h1>
      <Card className="space-y-2">
        <h2 className="text-2xl">Your account</h2>
        <p className="text-ink-soft">Signed in as {adult.email}</p>
        <DisplayNameForm name={adult.displayName} />
      </Card>
      <Card id="password" className="space-y-3">
        <h2 className="text-2xl">Password</h2>
        <p className="text-ink-soft">Set or change the password you use to sign in. If you came here from a reset email, choose your new password below.</p>
        <SetPasswordForm />
      </Card>
      <Card className="space-y-3">
        <h2 className="text-2xl">Notifications</h2>
        <NotificationForm prefs={prefs ?? { approval_emails: true, weekly_report: true, product_news: false }} />
      </Card>
      <Card className="space-y-3">
        <h2 className="text-2xl">Parental consent</h2>
        {(consents ?? []).length === 0 && <p className="text-ink-soft">No consent recorded yet.</p>}
        <ul className="space-y-2">
          {(consents ?? []).map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-ivory p-4">
              <span>
                Signed by {c.signer_name} on {date(c.granted_at)} (notice {c.notice_version})
                {c.revoked_at && <strong> · revoked {date(c.revoked_at)}</strong>}
              </span>
              {!c.revoked_at && adult.householdRole === "owner" && (
                <form action={revokeConsent}>
                  <input type="hidden" name="id" value={c.id} />
                  <Button variant="danger">Revoke</Button>
                </form>
              )}
            </li>
          ))}
        </ul>
        <p className="text-sm text-ink-soft">Revoking consent stops new child profiles from being created. To remove existing information, delete each child&apos;s profile below.</p>
      </Card>
      <Card className="space-y-3">
        <h2 className="text-2xl">Your family&apos;s data</h2>
        <a href="/api/account/export" className="inline-flex min-h-11 items-center rounded-full bg-white px-5 font-bold text-navy ring-1 ring-navy/15">Download all our data (JSON)</a>
        {(children ?? []).length > 0 && (
          <ul className="space-y-1 pt-2">
            {(children ?? []).map((c) => (
              <li key={c.id}>
                <Link href={`/parent/children/${c.id}`} className="font-bold text-royal underline">Edit or delete {c.nickname}&apos;s profile</Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card className="space-y-3 ring-red-200">
        <h2 className="text-2xl">Delete your account</h2>
        <p className="text-ink-soft">
          {adult.householdRole === "owner"
            ? "This permanently deletes your account, your household, every child profile and all progress."
            : "This permanently deletes your account. The household and its children stay with its owner."}
        </p>
        <DeleteAccountForm />
      </Card>
    </Container>
  );
}
