import "server-only";
import { notFound } from "next/navigation";

/**
 * Design fixtures render pages with clearly labeled sample data so they can be
 * screenshotted and compared with the approved references (visual regression).
 * They exist only when DESIGN_FIXTURES=on, which is never set on the preview
 * or production site.
 */
export function requireDesignFixtures() {
  if (process.env.DESIGN_FIXTURES !== "on") notFound();
}
