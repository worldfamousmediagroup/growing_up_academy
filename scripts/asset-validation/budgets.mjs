/**
 * Asset budgets for Academy World (docs/world/WORLD_PERFORMANCE_BUDGETS.md).
 * Starting numbers: they get replaced with measured ones after real iPad tests.
 */
export const BUDGETS = {
  scene: { maxBytes: 15 * 1024 * 1024, maxTriangles: 300_000, maxDrawCalls: 150, maxTextureSize: 2048 },
  character: { maxBytes: 4 * 1024 * 1024, maxTriangles: 15_000, maxDrawCalls: 8, maxTextureSize: 1024 },
  prop: { maxBytes: 1 * 1024 * 1024, maxTriangles: 5_000, maxDrawCalls: 4, maxTextureSize: 1024 },
};

export const NAME_RULE = /^(GUA_[A-Za-z0-9_.]+|COL_[A-Za-z0-9_.-]+|HOT_[a-z0-9_]+|SPAWN|LOGO_SLOT)$/;
