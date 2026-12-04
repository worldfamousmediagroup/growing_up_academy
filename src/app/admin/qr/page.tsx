import { AdminTitle, smallButton, smallInput } from "@/components/admin-ui";
import { requireStaff } from "@/lib/auth";
import { publicEnv } from "@/lib/env";
import { qrImage } from "@/lib/qr";
import { createQr, updateQr } from "../actions";

export const metadata = { title: "QR codes" };

export default async function QrAdmin() {
  const { supabase } = await requireStaff(["content_editor"]);
  const { data } = await supabase.from("qr_links").select("code, destination, label, is_active, scan_count").order("created_at");
  const images = await Promise.all((data ?? []).map((q) => qrImage(q.code, publicEnv.siteUrl)));
  return (
    <>
      <AdminTitle title="Book QR codes">
        Printed codes are permanent. Change where a code leads at any time without reprinting. Scans are counted anonymously.
      </AdminTitle>
      <ul className="grid gap-4 lg:grid-cols-2">
        {(data ?? []).map((q, i) => (
          <li key={q.code} className="flex gap-4 rounded-xl bg-white p-4 shadow-card">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={images[i]} alt={`QR code ${q.code}`} width={120} height={120} />
            <form action={updateQr} className="flex-1 space-y-2">
              <p className="font-bold">{q.label || q.code} <span className="font-mono text-sm text-ink-soft">/q/{q.code}</span></p>
              <input type="hidden" name="code" value={q.code} />
              <input name="destination" defaultValue={q.destination} aria-label="Destination" className={`${smallInput} w-full`} />
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_active" defaultChecked={q.is_active} /> Active</label>
                <span className="text-sm text-ink-soft">{q.scan_count} scans</span>
                <button className={smallButton}>Save</button>
              </div>
            </form>
          </li>
        ))}
      </ul>
      <form action={createQr} className="mt-6 flex flex-wrap gap-2 rounded-xl bg-white p-4 shadow-card">
        <input name="code" placeholder="code (e.g. b2)" required pattern="[a-z0-9-]{2,40}" className={smallInput} />
        <input name="destination" placeholder="/books/a-seat-at-the-table/companion" required className={smallInput} />
        <input name="label" placeholder="Label" className={smallInput} />
        <button className={smallButton}>Create code</button>
      </form>
    </>
  );
}
