/**
 * Shared, mutable input state read every frame by the player. Kept outside
 * React state so moving a joystick never re-renders the page.
 */
export type WorldInput = {
  /** Keyboard or joystick direction, each -1..1. x = right, y = forward. */
  move: { x: number; y: number };
  /** Where tap-to-move or "Go there" is walking to, in world meters. */
  target: [number, number] | null;
  /** "Go there" from the map: jump straight to this spot (x, z) and face this way. */
  teleport: { to: [number, number]; facing: number } | null;
  /** Camera turn around the player, in radians. */
  cameraYaw: number;
  keys: Set<string>;
};

export function createInput(): WorldInput {
  return { move: { x: 0, y: 0 }, target: null, teleport: null, cameraYaw: 0, keys: new Set() };
}

const KEYMAP: Record<string, [number, number]> = {
  KeyW: [0, 1],
  ArrowUp: [0, 1],
  KeyS: [0, -1],
  ArrowDown: [0, -1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};

export function isMoveKey(code: string): boolean {
  return code in KEYMAP;
}

/** Direction from held keys, normalised so diagonals are not faster. */
export function keyDirection(keys: Set<string>): { x: number; y: number } {
  let x = 0;
  let y = 0;
  for (const k of keys) {
    const d = KEYMAP[k];
    if (d) {
      x += d[0];
      y += d[1];
    }
  }
  const len = Math.hypot(x, y);
  return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
}

/**
 * Turns a screen-relative direction (forward = away from the camera) into a
 * world direction on the ground, given the camera's turn.
 */
export function toWorld(dir: { x: number; y: number }, cameraYaw: number): [number, number] {
  const sin = Math.sin(cameraYaw);
  const cos = Math.cos(cameraYaw);
  // Camera looks along -z when yaw = 0.
  const wx = dir.x * cos - dir.y * sin;
  const wz = -dir.x * sin - dir.y * cos;
  return [wx, wz];
}

/** A round thing in the way (x, z, radius), such as the fountain. */
export type RoundObstacle = [number, number, number];

/**
 * Tap-to-move walks in a straight line. When a round obstacle sits between
 * the child and where they are going, head for a point beside it first, on
 * the side they are already on, so a walk to the far door never stops at the
 * fountain. Returns the point to walk toward now.
 */
export function steerAround(from: [number, number], to: [number, number], obstacles: RoundObstacle[], margin = 0.6): [number, number] {
  const sx = to[0] - from[0];
  const sz = to[1] - from[1];
  const len2 = sx * sx + sz * sz;
  if (len2 < 1e-6) return to;
  let best: [number, number] = to;
  let bestT = Infinity;
  for (const [cx, cz, r] of obstacles) {
    const t = ((cx - from[0]) * sx + (cz - from[1]) * sz) / len2;
    if (t <= 0 || t >= 1) continue; // behind the child or past the goal
    const px = from[0] + sx * t - cx;
    const pz = from[1] + sz * t - cz;
    if (Math.hypot(px, pz) >= r + margin) continue;
    if (Math.hypot(to[0] - cx, to[1] - cz) < r + margin) continue; // the goal is at the obstacle itself
    const len = Math.sqrt(len2);
    // Perpendicular to the walk, on the side the straight line already passes.
    let nx = -sz / len;
    let nz = sx / len;
    if (nx * px + nz * pz < 0) {
      nx = -nx;
      nz = -nz;
    }
    if (t < bestT) {
      const k = r + margin + 0.8;
      best = [cx + nx * k, cz + nz * k];
      bestT = t;
    }
  }
  return best;
}
