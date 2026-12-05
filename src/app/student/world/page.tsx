import Link from "next/link";
import { notFound } from "next/navigation";
import { requireChild } from "@/lib/auth";
import { readAvatar } from "@/lib/avatars";
import { lockMessage } from "@/lib/campus-unlock";
import { getCampus, getChildLearning, getWorldState } from "@/lib/student";
import type { CampusPlace } from "@/world/campus";
import { comfortFromProfile } from "@/world/accessibility/comfort";
import { WorldLoader } from "@/world/components/WorldLoader";
import { getMission, MISSION_ORDER } from "@/world/missions";

export const metadata = { title: "Academy World" };

const CARDS = "/student/world/cards/";

/**
 * Academy World (3D Adventure Mode). Optional: Classic Learning Mode stays the
 * main way in, and nothing here is needed to finish any lesson. Hidden until
 * the owner turns on the academy_world flag; a grown-up can turn 3D off for
 * one child, and the mission then plays as picture cards.
 */
export default async function AcademyWorldPage() {
  const { token, child } = await requireChild();
  const world = await getWorldState(token);
  if (!world.open) notFound();
  // Every published adventure this child may play, starter adventure first.
  const missions = MISSION_ORDER.flatMap((slug) => {
    const saved = world.missions.find((m) => m.slug === slug);
    return saved && getMission(slug) ? [{ slug, nextStep: saved.next_step, timesCompleted: saved.times_completed, locked: saved.locked }] : [];
  });
  if (!world.three_d) {
    const open = missions.filter((m) => !m.locked);
    return (
      <div className="mx-auto max-w-xl space-y-4 rounded-[2rem] border-4 border-white bg-white p-8 text-center shadow-card">
        <h1 className="kid-font text-3xl font-semibold text-navy">3D Academy World is resting today</h1>
        <p className="text-lg text-ink">Your grown-up chose picture cards for now. You can still play the adventures!</p>
        <ul className="grid gap-3">
          {open.map((m) => (
            <li key={m.slug}>
              <Link href={`${CARDS}${m.slug}`} className="kid-btn kid-btn-sun inline-flex min-h-14 items-center rounded-full px-6 text-lg" aria-label={`Play ${getMission(m.slug)!.title} with picture cards`}>
                <span aria-hidden="true">{getMission(m.slug)!.reward.icon}&nbsp;</span>
                {getMission(m.slug)!.title}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  const [{ profile }, { places, charm }] = await Promise.all([getChildLearning(token), getCampus({ premium: child.premium, token })]);
  // Same doors, same rules and same words as the 2D campus.
  const campus: CampusPlace[] = places.map((p) => ({
    slug: p.slug,
    name: p.name,
    description: p.description ?? "",
    state: p.state,
    message: p.state === "locked" ? lockMessage(p.needs, charm) : null,
    needsCharm: p.needs.includes("charm"),
    href: `/student/place/${p.slug}`,
  }));
  return (
    <WorldLoader
      nickname={child.nickname}
      avatar={readAvatar(child.avatar)}
      baseComfort={comfortFromProfile(profile)}
      homeHref="/student"
      cardsBase={CARDS}
      campus={campus}
      missions={missions}
    />
  );
}
