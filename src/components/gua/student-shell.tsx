import Link from "next/link";
import type { ReactNode } from "react";
import { Avatar } from "@/components/avatar";
import { Logo } from "@/components/logo";
import { PaintedMeadow } from "@/components/gua/scenery";
import { CalmCornerButton, PhoneNav, SidebarNav, TabletNav } from "@/components/gua/student-nav";
import { StarBalance } from "@/components/gua/ui";
import type { AvatarChoice } from "@/lib/avatars";

/**
 * The student world's frame, matching the approved dashboard: sky and meadow,
 * the logo and sidebar on the left (desktop), an icon bar on tablets and a
 * bottom bar on phones, with stars, comfort controls and the avatar top right.
 * Presentational only: the layout passes real data in.
 */
export function StudentShellView({
  rootAttributes,
  nickname,
  avatar,
  stars,
  familyDot,
  comfort,
  currentPath,
  children,
}: {
  rootAttributes: Record<string, string>;
  nickname: string;
  avatar: AvatarChoice;
  stars: number;
  familyDot: boolean;
  comfort: ReactNode;
  /** Only for design fixtures, which live outside /student. */
  currentPath?: string;
  children: ReactNode;
}) {
  return (
    <div data-student-root {...rootAttributes} className="gua gua-sky relative min-h-dvh overflow-x-clip">
      <PaintedMeadow className="fixed inset-x-0 bottom-0 z-0 h-24 w-full tab:h-32" />
      <div className="relative z-10 mx-auto max-w-[1680px] desk:grid desk:grid-cols-[290px_minmax(0,1fr)] desk:gap-6 desk:px-5">
        <aside className="hidden desk:flex desk:flex-col desk:gap-5 desk:pb-10 desk:pt-3" aria-label="Academy menu">
          <Link href="/student" className="block rounded-3xl" aria-label="Growing Up Academy home">
            <Logo width={286} priority className="-ml-2 -mt-1" />
          </Link>
          <SidebarNav familyDot={familyDot} currentPath={currentPath} />
          <CalmCornerButton />
        </aside>

        <div className="min-w-0 px-4 pb-32 tab:px-6 desk:px-0 desk:pb-16">
          <header className="flex flex-wrap items-center gap-2 pt-3 tab:gap-3 desk:absolute desk:right-5 desk:top-0 desk:z-20">
            <Link href="/student" className="desk:hidden" aria-label="Growing Up Academy home">
              <Logo width={150} priority className="tab:w-[180px]!" />
            </Link>
            <span className="flex-1" />
            {/* Phones: the comfort controls and the Calm Corner share a second row. */}
            <span className="order-9 h-0 basis-full tab:hidden" aria-hidden="true" />
            <div className="order-10 flex min-w-0 flex-1 tab:hidden">
              <CalmCornerButton className="min-h-12 w-full text-base" />
            </div>
            <div className="order-10 tab:order-none">{comfort}</div>
            <StarBalance stars={stars} />
            <Link href="/student/settings" className="flex items-center rounded-full" aria-label={`${nickname}'s avatar and settings`}>
              <span className="grid place-items-center rounded-full border-4 border-white bg-gradient-to-b from-[#bfe9ff] to-[#7fd0fb] shadow-[0_4px_0_rgb(135_215_250/0.8),0_8px_18px_rgb(16_45_128/0.15)]">
                <Avatar avatar={avatar} size={64} label={`${nickname}'s avatar`} />
              </span>
            </Link>
          </header>
          <div className="mt-3 desk:hidden">
            <TabletNav currentPath={currentPath} />
          </div>
          <div className="mt-4 hidden tab:block desk:hidden">
            <CalmCornerButton className="mx-auto max-w-xs" />
          </div>
          <main id="main" className="mt-4 desk:mt-0">{children}</main>
        </div>
      </div>
      <PhoneNav currentPath={currentPath} />
    </div>
  );
}
