/**
 * Checks one exported GLB against the naming rules and its budget.
 * Used by scripts/asset-export/optimize.mjs; can also run alone:
 *   node scripts/asset-validation/validate.mjs public/world/models/courtyard.glb scene
 */
import { readFileSync } from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { BUDGETS, NAME_RULE } from "./budgets.mjs";

export async function io() {
  await MeshoptDecoder.ready;
  return new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
}

/** Triangles, draw calls (primitives) and the largest texture side in a document. */
export function measure(doc) {
  let triangles = 0;
  let drawCalls = 0;
  for (const mesh of doc.getRoot().listMeshes()) {
    // A mesh drawn by several nodes (or instanced) still counts once per node below.
    const users = mesh.listParents().filter((p) => p.propertyType === "Node").length || 1;
    for (const prim of mesh.listPrimitives()) {
      const idx = prim.getIndices();
      const count = idx ? idx.getCount() : prim.getAttribute("POSITION").getCount();
      const inst = mesh.listParents().find((p) => p.propertyType === "Node")?.getExtension("EXT_mesh_gpu_instancing");
      const copies = inst ? inst.getAttribute("TRANSLATION")?.getCount() ?? 1 : 1;
      triangles += (count / 3) * users * copies;
      drawCalls += users;
    }
  }
  let maxTexture = 0;
  for (const tex of doc.getRoot().listTextures()) {
    const size = tex.getSize();
    if (size) maxTexture = Math.max(maxTexture, size[0], size[1]);
  }
  return { triangles: Math.round(triangles), drawCalls, maxTexture };
}

/** Returns a list of problems; empty means the file passes. */
export function validate(doc, bytes, category) {
  const budget = BUDGETS[category];
  if (!budget) return [`unknown category ${category}`];
  const problems = [];
  const stats = measure(doc);
  if (bytes > budget.maxBytes) problems.push(`file is ${bytes} bytes, budget ${budget.maxBytes}`);
  if (stats.triangles > budget.maxTriangles) problems.push(`${stats.triangles} triangles, budget ${budget.maxTriangles}`);
  if (stats.drawCalls > budget.maxDrawCalls) problems.push(`${stats.drawCalls} draw calls, budget ${budget.maxDrawCalls}`);
  if (stats.maxTexture > budget.maxTextureSize) problems.push(`texture ${stats.maxTexture}px, budget ${budget.maxTextureSize}`);
  for (const node of doc.getRoot().listNodes()) {
    const name = node.getName();
    if (!name || !NAME_RULE.test(name)) problems.push(`node name "${name}" breaks the naming rule`);
  }
  return problems;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [file, category = "scene"] = process.argv.slice(2);
  const doc = await (await io()).read(file);
  const problems = validate(doc, readFileSync(file).byteLength, category);
  console.log(JSON.stringify({ file, ...measure(doc), problems }, null, 2));
  process.exit(problems.length ? 1 : 0);
}
