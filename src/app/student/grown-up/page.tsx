import { ExitChildModeForm } from "@/components/exit-child-mode";
import { PageTitle } from "@/components/gua/ui";
import { switchKid } from "@/app/kids/actions";
import { requireChild } from "@/lib/auth";
import { createPublicClient } from "@/lib/supabase/server";

export const metadata = { title: "For grown-ups" };

/** The only way out of child mode: the parent's password. */
export default async function GrownUpPage() {
  const { token } = await requireChild();
  const { data: via } = await createPublicClient().rpc("child_session_via", { token });
  return (
    <div className="mx-auto max-w-md space-y-4 rounded-3xl bg-white p-8 shadow-card">
      {via === "kid" && (
        <form action={switchKid} className="space-y-2 rounded-2xl bg-gua-soft-blue p-4">
          <p className="font-semibold">Done for now, or someone else&apos;s turn?</p>
          <button className="gua-btn gua-btn-blue gua-btn-sm">Sign out / switch kid</button>
        </form>
      )}
      <PageTitle icon="family" title="Grown-ups only" />
      <p className="text-ink-soft">To open the parent area, the grown-up who opened the academy on this device enters their password.</p>
      <ExitChildModeForm />
    </div>
  );
}
