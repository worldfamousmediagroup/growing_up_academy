import { Suspense } from "react";
import { CrewCharacter, SpeechBubble } from "@/components/crew";
import { Logo } from "@/components/logo";
import { Notice, inputClass } from "@/components/ui";

export const metadata = { title: "Private preview", robots: { index: false, follow: false } };

type Params = Promise<{ error?: string; next?: string }>;

async function PreviewForm({ searchParams }: { searchParams: Params }) {
  const { error, next } = await searchParams;
  return (
    <form method="post" action="/api/preview-access" className="space-y-4">
      {error === "wrong" && <Notice tone="error">That password didn&apos;t match. Please try again.</Notice>}
      {error === "slow" && <Notice tone="error">Too many tries. Please wait a few minutes and try again.</Notice>}
      <input type="hidden" name="next" value={next ?? "/"} />
      <label className="block">
        <span className="font-bold text-navy">Preview password</span>
        <input name="password" type="password" required autoComplete="current-password" className={`${inputClass} mt-1`} />
      </label>
      <button type="submit" className="kid-btn kid-btn-sun w-full">Come on in</button>
    </form>
  );
}

/** The password page for the private preview. Shown only when PREVIEW_PASSWORD is set. */
export default function PreviewAccessPage({ searchParams }: { searchParams: Params }) {
  return (
    <main id="main" className="kid-zone kid-sky grid min-h-dvh place-items-center px-5 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center"><div className="rounded-2xl bg-midnight p-2 shadow-card"><Logo width={180} priority /></div></div>
        <div className="rounded-[2rem] border-4 border-white bg-white/95 p-6 shadow-card">
          <h1 className="text-3xl text-navy">Private preview</h1>
          <p className="mt-2 text-ink-soft">This early version of Growing Up Academy is only open to invited guests. Enter the password you were given.</p>
          <div className="mt-5">
            <Suspense fallback={null}>
              <PreviewForm searchParams={searchParams} />
            </Suspense>
          </div>
        </div>
        <div className="flex items-end justify-center gap-2" aria-hidden="true">
          <CrewCharacter slug="maya" size={90} wave />
          <SpeechBubble slug="jordan" size={90}>See you inside!</SpeechBubble>
        </div>
      </div>
    </main>
  );
}
