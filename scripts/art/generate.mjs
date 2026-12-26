/**
 * Generates draft artwork with OpenAI's image API, inside a hard spending cap.
 * Runs only in GitHub Actions: the key is the OPENAI_API_KEY repository
 * secret and is never printed, logged or saved. Usage:
 *   node scripts/art/generate.mjs design/art/batch-1-crew.json
 * Writes PNGs (or JPEGs when the batch sets "format": "jpeg", which keeps
 * large print pictures small) to design/art/drafts/<batch>/ plus a cost log. Images that
 * already exist are skipped, so a re-run only makes what is missing.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Prices per 1M tokens for gpt-image-2.6-sunburst (developers.openai.com, December 2026).
const PRICE = { textIn: 5, imageIn: 8, imageOut: 30 };
// Per-run cap. The OpenAI account itself can never spend more than its prepaid credit.
const CAP_USD = Number(process.env.ART_CAP_USD ?? "10");

const key = process.env.OPENAI_API_KEY;
if (!key) throw new Error("OPENAI_API_KEY secret is missing");
const batch = JSON.parse(readFileSync(process.argv[2], "utf8"));
const outDir = join("design/art/drafts", batch.batch);
mkdirSync(outDir, { recursive: true });

const jpeg = batch.format === "jpeg";
const output = jpeg ? { output_format: "jpeg", output_compression: 95 } : {};
let spent = 0;
const log = [];
for (const item of batch.items) {
  const file = join(outDir, `${item.slug}.${jpeg ? "jpg" : "png"}`);
  if (existsSync(file)) {
    console.log(`skip ${item.slug} (already made)`);
    continue;
  }
  if (spent >= CAP_USD) {
    console.log(`stopping: run cap of $${CAP_USD} reached`);
    break;
  }
  // Per-item overrides: size, background ("transparent" for icons) and
  // reference, or references for several characters (approved character sheets,
  // sent to the edits endpoint in order so everyone stays on model). A sheet
  // made earlier in the same batch can be a reference for a later item.
  const prompt = `${batch.style} ${item.prompt}`;
  const size = item.size ?? batch.size;
  const quality = item.quality ?? batch.quality;
  let res;
  const references = item.references ?? (item.reference ? [item.reference] : []);
  const missing = references.filter((r) => !existsSync(r));
  if (missing.length) {
    console.log(`skip ${item.slug}: missing reference ${missing.join(", ")}`);
    log.push({ slug: item.slug, error: "missing reference" });
    continue;
  }
  if (references.length) {
    const form = new FormData();
    form.append("model", batch.model);
    form.append("prompt", prompt);
    form.append("size", size);
    form.append("quality", quality);
    if (item.background) form.append("background", item.background);
    for (const [k, v] of Object.entries(output)) form.append(k, String(v));
    references.forEach((r, i) => form.append("image[]", new Blob([readFileSync(r)], { type: r.endsWith(".jpg") ? "image/jpeg" : "image/png" }), `reference-${i + 1}.${r.endsWith(".jpg") ? "jpg" : "png"}`));
    res = await fetch("https://api.openai.com/v1/images/edits", { method: "POST", headers: { Authorization: `Bearer ${key}` }, body: form });
  } else {
    res = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: batch.model, prompt, size, quality, n: 1, ...output, ...(item.background ? { background: item.background } : {}) }),
    });
  }
  const body = await res.json();
  if (!res.ok) {
    console.log(`error for ${item.slug}: ${res.status} ${body?.error?.message ?? "unknown"}`);
    log.push({ slug: item.slug, error: res.status });
    continue;
  }
  writeFileSync(file, Buffer.from(body.data[0].b64_json, "base64"));
  const u = body.usage ?? {};
  const textIn = u.input_tokens_details?.text_tokens ?? u.input_tokens ?? 0;
  const imageIn = u.input_tokens_details?.image_tokens ?? 0;
  const cost = (textIn * PRICE.textIn + imageIn * PRICE.imageIn + (u.output_tokens ?? 0) * PRICE.imageOut) / 1e6;
  spent += cost;
  log.push({ slug: item.slug, cost_usd: Number(cost.toFixed(4)) });
  console.log(`made ${item.slug}: about $${cost.toFixed(3)} (run total $${spent.toFixed(3)})`);
}
if (log.length) writeFileSync(join(outDir, `cost-${Date.now()}.json`), `${JSON.stringify({ model: batch.model, spent_usd: Number(spent.toFixed(4)), items: log }, null, 2)}\n`);
