import { AdminTitle, smallButton, smallInput } from "@/components/admin-ui";
import { requireStaff } from "@/lib/auth";
import { updateCampusLocation } from "../actions";

export const metadata = { title: "Campus" };

export default async function CampusAdmin() {
  const { supabase } = await requireStaff(["content_editor"]);
  const { data } = await supabase.from("campus_locations").select("id, slug, name, description, map_x, map_y, is_visible, program:programs(name)").order("sort_order");
  return (
    <>
      <AdminTitle title="Campus">Buildings on the student campus map. Positions are percentages of the map width and height.</AdminTitle>
      <ul className="space-y-2">
        {(data ?? []).map((l) => (
          <li key={l.id} className="rounded-xl bg-white p-4 shadow-card">
            <form action={updateCampusLocation} className="grid gap-2 md:grid-cols-[1fr_2fr_5rem_5rem_auto_auto] md:items-center">
              <input type="hidden" name="id" value={l.id} />
              <input name="name" defaultValue={l.name} aria-label="Name" className={smallInput} />
              <input name="description" defaultValue={l.description} aria-label="Description" className={smallInput} />
              <input name="map_x" type="number" min={0} max={100} defaultValue={l.map_x} aria-label="Map X" className={smallInput} />
              <input name="map_y" type="number" min={0} max={100} defaultValue={l.map_y} aria-label="Map Y" className={smallInput} />
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_visible" defaultChecked={l.is_visible} /> Visible</label>
              <button className={smallButton}>Save</button>
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}
