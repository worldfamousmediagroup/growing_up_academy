import { z } from "zod";
import { ActionMessage, Panel, StudioNotice, StudioTitle, studioButton, studioButtonQuiet, studioInput, studioLabel } from "@/components/studio/ui";
import { dollars } from "@/lib/studio/constants";
import { providerConnected } from "@/lib/studio/providers";
import { requireStudio } from "@/lib/studio/server";
import { sendToDirector } from "../actions";

export const metadata = { title: "AI Director" };

const EXAMPLES = [
  "Create a five-minute episode concept about sharing featuring Jordan, Maya and Cameron.",
  "Write the opening scene. Make it funny.",
  "Make Jordan's reaction more emotional.",
  "Suggest camera angles and lighting for each scene.",
  "Review this episode for age appropriateness and continuity.",
  "Turn this episode into five YouTube Shorts ideas.",
];

export default async function DirectorPage({ searchParams }: { searchParams: Promise<{ episode?: string; saved?: string; error?: string }> }) {
  const [{ supabase: db }, sp] = await Promise.all([requireStudio(), searchParams]);
  const episodeId = z.string().uuid().safeParse(sp.episode).success ? sp.episode! : null;
  const connected = providerConnected("ANTHROPIC_API_KEY");
  const [{ data: episodes }, { data: messages }] = await Promise.all([
    db.from("studio_episodes").select("id, title, episode_number, lesson_id").order("episode_number", { nullsFirst: false }),
    db.from("studio_director_messages").select("id, role, content, cost_cents, created_at").filter("episode_id", episodeId ? "eq" : "is", episodeId).order("created_at").limit(100),
  ]);
  const episode = (episodes ?? []).find((e) => e.id === episodeId);
  return (
    <>
      <StudioTitle eyebrow="AI Director" title={episode ? `AI Director: ${episode.title}` : "AI Director"}>
        A production assistant for the team, not a children&apos;s chatbot. It works only from the approved characters, the series rules, the episode and the curriculum. No child or family information is ever sent.
      </StudioTitle>
      <ActionMessage saved={sp.saved} error={sp.error} />
      {!connected && (
        <div className="mb-5">
          <StudioNotice tone="warn">Not connected yet. The AI Director starts working when the owner adds a Claude API key to the site&apos;s server settings. Until then, messages cannot be sent and nothing is charged.</StudioNotice>
        </div>
      )}
      <div className="grid gap-5 xl:grid-cols-[3fr_1fr]">
        <Panel title="Conversation">
          <form className="mb-4 flex flex-wrap items-end gap-2">
            <label className="block min-w-64 flex-1"><span className={studioLabel}>Working on</span>
              <select name="episode" defaultValue={episodeId ?? ""} className={studioInput}>
                <option value="">General (no episode)</option>
                {(episodes ?? []).map((e) => <option key={e.id} value={e.id}>{e.episode_number ? `${e.episode_number}. ` : ""}{e.title}</option>)}
              </select>
            </label>
            <button className={studioButtonQuiet}>Open</button>
          </form>
          <ol className="mb-4 space-y-3" aria-label="Messages">
            {(messages ?? []).length === 0 && <li className="text-white/70">No messages yet.</li>}
            {(messages ?? []).map((m) => (
              <li key={m.id} className={`rounded-lg p-3 ${m.role === "user" ? "bg-gua-baby/10 ring-1 ring-gua-baby/30" : "bg-white/5 ring-1 ring-white/10"}`}>
                <p className="mb-1 text-xs font-bold uppercase tracking-wide text-white/60">{m.role === "user" ? "You" : "AI Director"}{m.cost_cents != null && ` · ${dollars(m.cost_cents)}`}</p>
                <div className="whitespace-pre-wrap text-sm text-white/90">{m.content}</div>
              </li>
            ))}
          </ol>
          <form action={sendToDirector} className="space-y-3">
            <input type="hidden" name="episode_id" value={episodeId ?? ""} />
            <label className="block"><span className={studioLabel}>Instruction</span>
              <textarea name="message" rows={4} required minLength={2} maxLength={8000} disabled={!connected} placeholder={EXAMPLES[0]} className={studioInput} />
            </label>
            {episode?.lesson_id && (
              <label className="flex min-h-10 items-center gap-2 text-sm text-white/85">
                <input type="checkbox" name="include_lesson" defaultChecked disabled={!connected} className="size-4 accent-gua-baby" /> Include the linked curriculum lesson
              </label>
            )}
            <button className={studioButton} disabled={!connected}>Send to the AI Director</button>
            <p className="text-xs text-white/60">Each reply is checked against the spending limits first and recorded in Cost Management.</p>
          </form>
        </Panel>
        <Panel title="Things you can ask">
          <ul className="space-y-2 text-sm text-white/80">{EXAMPLES.map((x) => <li key={x}>&ldquo;{x}&rdquo;</li>)}</ul>
        </Panel>
      </div>
    </>
  );
}
