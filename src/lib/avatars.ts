import { z } from "zod";

/**
 * Children build an avatar from preset parts. Nothing is uploaded: no photos.
 * Placeholder art until the approved character style is ready.
 *
 * `look` picks the boy or girl style set, which decides the hair styles and
 * accessories on offer. It is part of the avatar's look only: it is not stored
 * as a separate fact about the child and is not used for anything else.
 */
export const LOOKS = ["boy", "girl"] as const;
export type Look = (typeof LOOKS)[number];

export const HAIR_BY_LOOK = {
  boy: ["short", "fade", "waves", "curly", "locs", "cornrows", "spiky", "buzz", "none"],
  girl: ["long", "ponytail", "puffs", "braids", "afro", "bun", "bob", "pigtails", "curly"],
} as const satisfies Record<Look, readonly string[]>;

export const ACCESSORY_BY_LOOK = {
  boy: ["none", "glasses", "cap", "headphones"],
  girl: ["none", "glasses", "bow", "headband", "cap"],
} as const satisfies Record<Look, readonly string[]>;

const ALL_HAIR = [...new Set([...HAIR_BY_LOOK.boy, ...HAIR_BY_LOOK.girl])] as [string, ...string[]];
const ALL_ACCESSORIES = [...new Set([...ACCESSORY_BY_LOOK.boy, ...ACCESSORY_BY_LOOK.girl])] as [string, ...string[]];

export const AVATAR_OPTIONS = {
  look: LOOKS,
  skin: ["#F6D7C3", "#EDB98A", "#D08B5B", "#AE5D29", "#7A4321", "#4A2A16"],
  hair: ALL_HAIR,
  hairColor: ["#2B1B12", "#5A3720", "#A0652A", "#D9A441", "#B8442B", "#1F2A44"],
  outfit: ["#4B2A7B", "#2E9C93", "#E8735A", "#3D7DD8", "#5FA84D", "#D9A441"],
  accessory: ALL_ACCESSORIES,
} as const;

/** Friendly names for the buttons. */
export const OPTION_LABELS: Record<string, string> = {
  boy: "Boy",
  girl: "Girl",
  short: "Short",
  fade: "Fade",
  waves: "Waves",
  curly: "Curly",
  locs: "Locs",
  cornrows: "Cornrows",
  spiky: "Spiky",
  buzz: "Buzz cut",
  none: "None",
  long: "Long",
  ponytail: "Ponytail",
  puffs: "Puffs",
  braids: "Braids",
  afro: "Afro",
  bun: "Bun",
  bob: "Bob",
  pigtails: "Pigtails",
  glasses: "Glasses",
  cap: "Cap",
  headphones: "Headphones",
  bow: "Bow",
  headband: "Headband",
};

export const avatarSchema = z
  .object({
    look: z.enum(LOOKS),
    skin: z.enum(AVATAR_OPTIONS.skin),
    hair: z.enum(ALL_HAIR),
    hairColor: z.enum(AVATAR_OPTIONS.hairColor),
    outfit: z.enum(AVATAR_OPTIONS.outfit),
    accessory: z.enum(ALL_ACCESSORIES),
  })
  .refine((a) => (HAIR_BY_LOOK[a.look] as readonly string[]).includes(a.hair), { path: ["hair"], message: "Choose a hair style from the list." })
  .refine((a) => (ACCESSORY_BY_LOOK[a.look] as readonly string[]).includes(a.accessory), { path: ["accessory"], message: "Choose an accessory from the list." });
export type AvatarChoice = z.infer<typeof avatarSchema>;

export const DEFAULT_AVATAR: AvatarChoice = {
  look: "girl",
  skin: "#D08B5B",
  hair: "curly",
  hairColor: "#2B1B12",
  outfit: "#4B2A7B",
  accessory: "none",
};

/** The first hair style and accessory of a look, used when switching looks. */
export function startingParts(look: Look): Pick<AvatarChoice, "hair" | "accessory"> {
  return { hair: HAIR_BY_LOOK[look][0], accessory: "none" };
}

/** Switches the look, keeping hair and accessory when the new look offers them. */
export function switchLook(avatar: AvatarChoice, look: Look): AvatarChoice {
  const hair = (HAIR_BY_LOOK[look] as readonly string[]).includes(avatar.hair) ? avatar.hair : startingParts(look).hair;
  const accessory = (ACCESSORY_BY_LOOK[look] as readonly string[]).includes(avatar.accessory) ? avatar.accessory : "none";
  return { ...avatar, look, hair, accessory };
}

/**
 * Reads a stored avatar, falling back to defaults for anything missing or invalid.
 * Avatars saved before looks existed get the look that fits their hair style.
 */
export function readAvatar(value: unknown): AvatarChoice {
  const stored = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const pick = <K extends keyof AvatarChoice>(key: K, options: readonly string[]) =>
    typeof stored[key] === "string" && options.includes(stored[key] as string) ? (stored[key] as AvatarChoice[K]) : undefined;
  const hair = pick("hair", ALL_HAIR);
  const accessory = pick("accessory", ALL_ACCESSORIES);
  const inferred: Look =
    (hair && !(HAIR_BY_LOOK.boy as readonly string[]).includes(hair)) || accessory === "bow" || accessory === "headband"
      ? "girl"
      : hair && !(HAIR_BY_LOOK.girl as readonly string[]).includes(hair)
        ? "boy"
        : DEFAULT_AVATAR.look;
  const look = pick("look", LOOKS) ?? inferred;
  const base: AvatarChoice = {
    ...DEFAULT_AVATAR,
    look,
    skin: pick("skin", AVATAR_OPTIONS.skin) ?? DEFAULT_AVATAR.skin,
    hairColor: pick("hairColor", AVATAR_OPTIONS.hairColor) ?? DEFAULT_AVATAR.hairColor,
    outfit: pick("outfit", AVATAR_OPTIONS.outfit) ?? DEFAULT_AVATAR.outfit,
    hair: hair ?? DEFAULT_AVATAR.hair,
    accessory: accessory ?? "none",
  };
  return switchLook(base, look);
}

export const INTERESTS = ["Animals", "Art", "Building", "Cooking", "Dance", "Music", "Nature", "Reading", "Science", "Sports", "Stories", "Space"] as const;
