/**
 * Graphics levels for Academy World. The device check picks a starting level;
 * the child (or grown-up) can change it, and the world drops a level on its own
 * if the frame rate stays low. Budgets: docs/world/WORLD_PERFORMANCE_BUDGETS.md.
 */

export const QUALITY_LEVELS = ["low", "medium", "high"] as const;
export type Quality = (typeof QUALITY_LEVELS)[number];

export type QualitySettings = {
  /** Device pixel ratio range for the canvas. */
  dpr: [number, number];
  shadows: boolean;
  shadowMapSize: number;
  antialias: boolean;
  /** Draw distance for fog, in meters. */
  fogFar: number;
};

export const QUALITY_SETTINGS: Record<Quality, QualitySettings> = {
  low: { dpr: [0.6, 0.85], shadows: false, shadowMapSize: 0, antialias: false, fogFar: 70 },
  medium: { dpr: [0.8, 1.25], shadows: true, shadowMapSize: 1024, antialias: true, fogFar: 90 },
  high: { dpr: [1, 2], shadows: true, shadowMapSize: 2048, antialias: true, fogFar: 110 },
};

export type DeviceHints = {
  webgl2: boolean;
  /** navigator.deviceMemory in GB, when the browser shares it (Chrome only). */
  memoryGb?: number;
  cores?: number;
  touch: boolean;
  /** The GPU name from WEBGL_debug_renderer_info, when available. */
  renderer?: string;
  maxTextureSize?: number;
};

const SOFTWARE_GPU = /swiftshader|llvmpipe|software|basic render/i;

/**
 * Picks the starting level. Tablets and phones start at medium at most, so a
 * first visit on an older iPad is smooth; a fast desktop starts at high.
 * Returns null when the device cannot run the 3D world at all.
 */
export function chooseQuality(h: DeviceHints): Quality | null {
  if (!h.webgl2) return null;
  if (h.renderer && SOFTWARE_GPU.test(h.renderer)) return "low";
  if ((h.maxTextureSize ?? 4096) < 4096) return "low";
  if ((h.memoryGb ?? 4) <= 2 || (h.cores ?? 4) <= 2) return "low";
  if (h.touch) return "medium";
  if ((h.memoryGb ?? 8) >= 8 && (h.cores ?? 8) >= 8) return "high";
  return "medium";
}

/** One level lower, or null at the bottom (then Classic Mode is offered). */
export function lowerQuality(q: Quality): Quality | null {
  const i = QUALITY_LEVELS.indexOf(q);
  return i > 0 ? QUALITY_LEVELS[i - 1] : null;
}

/** Reads the device hints in the browser. Never call on the server. */
export function readDeviceHints(): DeviceHints {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2");
  if (!gl) return { webgl2: false, touch: false };
  const debug = gl.getExtension("WEBGL_debug_renderer_info");
  const renderer = debug ? String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)) : undefined;
  const maxTextureSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE));
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  const nav = navigator as Navigator & { deviceMemory?: number };
  return {
    webgl2: true,
    memoryGb: nav.deviceMemory,
    cores: nav.hardwareConcurrency,
    touch: navigator.maxTouchPoints > 0 || window.matchMedia("(pointer: coarse)").matches,
    renderer,
    maxTextureSize,
  };
}
