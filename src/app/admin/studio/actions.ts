"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStudio, studioAudit } from "@/lib/studio/server";
import { ASSET_CATEGORIES, COST_CATEGORIES, EPISODE_KINDS, EPISODE_STATUSES, type EpisodeStatus } from "@/lib/studio/constants";
import { canSetEpisodeStatus } from "@/lib/studio/status";
import { askDirector } from "@/lib/studio/director-server";

/**
 * Animation Studio actions. Each one checks the staff role and the Studio
 * switch on the server; the database checks again with row-level security.
 * Nothing here publishes, uploads or spends money except the AI Director,
 * which checks the budget first and only runs when a Claude key is set.
 */

const back = (path: string, kind: "saved" | "error", message: string): never =>
  redirect(`${path}${path.includes("?") ? "&" : "?"}${kind}=${encodeURIComponent(message)}`);

const text = (max: number) => z.string().trim().max(max);
const lines = (form: FormData, key: string, max = 20) =>
  String(form.get(key) ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, max)
    .map((l) => l.slice(0, 200));
const optionalUuid = z.union([z.literal(""), z.string().uuid()]).transform((v) => (v === "" ? null : v));
const cents = z.union([z.literal(""), z.coerce.number().min(0).max(10_000_000)]).transform((v) => (v === "" ? null : Math.round(Number(v) * 100)));

// ---------------------------------------------------------------- Series

export async function createSeries(form: FormData) {
  const { supabase, adult } = await requireStudio();
  const parsed = z
    .object({
      title: z.string().trim().min(2).max(120),
      slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,60}$/),
      description: text(2000),
    })
    .safeParse({ title: form.get("title"), slug: form.get("slug"), description: form.get("description") ?? "" });
  if (!parsed.success) back("/admin/studio/series", "error", "Give the series a title and a short web name (lowercase letters, numbers and dashes).");
  const { data, error } = await supabase.from("studio_series").insert({ ...parsed.data!, created_by: adult.id }).select("id, slug").single();
  if (error || !data) back("/admin/studio/series", "error", "That web name is already used by another series.");
  await studioAudit(supabase, "studio.series.created", "studio_series", data!.id);
  revalidatePath("/admin/studio", "layout");
  redirect(`/admin/studio/series/${data!.slug}?saved=${encodeURIComponent("Series created.")}`);
}

export async function updateSeries(form: FormData) {
  const { supabase } = await requireStudio();
  const slug = String(form.get("slug") ?? "");
  const path = `/admin/studio/series/${slug}`;
  const parsed = z
    .object({
      id: z.string().uuid(),
      title: z.string().trim().min(2).max(120),
      description: text(2000),
      age_min: z.coerce.number().int().min(2).max(18),
      age_max: z.coerce.number().int().min(2).max(18),
      animation_style: text(1000),
      theme_song_notes: text(1000),
      opening_notes: text(1000),
      closing_notes: text(1000),
      production_guidelines: text(4000),
    })
    .safeParse(Object.fromEntries(["id", "title", "description", "age_min", "age_max", "animation_style", "theme_song_notes", "opening_notes", "closing_notes", "production_guidelines"].map((k) => [k, form.get(k) ?? ""])));
  if (!parsed.success || parsed.data.age_min > parsed.data.age_max) back(path, "error", "Check the title and the age range.");
  const { id, ...fields } = parsed.data!;
  const cast = form.getAll("cast").map(String).filter((v) => z.string().uuid().safeParse(v).success);
  const { error } = await supabase
    .from("studio_series")
    .update({ ...fields, educational_objectives: lines(form, "educational_objectives"), cast_character_ids: cast })
    .eq("id", id);
  if (error) back(path, "error", "The series could not be saved.");
  await studioAudit(supabase, "studio.series.updated", "studio_series", id);
  revalidatePath(path);
  back(path, "saved", "Series saved.");
}

export async function createSeason(form: FormData) {
  const { supabase } = await requireStudio();
  const slug = String(form.get("slug") ?? "");
  const path = `/admin/studio/series/${slug}`;
  const parsed = z
    .object({ seriesId: z.string().uuid(), number: z.coerce.number().int().min(1).max(99), title: text(120) })
    .safeParse({ seriesId: form.get("seriesId"), number: form.get("number"), title: form.get("title") ?? "" });
  if (!parsed.success) back(path, "error", "Give the season a number from 1 to 99.");
  const { error } = await supabase.from("studio_seasons").insert({ series_id: parsed.data!.seriesId, number: parsed.data!.number, title: parsed.data!.title || `Season ${parsed.data!.number}` });
  if (error) back(path, "error", "That season number already exists.");
  revalidatePath(path);
  back(path, "saved", "Season added.");
}

// ---------------------------------------------------------------- Episodes

const kinds = EPISODE_KINDS.map(([k]) => k) as [string, ...string[]];
const statuses = EPISODE_STATUSES.map(([k]) => k) as [EpisodeStatus, ...EpisodeStatus[]];

export async function createEpisode(form: FormData) {
  const { supabase, adult } = await requireStudio();
  const slug = String(form.get("slug") ?? "");
  const path = `/admin/studio/series/${slug}`;
  const parsed = z
    .object({
      seriesId: z.string().uuid(),
      seasonId: optionalUuid,
      episodeNumber: z.union([z.literal(""), z.coerce.number().int().min(1).max(999)]).transform((v) => (v === "" ? null : Number(v))),
      kind: z.enum(kinds),
      title: z.string().trim().min(2).max(160),
    })
    .safeParse({ seriesId: form.get("seriesId"), seasonId: form.get("seasonId") ?? "", episodeNumber: form.get("episodeNumber") ?? "", kind: form.get("kind") ?? "episode", title: form.get("title") });
  if (!parsed.success) back(path, "error", "Give the episode a title.");
  const d = parsed.data!;
  const { data, error } = await supabase
    .from("studio_episodes")
    .insert({ series_id: d.seriesId, season_id: d.seasonId, episode_number: d.episodeNumber, kind: d.kind, title: d.title, created_by: adult.id })
    .select("id")
    .single();
  if (error || !data) back(path, "error", "That episode number is already used in this season.");
  await studioAudit(supabase, "studio.episode.created", "studio_episode", data!.id);
  revalidatePath(path);
  redirect(`/admin/studio/episodes/${data!.id}?saved=${encodeURIComponent("Episode created.")}`);
}

export async function updateEpisode(form: FormData) {
  const { supabase, isOwner } = await requireStudio();
  const id = String(form.get("id") ?? "");
  const path = `/admin/studio/episodes/${id}`;
  const parsed = z
    .object({
      id: z.string().uuid(),
      title: z.string().trim().min(2).max(160),
      kind: z.enum(kinds),
      synopsis: text(4000),
      program_id: optionalUuid,
      lesson_id: optionalUuid,
      educational_topic: text(300),
      target_seconds: z.coerce.number().int().min(5).max(3600),
      environment: text(300),
      status: z.enum(statuses),
      budget: cents,
      notes: text(4000),
    })
    .safeParse(Object.fromEntries(["id", "title", "kind", "synopsis", "program_id", "lesson_id", "educational_topic", "target_seconds", "environment", "status", "budget", "notes"].map((k) => [k, form.get(k) ?? ""])));
  if (!parsed.success) back(path, "error", "Check the title and the target length (5 to 3,600 seconds).");
  const d = parsed.data!;
  const { data: current } = await supabase.from("studio_episodes").select("status, program_id").eq("id", d.id).single();
  if (!current) back("/admin/studio/series", "error", "That episode no longer exists.");
  const allowed = canSetEpisodeStatus(d.status, current!.status as EpisodeStatus, isOwner);
  if (!allowed.ok) back(path, "error", allowed.reason);
  const cast = form.getAll("cast").map(String).filter((v) => z.string().uuid().safeParse(v).success);
  const { error } = await supabase
    .from("studio_episodes")
    .update({
      title: d.title, kind: d.kind, synopsis: d.synopsis, program_id: d.program_id, lesson_id: d.program_id === current!.program_id ? d.lesson_id : null,
      educational_topic: d.educational_topic, target_seconds: d.target_seconds, environment: d.environment,
      status: d.status, notes: d.notes, budget_cents: d.budget, cast_character_ids: cast, educational_objectives: lines(form, "educational_objectives") })
    .eq("id", d.id);
  if (error) back(path, "error", "The episode could not be saved.");
  await studioAudit(supabase, "studio.episode.updated", "studio_episode", d.id, { status: d.status });
  revalidatePath(path);
  back(path, "saved", "Episode saved.");
}

// ---------------------------------------------------------------- Assets

const categories = ASSET_CATEGORIES.map(([k]) => k) as [string, ...string[]];

export async function createAsset(form: FormData) {
  const { supabase, adult } = await requireStudio();
  const path = "/admin/studio/assets";
  const parsed = z
    .object({
      name: z.string().trim().min(2).max(160),
      category: z.enum(categories),
      source: text(500),
      provider: z.string().trim().min(1).max(80),
      license: text(1000),
      storage_path: text(500),
      tags: text(300),
      cost: cents,
    })
    .safeParse(Object.fromEntries(["name", "category", "source", "provider", "license", "storage_path", "tags", "cost"].map((k) => [k, form.get(k) ?? ""])));
  if (!parsed.success) back(path, "error", "Give the asset a name, a category and a provider (or \"manual\").");
  const { tags, cost, storage_path, ...d } = parsed.data!;
  const { data, error } = await supabase
    .from("studio_assets")
    .insert({
      ...d,
      storage_path: storage_path || null,
      tags: tags.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 12),
      cost_cents: cost,
      commercial_use: form.get("commercial_use") === "on",
      created_by: adult.id,
    })
    .select("id")
    .single();
  if (error || !data) back(path, "error", "The asset could not be saved.");
  await studioAudit(supabase, "studio.asset.created", "studio_asset", data!.id);
  revalidatePath(path);
  back(path, "saved", "Asset recorded.");
}

/** Approving an asset is the owner's decision; producers can propose or retire. */
export async function setAssetApproval(form: FormData) {
  const { supabase, isOwner } = await requireStudio();
  const path = "/admin/studio/assets";
  const id = z.string().uuid().safeParse(form.get("id"));
  const approval = z.enum(["proposed", "approved", "retired"]).safeParse(form.get("approval"));
  if (!id.success || !approval.success) back(path, "error", "Unknown asset.");
  if (approval.data === "approved" && !isOwner) back(path, "error", "Only the owner approves assets.");
  await supabase.from("studio_assets").update({ approval: approval.data }).eq("id", id.data!);
  await studioAudit(supabase, "studio.asset.approval", "studio_asset", id.data!, { approval: approval.data });
  revalidatePath(path);
  back(path, "saved", "Asset updated.");
}

// ---------------------------------------------------------------- Costs and budgets

export async function updateBudget(form: FormData) {
  const { supabase, isOwner, adult } = await requireStudio();
  const path = "/admin/studio/costs";
  if (!isOwner) back(path, "error", "Only the owner changes spending limits.");
  const parsed = z
    .object({ daily: cents, weekly: cents, monthly: cents, per_episode: cents, per_job: cents, ask_above: cents })
    .safeParse(Object.fromEntries(["daily", "weekly", "monthly", "per_episode", "per_job", "ask_above"].map((k) => [k, form.get(k) ?? ""])));
  if (!parsed.success) back(path, "error", "Limits must be dollar amounts, or empty for no limit.");
  const b = parsed.data!;
  const { error } = await supabase
    .from("studio_budget_settings")
    .update({
      daily_cents: b.daily,
      weekly_cents: b.weekly,
      monthly_cents: b.monthly,
      per_episode_cents: b.per_episode,
      per_job_cents: b.per_job,
      ask_above_cents: b.ask_above,
      updated_by: adult.id,
    })
    .eq("id", true);
  if (error) back(path, "error", "The limits could not be saved.");
  await studioAudit(supabase, "studio.budget.updated", "studio_budget_settings", "1", b);
  revalidatePath(path);
  back(path, "saved", "Spending limits saved.");
}

/** Records a cost paid outside the Studio (a subscription, a hand-made asset). */
export async function recordCost(form: FormData) {
  const { supabase, adult } = await requireStudio();
  const path = "/admin/studio/costs";
  const parsed = z
    .object({
      category: z.enum(COST_CATEGORIES),
      provider: z.string().trim().min(1).max(80),
      description: text(500),
      amount: z.coerce.number().min(0.01).max(100_000),
      episode_id: optionalUuid,
    })
    .safeParse(Object.fromEntries(["category", "provider", "description", "amount", "episode_id"].map((k) => [k, form.get(k) ?? ""])));
  if (!parsed.success) back(path, "error", "Give a category, a provider and an amount.");
  const { amount, ...d } = parsed.data!;
  const { error } = await supabase.from("studio_cost_ledger").insert({ ...d, amount_cents: Math.round(amount * 100), created_by: adult.id });
  if (error) back(path, "error", "The cost could not be recorded.");
  revalidatePath(path);
  back(path, "saved", "Cost recorded.");
}

// ---------------------------------------------------------------- AI Director

export async function sendToDirector(form: FormData) {
  const studio = await requireStudio();
  const episodeId = optionalUuid.safeParse(form.get("episode_id") ?? "");
  const message = z.string().trim().min(2).max(8000).safeParse(form.get("message"));
  const episode = episodeId.success ? episodeId.data : null;
  const path = `/admin/studio/director${episode ? `?episode=${episode}` : ""}`;
  if (!message.success) back(path, "error", "Write an instruction for the AI Director (up to 8,000 characters).");
  const result = await askDirector(studio, message.data!, episode, form.get("include_lesson") === "on");
  revalidatePath("/admin/studio/director");
  if (!result.ok) return back(path, "error", result.reason);
  back(path, "saved", `The AI Director replied (cost about ${result.cost}).`);
}
