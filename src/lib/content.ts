import { z } from "zod";

/** Lesson and resource bodies are ordered blocks, stored as JSON, never hardcoded. */
export const contentBlock = z.discriminatedUnion("type", [
  z.object({ type: z.literal("paragraph"), text: z.string().min(1).max(2000) }),
  z.object({ type: z.literal("tip"), text: z.string().min(1).max(500) }),
  z.object({ type: z.literal("question"), text: z.string().min(1).max(300) }),
  // A picture step: one symbol and a short line (visual demonstrations, social stories).
  z.object({ type: z.literal("picture"), icon: z.string().min(1).max(16), text: z.string().min(1).max(300) }),
]);
export const contentBody = z.array(contentBlock).max(60);
export type ContentBlock = z.infer<typeof contentBlock>;

/**
 * The admin lesson editor uses a plain-text format so editors need no JSON:
 * a paragraph per blank-line-separated block, "Tip: ...", "Ask: ..." and
 * "Picture: <symbol> <words>" prefixes.
 */
export function parseEditorText(text: string): ContentBlock[] {
  return text
    .split(/\n\s*\n/)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => {
      if (/^tip:/i.test(chunk)) return { type: "tip", text: chunk.replace(/^tip:\s*/i, "") } as const;
      if (/^ask:/i.test(chunk)) return { type: "question", text: chunk.replace(/^ask:\s*/i, "") } as const;
      const picture = /^picture:\s*(\S+)\s+([\s\S]+)$/i.exec(chunk);
      if (picture) return { type: "picture", icon: picture[1], text: picture[2].trim() } as const;
      return { type: "paragraph", text: chunk } as const;
    });
}

export function toEditorText(blocks: ContentBlock[]): string {
  return blocks
    .map((b) => (b.type === "tip" ? `Tip: ${b.text}` : b.type === "question" ? `Ask: ${b.text}` : b.type === "picture" ? `Picture: ${b.icon} ${b.text}` : b.text))
    .join("\n\n");
}

export const CONTENT_STATUSES = ["draft", "in_review", "scheduled", "published", "archived"] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

/** Allowed workflow moves. Editors draft and submit; reviewers publish. */
export function canTransition(from: ContentStatus, to: ContentStatus, isReviewer: boolean): boolean {
  if (from === to) return false;
  const editorMoves: Record<ContentStatus, ContentStatus[]> = {
    draft: ["in_review", "archived"],
    in_review: ["draft"],
    scheduled: ["draft"],
    published: ["draft"],
    archived: ["draft"],
  };
  const reviewerMoves: Record<ContentStatus, ContentStatus[]> = {
    draft: ["in_review", "published", "scheduled", "archived"],
    in_review: ["draft", "published", "scheduled", "archived"],
    scheduled: ["draft", "published", "archived"],
    published: ["draft", "archived"],
    archived: ["draft"],
  };
  return (isReviewer ? reviewerMoves : editorMoves)[from].includes(to);
}
