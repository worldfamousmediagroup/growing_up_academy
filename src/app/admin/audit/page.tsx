import { AdminTitle, Table } from "@/components/admin-ui";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "Audit log" };

export default async function AuditAdmin() {
  const { supabase } = await requireStaff(["owner"]);
  const { data } = await supabase.from("audit_log").select("id, actor, action, target_type, target_id, details, created_at").order("created_at", { ascending: false }).limit(200);
  return (
    <>
      <AdminTitle title="Audit log">Every administrative change and every consent, child and account change. Entries cannot be edited or deleted.</AdminTitle>
      <Table head={["When", "Action", "Target", "Details", "Actor"]}>
        {(data ?? []).map((e) => (
          <tr key={e.id} className="align-top">
            <td className="px-4 py-2 whitespace-nowrap">{new Date(e.created_at).toLocaleString("en-US")}</td>
            <td className="px-4 py-2 font-mono">{e.action}</td>
            <td className="px-4 py-2">{e.target_type} <span className="font-mono text-xs text-ink-soft">{e.target_id}</span></td>
            <td className="max-w-xs px-4 py-2 font-mono text-xs break-all">{JSON.stringify(e.details)}</td>
            <td className="px-4 py-2 font-mono text-xs">{e.actor?.slice(0, 8)}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
