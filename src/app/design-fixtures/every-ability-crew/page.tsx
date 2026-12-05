import { EveryAbilityCrewGallery } from "@/components/every-ability-crew-gallery";
import { requireDesignFixtures } from "@/lib/design-fixtures";

export const metadata = { title: "Design fixture: Every Ability Crew drafts", robots: { index: false } };

export default function EveryAbilityCrewFixture() {
  requireDesignFixtures();
  return <div className="mx-auto max-w-5xl p-6"><EveryAbilityCrewGallery /></div>;
}
