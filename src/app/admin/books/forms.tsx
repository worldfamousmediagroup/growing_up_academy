"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, type ReactNode } from "react";
import { smallButton, smallInput } from "@/components/admin-ui";
import { bookUploadUrl, finishUpload, importBook, publishBook, saveBookDetails, saveBookPage, type Result } from "./actions";

const TYPES: Record<string, string> = {
  webp: "image/webp", jpg: "image/jpeg", png: "image/png", mp3: "audio/mpeg", pdf: "application/pdf", epub: "application/epub+zip",
};
const none: Result = { ok: true, message: "" };

function Message({ result }: { result: Result }) {
  if (!result.message) return null;
  return <p role="status" className={`text-sm font-bold ${result.ok ? "text-green-900" : "text-red-700"}`}>{result.message}</p>;
}

/** "The First Class.pdf" and "cover.jpeg" become the names a book uses. */
function bookFileName(file: File) {
  const ext = (file.name.split(".").pop() ?? "").toLowerCase().replace("jpeg", "jpg");
  if (ext === "pdf" || ext === "epub") return `book.${ext}`;
  return `${file.name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")}.${ext}`;
}

/**
 * Adds files to a book. With a book file (.json) among them it first loads the
 * words as a private draft; pictures, recordings and downloads go straight
 * from this browser to the private file storage.
 */
export function BookUpload({ slug, edition }: { slug?: string; edition?: number }) {
  const router = useRouter();
  const [state, setState] = useState<{ busy: boolean; result: Result }>({ busy: false, result: none });
  const say = (busy: boolean, ok: boolean, message: string) => setState({ busy, result: { ok, message } });

  const send = async (files: File[]) => {
    let target = slug && edition ? { slug, edition } : null;
    const words = files.find((f) => f.name.toLowerCase().endsWith(".json"));
    if (words) {
      say(true, true, "Loading the words…");
      const loaded = await importBook(await words.text());
      if (!loaded.ok || !loaded.slug || !loaded.edition) return say(false, false, loaded.message);
      target = { slug: loaded.slug, edition: loaded.edition };
    }
    if (!target) return say(false, false, "Choose the book file (.json) together with its pictures.");
    const rest = files.filter((f) => f !== words);
    const failed: string[] = [];
    let done = 0;
    const next = async (): Promise<void> => {
      const file = rest.shift();
      if (!file || !target) return;
      const name = bookFileName(file);
      const type = TYPES[name.split(".").pop() ?? ""];
      const address = type ? await bookUploadUrl(target.slug, target.edition, name) : { error: "wrong kind of file" };
      const sent = "url" in address && (await fetch(address.url, { method: "PUT", headers: { "Content-Type": type }, body: file }).then((r) => r.ok, () => false));
      if (!sent) failed.push(file.name);
      done += 1;
      say(true, true, `${done} files sent…`);
      return next();
    };
    await Promise.all([next(), next(), next(), next()]);
    await finishUpload();
    if (failed.length) say(false, false, `These files were not added: ${failed.join(", ")}`);
    else say(false, true, `Done. ${done} ${done === 1 ? "file" : "files"} added.`);
    if (!slug) router.push(`/admin/books/${target.slug}`);
    else router.refresh();
  };

  return (
    <div className="space-y-2">
      <label className="block">
        <span className="font-bold">{slug ? "Add or replace files" : "Add a finished book"}</span>
        <span className="block text-sm text-ink-soft">
          {slug
            ? "A file with the same name takes the place of the old one: page-05.webp is page 5's picture, page-05.mp3 its narration, cover.webp the cover. One PDF and one EPUB can be added too."
            : "Choose all of the book's files at once: the book file (.json) and its pictures. It arrives as a private draft."}
        </span>
        <input
          type="file" multiple disabled={state.busy} accept=".json,.webp,.jpg,.jpeg,.png,.mp3,.pdf,.epub" className={`${smallInput} mt-2 w-full`}
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = "";
            if (files.length) void send(files).catch(() => say(false, false, "Something went wrong. Please try again."));
          }}
        />
      </label>
      <Message result={state.result} />
    </div>
  );
}

export function AccessFields({ access = "premium", preview = 6 }: { access?: string; preview?: number }) {
  return (
    <>
      <label className="text-sm font-bold">Who can read it
        <select name="access" defaultValue={access} className={`${smallInput} mt-1 block`}>
          <option value="free">Everyone, on every plan</option>
          <option value="premium">Premium and Family plans</option>
          <option value="family">Family plan only</option>
        </select>
      </label>
      <label className="text-sm font-bold">Preview pages for everyone else
        <input name="preview" type="number" min={0} max={40} defaultValue={preview} className={`${smallInput} mt-1 block w-28`} />
      </label>
    </>
  );
}

/** Publishing always takes a person who says they read the book. */
export function PublishForm({ book, edition, children }: { book: string; edition: number; children: ReactNode }) {
  const [result, action, busy] = useActionState(publishBook, none);
  const [when, setWhen] = useState("");
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="book" value={book} />
      <input type="hidden" name="edition" value={edition} />
      {/* The date is this computer's own time; it is sent as one exact moment. */}
      <input type="hidden" name="release_at" value={when ? new Date(when).toISOString() : ""} />
      <div className="flex flex-wrap items-end gap-3">
        {children}
        <label className="text-sm font-bold">Release date (empty: right now)
          <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className={`${smallInput} mt-1 block`} />
        </label>
      </div>
      <label className="flex min-h-11 items-center gap-2 font-bold"><input type="checkbox" name="approved" className="size-5" /> I have read this book and I approve it.</label>
      <button className={smallButton} disabled={busy}>{when ? "Approve and schedule" : "Approve and publish"}</button>
      <Message result={result} />
    </form>
  );
}

export function DetailsForm({ children }: { children: ReactNode }) {
  const [result, action, busy] = useActionState(saveBookDetails, none);
  return <form action={action} className="space-y-3">{children}<button className={smallButton} disabled={busy}>Save details</button><Message result={result} /></form>;
}

export function PageForm({ id, title, text, alt }: { id: string; title: string; text: string | null; alt: string | null }) {
  const [result, action, busy] = useActionState(saveBookPage, none);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <label className="block text-sm font-bold">Page title<input name="title" defaultValue={title} maxLength={120} className={`${smallInput} mt-1 block w-full`} /></label>
      {text !== null && (
        <label className="block text-sm font-bold">Words
          <span className="block font-normal text-ink-soft">Leave an empty line between paragraphs. {"{maya}"} before a quote says who speaks; children don&apos;t see it.</span>
          <textarea name="text" defaultValue={text} rows={10} className={`${smallInput} mt-1 block w-full text-base`} />
        </label>
      )}
      {alt !== null && <label className="block text-sm font-bold">Picture description (read aloud to children who can&apos;t see it)<textarea name="alt" defaultValue={alt} rows={3} maxLength={700} className={`${smallInput} mt-1 block w-full`} /></label>}
      <button className={smallButton} disabled={busy}>Save this page</button>
      <Message result={result} />
    </form>
  );
}
