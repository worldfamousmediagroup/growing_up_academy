/**
 * Shared, mutable input state read every frame by the player. Kept outside
 * React state so moving a joystick never re-renders the page.
 */
export type WorldInput = {
  /** Keyboard or joystick direction, each -1..1. x = right, y = forward. */
  move: { x: number; y: number };
  /** Where tap-to-move or "Go there" is walking to, in world meters. */
  target: [number, number] | null;
  /** Camera turn around the player, in radians. */
  cameraYaw: number;
  keys: Set<string>;
};

export function createInput(): WorldInput {
  return { move: { x: 0, y: 0 }, target: null, cameraYaw: 0, keys: new Set() };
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
