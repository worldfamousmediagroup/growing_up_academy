"use client";

import { useState } from "react";
import { useNarration } from "@/components/storybook/use-narration";
import { addToMessage, MAX_MESSAGE, messageText, type ChildTalkBoard, type TalkCell } from "@/lib/talk-boards";

type Props = { boards: ChildTalkBoard[]; readAloud: boolean; narrationRate: number };

const GRID: Record<number, string> = {
  2: "grid-cols-2",
  3: "grid-cols-2 tab:grid-cols-3",
  4: "grid-cols-2 tab:grid-cols-4",
  5: "grid-cols-3 tab:grid-cols-5",
  6: "grid-cols-3 tab:grid-cols-6",
};

/**
 * The child's talk board. Tapping a picture adds it to the message strip (and
 * says its words when read-aloud is on); "Say it" reads the whole message with
 * the device's own voice. Nothing the child taps is saved or sent anywhere.
 * No timers, no wrong answers.
 */
export function TalkBoard({ boards, readAloud, narrationRate }: Props) {
  const [active, setActive] = useState(0);
  const [message, setMessage] = useState<TalkCell[]>([]);
  const narration = useNarration(narrationRate);
  const board = boards[Math.min(active, boards.length - 1)];
  const canSpeak = readAloud && board.read_aloud && narration.available;
  const say = (text: string) => { if (canSpeak && text) narration.speak([{ speaker: null, speakerSlug: null, text }]); };

  const tap = (cell: TalkCell) => {
    setMessage((m) => addToMessage(m, cell));
    say(cell.label);
  };

  return (
    <div className="space-y-5">
      {boards.length > 1 && (
        <div role="group" aria-label="Choose a board" className="flex flex-wrap gap-3">
          {boards.map((b, i) => (
            <button key={b.id} type="button" aria-pressed={i === active} onClick={() => setActive(i)} className={`gua-btn gua-btn-sm ${i === active ? "gua-btn-blue" : "gua-btn-white"}`}>
              {b.title}
            </button>
          ))}
        </div>
      )}

      <section aria-label="My message" className="gua-card space-y-3 px-4 py-4">
        <ol className="flex min-h-24 flex-wrap items-center gap-3" aria-live="polite">
          {message.length === 0 && <li className="text-lg text-gua-academy-soft">Tap pictures to make a message.</li>}
          {message.map((c, i) => (
            <li key={i} className="flex flex-col items-center rounded-2xl bg-gua-pale-yellow px-3 py-2 text-center">
              <span aria-hidden="true" className="text-4xl">{c.icon}</span>
              <span className="text-base font-bold">{c.label}</span>
            </li>
          ))}
        </ol>
        {message.length >= MAX_MESSAGE && <p className="text-base text-gua-academy-soft">Your message is full. Say it, or clear it to start again.</p>}
        <div className="flex flex-wrap gap-3">
          {canSpeak && (
            <button type="button" disabled={message.length === 0} onClick={() => say(messageText(message))} className="gua-btn disabled:opacity-50">
              Say it
            </button>
          )}
          <button type="button" disabled={message.length === 0} onClick={() => setMessage((m) => m.slice(0, -1))} className="gua-btn gua-btn-white disabled:opacity-50">
            Take one back
          </button>
          <button type="button" disabled={message.length === 0} onClick={() => setMessage([])} className="gua-btn gua-btn-white disabled:opacity-50">
            Clear
          </button>
        </div>
      </section>

      <section aria-labelledby="board-title" className="space-y-3">
        <h2 id="board-title" className="text-2xl">{board.title}</h2>
        <ul className={`grid gap-4 ${GRID[board.columns] ?? GRID[3]}`}>
          {board.cells.map((c, i) => (
            <li key={i}>
              <button type="button" onClick={() => tap(c)} className="gua-card flex min-h-36 w-full flex-col items-center justify-center gap-2 px-3 py-4 text-center hover:bg-gua-pale-yellow focus-visible:bg-gua-pale-yellow">
                <span aria-hidden="true" className="text-6xl">{c.icon}</span>
                <span className="text-xl font-bold">{c.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
