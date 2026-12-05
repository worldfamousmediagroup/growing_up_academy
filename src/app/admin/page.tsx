import { AdminMetrics, AdminTitle } from "@/components/admin-ui";
import { Notice } from "@/components/ui";
import { requireStaff } from "@/lib/auth";
import { serverEnv, stripeMode } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/server";

export const metadata = { title: "Admin overview" };

/** Aggregate counts only. No family's personal information is shown here. */
export default async function AdminOverview() {
  const { roles } = await requireStaff();
  const db = createServiceClient();
  const count = async (table: string, filter?: (q: ReturnType<ReturnType<typeof db.from>["select"]>) => unknown) => {
    let q = db.from(table).select("*", { count: "exact", head: true });
    if (filter) q = filter(q) as typeof q;
    return (await q).count ?? 0;
  };
  const [households, children, active, tickets, review, jobs] = await Promise.all([
    count("households"),
    count("child_profiles"),
    count("subscriptions", (q) => q.in("status", ["active", "trialing"])),
    count("support_tickets", (q) => q.eq("status", "open")),
    count("lessons", (q) => q.eq("status", "in_review")),
    count("media_jobs", (q) => q.eq("approval", "proposed")),
  ]);
  const mode = stripeMode(serverEnv().stripeSecretKey);
  const metrics: [string, number, string?][] = [
    ["Families", households],
    ["Child profiles", children],
    ["Paid memberships", active],
    ["Open support tickets", tickets, "/admin/support"],
    ["Lessons waiting for review", review, "/admin/programs"],
    ["Media awaiting approval", jobs, "/admin/media"],
  ];
  return (
    <>
      <AdminTitle title="Overview">Signed in with roles: {roles.join(", ")}.</AdminTitle>
      <div className="mb-6 space-y-2">
        <Notice tone="warning">Development environment. Nothing here is deployed publicly.</Notice>
        <Notice>Billing: {mode === "unconfigured" ? "Stripe is not configured." : mode === "test" ? "Stripe test mode." : "Live keys detected."}</Notice>
      </div>
      <AdminMetrics metrics={metrics} />
    </>
  );
}
