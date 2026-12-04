"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";

/**
 * Onboarding builder actions. The database decides who may do what: only a
 * draft version can change, editors send drafts for review, and a reviewer
 * publishes. Every change is audit-logged.
 */

const uuid = z.string().uuid();
const page = (id: string, note: string) => `/admin/onboarding/${id}?${note}`;

async function audit(supabase: Awaited<ReturnType<typeof requireStaff>>["supabase"], action: string, id: string, details: object = {}) {
  await supabase.rpc("log_audit", { p_action: action, p_target_type: "onboarding_version", p_target_id: id, p_details: details });
}

export async function copyVersion(form: FormData) {
  const { supabase } = await requireStaff(["content_editor"]);
  const source = uuid.parse(String(form.get("source")));
  const name = String(form.get("name") ?? "").trim() || "New draft";
  const { data, error } = await supabase.rpc("onboarding_copy_version", { source, new_name: name.slice(0, 120) });
  if (error || !data) redirect("/admin/onboarding?error=copy");
  redirect(`/admin/onboarding/${data}?saved=copied`);
}

export async function setVersionStatus(form: FormData) {
  const { supabase } = await requireStaff(["content_editor", "content_reviewer"]);
  const id = uuid.parse(String(form.get("id")));
  const status = z.enum(["draft", "in_review", "published"]).parse(String(form.get("status")));
  const { error } = await supabase.rpc("onboarding_set_status", { target: id, wanted: status });
  revalidatePath("/admin/onboarding");
  redirect(page(id, error ? `error=${encodeURIComponent(error.message.slice(0, 160))}` : `saved=${status}`));
}

const optionSchema = z.array(z.record(z.string(), z.unknown()).refine((o) => typeof o.value === "string" && typeof o.label === "string", "Every option needs a value and a label.")).max(60);
const condition = z.object({ min_age: z.number().int().min(3).max(21).optional(), max_age: z.number().int().min(3).max(21).optional(), goal: z.string().optional(), interest: z.string().optional() }).strict();
const showWhenSchema = z.object({ any: z.array(condition).max(20).optional(), all: z.array(condition).max(20).optional() }).strict().nullable();
const ageSchema = z.union([z.literal(""), z.coerce.number().int().min(3).max(21)]);

export async function saveQuestion(form: FormData) {
  const { supabase } = await requireStaff(["content_editor"]);
  const id = uuid.parse(String(form.get("id")));
  const versionId = uuid.parse(String(form.get("versionId")));
  const back = `/admin/onboarding/${versionId}/question/${id}`;
  let options: unknown;
  let showWhen: unknown = null;
  try {
    options = JSON.parse(String(form.get("options") || "[]"));
    const raw = String(form.get("show_when") ?? "").trim();
    showWhen = raw ? JSON.parse(raw) : null;
  } catch {
    redirect(`${back}?error=json`);
  }
  const parsedOptions = optionSchema.safeParse(options);
  const minAge = ageSchema.safeParse(form.get("min_age") ?? "");
  const maxAge = ageSchema.safeParse(form.get("max_age") ?? "");
  const prompt = String(form.get("prompt") ?? "").trim();
  const older = String(form.get("prompt_older") ?? "").trim();
  if (!parsedOptions.success || !minAge.success || !maxAge.success || prompt.length < 1 || prompt.length > 300 || older.length > 300
    || !showWhenSchema.safeParse(showWhen).success) {
    redirect(`${back}?error=invalid`);
  }
  const objectives = String(form.get("objectives") ?? "").split(",").map((s) => s.trim()).filter((s) => /^[a-z0-9-]+$/.test(s)).slice(0, 20);
  const { error } = await supabase
    .from("assessment_questions")
    .update({
      prompt,
      prompt_older: older || null,
      options: parsedOptions.data,
      objectives,
      is_standard: form.get("is_standard") === "on",
      is_optional: form.get("is_optional") === "on",
      is_sensitive: form.get("is_sensitive") === "on",
      min_age: minAge.data === "" ? null : minAge.data,
      max_age: maxAge.data === "" ? null : maxAge.data,
      show_when: showWhen,
    })
    .eq("id", id)
    .eq("version_id", versionId);
  if (error) redirect(`${back}?error=locked`);
  await audit(supabase, "onboarding.question_saved", versionId, { question: id });
  revalidatePath(`/admin/onboarding/${versionId}`);
  redirect(`${back}?saved=1`);
}

export async function moveQuestion(form: FormData) {
  const { supabase } = await requireStaff(["content_editor"]);
  const id = uuid.parse(String(form.get("id")));
  const versionId = uuid.parse(String(form.get("versionId")));
  const up = form.get("direction") === "up";
  const { data: q } = await supabase.from("assessment_questions").select("id, chapter, sort_order, category_id").eq("id", id).single();
  if (!q) redirect(page(versionId, "error=missing"));
  let neighbours = supabase
    .from("assessment_questions")
    .select("id, sort_order")
    .eq("version_id", versionId)
    .eq("chapter", q.chapter)
    [up ? "lt" : "gt"]("sort_order", q.sort_order)
    .order("sort_order", { ascending: !up })
    .limit(1);
  neighbours = q.category_id ? neighbours.eq("category_id", q.category_id) : neighbours.is("category_id", null);
  const { data: other } = await neighbours.maybeSingle();
  if (other) {
    const a = await supabase.from("assessment_questions").update({ sort_order: other.sort_order }).eq("id", q.id);
    const b = await supabase.from("assessment_questions").update({ sort_order: q.sort_order }).eq("id", other.id);
    if (a.error || b.error) redirect(page(versionId, "error=locked"));
  }
  revalidatePath(`/admin/onboarding/${versionId}`);
  redirect(page(versionId, `moved=1#q-${id}`));
}

export async function archiveQuestion(form: FormData) {
  const { supabase } = await requireStaff(["content_editor"]);
  const id = uuid.parse(String(form.get("id")));
  const versionId = uuid.parse(String(form.get("versionId")));
  const restore = form.get("restore") === "1";
  const { error } = await supabase.from("assessment_questions").update({ archived_at: restore ? null : new Date().toISOString() }).eq("id", id).eq("version_id", versionId);
  if (error) redirect(page(versionId, "error=locked"));
  await audit(supabase, restore ? "onboarding.question_restored" : "onboarding.question_archived", versionId, { question: id });
  revalidatePath(`/admin/onboarding/${versionId}`);
  redirect(page(versionId, `saved=${restore ? "restored" : "archived"}#q-${id}`));
}

const CHAPTERS = ["about", "loves", "strengths", "goals", "skills", "learning"] as const;

export async function addQuestion(form: FormData) {
  const { supabase } = await requireStaff(["content_editor"]);
  const versionId = uuid.parse(String(form.get("versionId")));
  const parsed = z
    .object({
      key: z.string().regex(/^[a-z0-9-]{2,60}$/),
      chapter: z.enum(CHAPTERS),
      kind: z.enum(["single", "multi", "text", "info"]),
      prompt: z.string().trim().min(1).max(300),
    })
    .safeParse({ key: form.get("key"), chapter: form.get("chapter"), kind: form.get("kind"), prompt: form.get("prompt") });
  if (!parsed.success) redirect(page(versionId, "error=new-question"));
  const { data: last } = await supabase.from("assessment_questions").select("sort_order").eq("version_id", versionId).order("sort_order", { ascending: false }).limit(1).maybeSingle();
  const { data, error } = await supabase
    .from("assessment_questions")
    .insert({ version_id: versionId, ...parsed.data, options: [], is_optional: true, sort_order: (last?.sort_order ?? 0) + 1 })
    .select("id")
    .single();
  if (error || !data) redirect(page(versionId, "error=new-question"));
  await audit(supabase, "onboarding.question_added", versionId, { question: data.id });
  redirect(`/admin/onboarding/${versionId}/question/${data.id}?saved=new`);
}

export async function saveWeights(form: FormData) {
  const { supabase } = await requireStaff(["content_editor"]);
  const versionId = uuid.parse(String(form.get("versionId")));
  const n = (k: string) => Math.round(Number(form.get(k)));
  const weights = {
    weight_priorities: n("weight_priorities"),
    weight_practice: n("weight_practice"),
    weight_readiness: n("weight_readiness"),
    weight_interests: n("weight_interests"),
    weight_engagement: n("weight_engagement"),
    max_programs: n("max_programs"),
    max_lessons_7_days: n("max_lessons_7_days"),
    max_challenges_30_days: n("max_challenges_30_days"),
  };
  if (Object.values(weights).some((v) => !Number.isFinite(v))) redirect(page(versionId, "error=weights#weights"));
  const total = weights.weight_priorities + weights.weight_practice + weights.weight_readiness + weights.weight_interests + weights.weight_engagement;
  if (total !== 100) redirect(page(versionId, `error=weights-total-${total}#weights`));
  const { error } = await supabase.from("recommendation_rules").update({ ...weights, updated_at: new Date().toISOString() }).eq("version_id", versionId);
  if (error) redirect(page(versionId, "error=weights#weights"));
  await audit(supabase, "onboarding.weights_saved", versionId, weights);
  revalidatePath(`/admin/onboarding/${versionId}`);
  redirect(page(versionId, "saved=weights#weights"));
}

const TARGETS = ["program", "course", "lesson", "storybook", "badge", "achievement"] as const;

export async function addMapping(form: FormData) {
  const { supabase } = await requireStaff(["content_editor"]);
  const parsed = z
    .object({ objective: z.string().regex(/^[a-z0-9-]+$/), kind: z.enum(TARGETS), key: z.string().trim().min(1).max(200) })
    .safeParse({ objective: form.get("objective"), kind: form.get("kind"), key: form.get("key") });
  if (!parsed.success) redirect("/admin/onboarding/map?error=invalid");
  const { error } = await supabase
    .from("objective_mappings")
    .upsert({ objective_key: parsed.data.objective, target_kind: parsed.data.kind, target_key: parsed.data.key }, { onConflict: "objective_key,target_kind,target_key" });
  if (error) redirect("/admin/onboarding/map?error=save");
  await supabase.rpc("log_audit", { p_action: "onboarding.mapping_added", p_target_type: "objective", p_target_id: parsed.data.objective, p_details: { kind: parsed.data.kind, key: parsed.data.key } });
  revalidatePath("/admin/onboarding/map");
  redirect(`/admin/onboarding/map?saved=1#o-${parsed.data.objective}`);
}

export async function removeMapping(form: FormData) {
  const { supabase } = await requireStaff(["content_editor"]);
  const id = uuid.parse(String(form.get("id")));
  const objective = String(form.get("objective") ?? "");
  const { error } = await supabase.from("objective_mappings").delete().eq("id", id);
  if (error) redirect("/admin/onboarding/map?error=save");
  await supabase.rpc("log_audit", { p_action: "onboarding.mapping_removed", p_target_type: "objective", p_target_id: objective, p_details: { mapping: id } });
  revalidatePath("/admin/onboarding/map");
  redirect(`/admin/onboarding/map?saved=removed#o-${objective}`);
}
