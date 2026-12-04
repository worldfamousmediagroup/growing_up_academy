"use server";

import { z } from "zod";
import { createPublicClient } from "@/lib/supabase/server";
import { RATE_LIMITED_MESSAGE, allow, clientIp } from "@/lib/rate-limit";

export type ContactState = { ok: boolean; message: string; errors?: Record<string, string>; values?: Record<string, string> };

const schema = z.object({
  name: z.string().trim().min(1, "Please tell us your name.").max(120),
  email: z.string().trim().email("Please enter a valid email address."),
  topic: z.enum(["general", "account", "billing", "privacy", "school", "press"]),
  message: z.string().trim().min(5, "Please write a little more.").max(4000),
});

/**
 * Stores a message for the support team. Written with the anonymous key, so
 * row-level security allows only a new, open ticket. A hidden "website" field
 * catches simple bots.
 */
export async function sendContactMessage(_prev: ContactState, form: FormData): Promise<ContactState> {
  if (String(form.get("website") ?? "") !== "") return { ok: true, message: "Thank you. We will reply by email." };
  const parsed = schema.safeParse({
    name: form.get("name"),
    email: form.get("email"),
    topic: form.get("topic") ?? "general",
    message: form.get("message"),
  });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] = issue.message;
    const values = { name: String(form.get("name") ?? ""), email: String(form.get("email") ?? ""), topic: String(form.get("topic") ?? "general"), message: String(form.get("message") ?? "") };
    return { ok: false, message: "Please check the highlighted fields.", errors, values };
  }
  if (!(await allow(["contactIp", await clientIp()]))) return { ok: false, message: RATE_LIMITED_MESSAGE, values: parsed.data };
  const db = createPublicClient();
  const { error } = await db.from("support_tickets").insert({ ...parsed.data, status: "open" });
  if (error) return { ok: false, message: "We could not send your message. Please try again in a moment." };
  return { ok: true, message: "Thank you. Your message reached our team, and we will reply by email." };
}
