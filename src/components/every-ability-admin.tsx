import { smallButton, smallInput } from "@/components/admin-ui";
import { Notice } from "@/components/ui";

type Variant = { level: string; text: string; reading_level: number | null; is_sample: boolean; status: string };
type Review = { id: string; review_kind: string; outcome: string; reviewer_name: string; reviewer_role: string | null; notes: string | null; reviewed_on: string; content_version: number | null };

const VARIANT_NOTES: Record<string, [string, "success" | "error"]> = {
  saved: ["Version saved.", "success"],
  removed: ["Version removed. Children who asked for it now see the standard lesson.", "success"],
  invalid: ["The text is empty or too long.", "error"],
  error: ["Could not save that version.", "error"],
};
const REVIEW_NOTES: Record<string, [string, "success" | "error"]> = {
  saved: ["Sign-off recorded.", "success"],
  invalid: ["Choose a review type and outcome, and type the reviewer's name.", "error"],
  error: ["Could not record the sign-off.", "error"],
};

/** Simplified and detailed versions of one lesson (Every Ability adaptive engine). */
export function AccessibleVersions({ lessonId, variants, canPublish, note, save }: { lessonId: string; variants: Variant[]; canPublish: boolean; note?: string; save: (form: FormData) => Promise<void> }) {
  return (
    <section id="variants" className="mt-8 space-y-4 rounded-xl bg-white p-5 shadow-card">
      <h2 className="text-xl">Accessible versions</h2>
      <p className="text-sm text-ink-soft">Children whose learning settings ask for simplified or detailed instructions see these. Without one, they see the standard lesson above.</p>
      {note && VARIANT_NOTES[note] && <Notice tone={VARIANT_NOTES[note][1]}>{VARIANT_NOTES[note][0]}</Notice>}
      <div className="grid gap-6 xl:grid-cols-2">
        {(["simplified", "detailed"] as const).map((level) => {
          const v = variants.find((x) => x.level === level);
          return (
            <form key={level} action={save} className="space-y-3 rounded-lg border border-navy/10 p-4">
              <input type="hidden" name="lessonId" value={lessonId} />
              <input type="hidden" name="level" value={level} />
              <h3 className="text-lg capitalize">{level} {v ? <span className="text-sm text-ink-soft">({v.status.replace("_", " ")})</span> : <span className="text-sm text-ink-soft">(not written yet)</span>}</h3>
              <textarea name="body" defaultValue={v?.text ?? ""} rows={8} aria-label={`${level} lesson text`} className={`${smallInput} w-full font-mono`} placeholder={level === "simplified" ? "Short sentences. One idea per block." : "Extra explanation and examples."} />
              <div className="flex flex-wrap items-end gap-3">
                <label className="text-sm font-bold">Reading level
                  <select name="reading_level" defaultValue={v?.reading_level ?? ""} className={`${smallInput} mt-1 block`}>
                    <option value="">Not set</option>
                    {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </label>
                <label className="text-sm font-bold">Version status
                  <select name="status" defaultValue={v?.status ?? "draft"} className={`${smallInput} mt-1 block`}>
                    <option value="draft">draft</option>
                    <option value="in_review">in review</option>
                    {canPublish && <option value="published">published</option>}
                  </select>
                </label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_sample" defaultChecked={v?.is_sample ?? true} /> Draft wording (shows the draft label)</label>
              </div>
              <div className="flex gap-3">
                <button className={smallButton}>Save {level} version</button>
                {v && <button name="remove" value="yes" className="text-sm font-bold text-red-800 underline">Remove</button>}
              </div>
            </form>
          );
        })}
      </div>
    </section>
  );
}

const KIND_NAME: Record<string, string> = { educational: "Educational", accessibility: "Accessibility", representation: "Representation" };

/** Who reviewed this content, for what, and when. Records are permanent. */
export function ReviewSignOffs({ entityType, entityId, version, back, reviews, canRecord, note, record }: {
  entityType: string; entityId: string; version: number | null; back: string; reviews: Review[]; canRecord: boolean; note?: string; record: (form: FormData) => Promise<void>;
}) {
  const approved = new Set(reviews.filter((r) => r.outcome === "approved").map((r) => r.review_kind));
  return (
    <section id="reviews" className="mt-8 space-y-4 rounded-xl bg-white p-5 shadow-card">
      <h2 className="text-xl">Review sign-offs</h2>
      <p className="text-sm text-ink-soft">Content stays labeled as draft for families until a named reviewer signs it off. Never record a review that did not happen.</p>
      <ul className="flex flex-wrap gap-2 text-sm">
        {Object.entries(KIND_NAME).map(([k, n]) => (
          <li key={k} className={`rounded-full px-3 py-1 font-bold ${approved.has(k) ? "bg-leaf/25 text-green-900" : "bg-platinum text-ink"}`}>{n}: {approved.has(k) ? "approved" : "not yet"}</li>
        ))}
      </ul>
      {note && REVIEW_NOTES[note] && <Notice tone={REVIEW_NOTES[note][1]}>{REVIEW_NOTES[note][0]}</Notice>}
      {reviews.length > 0 && (
        <ul className="divide-y divide-navy/10 text-sm">
          {reviews.map((r) => (
            <li key={r.id} className="py-2">
              <b>{KIND_NAME[r.review_kind]}</b> · {r.outcome === "approved" ? "approved" : "changes requested"} by {r.reviewer_name}{r.reviewer_role ? ` (${r.reviewer_role})` : ""} on {r.reviewed_on}{r.content_version ? `, version ${r.content_version}` : ""}
              {r.notes && <span className="block text-ink-soft">{r.notes}</span>}
            </li>
          ))}
        </ul>
      )}
      {canRecord ? (
        <form action={record} className="grid gap-3 sm:grid-cols-2">
          <input type="hidden" name="entityType" value={entityType} />
          <input type="hidden" name="entityId" value={entityId} />
          <input type="hidden" name="version" value={version ?? ""} />
          <input type="hidden" name="back" value={back} />
          <label className="text-sm font-bold">Review type
            <select name="kind" className={`${smallInput} mt-1 block w-full`}>
              {Object.entries(KIND_NAME).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
            </select>
          </label>
          <label className="text-sm font-bold">Outcome
            <select name="outcome" className={`${smallInput} mt-1 block w-full`}>
              <option value="approved">Approved</option>
              <option value="changes_requested">Changes requested</option>
            </select>
          </label>
          <label className="text-sm font-bold">Reviewer&apos;s name<input name="reviewer" required minLength={2} maxLength={120} className={`${smallInput} mt-1 block w-full`} /></label>
          <label className="text-sm font-bold">Their role<input name="role" maxLength={120} placeholder="Special education teacher" className={`${smallInput} mt-1 block w-full`} /></label>
          <label className="text-sm font-bold sm:col-span-2">Notes<textarea name="notes" maxLength={2000} rows={3} className={`${smallInput} mt-1 block w-full`} /></label>
          <div><button className={smallButton}>Record sign-off</button></div>
        </form>
      ) : (
        <p className="text-sm text-ink-soft">Only content reviewers can record sign-offs.</p>
      )}
    </section>
  );
}
