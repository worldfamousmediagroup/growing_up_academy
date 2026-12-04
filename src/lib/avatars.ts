import { z } from "zod";

/**
 * Children build an avatar from preset parts. Nothing is uploaded: no photos.
 * Placeholder art until the approved character style is ready.
 */
export const AVATAR_OPTIONS = {
  skin: ["#F6D7C3", "#EDB98A", "#D08B5B", "#AE5D29", "#7A4321", "#4A2A16"],
  hair: ["short", "curly", "long", "puffs", "braids", "none"],
  hairColor: ["#2B1B12", "#5A3720", "#A0652A", "#D9A441", "#B8442B", "#1F2A44"],
  outfit: ["#4B2A7B", "#2E9C93", "#E8735A", "#3D7DD8", "#5FA84D", "#D9A441"],
  accessory: ["none", "glasses", "bow", "cap", "headband"],
} as const;

export const avatarSchema = z.object({
  skin: z.enum(AVATAR_OPTIONS.skin),
  hair: z.enum(AVATAR_OPTIONS.hair),
  hairColor: z.enum(AVATAR_OPTIONS.hairColor),
  outfit: z.enum(AVATAR_OPTIONS.outfit),
  accessory: z.enum(AVATAR_OPTIONS.accessory),
});
export type AvatarChoice = z.infer<typeof avatarSchema>;

export const DEFAULT_AVATAR: AvatarChoice = {
  skin: "#D08B5B",
  hair: "curly",
  hairColor: "#2B1B12",
  outfit: "#4B2A7B",
  accessory: "none",
};

/** Reads a stored avatar, falling back to defaults for anything missing or invalid. */
export function readAvatar(value: unknown): AvatarChoice {
  const stored = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const result = { ...DEFAULT_AVATAR };
  for (const key of Object.keys(DEFAULT_AVATAR) as (keyof AvatarChoice)[]) {
    const options = AVATAR_OPTIONS[key] as readonly string[];
    if (typeof stored[key] === "string" && options.includes(stored[key] as string)) (result as Record<string, string>)[key] = stored[key] as string;
  }
  return result;
}

export const INTERESTS = ["Animals", "Art", "Building", "Cooking", "Dance", "Music", "Nature", "Reading", "Science", "Sports", "Stories", "Space"] as const;
