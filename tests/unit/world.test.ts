import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { comfortFromProfile, mergeSaved } from "@/world/accessibility/comfort";
import { createWalk, keyDirection, steerAround, toWorld, walkStep } from "@/world/controllers/input";
import { chooseQuality, lowerQuality, QUALITY_SETTINGS } from "@/world/engine/graphics";
import { getMission, MISSION_DOORS, MISSION_ORDER, MISSIONS, readWorldState } from "@/world/missions";
import { basketTotal, checkStep, mission as missionSchema, money, shuffled, type StepAnswer } from "@/world/missions/schema";
import { ASSETS, assetUrl, COURTYARD, frontOf, GROCERY, RESTAURANT, signs, spots } from "@/world/scenes";
import { CAMPUS_SPOTS, demoCampus } from "@/world/campus";
import { approachPoint, CREW_COLLIDERS, CREW_LINES, CREW_MEMBERS, CREW_RADIUS, CREW_SPOTS } from "@/world/crew";
import { COURTYARD_LINES, GROCERY_LINES, RESTAURANT_LINES } from "@/world/scenes/courtyard-lines";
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
    expect(spots(COURTYARD).filter((s) => s.kind !== "place").map((s) => s.id)).toEqual(["academy_door", "fountain", "sign_east", "sign_west"]);
  });
  it("has approved-style scripted words for every place, and no empty lines", () => {
    // Campus buildings use their own name and description from the database.
    for (const s of spots(COURTYARD).filter((x) => x.kind !== "place")) {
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

describe("restaurant scene", () => {
  it("has a start point away from the door, Ms. Grace, a room size and a slot for every table piece", () => {
    const [sx, , sz] = RESTAURANT.markers.SPAWN.position;
    const exit = RESTAURANT.markers.HOT_exit.position;
    expect(Math.hypot(exit[0] - sx, exit[2] - sz)).toBeGreaterThan(2.6); // not standing on the way out
    expect(RESTAURANT.markers.NPC_ms_grace).toBeDefined();
    expect(RESTAURANT.markers.ROOM).toMatchObject({ half_x: 10, half_z: 8 });
    const place = getMission("a-seat-at-the-table")!.steps.find((s) => s.type === "place");
    if (place?.type !== "place") throw new Error("no place step");
    for (const slot of place.slots) expect(RESTAURANT.markers[`SLOT_${slot.id.replace(/-/g, "_")}`], slot.id).toBeDefined();
  });
  it("connects both ways with the courtyard", () => {
    expect(spots(COURTYARD).find((s) => s.id === "academy_door")?.destination).toBe("restaurant");
    expect(spots(RESTAURANT).find((s) => s.id === "exit")?.destination).toBe("courtyard");
    expect(spots(RESTAURANT).find((s) => s.id === "ms_grace")?.kind).toBe("talk");
  });
  it("has scripted words for every place", () => {
    for (const s of spots(RESTAURANT)) expect(RESTAURANT_LINES[s.id], s.id).toBeDefined();
  });
  it("keeps each wall in its own material so it can fade on its own", () => {
    const glb = readFileSync(join(ROOT, "public/world/models/restaurant.glb")).toString("latin1");
    for (const side of "nsew") expect(glb).toContain(`GUA_MAT_wall_${side}`);
  });
});

describe("Academy Market scene", () => {
  it("has a start point away from the door, Cameron and a way back to the campus", () => {
    const [sx, , sz] = GROCERY.markers.SPAWN.position;
    const exit = GROCERY.markers.HOT_exit.position;
    expect(Math.hypot(exit[0] - sx, exit[2] - sz)).toBeGreaterThan(2.6);
    expect(GROCERY.markers.NPC_cameron).toBeDefined();
    expect(spots(GROCERY).find((s) => s.id === "exit")?.destination).toBe("courtyard");
    expect(spots(GROCERY).find((s) => s.id === "cameron")?.kind).toBe("talk");
  });
  it("has scripted words for every place", () => {
    for (const s of spots(GROCERY)) expect(GROCERY_LINES[s.id], s.id).toBeDefined();
  });
  it("keeps each wall in its own material so it can fade on its own", () => {
    const glb = readFileSync(join(ROOT, "public/world/models/grocery.glb")).toString("latin1");
    for (const side of "nsew") expect(glb).toContain(`GUA_MAT_wall_${side}`);
  });
});

describe("Ms. Grace (draft character)", () => {
  it("is registered as a character within budget, with idle, wave and nod animations", () => {
    const grace = ASSETS.find((a) => a.id === "ms_grace") as (typeof ASSETS)[number] & { animations: string[] };
    expect(grace?.category).toBe("character");
    expect(grace.approval).toBe("draft");
    expect([...grace.animations].sort()).toEqual(["idle", "nod", "wave"]);
  });
});

describe("mission engine", () => {
  const seat = getMission("a-seat-at-the-table")!;
  const right = (s: (typeof seat.steps)[number]): StepAnswer => {
    switch (s.type) {
      case "choose": return { kind: "choice", choice: s.choices.find((c) => c.best)!.id };
      case "reflect": return { kind: "choice", choice: s.choices[0].id };
      case "place": return { kind: "placements", placements: Object.fromEntries(s.items.map((i) => [i.id, i.slot])) };
      case "sequence": return { kind: "order", order: s.items.map((i) => i.id) };
      case "sort": return { kind: "placements", placements: Object.fromEntries(s.items.map((i) => [i.id, i.bin])) };
      case "shop": return { kind: "basket", basket: s.items.filter((i) => i.need).map((i) => i.id) };
      default: return { kind: "none" };
    }
  };

  it("loads every mission file through the schema", () => {
    expect(Object.keys(MISSIONS).sort()).toEqual(["a-seat-at-the-table", "grocery-store-challenge"]);
    expect(MISSION_ORDER.every((slug) => MISSIONS[slug])).toBe(true);
    expect(Object.keys(MISSION_DOORS).sort()).toEqual([...MISSION_ORDER].sort());
    expect(seat.is_premium).toBe(false); // Free plan includes A Seat at the Table (decision 8)
    expect(seat.steps.map((s) => s.type)).toEqual(["talk", "choose", "place", "choose", "choose", "pause", "sequence", "choose", "reflect", "talk"]);
  });
  it("accepts the right answer for every step and refuses wrong ones", () => {
    for (const s of seat.steps) expect(checkStep(s, right(s)), s.id).toBe(true);
    const greeting = seat.steps.find((s) => s.id === "greeting")!;
    expect(checkStep(greeting, { kind: "choice", choice: "food" })).toBe(false);
    const table = seat.steps.find((s) => s.id === "set-table")!;
    expect(checkStep(table, { kind: "placements", placements: { fork: "right-inner", knife: "left", spoon: "right-outer", glass: "top-right", napkin: "napkin" } })).toBe(false);
    expect(checkStep(table, { kind: "placements", placements: { fork: "left" } })).toBe(false);
    const order = seat.steps.find((s) => s.id === "manners")!;
    expect(checkStep(order, { kind: "order", order: ["eat", "sit", "wait", "thank"] })).toBe(false);
  });
  it("gives every wrong choice a kind answer, and every step a hint", () => {
    for (const s of seat.steps) {
      if (s.type === "choose") {
        expect(s.choices.filter((c) => c.best)).toHaveLength(1);
        for (const c of s.choices) expect(c.response.length).toBeGreaterThan(10);
        expect(s.hint.length).toBeGreaterThan(5);
      }
    }
    expect(JSON.stringify(seat.steps)).not.toMatch(/\b(wrong|fail|failed|bad|stupid|lose|loser)\b/i);
  });
  it("refuses a mission file with two best answers", () => {
    const broken = JSON.parse(JSON.stringify(seat));
    broken.steps[1].choices[1].best = true;
    expect(missionSchema.safeParse(broken).success).toBe(false);
  });
  it("shuffles the same way every time and never starts already solved", () => {
    const seq = seat.steps.find((s) => s.type === "sequence")!;
    if (seq.type !== "sequence") throw new Error();
    const a = shuffled(seq.items, "x").map((i) => i.id);
    expect(shuffled(seq.items, "x").map((i) => i.id)).toEqual(a);
    for (const seed of ["a", "b", "c", "manners", "zz"]) expect(shuffled(seq.items, seed).map((i) => i.id)).not.toEqual(seq.items.map((i) => i.id));
  });
  it("matches the copy stored in the database migration exactly", () => {
    const sql = readFileSync(join(ROOT, "supabase/migrations/20261204003200_world_missions.sql"), "utf8");
    const stored = sql.match(/\$mission\$([\s\S]*?)\$mission\$::jsonb/)?.[1];
    expect(stored).toBeDefined();
    expect(JSON.parse(stored!)).toEqual(JSON.parse(readFileSync(join(ROOT, "src/world/missions/a-seat-at-the-table.json"), "utf8")));
  });
  it("plays the whole Grocery Store Challenge with the right answers", () => {
    const grocery = getMission("grocery-store-challenge")!;
    expect(grocery.is_premium).toBe(true); // only the starter adventure is free (decision 8)
    expect(grocery.scene).toBe("grocery");
    for (const s of grocery.steps) expect(checkStep(s, right(s)), s.id).toBe(true);
    expect(JSON.stringify(grocery.steps)).not.toMatch(/\b(wrong|fail|failed|bad|stupid|lose|loser)\b/i);
  });
  it("sorts needs and wants only when every card is in its group", () => {
    const sort = getMission("grocery-store-challenge")!.steps.find((s) => s.type === "sort")!;
    if (sort.type !== "sort") throw new Error();
    const all = Object.fromEntries(sort.items.map((i) => [i.id, i.bin]));
    expect(checkStep(sort, { kind: "placements", placements: { ...all, candy: "need" } })).toBe(false);
    expect(checkStep(sort, { kind: "placements", placements: { bread: "need" } })).toBe(false);
    expect(checkStep(sort, { kind: "choice", choice: "bread" })).toBe(false);
  });
  it("checks the pretend basket: every need, nothing twice, inside the budget", () => {
    const shop = getMission("grocery-store-challenge")!.steps.find((s) => s.type === "shop")!;
    if (shop.type !== "shop") throw new Error();
    const needs = ["bread", "apples", "cheese", "water"];
    expect(basketTotal(shop, needs)).toBe(900);
    expect(money(900)).toBe("$9");
    expect(checkStep(shop, { kind: "basket", basket: [...needs, "sticker"] })).toBe(true); // exactly $10
    expect(checkStep(shop, { kind: "basket", basket: [...needs, "candy"] })).toBe(false); // $11, over budget
    expect(checkStep(shop, { kind: "basket", basket: ["bread", "apples", "cheese"] })).toBe(false); // water missing
    expect(checkStep(shop, { kind: "basket", basket: [...needs, "water"] })).toBe(false); // twice
    expect(checkStep(shop, { kind: "basket", basket: [...needs, "pizza"] })).toBe(false); // not in the store
    expect(checkStep(shop, { kind: "choice", choice: "bread" })).toBe(false);
  });
  it("refuses a shop step whose needs cost more than the budget", () => {
    const broken = JSON.parse(JSON.stringify(getMission("grocery-store-challenge")));
    broken.steps.find((s: { id: string }) => s.id === "basket").budget = 500;
    expect(missionSchema.safeParse(broken).success).toBe(false);
  });
  it("stores the Grocery Store Challenge in its migration exactly as in the file", () => {
    const sql = readFileSync(join(ROOT, "supabase/migrations/20261205002000_grocery_store_challenge.sql"), "utf8");
    const stored = sql.match(/\$mission\$([\s\S]*?)\$mission\$::jsonb/)?.[1];
    expect(stored).toBeDefined();
    expect(JSON.parse(stored!)).toEqual(JSON.parse(readFileSync(join(ROOT, "src/world/missions/grocery-store-challenge.json"), "utf8")));
  });
  it("reads the child's world state safely", () => {
    expect(readWorldState(null)).toEqual({ open: false, three_d: false, missions: [] });
    expect(readWorldState({ open: true, three_d: true, missions: [{ slug: "a", version: 1, next_step: 2, times_completed: 0, locked: false }, { nope: 1 }] }).missions).toHaveLength(1);
  });
});

describe("tap-to-move steering", () => {
  const fountain: [number, number, number] = [0, 0, 3.2];
  it("walks around the fountain on the way to the far door", () => {
    const [x, z] = steerAround([0, 13], [0, -21], [fountain]);
    expect(Math.hypot(x, z)).toBeGreaterThan(3.2);
    expect(z).toBeCloseTo(0);
  });
  it("keeps to the side the walk already passes", () => {
    expect(steerAround([1, 13], [1, -21], [fountain])[0]).toBeGreaterThan(0);
    expect(steerAround([-1, 13], [-1, -21], [fountain])[0]).toBeLessThan(0);
  });
  it("walks straight when nothing is in the way or the goal is at the obstacle", () => {
    expect(steerAround([10, 13], [10, -21], [fountain])).toEqual([10, -21]);
    expect(steerAround([0, 13], [0, 3.6], [fountain])).toEqual([0, 3.6]);
  });
});

describe("walking to a Crew kid", () => {
  const obstacles = [...COURTYARD.colliders, ...CREW_COLLIDERS]
    .filter((c) => c.shape === "cylinder")
    .map((c) => [c.center[0], c.center[2], Math.max(c.size[0], c.size[2]) / 2] as [number, number, number]);
  const walk = (from: [number, number], goal: [number, number], blocked = false) => {
    const w = createWalk();
    let p = from;
    let turns = 0;
    let last: [number, number] | null = null;
    for (let frame = 0; frame < 3000; frame++) {
      const aim = walkStep(w, p, goal, obstacles, 1 / 60);
      if (!aim) return { arrived: Math.hypot(goal[0] - p[0], goal[1] - p[1]) < 0.4, turns, frame };
      if (last && (last[0] !== aim[0] || last[1] !== aim[1])) turns++;
      last = aim;
      if (blocked) continue; // a wall in the way: the avatar can't move
      const d = Math.hypot(aim[0] - p[0], aim[1] - p[1]) || 1;
      p = [p[0] + ((aim[0] - p[0]) / d) * (3.2 / 60), p[1] + ((aim[1] - p[1]) / d) * (3.2 / 60)];
    }
    return { arrived: false, turns, frame: 3000 };
  };
  it("walks to every kid without flipping direction (the avatar shook in place beside Jordan)", () => {
    for (const spot of CREW_SPOTS) {
      for (const from of [[0, 8], [0, -8], [8, 0], [-8, 0], [5, 5], [-5, -5], [0, 13]] as [number, number][]) {
        const r = walk(from, approachPoint(spot));
        expect(r.arrived, `${spot.id} from ${from}`).toBe(true);
        expect(r.turns, `${spot.id} from ${from}`).toBeLessThanOrEqual(4);
      }
    }
  });
  it("gives up quietly when something blocks the way", () => {
    const r = walk([0, 8], [0, -8], true);
    expect(r.arrived).toBe(false);
    expect(r.frame).toBeLessThan(120); // about two seconds, not forever
  });
});

describe("campus buildings around the plaza", () => {
  const seed = readFileSync(join(process.cwd(), "supabase/seed.sql"), "utf8");
  const places = [...seed.matchAll(/insert into public\.campus_locations \(slug, name[^)]*\) values \('([^']+)', '([^']+)'/g)].map((m) => ({ slug: m[1], name: m[2] }));
  // These stand at the plaza itself: the Main Academy (Charm School, Dining Etiquette Hall) and the Welcome Arch.
  const atPlaza = new Set(["welcome-hall", "charm-school", "dining-etiquette-hall"]);

  it("has a door and a name board for every other campus place, with the same name", () => {
    const ring = places.filter((p) => !atPlaza.has(p.slug));
    expect(ring.length).toBeGreaterThan(10);
    for (const p of ring) {
      const door = CAMPUS_SPOTS.find((s) => s.place === p.slug);
      expect(door, p.slug).toBeDefined();
      expect(door!.label).toBe(p.name);
      expect(signs(COURTYARD).some((s) => s.place === p.slug), p.slug).toBe(true);
    }
    expect(CAMPUS_SPOTS).toHaveLength(ring.length);
  });

  it("puts every door on the ring road, well apart from the others", () => {
    for (const s of CAMPUS_SPOTS) {
      const r = Math.hypot(s.position[0], s.position[2]);
      expect(r).toBeGreaterThan(34.8);
      expect(r).toBeLessThan(38.2);
      for (const o of CAMPUS_SPOTS) if (o !== s) expect(Math.hypot(o.position[0] - s.position[0], o.position[2] - s.position[2])).toBeGreaterThan(6);
    }
  });

  it("travels to a spot in front of the door, facing the building", () => {
    const door = CAMPUS_SPOTS[0];
    const { to, facing } = frontOf(door);
    expect(Math.hypot(to[0] - door.position[0], to[1] - door.position[2])).toBeCloseTo(2, 1);
    expect(Math.hypot(...to)).toBeLessThan(Math.hypot(door.position[0], door.position[2]));
    // Facing outward: the walk direction for this facing points away from the plaza.
    expect(-Math.sin(facing) * door.position[0] + -Math.cos(facing) * door.position[2]).toBeGreaterThan(0);
  });

  it("gives the test page a mix of open and closed buildings", () => {
    const demo = demoCampus();
    expect(demo.some((p) => p.state === "locked" && p.message && p.needsCharm)).toBe(true);
    expect(demo.every((p) => p.href === `/student/place/${p.slug}`)).toBe(true);
  });
});

describe("Charm Crew kids in the plaza", () => {
  const plazaSpots = spots(COURTYARD);
  const REACH = 2.6; // Scene.tsx: how close a child must be to use a spot
  it("has all five kids, each a draft 3D model with the shared animations", () => {
    expect(CREW_MEMBERS.map((m) => m.slug)).toEqual(["jordan", "maya", "cameron", "sofia", "elijah"]);
    for (const m of CREW_MEMBERS) {
      const asset = ASSETS.find((a) => a.id === m.asset) as (typeof ASSETS)[number] & { animations?: string[] };
      expect(asset, m.asset).toBeTruthy();
      expect(asset.approval).toBe("draft");
      expect(asset.category).toBe("character");
      expect(asset.animations).toEqual(expect.arrayContaining(["idle", "wave", "nod"]));
      expect(existsSync(join(ROOT, "public", asset.file))).toBe(true);
    }
  });
  it("matches the ages in the character bible", () => {
    const bible = readFileSync(join(ROOT, "docs/CHARACTER_BIBLE.md"), "utf8");
    for (const m of CREW_MEMBERS) expect(bible).toContain(`| **${m.name}** | ${m.age} |`);
  });
  it("stands every kid on the plaza, clear of the fountain, benches, lamps and the main path", () => {
    for (const s of CREW_SPOTS) {
      const [x, , z] = s.position;
      expect(Math.hypot(x, z)).toBeLessThan(10);
      expect(Math.abs(x), `${s.id} blocks the path from the gate to the Main Academy`).toBeGreaterThan(2.5);
      for (const c of COURTYARD.colliders) {
        const r = Math.max(c.size[0], c.size[2]) / 2;
        expect(Math.hypot(x - c.center[0], z - c.center[2]), `${s.id} overlaps ${c.name}`).toBeGreaterThan(r + CREW_RADIUS + 0.4);
      }
    }
    expect(CREW_COLLIDERS).toHaveLength(CREW_MEMBERS.length);
  });
  it("keeps the kids apart from each other and from the plaza's other places", () => {
    const all = [...plazaSpots.filter((s) => s.kind !== "place"), ...CREW_SPOTS];
    for (const a of CREW_SPOTS) {
      for (const b of all) {
        if (a.id === b.id) continue;
        expect(Math.hypot(a.position[0] - b.position[0], a.position[2] - b.position[2]), `${a.id} vs ${b.id}`).toBeGreaterThan(REACH);
      }
    }
  });
  it("gives every kid scripted lines and a real building to invite the child to", () => {
    for (const s of CREW_SPOTS) {
      expect(s.kind).toBe("crew");
      expect(CAMPUS_SPOTS.some((c) => c.place === s.place), `${s.id} -> ${s.place}`).toBe(true);
      const said = CREW_LINES[s.id];
      expect(said.title).toBe(s.label);
      expect(said.lines.length).toBeGreaterThanOrEqual(2);
      for (const l of said.lines) expect(l.length).toBeLessThan(140);
    }
  });
  it("walks the child to a clear spot beside each kid, close enough to talk", () => {
    for (const s of CREW_SPOTS) {
      const [x, z] = approachPoint(s);
      const d = Math.hypot(x - s.position[0], z - s.position[2]);
      expect(d).toBeGreaterThan(CREW_RADIUS + 0.5);
      expect(d).toBeLessThan(REACH);
      for (const c of COURTYARD.colliders) {
        expect(Math.hypot(x - c.center[0], z - c.center[2]), `${s.id} stands in ${c.name}`).toBeGreaterThan(Math.max(c.size[0], c.size[2]) / 2 + 0.6);
      }
    }
  });
});
