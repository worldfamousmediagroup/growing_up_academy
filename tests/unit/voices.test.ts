import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { clipId, clipUrl, normalizeLine, VOICED_CHARACTERS, type VoiceManifest } from "@/lib/voices";

const ROOT = join(__dirname, "..", "..");
const manifest = JSON.parse(readFileSync(join(ROOT, "public", "voices", "manifest.json"), "utf8")) as VoiceManifest;

describe("Crew voice recordings", () => {
  it("names a line the same way as the build script (scripts/voices/generate_voices.py)", () => {
    // Python: clip_id("maya", "Hello, “Crew”!  Café") == "d4bb6a6d"
    expect(clipId("maya", "Hello, “Crew”!  Café")).toBe("d4bb6a6d");
    expect(normalizeLine('  "Hi"   there ')).toBe("Hi there");
  });

  it("finds a recording only for the character who says the line", () => {
    const clips = new Set([`jordan/${clipId("jordan", "Let's go!")}`]);
    expect(clipUrl(clips, "jordan", "Let's go!")).toMatch(/^\/voices\/jordan\/[0-9a-f]{8}\.mp3$/);
    expect(clipUrl(clips, "maya", "Let's go!")).toBeNull();
    expect(clipUrl(clips, null, "Let's go!")).toBeNull();
    expect(clipUrl(clips, "jordan", "Something new")).toBeNull();
  });

  it("lists who voices every Crew character, with a license", () => {
    for (const c of VOICED_CHARACTERS) {
      expect(manifest.cast[c]?.license).toBeTruthy();
      expect(["stand-in", "approved"]).toContain(manifest.cast[c]?.status);
    }
  });

  it("has a file for every recording it lists", () => {
    expect(manifest.clips.length).toBeGreaterThan(0);
    for (const clip of manifest.clips) expect(existsSync(join(ROOT, "public", "voices", `${clip}.mp3`))).toBe(true);
  });
});
