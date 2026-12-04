import { AdminTitle, smallButton, smallInput } from "@/components/admin-ui";
import { Notice } from "@/components/ui";
import { requireStaff } from "@/lib/auth";
import { updatePlan } from "../actions";

export const metadata = { title: "Plans" };

export default async function PlansAdmin() {
  const { supabase } = await requireStaff(["owner"]);
  const { data } = await supabase.from("plans").select("id, slug, name, description, max_children, is_active, is_public, is_free, plan_prices(id, interval, amount_cents, stripe_price_id)").order("sort_order");
  return (
    <>
      <AdminTitle title="Plans and prices">Membership plans are data, not code. Changing a price here does not charge anyone.</AdminTitle>
      <div className="mb-4"><Notice>When live billing is authorized, each price is mirrored to a Stripe price. Until then checkout uses test mode only.</Notice></div>
      <ul className="space-y-3">
        {(data ?? []).map((p) => {
          const price = p.plan_prices?.[0];
          return (
            <li key={p.id} className="rounded-xl bg-white p-4 shadow-card">
              <form action={updatePlan} className="grid gap-2 lg:grid-cols-[1fr_2fr_6rem_7rem_auto_auto_auto] lg:items-center">
                <input type="hidden" name="id" value={p.id} />
                <input type="hidden" name="price_id" value={price?.id ?? ""} />
                <input name="name" defaultValue={p.name} aria-label="Name" className={smallInput} />
                <input name="description" defaultValue={p.description} aria-label="Description" className={smallInput} />
                <input name="max_children" type="number" min={0} max={50} defaultValue={p.max_children} aria-label="Child profiles" className={smallInput} />
                <label className="flex items-center gap-1 text-sm">$<input name="amount" type="number" step="0.01" min={0} defaultValue={price ? (price.amount_cents / 100).toFixed(2) : "0"} disabled={!price} aria-label="Price" className={`${smallInput} w-full`} /></label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_active" defaultChecked={p.is_active} /> Active</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_public" defaultChecked={p.is_public} /> Listed</label>
                <button className={smallButton}>Save</button>
              </form>
              <p className="mt-1 text-xs text-ink-soft">{price ? `per ${price.interval}` : "free"} · Stripe price: {price?.stripe_price_id ?? "not linked (test checkout uses inline pricing)"}</p>
            </li>
          );
        })}
      </ul>
    </>
  );
}
