/**
 * Turns Blender's raw export into the files the browser loads, and registers them.
 *
 *   node scripts/asset-export/optimize.mjs            # every asset in assets/3d/build
 *
 * For each assets/3d/build/<id>.raw.glb:
 * 1. Pulls collision shapes (COL_*) and markers (SPAWN, ROOM, LOGO_SLOT, HOT_*,
 *    NPC_*, SLOT_*) out into
 *    src/world/scenes/<id>.scene.json, so the browser can build physics without
 *    loading invisible meshes.
 * 2. Merges, instances and Meshopt-compresses the visible meshes into
 *    public/world/models/<id>.glb.
 * 3. Checks the result against its budget (scripts/asset-validation) and stops on failure.
 * 4. Updates the asset registry assets/3d/manifests/assets.json.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { EXTMeshoptCompression } from "@gltf-transform/extensions";
import { PropertyType } from "@gltf-transform/core";
import { dedup, flatten, instance, join as joinMeshes, prune, weld } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import { io as makeIO, measure, validate } from "../asset-validation/validate.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const BUILD = join(ROOT, "assets/3d/build");
const REGISTRY = join(ROOT, "assets/3d/manifests/assets.json");

/** Registry facts a script cannot know: filled in by people, kept between builds. */
const DEFAULTS = {
  courtyard: {
    name: "Academy courtyard (Welcome Plaza)",
    category: "scene",
    program: null,
    license: "Original work, Growing Up Academy (made by code in this repository)",
    approval: "draft",
  },
  restaurant: {
    name: "Charm School Restaurant",
    category: "scene",
    program: "charm-school",
    license: "Original work, Growing Up Academy (made by code in this repository)",
    approval: "draft",
  },
  grocery: {
    name: "Academy Market (grocery store)",
    category: "scene",
    program: "money-masters",
    license: "Original work, Growing Up Academy (made by code in this repository)",
    approval: "draft",
  },
  ms_grace: {
    name: "Ms. Grace (draft character)",
    category: "character",
    program: "charm-school",
    license: "Original work, Growing Up Academy (made by code in this repository), from the approved 2D Charm Crew look",
    approval: "draft",
  },
};
// The Charm Crew kids, all built by scripts/blender/build_crew.py.
for (const [slug, name] of [["jordan", "Jordan"], ["maya", "Maya"], ["cameron", "Cameron"], ["sofia", "Sofia"], ["elijah", "Elijah"]]) {
  DEFAULTS[`crew_${slug}`] = {
    name: `${name} (draft character)`,
    category: "character",
    program: null,
    license: "Original work, Growing Up Academy (made by code in this repository), from the approved 2D Charm Crew look",
    approval: "draft",
    buildScript: "scripts/blender/build_crew.py",
  };
}

// Characters made in Meshy (meshy.ai) from the approved painted Crew art,
// slimmed by scripts/blender/import_meshy.py. The license depends on the Meshy
// plan they were made on: free = CC BY 4.0 (credit Meshy), paid = private license.
// Make them on a paid plan with the Private license.
DEFAULTS.crew_jordan_meshy = {
  name: "Jordan (Meshy character)",
  category: "character",
  program: null,
  license: "Made in Meshy (meshy.ai) on Jay's paid plan with the Private license (Growing Up Academy owns it), from the approved painted Jordan art.",
  approval: "draft",
  buildScript: "scripts/blender/import_meshy.py",
  source: "Meshy (meshy.ai), Jay's account: \"Star Hoodie Smile\", made 2026-12-20, remeshed to 10K, rigged, Idle + Wave One Hand (nod = Agree Gesture from Sofia's file, same Meshy rig)",
};

for (const [id, who, meshyName] of [
  ["crew_maya_meshy", "Maya", "Sunny Backpack Smile"],
  ["crew_cameron_meshy", "Cameron", "Backpack Buddy"],
  ["crew_sofia_meshy", "Sofia", "Sunny Day Smile"],
  ["crew_elijah_meshy", "Elijah", "Bright Young Scholar"],
  ["ms_grace_meshy", "Ms. Grace", "Golden Confidence"],
]) {
  DEFAULTS[id] = {
    name: `${who} (Meshy character)`,
    category: "character",
    program: null,
    license: `Made in Meshy (meshy.ai) on Jay's paid plan with the Private license (Growing Up Academy owns it), from the approved painted ${who} art.`,
    approval: "draft",
    buildScript: "scripts/blender/import_meshy.py",
    source: `Meshy (meshy.ai), Jay's account: "${meshyName}", made 2026-12-20, remeshed to 10K, rigged, Idle + Wave One Hand + Agree Gesture`,
  };
}

const round = (n) => Math.round(n * 1000) / 1000;

function localBounds(mesh) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const prim of mesh.listPrimitives()) {
    const pos = prim.getAttribute("POSITION");
    const a = pos.getMin([]);
    const b = pos.getMax([]);
    for (let i = 0; i < 3; i++) {
      min[i] = Math.min(min[i], a[i]);
      max[i] = Math.max(max[i], b[i]);
    }
  }
  return { min, max };
}

/** Rotation about the vertical (Y) axis from a quaternion that only turns around Y. */
function yaw([x, y, z, w]) {
  return round(Math.atan2(2 * (w * y + x * z), 1 - 2 * (y * y + x * x)));
}

function extractSceneData(doc) {
  const colliders = [];
  const markers = {};
  for (const node of doc.getRoot().listNodes()) {
    const name = node.getName();
    const extras = node.getExtras() ?? {};
    if (name.startsWith("COL_")) {
      const { min, max } = localBounds(node.getMesh());
      const t = node.getTranslation();
      const center = [0, 1, 2].map((i) => round(t[i] + (min[i] + max[i]) / 2));
      const size = Array.isArray(extras.size) ? extras.size.map(round) : [0, 1, 2].map((i) => round(max[i] - min[i]));
      const turn = typeof extras.yaw === "number" ? round(extras.yaw) : yaw(node.getRotation());
      colliders.push({ name: name.slice(4), shape: extras.collider === "cylinder" ? "cylinder" : "box", center, size, yaw: turn });
      node.dispose();
    } else if (/^(SPAWN|LOGO_SLOT|ROOM)$/.test(name) || /^(HOT|NPC|SLOT|SIGN)_/.test(name)) {
      markers[name] = { position: node.getTranslation().map(round), ...extras };
      node.dispose();
    }
  }
  return { colliders, markers };
}

async function optimizeOne(id) {
  await MeshoptEncoder.ready;
  const io = (await makeIO()).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
  const raw = join(BUILD, `${id}.raw.glb`);
  const doc = await io.read(raw);
  const sceneData = extractSceneData(doc);
  const category = DEFAULTS[id]?.category ?? "prop";
  // Materials are never merged, even when two look the same: the browser reads
  // their names (clouds cast no shadow, each restaurant wall fades on its own).
  const dedupe = () => dedup({ propertyTypes: [PropertyType.ACCESSOR, PropertyType.MESH, PropertyType.TEXTURE] });
  // Characters keep their parts and hierarchy, because animations turn them.
  if (category === "character") await doc.transform(prune(), dedupe(), weld(), prune());
  else await doc.transform(prune(), dedupe(), flatten(), instance({ min: 3 }), joinMeshes(), weld(), prune());
  // Batches made by instance() and join() have no names; name them after their mesh.
  for (const node of doc.getRoot().listNodes()) {
    if (!node.getName()) node.setName(`GUA_batch_${node.getMesh()?.getName() || "group"}`.replace(/[^A-Za-z0-9_.]/g, "_"));
  }
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const outFile = join(ROOT, "public/world/models", `${id}.glb`);
  mkdirSync(dirname(outFile), { recursive: true });
  const bytes = await io.writeBinary(doc);
  const check = await io.readBinary(bytes);
  const problems = validate(check, bytes.byteLength, category);
  if (problems.length) {
    console.error(`${id} failed its checks:\n- ${problems.join("\n- ")}`);
    process.exitCode = 1;
    return null;
  }
  writeFileSync(outFile, bytes);
  const stats = measure(check);
  if (category === "scene") {
    const sceneFile = join(ROOT, "src/world/scenes", `${id}.scene.json`);
    writeFileSync(sceneFile, JSON.stringify({ id, ...sceneData }, null, 2) + "\n");
  }
  const blenderStats = JSON.parse(readFileSync(join(BUILD, `${id}.stats.json`), "utf8"));
  const version = createHash("sha256").update(bytes).digest("hex").slice(0, 12);
  console.log(`${id}: ${(bytes.byteLength / 1024).toFixed(0)} KB, ${stats.triangles} triangles, ${stats.drawCalls} draw calls, ${sceneData.colliders.length} colliders`);
  return {
    id,
    ...(DEFAULTS[id] ?? { name: id, category, program: null, license: "unknown", approval: "draft" }),
    source: DEFAULTS[id]?.source ?? `assets/3d/source/blender/${id}.blend`,
    buildScript: DEFAULTS[id]?.buildScript ?? `scripts/blender/build_${id}.py`,
    file: `/world/models/${id}.glb`,
    thumbnail: existsSync(join(ROOT, "public/world/thumbnails", `${id}.jpg`)) ? `/world/thumbnails/${id}.jpg` : null,
    version,
    bytes: bytes.byteLength,
    triangles: stats.triangles,
    drawCalls: stats.drawCalls,
    maxTextureSize: stats.maxTexture,
    animations: check.getRoot().listAnimations().map((a) => a.getName()),
    blender: blenderStats.blender,
    builtAt: new Date(statSync(raw).mtime).toISOString().slice(0, 10),
  };
}

const ids = readdirSync(BUILD).filter((f) => f.endsWith(".raw.glb")).map((f) => f.replace(".raw.glb", ""));
const registry = existsSync(REGISTRY) ? JSON.parse(readFileSync(REGISTRY, "utf8")) : { assets: [] };
for (const id of ids) {
  const entry = await optimizeOne(id);
  if (!entry) continue;
  const old = registry.assets.find((a) => a.id === id);
  // People decide approval and license; a rebuild never resets them.
  if (old) Object.assign(entry, { approval: old.approval, license: old.license, program: old.program, name: old.name });
  registry.assets = [...registry.assets.filter((a) => a.id !== id), entry].sort((a, b) => a.id.localeCompare(b.id));
}
mkdirSync(dirname(REGISTRY), { recursive: true });
writeFileSync(REGISTRY, JSON.stringify(registry, null, 2) + "\n");
