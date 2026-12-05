import { AdminMetrics, AdminTitle, smallButton, smallInput, Table } from "@/components/admin-ui";
import { AdminShell } from "@/components/gua/admin-shell";
import { Notice } from "@/components/ui";
import { requireDesignFixtures } from "@/lib/design-fixtures";

export const metadata = { title: "Design fixture: admin", robots: { index: false } };

/** Sample counts and rows for screenshots only (DESIGN_FIXTURES=on). Not real families. */
export default function AdminFixture() {
  requireDesignFixtures();
  return (
    <AdminShell>
      <AdminTitle title="Overview">Signed in with roles: owner.</AdminTitle>
      <div className="mb-6 space-y-2">
        <Notice tone="warning">Development environment. Nothing here is deployed publicly.</Notice>
        <Notice>Billing: Stripe test mode.</Notice>
      </div>
      <AdminMetrics metrics={[["Families", 12], ["Child profiles", 19], ["Paid memberships", 0], ["Open support tickets", 1, "/admin/support"], ["Lessons waiting for review", 3, "/admin/programs"], ["Media awaiting approval", 0, "/admin/media"]]} />
      <h2 className="mb-3 mt-10">Programs</h2>
      <Table head={["Program", "Lessons", "Status"]}>
        {[["Charm School", 12, "Published"], ["Money Masters", 10, "Published"], ["My Everyday Life", 6, "Draft"]].map(([name, n, status]) => (
          <tr key={name as string}><td className="px-4 py-3 font-bold">{name}</td><td className="px-4 py-3">{n}</td><td className="px-4 py-3">{status}</td></tr>
        ))}
      </Table>
      <form className="gua-card mt-8 flex flex-wrap items-end gap-3 p-5">
        <label className="grid gap-1 text-sm font-bold">Search lessons<input className={smallInput} placeholder="Lesson title" /></label>
        <button type="button" className={smallButton}>Search</button>
      </form>
    </AdminShell>
  );
}
