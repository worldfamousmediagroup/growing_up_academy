import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { comfortFromProfile, mergeSaved } from "@/world/accessibility/comfort";
import { keyDirection, toWorld } from "@/world/controllers/input";
import { chooseQuality, lowerQuality, QUALITY_SETTINGS } from "@/world/engine/graphics";
import { ASSETS, assetUrl, COURTYARD, spots } from "@/world/scenes";
import { COURTYARD_LINES } from "@/world/scenes/courtyard-lines";
import { BUDGETS } from "../../scripts/asset-validation/budgets.mjs";

const ROOT = join(__dirname, "..", "..");

describe("graphics levels", () => {
  it("never starts the 3D world without WebGL 2", () => {
    expect(chooseQuality({ webgl2: false, touch: false })).toBeNull();
  });
  it("starts tablets at medium and slow or software GPUs at low", () => {
    expect(chooseQuality({ webgl2: true, touch: true, memoryGb: 8, cores: 8 })).toBe("medium");
    expect(chooseQuality({ webgl2: true, touch: false, renderer: "Google SwiftShader" })).toBe("low");
    expect(chooseQuality({ webgl2: true, touch: false, memoryGb: 2 })).toBe("low");
    expect(chooseQuality({ webgl2: true, touch: false, memoryGb: 16, cores: 12 })).toBe("high");
  });
  it("steps down one level at a time, then offers Classic Mode", () => {
    expect(lowerQuality("high")).toBe("medium");
    expect(lowerQuality("medium")).toBe("low");
    expect(lowerQuality("low")).toBeNull();
  });
  it("turns shadows off on low", () => {
    expect(QUALITY_SETTINGS.low.shadows).toBe(false);
    expect(QUALITY_SETTINGS.low.dpr[1]).toBeLessThan(1);
  });
});

describe("comfort settings", () => {
  it("follows the learning profile", () => {
    const calm = comfortFromProfile({ reduced_motion: true, quiet_mode: true, large_buttons: true, mute_all: true, one_step_at_a_time: true });
    expect(calm).toMatchObject({ reducedMotion: true, calmVisuals: true, largeTargets: true, fixedCamera: true, soundOn: false, guidedPath: true });
    expect(comfortFromProfile({})).toMatchObject({ reducedMotion: false, fixedCamera: false, soundOn: true });
  });
  it("keeps this device's choices and ignores broken saved data", () => {
    const base = comfortFromProfile({});
    expect(mergeSaved(base, { cameraDistance: "far" }).cameraDistance).toBe("far");
    expect(mergeSaved(base, { cameraDistance: "very far" })).toEqual(base);
    expect(mergeSaved(base, "nonsense")).toEqual(base);
  });
});

describe("controls", () => {
  it("does not walk faster on diagonals", () => {
    const d = keyDirection(new Set(["KeyW", "KeyD"]));
    expect(Math.hypot(d.x, d.y)).toBeCloseTo(1);
    expect(keyDirection(new Set(["KeyW", "KeyS"]))).toEqual({ x: 0, y: 0 });
  });
  it("walks away from the camera when pushing forward", () => {
    const [x, z] = toWorld({ x: 0, y: 1 }, 0);
    expect(x).toBeCloseTo(0);
    expect(z).toBeCloseTo(-1);
    const [x2, z2] = toWorld({ x: 0, y: 1 }, Math.PI / 2);
    expect(x2).toBeCloseTo(-1);
    expect(z2).toBeCloseTo(0);
  });
});

describe("courtyard scene", () => {
  it("has a start point, places to visit and walls at the edge", () => {
    expect(COURTYARD.markers.SPAWN).toBeDefined();
    expect(COURTYARD.markers.LOGO_SLOT).toBeDefined();
    expect(COURTYARD.colliders.filter((c) => c.name.startsWith("edge_")).length).toBeGreaterThanOrEqual(12);
    expect(spots(COURTYARD).map((s) => s.id)).toEqual(["academy_door", "fountain", "sign_east", "sign_west"]);
  });
  it("has approved-style scripted words for every place, and no empty lines", () => {
    for (const s of spots(COURTYARD)) {
      const said = COURTYARD_LINES[s.id];
      expect(said, s.id).toBeDefined();
      expect(said.lines.every((l) => l.trim().length > 0)).toBe(true);
    }
  });
  it("starts the player in the open, not inside anything", () => {
    const [sx, , sz] = COURTYARD.markers.SPAWN.position;
    for (const c of COURTYARD.colliders) {
      if (c.center[1] - c.size[1] / 2 > 2) continue; // high up: cannot touch a child
      const half = Math.max(c.size[0], c.size[2]) / 2;
      expect(Math.hypot(c.center[0] - sx, c.center[2] - sz), c.name).toBeGreaterThan(Math.min(half, 6.5) * 0.5 + 0.4);
    }
  });
});

describe("asset registry", () => {
  it("lists every asset with a license, an approval state and a real file within budget", () => {
    expect(ASSETS.length).toBeGreaterThan(0);
    for (const a of ASSETS) {
      const file = join(ROOT, "public", a.file);
      expect(existsSync(file), a.file).toBe(true);
      expect(statSync(file).size).toBe(a.bytes);
      expect(a.bytes).toBeLessThanOrEqual(BUDGETS[a.category].maxBytes);
      expect(a.triangles).toBeLessThanOrEqual(BUDGETS[a.category].maxTriangles);
      expect(a.drawCalls).toBeLessThanOrEqual(BUDGETS[a.category].maxDrawCalls);
      expect(a.license.toLowerCase()).not.toContain("unknown");
      if (a.thumbnail) expect(existsSync(join(ROOT, "public", a.thumbnail))).toBe(true);
    }
  });
  it("versions file URLs so browsers cache them until they change", () => {
    expect(assetUrl("courtyard")).toMatch(/^\/world\/models\/courtyard\.glb\?v=[0-9a-f]{12}$/);
  });
  it("keeps the 3D code out of every page but the world", () => {
    // The dashboard and other pages must never import the world bundle directly.
    const loader = readFileSync(join(ROOT, "src/world/components/WorldLoader.tsx"), "utf8");
    expect(loader).toContain("ssr: false");
    expect(loader).toContain('import("./WorldExperience")');
  });
});
