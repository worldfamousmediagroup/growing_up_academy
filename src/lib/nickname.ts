/**
 * Nicknames are private and shown only inside the family, but we still keep
 * them simple and free of personal details (no surnames, numbers that look like
 * phone numbers, emails or links) and of unkind words.
 */
const BLOCKED = ["stupid", "dumb", "idiot", "hate", "kill", "ugly", "loser", "sexy", "damn", "hell", "crap"];

export type NicknameResult = { ok: true; value: string } | { ok: false; reason: string };

export function validateNickname(raw: string): NicknameResult {
  const value = raw.trim().replace(/\s+/g, " ");
  if (value.length < 2) return { ok: false, reason: "Use at least 2 letters." };
  if (value.length > 20) return { ok: false, reason: "Use 20 characters or fewer." };
  if (!/^[A-Za-z][A-Za-z0-9 ]*$/.test(value)) {
    return { ok: false, reason: "Start with a letter and use only letters, numbers and spaces." };
  }
  if (/\d{3,}/.test(value)) return { ok: false, reason: "Please avoid long numbers, which can look like personal details." };
  if (value.split(" ").length > 2) return { ok: false, reason: "Use a first name or a nickname, not a full name." };
  const lower = value.toLowerCase();
  if (lower.split(" ").some((word) => BLOCKED.includes(word))) {
    return { ok: false, reason: "Please choose a kinder nickname." };
  }
  return { ok: true, value };
}
