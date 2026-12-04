/** Caregiver invites: the parts a parent can share, in plain words. */
export const PERMISSIONS = [
  { value: "see_progress", label: "See progress", hint: "Finished lessons, badges and challenges." },
  { value: "see_plan", label: "See the learning plan", hint: "What is planned for the next month." },
  { value: "approve_challenges", label: "Approve challenges", hint: "Approve or ask for more practice on finished challenges." },
] as const;

export type Permission = (typeof PERMISSIONS)[number]["value"];
export const DEFAULT_PERMISSIONS: Permission[] = ["see_progress", "approve_challenges"];

export const RELATIONSHIPS = [
  ["grandparent", "Grandparent"],
  ["parent", "Parent"],
  ["step_parent", "Step-parent"],
  ["foster_parent", "Foster parent"],
  ["guardian", "Guardian"],
  ["other_relative", "Other relative"],
  ["caregiver", "Sitter or caregiver"],
  ["other", "Someone else"],
] as const;

export const relationshipLabel = (value: string) => RELATIONSHIPS.find(([v]) => v === value)?.[1] ?? "Caregiver";
export const permissionLabel = (value: string) => PERMISSIONS.find((p) => p.value === value)?.label ?? value;

export const INVITE_TOKEN = /^[a-f0-9]{48}$/;

/** The text a parent sends from their own email app. Names no child. */
export function inviteEmail(link: string, inviter: string) {
  const subject = `${inviter} invited you to Growing Up Academy`;
  const body = `Hi,\n\n${inviter} would like you to help with their child's learning on Growing Up Academy. Open this link to accept (it works for 7 days and only for this email address):\n\n${link}\n\nThank you!`;
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export type CaregiverChild = {
  caregiver_id: string;
  child_id: string;
  nickname: string;
  avatar: unknown;
  family: string;
  permissions: Permission[];
  waiting: number;
};

export type CaregiverView = {
  child_id: string;
  nickname: string;
  avatar: unknown;
  division: string | null;
  permissions: Permission[];
  lessons_done?: number;
  badges?: number;
  challenges_done?: number;
  recent?: { kind: "lesson" | "badge"; title: string; on: string | null }[];
  plan?: { kind: string; title: string; horizon: number; done: boolean }[];
  waiting?: { id: string; title: string; reflection: string | null; since: string }[];
};
