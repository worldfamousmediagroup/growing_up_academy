import { z } from "zod";

/**
 * Talk boards (Every Ability, Phase Three). A talk board is a grid of picture
 * cells a grown-up builds for one child. The child taps cells to build a short
 * message that the device reads aloud with its own voice. Taps are never saved
 * or sent anywhere: only the board itself is household data.
 *
 * Picture cells use emoji until the licensed symbol set is approved.
 */

export const talkCell = z.object({
  icon: z.string().trim().min(1).max(16),
  label: z.string().trim().min(1, "Every picture needs a few words.").max(40),
});
export type TalkCell = z.infer<typeof talkCell>;

export const MAX_CELLS = 24;
export const COLUMN_CHOICES = [2, 3, 4, 6] as const;

export const talkBoardInput = z.object({
  title: z.string().trim().min(1, "Give the board a name.").max(60),
  cells: z.array(talkCell).min(1, "Add at least one picture.").max(MAX_CELLS, `Up to ${MAX_CELLS} pictures.`),
  columns: z.number().int().min(2).max(6),
  read_aloud: z.boolean(),
  template: z.string().regex(/^[a-z0-9-]{1,40}$/).nullable(),
});
export type TalkBoardInput = z.infer<typeof talkBoardInput>;

/** Picture cells a grown-up can choose from, grouped loosely by use. */
export const TALK_PICTURES: TalkCell[] = [
  { icon: "👋", label: "Hello" }, { icon: "🙋", label: "Help, please" }, { icon: "✋", label: "Stop" }, { icon: "➕", label: "More" },
  { icon: "✅", label: "All done" }, { icon: "👍", label: "Yes" }, { icon: "👎", label: "No" }, { icon: "🤷", label: "I'm not sure" },
  { icon: "🍽️", label: "I'm hungry" }, { icon: "💧", label: "Drink, please" }, { icon: "🚽", label: "Bathroom, please" }, { icon: "🌿", label: "I need a break" },
  { icon: "🤕", label: "Something hurts" }, { icon: "🥶", label: "I'm cold" }, { icon: "🥵", label: "I'm hot" }, { icon: "😴", label: "I'm tired" },
  { icon: "🔇", label: "Too loud" }, { icon: "🎧", label: "My headphones" }, { icon: "🫂", label: "Hug, please" }, { icon: "🙅", label: "Please don't touch" },
  { icon: "😊", label: "Happy" }, { icon: "😢", label: "Sad" }, { icon: "😠", label: "Angry" }, { icon: "😟", label: "Worried" },
  { icon: "😌", label: "Calm" }, { icon: "🤩", label: "Excited" }, { icon: "😕", label: "Confused" }, { icon: "😮‍💨", label: "Overwhelmed" },
  { icon: "🎮", label: "Play a game" }, { icon: "📖", label: "Read a story" }, { icon: "🎨", label: "Draw" }, { icon: "🎵", label: "Music" },
  { icon: "🛝", label: "Go outside" }, { icon: "🧩", label: "Puzzle" }, { icon: "📺", label: "Watch a show" }, { icon: "🏠", label: "Go home" },
  { icon: "🍎", label: "Apple" }, { icon: "🍌", label: "Banana" }, { icon: "🥪", label: "Sandwich" }, { icon: "🥛", label: "Milk" },
  { icon: "👪", label: "My family" }, { icon: "🧑‍🏫", label: "My teacher" }, { icon: "🧒", label: "My friend" }, { icon: "🐶", label: "My pet" },
  { icon: "❓", label: "I have a question" }, { icon: "🔁", label: "Say it again, please" }, { icon: "⏳", label: "Wait, please" }, { icon: "🙏", label: "Thank you" },
];

export type TalkTemplate = { slug: string; title: string; columns: number; cells: TalkCell[] };

/** Starting points. A grown-up can change, reorder or remove any picture. */
export const TALK_TEMPLATES: TalkTemplate[] = [
  {
    slug: "my-needs", title: "My needs", columns: 3,
    cells: [
      { icon: "🍽️", label: "I'm hungry" }, { icon: "💧", label: "Drink, please" }, { icon: "🚽", label: "Bathroom, please" },
      { icon: "🌿", label: "I need a break" }, { icon: "🙋", label: "Help, please" }, { icon: "🤕", label: "Something hurts" },
      { icon: "😴", label: "I'm tired" }, { icon: "🔇", label: "Too loud" }, { icon: "✅", label: "All done" },
    ],
  },
  {
    slug: "my-feelings", title: "My feelings", columns: 4,
    cells: [
      { icon: "😊", label: "Happy" }, { icon: "😢", label: "Sad" }, { icon: "😠", label: "Angry" }, { icon: "😟", label: "Worried" },
      { icon: "😌", label: "Calm" }, { icon: "🤩", label: "Excited" }, { icon: "😕", label: "Confused" }, { icon: "😮‍💨", label: "Overwhelmed" },
    ],
  },
  {
    slug: "yes-no", title: "Yes, no and more", columns: 3,
    cells: [
      { icon: "👍", label: "Yes" }, { icon: "👎", label: "No" }, { icon: "🤷", label: "I'm not sure" },
      { icon: "➕", label: "More" }, { icon: "✋", label: "Stop" }, { icon: "✅", label: "All done" },
    ],
  },
  {
    slug: "what-i-want", title: "What I want to do", columns: 4,
    cells: [
      { icon: "🎮", label: "Play a game" }, { icon: "📖", label: "Read a story" }, { icon: "🎨", label: "Draw" }, { icon: "🎵", label: "Music" },
      { icon: "🛝", label: "Go outside" }, { icon: "🧩", label: "Puzzle" }, { icon: "📺", label: "Watch a show" }, { icon: "🌿", label: "Quiet time" },
    ],
  },
];

export function talkTemplateBySlug(slug: string) {
  return TALK_TEMPLATES.find((t) => t.slug === slug) ?? null;
}

/** Reads the board editor form: cells arrive as JSON from the cell editor. */
export function talkBoardFromForm(form: FormData): ReturnType<typeof talkBoardInput.safeParse> {
  let cells: unknown = [];
  try {
    cells = JSON.parse(String(form.get("cells") ?? "[]"));
  } catch {
    cells = null;
  }
  const columns = Number(form.get("columns") ?? "3");
  const template = String(form.get("template") ?? "");
  return talkBoardInput.safeParse({
    title: String(form.get("title") ?? ""),
    cells,
    columns: (COLUMN_CHOICES as readonly number[]).includes(columns) ? columns : 3,
    read_aloud: form.get("read_aloud") === "on",
    template: /^[a-z0-9-]{1,40}$/.test(template) ? template : null,
  });
}

export type ChildTalkBoard = { id: string; title: string; cells: TalkCell[]; columns: number; read_aloud: boolean };

/** Reads child_talk_boards output defensively: a bad row is skipped, never shown half-broken. */
export function readChildTalkBoards(raw: unknown): ChildTalkBoard[] {
  if (!Array.isArray(raw)) return [];
  const out: ChildTalkBoard[] = [];
  for (const b of raw) {
    const cells = z.array(talkCell).max(MAX_CELLS).safeParse((b as { cells?: unknown })?.cells);
    const row = b as Partial<ChildTalkBoard>;
    if (!cells.success || cells.data.length === 0 || typeof row.id !== "string" || typeof row.title !== "string") continue;
    const columns = typeof row.columns === "number" && row.columns >= 2 && row.columns <= 6 ? row.columns : 3;
    out.push({ id: row.id, title: row.title, cells: cells.data, columns, read_aloud: row.read_aloud !== false });
  }
  return out;
}

/** The message strip holds up to this many pictures. */
export const MAX_MESSAGE = 8;

/** Adds a picture to the message; a full strip stays unchanged. */
export function addToMessage(message: TalkCell[], cell: TalkCell): TalkCell[] {
  return message.length >= MAX_MESSAGE ? message : [...message, cell];
}

/** The words the device says for a message. */
export function messageText(message: TalkCell[]): string {
  return message.map((c) => c.label.replace(/[.!?,\s]+$/, "")).join(", ");
}
