import { CrewCharacter, EA_CREW, type EaCrewSlug } from "@/components/crew";
import { EA_CREW_SHEETS } from "@/lib/every-ability-crew";

/** The six DRAFT Every Ability Crew characters with their sheets. Staff preview and design fixture only. */
export function EveryAbilityCrewGallery() {
  const slugs = Object.keys(EA_CREW) as EaCrewSlug[];
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-center gap-2 rounded-2xl bg-gradient-to-b from-sky/20 to-white p-6" aria-hidden="true">
        {slugs.map((s, i) => <CrewCharacter key={s} slug={s} size={190} wave={i === 1} mood={i === 4 ? "cheer" : "happy"} />)}
      </div>
      <ul className="grid gap-4 md:grid-cols-2">
        {slugs.map((s) => {
          const sheet = EA_CREW_SHEETS[s];
          return (
            <li key={s} className="flex gap-4 rounded-xl bg-white p-4 shadow-card">
              <CrewCharacter slug={s} size={170} label={`${EA_CREW[s].name}, draft drawing`} />
              <div className="space-y-1 text-sm">
                <p className="text-lg font-bold">{EA_CREW[s].name}, {sheet.age} <span className="ml-1 rounded-full bg-sun/30 px-2 py-0.5 text-xs font-bold">Draft</span></p>
                <p><b>Uses:</b> {sheet.device}</p>
                <p><b>Personality:</b> {sheet.personality}</p>
                <p><b>Loves:</b> {sheet.loves}</p>
                <p><b>Shows children:</b> {sheet.teaches}</p>
                <p className="italic">&ldquo;{sheet.quote}&rdquo;</p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
