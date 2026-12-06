/**
 * The 12 pictures a kid's sign-in code is made from, in grid order. Must match
 * public.kid_pictures() in the kid sign-in migration.
 */
export const KID_PICTURES = [
  { id: "star", label: "Star", emoji: "⭐" },
  { id: "apple", label: "Apple", emoji: "🍎" },
  { id: "rocket", label: "Rocket", emoji: "🚀" },
  { id: "cat", label: "Cat", emoji: "🐱" },
  { id: "dog", label: "Dog", emoji: "🐶" },
  { id: "sun", label: "Sun", emoji: "☀️" },
  { id: "flower", label: "Flower", emoji: "🌸" },
  { id: "ball", label: "Ball", emoji: "⚽" },
  { id: "car", label: "Car", emoji: "🚗" },
  { id: "fish", label: "Fish", emoji: "🐟" },
  { id: "tree", label: "Tree", emoji: "🌳" },
  { id: "moon", label: "Moon", emoji: "🌙" },
] as const;

export type KidPicture = (typeof KID_PICTURES)[number]["id"];
export const KID_CODE_LENGTH = 4;
const IDS = new Set<string>(KID_PICTURES.map((p) => p.id));

/** "star-apple-rocket-cat", or null when it is not exactly 4 known pictures. */
export function kidCode(pictures: string[]): string | null {
  if (pictures.length !== KID_CODE_LENGTH || !pictures.every((p) => IDS.has(p))) return null;
  return pictures.join("-");
}

/** Family codes look like SUNNY-4821. */
export function normalizeFamilyCode(raw: string): string | null {
  const code = raw.trim().toUpperCase().replace(/\s+/g, "");
  return /^[A-Z]{4,6}-?[0-9]{4}$/.test(code) ? code.replace(/^([A-Z]+)-?([0-9]{4})$/, "$1-$2") : null;
}

/** Cookie that remembers the family code on a device the parent chose. */
export const FAMILY_COOKIE = "gua_family";
