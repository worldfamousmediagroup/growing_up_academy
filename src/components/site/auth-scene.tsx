import { CrewCharacter, type CrewSlug } from "@/components/crew";
import { AcademySky } from "@/components/gua/scenery";

/** The illustrated panel beside the log in and registration forms (redesign brief section 11). */
export function AuthScene({ line, crew }: { line: string; crew: [CrewSlug, CrewSlug] }) {
  return (
    <div className="gua-sky relative hidden min-h-[34rem] overflow-hidden rounded-[var(--radius-gua-card)] border-[3px] border-white shadow-[var(--shadow-gua-card)] md:block" aria-hidden="true">
      <AcademySky className="absolute inset-x-0 bottom-0 h-56 w-full" />
      <p className="gua-card absolute left-1/2 top-8 w-[85%] -translate-x-1/2 px-5 py-3 text-center text-xl">{line}</p>
      <div className="absolute inset-x-0 bottom-3 flex items-end justify-between px-4">
        <CrewCharacter slug={crew[0]} size={130} wave />
        <CrewCharacter slug={crew[1]} size={124} mood="cheer" />
      </div>
      <p className="absolute bottom-2 right-3 rounded-full bg-white/85 px-2.5 py-0.5 text-xs font-bold">Draft character art</p>
    </div>
  );
}
