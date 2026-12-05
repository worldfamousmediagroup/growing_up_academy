import { ExitChildModeForm } from "@/components/exit-child-mode";
import { PageTitle } from "@/components/gua/ui";

export const metadata = { title: "For grown-ups" };

/** The only way out of child mode: the parent's password. */
export default function GrownUpPage() {
  return (
    <div className="mx-auto max-w-md space-y-4 rounded-3xl bg-white p-8 shadow-card">
      <PageTitle icon="family" title="Grown-ups only" />
      <p className="text-ink-soft">To open the parent area, the grown-up who opened the academy on this device enters their password.</p>
      <ExitChildModeForm />
    </div>
  );
}
