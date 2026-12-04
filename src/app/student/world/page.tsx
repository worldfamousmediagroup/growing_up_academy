import { notFound } from "next/navigation";
import { requireChild } from "@/lib/auth";
import { readAvatar } from "@/lib/avatars";
import { isFlagOn } from "@/lib/catalog";
import { getChildLearning } from "@/lib/student";
import { comfortFromProfile } from "@/world/accessibility/comfort";
import { WorldLoader } from "@/world/components/WorldLoader";

export const metadata = { title: "Academy World" };

/**
 * Academy World (3D Adventure Mode). Optional: Classic Learning Mode stays the
 * main way in, and nothing here is needed to finish any lesson. Hidden until
 * the owner turns on the academy_world flag.
 */
export default async function AcademyWorldPage() {
  const { token, child } = await requireChild();
  if (!(await isFlagOn("academy_world"))) notFound();
  const { profile } = await getChildLearning(token);
  return <WorldLoader nickname={child.nickname} avatar={readAvatar(child.avatar)} baseComfort={comfortFromProfile(profile)} homeHref="/student" />;
}
