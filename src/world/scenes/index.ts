import { z } from "zod";
import courtyardJson from "./courtyard.scene.json";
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

/** The file URL with its version, so browsers cache it until the asset changes. */
export function assetUrl(id: string): string {
  const a = ASSETS.find((x) => x.id === id);
  if (!a) throw new Error(`Unknown asset ${id}`);
  return `${a.file}?v=${a.version}`;
}

export type Spot = { id: string; label: string; kind: "look" | "door" | "map"; position: [number, number, number] };

/** The things a child can visit in a scene, in a fixed order for the list and keyboard. */
export function spots(scene: SceneData): Spot[] {
  return Object.entries(scene.markers)
    .filter(([name]) => name.startsWith("HOT_"))
    .map(([name, m]): Spot => ({
      id: name.slice(4),
      label: typeof m.label === "string" ? m.label : name.slice(4),
      kind: m.kind === "door" || m.kind === "map" ? m.kind : "look",
      position: m.position,
    }))
    .sort((a, b) => a.id.localeCompare(b.id));
}
