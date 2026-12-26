import Link from "next/link";
import { CalmCorner } from "@/components/calm-corner";
import { requireChild } from "@/lib/auth";
import { Icon } from "@/components/gua/icons";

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
      {/* On desktop the shell's stars and avatar float top right, so the button goes under the title. */}
      <div className="flex flex-wrap items-center justify-between gap-3 desk:flex-col desk:items-start desk:gap-6">
        <h1 className="flex items-center gap-3 text-[2.4rem] tab:text-[3rem]"><Icon name="lotus" size={64} />Calm Corner</h1>
        <Link href={back} className="gua-btn gua-btn-blue">I&apos;m ready to go back</Link>
      </div>
      <p className="text-xl text-ink">Hi {child.nickname}. This is a quiet place. Stay as long as you like, and leave whenever you want.</p>
      <CalmCorner backHref={back} />
    </div>
  );
}
