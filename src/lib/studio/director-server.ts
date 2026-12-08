import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { checkBudget } from "./budget";
import { buildDirectorSystem, type DirectorCharacter } from "./director";
import { claudeCents, DIRECTOR_MODEL } from "./pricing";
import { dollars, statusLabel } from "./constants";
import { loadBudget, loadSpent, studioAudit, type requireStudio } from "./server";

type Studio = Awaited<ReturnType<typeof requireStudio>>;
type Result = { ok: true; cost: string } | { ok: false; reason: string };

const MAX_OUTPUT_TOKENS = 16000;
const HISTORY_MESSAGES = 20;

/** Plain text from a lesson's content blocks (curriculum only). */
function lessonText(body: unknown): string {
  const out: string[] = [];
  const walk = (v: unknown) => {
    if (typeof v === "string") out.push(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") Object.entries(v).forEach(([k, x]) => k !== "type" && k !== "image" && walk(x));
  };
  walk(body);
  return out.join("\n");
}

/**
 * Sends one instruction to the AI Director (Claude) with the approved
 * production material, after checking the spending limits. Records both
 * messages and the cost. Only production data is ever sent: characters,
 * series, episode, and one curriculum lesson if asked.
 */
export async function askDirector(studio: Studio, message: string, episodeId: string | null, includeLesson: boolean): Promise<Result> {
  const { supabase: db, adult } = studio;
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) return { ok: false, reason: "The AI Director is not connected yet. It starts working when the owner adds a Claude API key (see Settings)." };

  const [{ data: characters }, episodeRow, history] = await Promise.all([
    db.from("characters").select("name, age, role, personality, growth_area, signature_quote, sort_order").order("sort_order"),
    episodeId
      ? db.from("studio_episodes").select("*, studio_series(title, age_min, age_max, animation_style, production_guidelines, educational_objectives), programs(name), lessons(title, body)").eq("id", episodeId).maybeSingle()
      : Promise.resolve({ data: null }),
    db.from("studio_director_messages").select("role, content").filter("episode_id", episodeId ? "eq" : "is", episodeId ?? null).order("created_at", { ascending: false }).limit(HISTORY_MESSAGES),
  ]);
  const ep = episodeRow.data as null | {
    title: string; synopsis: string; educational_topic: string; educational_objectives: string[]; target_seconds: number; environment: string;
    status: string; cast_character_ids: string[];
    studio_series: { title: string; age_min: number; age_max: number; animation_style: string; production_guidelines: string; educational_objectives: string[] } | null;
    programs: { name: string } | null; lessons: { title: string; body: unknown } | null;
  };
  if (episodeId && !ep) return { ok: false, reason: "That episode no longer exists." };

  const crew: DirectorCharacter[] = (characters ?? []).map((c) => ({ name: c.name, age: c.age, role: c.role, personality: c.personality ?? [], growthArea: c.growth_area, quote: c.signature_quote }));
  let castNames: string[] = [];
  if (ep?.cast_character_ids?.length) {
    const { data: cast } = await db.from("characters").select("name").in("id", ep.cast_character_ids);
    castNames = (cast ?? []).map((c) => c.name);
  }
  const system = buildDirectorSystem({
    characters: crew,
    series: ep?.studio_series
      ? { title: ep.studio_series.title, ageMin: ep.studio_series.age_min, ageMax: ep.studio_series.age_max, animationStyle: ep.studio_series.animation_style, guidelines: ep.studio_series.production_guidelines, objectives: ep.studio_series.educational_objectives }
      : null,
    episode: ep
      ? { title: ep.title, synopsis: ep.synopsis, topic: ep.educational_topic, objectives: ep.educational_objectives, targetSeconds: ep.target_seconds, environment: ep.environment, cast: castNames, status: statusLabel(ep.status), program: ep.programs?.name ?? null }
      : null,
    lesson: includeLesson && ep?.lessons ? { title: ep.lessons.title, text: lessonText(ep.lessons.body) } : null,
  });
  const messages: Anthropic.MessageParam[] = [...(history.data ?? []).reverse().map((m) => ({ role: m.role as "user" | "assistant", content: m.content })), { role: "user", content: message }];

  // Budget check on a pessimistic estimate: every character a token, a full reply.
  const inputEstimate = Math.ceil((system.length + messages.reduce((t, m) => t + String(m.content).length, 0)) / 3);
  const estimate = claudeCents(inputEstimate, MAX_OUTPUT_TOKENS);
  const [limits, spent] = await Promise.all([loadBudget(db), loadSpent(db, episodeId)]);
  const decision = checkBudget(estimate, spent, limits);
  if (!decision.allowed) return { ok: false, reason: `${decision.reason} The AI Director did not run.` };

  const client = new Anthropic({ apiKey });
  let reply: string;
  let usage: { input_tokens: number; output_tokens: number };
  try {
    // Server-side fallback: if the model declines, the API retries on a fallback model in the same call.
    const response = await client.beta.messages.create({
      model: DIRECTOR_MODEL,
      max_tokens: MAX_OUTPUT_TOKENS,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium" },
      system,
      messages,
    });
    if (response.stop_reason === "refusal") return { ok: false, reason: "The AI Director declined that request. Try rewording it." };
    reply = response.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n").trim();
    usage = response.usage;
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) return { ok: false, reason: "The Claude API key was refused. Check it in the hosting settings." };
    if (error instanceof Anthropic.RateLimitError) return { ok: false, reason: "The AI Director is busy. Try again in a minute." };
    return { ok: false, reason: "The AI Director could not be reached. Nothing was charged for this attempt." };
  }
  if (!reply) return { ok: false, reason: "The AI Director returned an empty reply." };

  const cost = claudeCents(usage.input_tokens, usage.output_tokens);
  await db.from("studio_director_messages").insert([
    { episode_id: episodeId, role: "user", content: message, created_by: adult.id },
    { episode_id: episodeId, role: "assistant", content: reply.slice(0, 60000), model: DIRECTOR_MODEL, input_tokens: usage.input_tokens, output_tokens: usage.output_tokens, cost_cents: cost, created_by: adult.id },
  ]);
  await db.from("studio_cost_ledger").insert({ category: "script", provider: "anthropic", description: "AI Director reply", amount_cents: cost, episode_id: episodeId, created_by: adult.id });
  await studioAudit(db, "studio.director.asked", "studio_episode", episodeId ?? "none", { cost_cents: cost });
  return { ok: true, cost: dollars(cost) };
}
