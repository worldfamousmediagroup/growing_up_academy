import { Suspense } from "react";
import { ButtonLink, Button, Card, Container, Notice } from "@/components/ui";
import { acceptInvite } from "@/app/parent/family-access/actions";
import { getAdult } from "@/lib/auth";
import { INVITE_TOKEN, permissionLabel, relationshipLabel } from "@/lib/caregivers";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "You're invited", robots: { index: false } };

type Preview = { inviter: string; relationship: string; children: number; permissions: string[]; email_hint: string; status: "open" | "used" | "expired" | "revoked" };

const CLOSED: Record<string, string> = {
  used: "This invite was already accepted. If that was you, sign in to see the children you help with.",
  expired: "This invite has expired. Please ask for a new link.",
  revoked: "This invite was cancelled. Please ask for a new link.",
};

type Props = { params: Promise<{ token: string }>; searchParams: Promise<{ error?: string }> };

/** Accept an invite to help with a family's children. */
export default function InvitePage(props: Props) {
  return (
    <Container className="max-w-xl py-14">
      <h1 className="text-4xl">You&apos;re invited</h1>
      <Suspense fallback={<Card className="mt-6">Checking your invite…</Card>}>
        <Invite {...props} />
      </Suspense>
    </Container>
  );
}

async function Invite({ params, searchParams }: Props) {
  const { token } = await params;
  const { error } = await searchParams;
  const supabase = await createClient();
  const { data } = INVITE_TOKEN.test(token) ? await supabase.rpc("invite_preview", { p_token: token }) : { data: null };
  const invite = data as Preview | null;
  const adult = invite?.status === "open" ? await getAdult() : null;
  const here = `/invite/${token}`;

  return (
      <Card className="mt-6 space-y-4">
        {!invite ? (
          <Notice tone="error">This invite link is not valid. Please check that you copied all of it.</Notice>
        ) : invite.status !== "open" ? (
          <Notice tone="warning">{CLOSED[invite.status]}</Notice>
        ) : (
          <>
            <p className="text-lg"><b>{invite.inviter}</b> invited you, as a {relationshipLabel(invite.relationship).toLowerCase()}, to help with {invite.children === 1 ? "their child" : `${invite.children} children`} on Growing Up Academy.</p>
            <p>You will be able to: {invite.permissions.map(permissionLabel).join(", ").toLowerCase()}.</p>
            <p className="text-sm text-ink-soft">This invite is for {invite.email_hint}. Use that email address to sign in or create a free account.</p>
            {error === "email" && <Notice tone="error">You are signed in with a different email address. Sign out, then sign in with {invite.email_hint}.</Notice>}
            {error === "invalid" && <Notice tone="error">This invite can no longer be used. Please ask for a new link.</Notice>}
            {adult ? (
              <form action={acceptInvite}>
                <input type="hidden" name="token" value={token} />
                <Button variant="gold">Accept invite</Button>
              </form>
            ) : (
              <div className="flex flex-wrap gap-3">
                <ButtonLink href={`/sign-in?next=${encodeURIComponent(here)}`} variant="gold">Sign in to accept</ButtonLink>
                <ButtonLink href={`/get-started?next=${encodeURIComponent(here)}`} variant="secondary">Create a free account</ButtonLink>
              </div>
            )}
          </>
        )}
      </Card>
  );
}
