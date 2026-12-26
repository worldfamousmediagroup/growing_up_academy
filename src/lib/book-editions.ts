/** How an edition reads to staff. The database decides which one is live (storybook_live_edition). */
export function editionState(e: { approved_at: string | null; publish_at: string | null }, now: Date): "draft" | "scheduled" | "published" {
  if (!e.approved_at || !e.publish_at) return "draft";
  return Date.parse(e.publish_at) > now.getTime() ? "scheduled" : "published";
}

export const ACCESS_LABEL: Record<string, string> = { free: "Everyone", premium: "Premium and Family", family: "Family only" };
