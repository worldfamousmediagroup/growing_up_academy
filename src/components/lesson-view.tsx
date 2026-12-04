"use client";

import { useState } from "react";
import { ContentBlocks } from "@/components/content-blocks";
import { useNarration, type Part } from "@/components/storybook/use-narration";
import type { ContentBlock } from "@/lib/content";

type Props = {
  blocks: ContentBlock[];
  /** One instruction at a time, with Back, Next and Show me again. */
  stepByStep: boolean;
  readAloud: boolean;
  narrationRate: number;
};

const toParts = (blocks: ContentBlock[]): Part[] => blocks.map((b) => ({ speaker: null, speakerSlug: null, text: b.text }));

/**
 * A lesson's text, shown the way this child learns best. Read-aloud uses the
 * device's own voices, so no text leaves the device.
 */
export function LessonView({ blocks, stepByStep, readAloud, narrationRate }: Props) {
  const [step, setStep] = useState(0);
  const narration = useNarration(narrationRate);
  const shown = stepByStep ? blocks.slice(step, step + 1) : blocks;
  const canRead = readAloud && narration.available && blocks.length > 0;

  const readButton = canRead && (
    <button
      type="button"
      onClick={() => (narration.speaking ? narration.stop() : narration.speak(toParts(shown)))}
      className="min-h-12 rounded-full bg-sky/15 px-5 py-2 font-bold text-navy hover:bg-sky/30"
    >
      <span aria-hidden="true">{narration.speaking ? "⏹️ " : "🔈 "}</span>{narration.speaking ? "Stop reading" : "Read it to me"}
    </button>
  );

  if (!stepByStep || blocks.length <= 1) {
    return (
      <div className="space-y-4">
        {readButton && <div>{readButton}</div>}
        <ContentBlocks blocks={blocks} large />
      </div>
    );
  }

  const last = step === blocks.length - 1;
  const go = (to: number) => { narration.stop(); setStep(to); };
  return (
    <div className="space-y-5">
      <p className="text-sm font-bold uppercase tracking-wide text-ink-soft" aria-live="polite">Step {step + 1} of {blocks.length}</p>
      <ContentBlocks blocks={shown} large />
      <div className="flex flex-wrap gap-3">
        {step > 0 && (
          <button type="button" onClick={() => go(step - 1)} className="min-h-12 rounded-full bg-navy/10 px-5 py-2 font-bold text-navy">← Back</button>
        )}
        {readButton || (
          <button type="button" onClick={() => go(step)} className="min-h-12 rounded-full bg-sky/15 px-5 py-2 font-bold text-navy">Show me again</button>
        )}
        {!last && (
          <button type="button" onClick={() => go(step + 1)} className="kid-btn kid-btn-sky min-h-12 rounded-full px-6 py-2 text-lg">Next step →</button>
        )}
      </div>
      {last && <p className="text-lg font-bold text-green-900">That was the last step. You can go back and look again any time.</p>}
    </div>
  );
}
