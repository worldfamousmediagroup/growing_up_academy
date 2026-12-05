import { AdminTitle } from "@/components/admin-ui";
import { EveryAbilityCrewGallery } from "@/components/every-ability-crew-gallery";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "Every Ability Crew drafts" };

/** Staff-only preview of the six DRAFT Every Ability Crew characters. Not shown to children until the owner approves them. */
export default async function EveryAbilityCrewDrafts() {
  await requireStaff(["content_editor", "content_reviewer"]);
  return (
    <>
      <AdminTitle title="Every Ability Crew (drafts)">
        Six draft characters for the Every Ability division, drawn in the current Charm Crew style. Not shown to children until the owner approves them.
        The painted versions will be made later from the character sheets, with review by people with lived experience.
      </AdminTitle>
      <EveryAbilityCrewGallery />
    </>
  );
}
