import { HomeView } from "@/components/site/home-view";
import { getDivisions, getPlans, getPrograms } from "@/lib/catalog";

export default async function HomePage() {
  const [programs, divisions, plans] = await Promise.all([getPrograms(), getDivisions(), getPlans()]);
  return <HomeView data={{ programs, divisions, plans }} />;
}
