import { z } from "zod";
import courtyardJson from "./courtyard.scene.json";
import restaurantJson from "./restaurant.scene.json";
import groceryJson from "./grocery.scene.json";
import registry from "../../../assets/3d/manifests/assets.json";

/**
 * Scene data written by scripts/asset-export/optimize.mjs from the Blender
 * file: invisible collision shapes and named points (spawn, things to visit).
 * Coordinates are glTF/three.js meters: x east, y up, z south.
 */

const vec3 = z.tuple([z.number(), z.number(), z.number()]);

export const sceneData = z.object({
  id: z.string(),
  colliders: z.array(
    z.object({ name: z.string(), shape: z.enum(["box", "cylinder"]), center: vec3, size: vec3, yaw: z.number() }),
  ),
  markers: z.record(z.string(), z.object({ position: vec3 }).catchall(z.unknown())),
});
export type SceneData = z.infer<typeof sceneData>;

export const assetEntry = z.object({
  id: z.string(),
  name: z.string(),
  category: z.enum(["scene", "character", "prop"]),
  file: z.string().startsWith("/world/models/"),
  thumbnail: z.string().nullable(),
  version: z.string(),
  bytes: z.number(),
  triangles: z.number(),
  drawCalls: z.number(),
  license: z.string().min(1),
  approval: z.enum(["draft", "in_review", "approved", "retired"]),
});
export type AssetEntry = z.infer<typeof assetEntry>;

export const ASSETS: AssetEntry[] = z.object({ assets: z.array(assetEntry.passthrough()) }).parse(registry).assets;

export const COURTYARD = sceneData.parse(courtyardJson);
export const RESTAURANT = sceneData.parse(restaurantJson);
export const GROCERY = sceneData.parse(groceryJson);

export type SceneId = "courtyard" | "restaurant" | "grocery";
export const SCENE_IDS: SceneId[] = ["courtyard", "restaurant", "grocery"];

/** Each place a child can be in, and how it is drawn. */
/**
 * Height of the walkable floor top in each scene (the plaza stone is 8 cm
 * thick, indoor floors 5 cm), so characters stand on it rather than in it.
 */
export const FLOOR_TOP: Record<SceneId, number> = { courtyard: 0.08, restaurant: 0.05, grocery: 0.05 };

/** A character's spot with their feet on the floor top. */
export function onFloor(scene: SceneId, [x, , z]: [number, number, number]): [number, number, number] {
  return [x, FLOOR_TOP[scene], z];
}

export const SCENES: Record<SceneId, { id: SceneId; name: string; data: SceneData; asset: string; floorRadius: number; indoor: boolean }> = {
  courtyard: { id: "courtyard", name: "the Welcome Plaza", data: COURTYARD, asset: "courtyard", floorRadius: 28, indoor: false },
  restaurant: { id: "restaurant", name: "the Charm School Restaurant", data: RESTAURANT, asset: "restaurant", floorRadius: 13, indoor: true },
  grocery: { id: "grocery", name: "the Academy Market", data: GROCERY, asset: "grocery", floorRadius: 12, indoor: true },
};

export function isSceneId(v: unknown): v is SceneId {
  return typeof v === "string" && (SCENE_IDS as string[]).includes(v);
}

/** The file URL with its version, so browsers cache it until the asset changes. */
export function assetUrl(id: string): string {
  const a = ASSETS.find((x) => x.id === id);
  if (!a) throw new Error(`Unknown asset ${id}`);
  return `${a.file}?v=${a.version}`;
}

export type Spot = {
  id: string;
  label: string;
  kind: "look" | "door" | "map" | "talk" | "place" | "crew";
  position: [number, number, number];
  /** For doors: the scene on the other side. */
  destination?: SceneId;
  /** For campus buildings: the campus place slug (as on the 2D campus map). For Crew kids: the building they invite the child to. */
  place?: string;
};

/** The things a child can visit in a scene, in a fixed order for the list and keyboard. */
export function spots(scene: SceneData): Spot[] {
  return Object.entries(scene.markers)
    .filter(([name]) => name.startsWith("HOT_"))
    .map(([name, m]): Spot => ({
      id: name.slice(4),
      label: typeof m.label === "string" ? m.label : name.slice(4),
      kind: m.kind === "door" || m.kind === "map" || m.kind === "talk" || m.kind === "place" ? m.kind : "look",
      position: m.position,
      destination: isSceneId(m.destination) ? m.destination : undefined,
      place: typeof m.place === "string" ? m.place : undefined,
    }))
    .sort((a, b) => a.id.localeCompare(b.id));
}

/** A building's name board: where it is and which way it faces (radians around "up"). */
export type SignSpot = { place: string; position: [number, number, number]; width: number; height: number; yaw: number };

export function signs(scene: SceneData): SignSpot[] {
  return Object.entries(scene.markers)
    .filter(([name]) => name.startsWith("SIGN_"))
    .map(([name, m]) => ({ place: name.slice(5), position: m.position, width: Number(m.width ?? 5), height: Number(m.height ?? 1), yaw: Number(m.yaw ?? 0) }));
}

/** Where to stand in front of a campus building, facing its door. */
export function frontOf(spot: Spot): { to: [number, number]; facing: number } {
  const [x, , z] = spot.position;
  // Doors face the plaza, so the building is further from the centre: face
  // outward, standing a couple of steps back so the whole front is in view.
  const r = Math.hypot(x, z) || 1;
  const back = Math.max(0, r - 2) / r;
  return { to: [x * back, z * back], facing: Math.atan2(-x, -z) };
}
