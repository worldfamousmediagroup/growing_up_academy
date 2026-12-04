"use server";

import { redirect } from "next/navigation";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { hasRole, requireStaff } from "@/lib/auth";
import { CONTENT_STATUSES, canTransition, contentBody, parseEditorText, type ContentStatus } from "@/lib/content";

/**
 * Admin actions. Every one checks the staff role on the server, and the
 * database checks it again through row-level security (which also requires
 * two-step sign-in). Published changes refresh the public catalog immediately.
 */

async function audit(supabase: Awaited<ReturnType<typeof requireStaff>>["supabase"], action: string, type: string, id: string, details: object = {}) {
  await supabase.rpc("log_audit", { p_action: action, p_target_type: type, p_target_id: id, p_details: details });
}

function refreshCatalog() {
  revalidateTag("catalog", "max");
}

const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,60}$/, "Use lowercase letters, numbers and dashes.");

// ---------------------------------------------------------------- Programs

export async function updateProgram(form: FormData) {
  const { supabase, roles } = await requireStaff(["content_editor", "content_reviewer"]);
  const id = String(form.get("id"));
  const status = String(form.get("status")) as ContentStatus;
  const { data: current } = await supabase.from("programs").select("*").eq("id", id).single();
  if (!current) return;
  if (status !== current.status && !canTransition(current.status, status, hasRole(roles, "content_reviewer"))) return;
  const release = String(form.get("release_state"));
  await supabase.from("programs").update({
    summary: String(form.get("summary") ?? "").slice(0, 400),
    release_state: ["available", "coming_later", "hidden"].includes(release) ? release : current.release_state,
    requires_premium: form.get("requires_premium") === "on",
    status,
  }).eq("id", id);
  await audit(supabase, "program.updated", "program", id, { status, release_state: release });
  refreshCatalog();
  revalidatePath("/admin/programs");
}

export async function createCourse(form: FormData) {
  const { supabase } = await requireStaff(["content_editor"]);
  const parsed = z.object({ programId: z.string().uuid(), title: z.string().trim().min(2).max(120), slug }).safeParse({
    programId: form.get("programId"), title: form.get("title"), slug: form.get("slug"),
  });
  if (!parsed.success) return;
  const { data } = await supabase.from("courses").insert({ program_id: parsed.data.programId, title: parsed.data.title, slug: parsed.data.slug }).select("id").single();
  if (data) await audit(supabase, "course.created", "course", data.id);
  revalidatePath("/admin/programs", "layout");
}

export async function createLesson(form: FormData) {
  const { supabase } = await requireStaff(["content_editor"]);
  const parsed = z.object({ courseId: z.string().uuid(), title: z.string().trim().min(2).max(120), slug }).safeParse({
    courseId: form.get("courseId"), title: form.get("title"), slug: form.get("slug"),
  });
  if (!parsed.success) return;
  const { count } = await supabase.from("lessons").select("id", { count: "exact", head: true }).eq("course_id", parsed.data.courseId);
  const { data } = await supabase
    .from("lessons")
    .insert({ course_id: parsed.data.courseId, title: parsed.data.title, slug: parsed.data.slug, sort_order: (count ?? 0) + 1 })
    .select("id")
    .single();
  if (!data) return;
  await audit(supabase, "lesson.created", "lesson", data.id);
  redirect(`/admin/lessons/${data.id}`);
}

// ---------------------------------------------------------------- Lessons

export type LessonState = { ok?: boolean; message: string };

/** Saves a lesson, snapshotting the previous content as a version first, so any change can be rolled back. */
export async function saveLesson(_prev: LessonState, form: FormData): Promise<LessonState> {
  const { supabase, roles, adult } = await requireStaff(["content_editor", "content_reviewer"]);
  const id = String(form.get("id"));
  const { data: current } = await supabase.from("lessons").select("*").eq("id", id).single();
  if (!current) return { message: "Lesson not found." };

  const status = String(form.get("status")) as ContentStatus;
  const isReviewer = hasRole(roles, "content_reviewer");
  if (!CONTENT_STATUSES.includes(status)) return { message: "Unknown status." };
  if (status !== current.status && !canTransition(current.status, status, isReviewer)) {
    return { message: "Your role cannot make that status change. A reviewer publishes content." };
  }
  if (!isReviewer && ["published", "scheduled"].includes(current.status) && status !== "draft") {
    return { message: "Live lessons are changed by a reviewer. To edit it yourself, move it back to draft first." };
  }
  const body = contentBody.safeParse(parseEditorText(String(form.get("body") ?? "")));
  if (!body.success) return { message: "The lesson text is too long or has an empty block." };
  const publishAt = String(form.get("publish_at") ?? "");
  if (status === "scheduled" && !publishAt) return { message: "Choose a date and time to schedule publishing." };

  const nextVersion = (current.current_version ?? 0) + 1;
  const { error: versionError } = await supabase.from("content_versions").insert({
    entity_type: "lesson",
    entity_id: id,
    version: nextVersion,
    snapshot: current,
    note: String(form.get("note") ?? "").slice(0, 200),
    created_by: adult.id,
  });
  if (versionError) return { message: "Could not save a version, so nothing was changed." };

  const { error } = await supabase.from("lessons").update({
    title: String(form.get("title") ?? current.title).slice(0, 120),
    summary: String(form.get("summary") ?? "").slice(0, 300),
    estimated_minutes: Math.min(60, Math.max(1, Number(form.get("estimated_minutes")) || current.estimated_minutes)),
    is_sample: form.get("is_sample") === "on",
    free_preview: form.get("free_preview") === "on",
    kind: form.get("kind") === "story" ? "story" : current.kind === "story" ? "reading" : current.kind,
    body: body.data,
    status,
    publish_at: status === "scheduled" ? new Date(publishAt).toISOString() : null,
    current_version: nextVersion,
  }).eq("id", id);
  if (error) return { message: "Could not save the lesson." };
  await audit(supabase, "lesson.saved", "lesson", id, { status, version: nextVersion });
  refreshCatalog();
  revalidatePath(`/admin/lessons/${id}`);
  return { ok: true, message: status === "published" ? "Saved and published." : "Saved." };
}

export async function rollbackLesson(form: FormData) {
  const { supabase, adult } = await requireStaff(["content_reviewer"]);
  const id = String(form.get("id"));
  const version = Number(form.get("version"));
  const [{ data: target }, { data: current }] = await Promise.all([
    supabase.from("content_versions").select("snapshot").eq("entity_type", "lesson").eq("entity_id", id).eq("version", version).single(),
    supabase.from("lessons").select("*").eq("id", id).single(),
  ]);
  if (!target || !current) return;
  const snap = target.snapshot as Record<string, unknown>;
  const nextVersion = (current.current_version ?? 0) + 1;
  await supabase.from("content_versions").insert({ entity_type: "lesson", entity_id: id, version: nextVersion, snapshot: current, note: `Before rollback to version ${version}`, created_by: adult.id });
  await supabase.from("lessons").update({
    title: snap.title, summary: snap.summary, body: snap.body, estimated_minutes: snap.estimated_minutes,
    status: "draft", publish_at: null, current_version: nextVersion,
  }).eq("id", id);
  await audit(supabase, "lesson.rolled_back", "lesson", id, { to_version: version });
  refreshCatalog();
  revalidatePath(`/admin/lessons/${id}`);
}

// ---------------------------------------------------------------- Campus and characters

export async function updateCampusLocation(form: FormData) {
  const { supabase } = await requireStaff(["content_editor"]);
  const id = String(form.get("id"));
  const clamp = (v: FormDataEntryValue | null) => Math.min(100, Math.max(0, Number(v) || 0));
  await supabase.from("campus_locations").update({
    name: String(form.get("name") ?? "").slice(0, 80),
    description: String(form.get("description") ?? "").slice(0, 300),
    map_x: clamp(form.get("map_x")),
    map_y: clamp(form.get("map_y")),
    is_visible: form.get("is_visible") === "on",
  }).eq("id", id);
  await audit(supabase, "campus.updated", "campus_location", id);
  revalidatePath("/admin/campus");
}

export async function updateCharacterApproval(form: FormData) {
  const { supabase } = await requireStaff(["owner"]);
  const id = String(form.get("id"));
  const state = String(form.get("appearance_state"));
  if (!["proposed", "approved", "retired"].includes(state)) return;
  await supabase.from("characters").update({ appearance_state: state }).eq("id", id);
  await audit(supabase, "character.appearance", "character", id, { state });
  refreshCatalog();
  revalidatePath("/admin/characters");
}

// ---------------------------------------------------------------- Plans and flags (owner)

export async function updatePlan(form: FormData) {
  const { supabase } = await requireStaff(["owner"]);
  const id = String(form.get("id"));
  await supabase.from("plans").update({
    name: String(form.get("name") ?? "").slice(0, 60),
    description: String(form.get("description") ?? "").slice(0, 300),
    max_children: Math.min(50, Math.max(0, Number(form.get("max_children")) || 1)),
    is_active: form.get("is_active") === "on",
    is_public: form.get("is_public") === "on",
  }).eq("id", id);
  const priceId = String(form.get("price_id") ?? "");
  const amount = Math.round(Number(form.get("amount")) * 100);
  if (priceId && Number.isFinite(amount) && amount >= 0) {
    await supabase.from("plan_prices").update({ amount_cents: amount }).eq("id", priceId);
  }
  await audit(supabase, "plan.updated", "plan", id, { amount_cents: amount });
  refreshCatalog();
  revalidatePath("/admin/plans");
}

export async function toggleFlag(form: FormData) {
  const { supabase } = await requireStaff(["owner"]);
  const key = String(form.get("key"));
  const enabled = form.get("enabled") === "true";
  await supabase.from("feature_flags").update({ enabled }).eq("key", key);
  await audit(supabase, "flag.toggled", "feature_flag", key, { enabled });
  revalidatePath("/admin/flags");
}

// ---------------------------------------------------------------- QR codes

export async function createQr(form: FormData) {
  const { supabase } = await requireStaff(["content_editor"]);
  const parsed = z.object({
    code: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,40}$/),
    destination: z.string().trim().regex(/^\/[A-Za-z0-9/_\-?=&.#]*$/),
    label: z.string().trim().max(120),
  }).safeParse({ code: form.get("code"), destination: form.get("destination"), label: form.get("label") ?? "" });
  if (!parsed.success) return;
  await supabase.from("qr_links").insert(parsed.data);
  await audit(supabase, "qr.created", "qr_link", parsed.data.code);
  revalidatePath("/admin/qr");
}

export async function updateQr(form: FormData) {
  const { supabase } = await requireStaff(["content_editor"]);
  const code = String(form.get("code"));
  const destination = String(form.get("destination") ?? "");
  if (!/^\/[A-Za-z0-9/_\-?=&.#]*$/.test(destination)) return;
  await supabase.from("qr_links").update({ destination, is_active: form.get("is_active") === "on" }).eq("code", code);
  await audit(supabase, "qr.updated", "qr_link", code, { destination });
  revalidatePath("/admin/qr");
}

// ---------------------------------------------------------------- Media queue, brand, support

export async function createMediaJob(form: FormData) {
  const { supabase, adult } = await requireStaff(["content_editor"]);
  const kind = String(form.get("asset_kind"));
  const requested = String(form.get("requested_asset") ?? "").trim().slice(0, 300);
  if (!requested) return;
  const cents = Math.round(Number(form.get("estimated_cost") || 0) * 100);
  await supabase.from("media_jobs").insert({
    requested_asset: requested,
    asset_kind: ["illustration", "narration", "animation", "video", "script", "quiz", "music", "other"].includes(kind) ? kind : "other",
    provider: String(form.get("provider") ?? "manual").slice(0, 60) || "manual",
    estimated_cost_cents: Number.isFinite(cents) ? cents : null,
    license_notes: String(form.get("license_notes") ?? "").slice(0, 500),
    created_by: adult.id,
  });
  revalidatePath("/admin/media");
}

export async function updateMediaJob(form: FormData) {
  const { supabase, roles } = await requireStaff(["content_editor", "content_reviewer"]);
  const id = String(form.get("id"));
  const patch: Record<string, unknown> = {
    generation_status: String(form.get("generation_status")),
    review_status: String(form.get("review_status")),
  };
  const approval = String(form.get("approval"));
  // Approving an asset for use is a reviewer decision.
  if (hasRole(roles, "content_reviewer")) patch.approval = approval;
  const actual = String(form.get("actual_cost") ?? "");
  if (actual) patch.actual_cost_cents = Math.round(Number(actual) * 100);
  await supabase.from("media_jobs").update(patch).eq("id", id);
  await audit(supabase, "media_job.updated", "media_job", id, patch);
  revalidatePath("/admin/media");
}

export async function updateTicket(form: FormData) {
  const { supabase } = await requireStaff(["support"]);
  const id = String(form.get("id"));
  const status = String(form.get("status"));
  if (!["open", "answered", "closed"].includes(status)) return;
  await supabase.from("support_tickets").update({ status }).eq("id", id);
  await audit(supabase, "ticket.updated", "support_ticket", id, { status });
  revalidatePath("/admin/support");
}

// ---------------------------------------------------------------- Every Ability: lesson variants and reviews

/** Saves the simplified or detailed version of a lesson. Only a reviewer can publish it. */
export async function saveLessonVariant(form: FormData) {
  const { supabase, roles } = await requireStaff(["content_editor", "content_reviewer"]);
  const lessonId = String(form.get("lessonId"));
  const level = String(form.get("level"));
  if (!/^[0-9a-f-]{36}$/i.test(lessonId) || !["simplified", "detailed"].includes(level)) return;
  const back = `/admin/lessons/${lessonId}`;
  const text = String(form.get("body") ?? "");
  if (form.get("remove") === "yes") {
    await supabase.from("lesson_variants").delete().eq("lesson_id", lessonId).eq("level", level);
    await audit(supabase, "lesson_variant.removed", "lesson", lessonId, { level });
    refreshCatalog();
    redirect(`${back}?variant=removed#variants`);
  }
  const body = contentBody.safeParse(parseEditorText(text));
  if (!body.success || body.data.length === 0) redirect(`${back}?variant=invalid#variants`);
  const wanted = String(form.get("status")) as ContentStatus;
  const status: ContentStatus = (["draft", "in_review"] as ContentStatus[]).includes(wanted) || (wanted === "published" && hasRole(roles, "content_reviewer")) ? wanted : "draft";
  const reading = Number(form.get("reading_level"));
  const { error } = await supabase.from("lesson_variants").upsert({
    lesson_id: lessonId,
    level,
    body: body.data,
    reading_level: reading >= 1 && reading <= 5 ? reading : null,
    is_sample: form.get("is_sample") === "on",
    status,
  });
  if (error) redirect(`${back}?variant=error#variants`);
  await audit(supabase, "lesson_variant.saved", "lesson", lessonId, { level, status });
  refreshCatalog();
  revalidatePath(back);
  redirect(`${back}?variant=saved#variants`);
}

/** Records an educational, accessibility or representation sign-off. Reviewers only; records are never edited. */
export async function recordContentReview(form: FormData) {
  const { supabase, adult } = await requireStaff(["content_reviewer"]);
  const entityType = String(form.get("entityType"));
  const entityId = String(form.get("entityId"));
  const kind = String(form.get("kind"));
  const outcome = String(form.get("outcome"));
  const reviewer = String(form.get("reviewer") ?? "").trim();
  const back = String(form.get("back") ?? "/admin");
  if (!["lesson", "program", "storybook", "activity", "achievement"].includes(entityType) || !/^[0-9a-f-]{36}$/i.test(entityId)) return;
  if (!["educational", "accessibility", "representation"].includes(kind) || !["approved", "changes_requested"].includes(outcome) || reviewer.length < 2) {
    redirect(`${back}?review=invalid#reviews`);
  }
  const { error } = await supabase.from("content_reviews").insert({
    entity_type: entityType,
    entity_id: entityId,
    review_kind: kind,
    outcome,
    reviewer_name: reviewer.slice(0, 120),
    reviewer_role: String(form.get("role") ?? "").trim().slice(0, 120) || null,
    notes: String(form.get("notes") ?? "").trim().slice(0, 2000) || null,
    content_version: Number(form.get("version")) || null,
    recorded_by: adult.id,
  });
  if (error) redirect(`${back}?review=error#reviews`);
  await audit(supabase, "content_review.recorded", entityType, entityId, { kind, outcome });
  revalidatePath(back);
  redirect(`${back}?review=saved#reviews`);
}
