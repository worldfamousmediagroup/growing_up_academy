"use client";

import { useActionState } from "react";
import { saveLesson, type LessonState } from "@/app/admin/actions";
import { Notice } from "@/components/ui";
import { smallButton, smallInput } from "@/components/admin-ui";

type Lesson = { id: string; title: string; summary: string; estimated_minutes: number; is_sample: boolean; free_preview: boolean; kind: string; status: string; publish_at: string | null };

export function LessonEditor({ lesson, text, statuses }: { lesson: Lesson; text: string; statuses: string[] }) {
  const [state, action, pending] = useActionState<LessonState, FormData>(saveLesson, { message: "" });
  return (
    <form action={action} className="space-y-4 rounded-xl bg-white p-5 shadow-card">
      {state.message && <Notice tone={state.ok ? "success" : "error"}>{state.message}</Notice>}
      <input type="hidden" name="id" value={lesson.id} />
      <label className="block text-sm font-bold">Title<input name="title" defaultValue={lesson.title} className={`${smallInput} mt-1 w-full`} /></label>
      <label className="block text-sm font-bold">Summary<input name="summary" defaultValue={lesson.summary} className={`${smallInput} mt-1 w-full`} /></label>
      <label className="block text-sm font-bold">
        Lesson text
        <span className="block font-normal text-ink-soft">One block per paragraph, separated by a blank line. Start a block with “Tip:” or “Ask:” for a tip or a question, or “Picture: 🪥 Brush your teeth” for a picture step (social stories and demonstrations).</span>
        <textarea name="body" defaultValue={text} rows={14} className={`${smallInput} mt-1 w-full font-mono`} />
      </label>
      <div className="flex flex-wrap items-end gap-4">
        <label className="text-sm font-bold">Minutes<input name="estimated_minutes" type="number" min={1} max={60} defaultValue={lesson.estimated_minutes} className={`${smallInput} mt-1 block w-24`} /></label>
        <label className="text-sm font-bold">Status
          <select name="status" defaultValue={lesson.status} className={`${smallInput} mt-1 block`}>
            {statuses.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
          </select>
        </label>
        <label className="text-sm font-bold">Publish at (if scheduled)<input name="publish_at" type="datetime-local" defaultValue={lesson.publish_at?.slice(0, 16)} className={`${smallInput} mt-1 block`} /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_sample" defaultChecked={lesson.is_sample} /> Sample content</label>
        <label className="text-sm font-bold">Kind
          <select name="kind" defaultValue={lesson.kind === "story" ? "story" : "reading"} className={`${smallInput} mt-1 block`}>
            <option value="reading">Lesson</option>
            <option value="story">Social story</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="free_preview" defaultChecked={lesson.free_preview} /> Free on every plan</label>
      </div>
      <label className="block text-sm font-bold">Change note<input name="note" placeholder="What changed?" className={`${smallInput} mt-1 w-full`} /></label>
      <button className={smallButton} disabled={pending}>{pending ? "Saving…" : "Save"}</button>
    </form>
  );
}
