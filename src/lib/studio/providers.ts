import "server-only";

/**
 * Which production providers are connected. API keys live only in the
 * server's environment (Netlify environment variables, encrypted at rest);
 * they are never stored in the database or sent to the browser. This module
 * reports only whether each key is present.
 */
export const PROVIDERS = [
  { id: "anthropic", name: "Claude API (AI Director, scripts)", env: "ANTHROPIC_API_KEY", phase: "Phase 2" },
  { id: "runway", name: "Runway API (Kling, Veo, Seedance and Runway video and images)", env: "RUNWAYML_API_SECRET", phase: "Phase 5" },
  { id: "elevenlabs", name: "ElevenLabs (voices, music, sound effects, captions)", env: "ELEVENLABS_API_KEY", phase: "Phase 5" },
  { id: "youtube", name: "YouTube Data API (Growing Up Academy TV channel)", env: "YOUTUBE_OAUTH_CLIENT_ID", phase: "Phase 9" },
] as const;

export function providerConnected(env: (typeof PROVIDERS)[number]["env"]) {
  return Boolean(process.env[env]?.trim());
}

export function providerStatus() {
  return PROVIDERS.map((p) => ({ ...p, connected: providerConnected(p.env) }));
}
