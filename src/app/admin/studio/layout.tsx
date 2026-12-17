import { Suspense, type ReactNode } from "react";
import { notFound } from "next/navigation";
import { StudioNav, StudioNavList } from "@/components/studio/studio-nav";
import { STUDIO_PAUSED } from "@/lib/studio/constants";

/** Growing Up Academy Animation Studio: a dark production workspace inside the admin center. */
export default function StudioLayout({ children }: { children: ReactNode }) {
  // Paused by Jay: not even the Studio frame shows (pages also check sign-in and the switch).
  if (STUDIO_PAUSED) notFound();
  return (
    <div data-studio-root className="-m-5 min-h-dvh bg-[#0b1220] p-5 text-white sm:-m-8 sm:p-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-gua-baby">Growing Up Academy TV</p>
          <p className="text-xl font-bold text-white">Animation Studio</p>
          <p className="text-sm text-white/60">From imagination to animation, all in one place.</p>
        </div>
      </div>
      <div className="mb-6">
        <Suspense fallback={<StudioNavList />}>
          <StudioNav />
        </Suspense>
      </div>
      {children}
    </div>
  );
}
