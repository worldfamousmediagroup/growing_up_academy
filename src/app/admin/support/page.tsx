import { AdminTitle, smallButton, smallInput, Table } from "@/components/admin-ui";
import { requireStaff } from "@/lib/auth";
import { updateTicket } from "../actions";

export const metadata = { title: "Support" };

export default async function SupportAdmin() {
  const { supabase } = await requireStaff(["support"]);
  const { data } = await supabase.from("support_tickets").select("id, name, email, topic, message, status, created_at").order("created_at", { ascending: false }).limit(100);
  return (
    <>
      <AdminTitle title="Support tickets">Messages from the contact and school inquiry forms. Reply by email from the support inbox.</AdminTitle>
      <Table head={["Received", "From", "Topic", "Message", "Status"]}>
        {(data ?? []).map((t) => (
          <tr key={t.id} className="align-top">
            <td className="px-4 py-3 whitespace-nowrap">{new Date(t.created_at).toLocaleDateString("en-US")}</td>
            <td className="px-4 py-3">{t.name}<br /><span className="text-ink-soft">{t.email}</span></td>
            <td className="px-4 py-3">{t.topic}</td>
            <td className="max-w-md px-4 py-3 whitespace-pre-wrap">{t.message}</td>
            <td className="px-4 py-3">
              <form action={updateTicket} className="flex gap-2">
                <input type="hidden" name="id" value={t.id} />
                <select name="status" defaultValue={t.status} aria-label="Status" className={smallInput}>
                  <option value="open">Open</option><option value="answered">Answered</option><option value="closed">Closed</option>
                </select>
                <button className={smallButton}>Save</button>
              </form>
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
