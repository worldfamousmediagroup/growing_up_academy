import Link from "next/link";
import { CalmCorner } from "@/components/calm-corner";
import { requireChild } from "@/lib/auth";

export const metadata = { title: "Calm Corner" };

/**
 * The Calm Corner: a quiet place a child can go whenever they want, and leave
 * whenever they want. Nothing here is scored or saved. It is not a punishment,
 * a treatment or crisis help.
 */
export default async function CalmPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const [{ child }, { from }] = await Promise.all([requireChild(), searchParams]);
  // Only go back to a page inside the student area.
  const back = from && /^\/student(\/[A-Za-z0-9/_-]*)?$/.test(from) && !from.startsWith("/student/calm") ? from : "/student";
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl text-navy">Calm Corner</h1>
        <Link href={back} className="kid-btn kid-btn-sky min-h-14 rounded-full px-6 py-3 text-lg">I&apos;m ready to go back</Link>
      </div>
      <p className="text-xl text-ink">Hi {child.nickname}. This is a quiet place. Stay as long as you like, and leave whenever you want.</p>
      <CalmCorner backHref={back} />
    </div>
  );
}
