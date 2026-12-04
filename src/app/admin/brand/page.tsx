import Image from "next/image";
import { AdminTitle } from "@/components/admin-ui";
import { Notice, StatusPill } from "@/components/ui";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "Brand assets" };

export default async function BrandAdmin() {
  const { supabase } = await requireStaff();
  const { data } = await supabase.from("brand_assets").select("id, kind, title, path, approval, notes, approved_at").order("created_at");
  return (
    <>
      <AdminTitle title="Brand assets">Only approved files are used on the site. The approved logo is never altered.</AdminTitle>
      <div className="mb-4"><Notice>Favicon, app icon, horizontal and light-background versions are not created yet. Each needs the owner&apos;s approval before it is made or used.</Notice></div>
      <ul className="grid gap-4 md:grid-cols-2">
        {(data ?? []).map((a) => (
          <li key={a.id} className="rounded-xl bg-white p-4 shadow-card">
            <div className="flex items-center justify-between gap-2"><p className="font-bold">{a.title}</p><StatusPill status={a.approval} /></div>
            <p className="font-mono text-xs text-ink-soft">{a.path}</p>
            {a.path.startsWith("/brand/") && (
              <div className="mt-3 rounded-lg bg-midnight p-3"><Image src={a.path} alt={a.title} width={300} height={200} className="h-auto w-full max-w-xs" /></div>
            )}
            {a.notes && <p className="mt-2 text-sm text-ink-soft">{a.notes}</p>}
          </li>
        ))}
      </ul>
    </>
  );
}
