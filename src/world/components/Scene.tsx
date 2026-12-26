"use client";

import { useAnimations, useGLTF, useTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { CapsuleCollider, CuboidCollider, CylinderCollider, RigidBody, useRapier, type RapierCollider, type RapierRigidBody } from "@react-three/rapier";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { CanvasTexture, LoopOnce, MathUtils, SRGBColorSpace, Vector3, type Group, type Mesh, type PerspectiveCamera } from "three";
import type { AvatarChoice } from "@/lib/avatars";
import type { WorldComfort } from "../accessibility/comfort";
import { DraftAvatar } from "../characters/DraftAvatar";
import { attachMouth, mouthAnchor } from "../characters/TalkingMouth";
import { createWalk, keyDirection, toWorld, walkStep, type RoundObstacle, type WorldInput } from "../controllers/input";
import { CREW_COLLIDERS, CREW_MEMBERS, crewPosition } from "../crew";
import { mouthAt, speechStore, useSpeech } from "../speech";
import { assetUrl, COURTYARD, onFloor, SCENES, type SceneData, type SceneId, type SignSpot, type Spot } from "../scenes";

const WALK_SPEED = 3.2; // meters per second: a calm walking pace
const TURN_SPEED = 10;
const REACH = 2.6; // how close a child must be to use a spot
/** First-person view: the child sees the world through their own eyes (Jay's choice, 2026-12-20). */
const EYE_HEIGHT = 1.25; // meters: a 9 to 12 year old's eye level
const LOOK_DOWN = 0.12; // radians: a gentle downward tilt so the ground and spot markers stay in view
const STICK_TURN = 1.6; // radians per second at full joystick: an unhurried turn
const AUTO_TURN = 2.5; // how quickly tap-to-move turns the view toward where the child is walking
const CAMERA: Record<WorldComfort["cameraDistance"], { distance: number; height: number }> = {
  near: { distance: 5.5, height: 2.6 },
  middle: { distance: 7.5, height: 3.4 },
  far: { distance: 11, height: 5 },
};

/** A fixed camera spot and the point it looks at (used while a mission is open). */
export type CameraView = { position: [number, number, number]; target: [number, number, number] };

/** Restaurant walls carry their side in their material name (GUA_MAT_wall_s etc.). */
const WALL_MATERIAL = /^GUA_MAT_(wall|trim|win|art|door)_([nsew])$/;

export function SceneModel({ scene }: { scene: SceneId }) {
  const def = SCENES[scene];
  const { scene: model } = useGLTF(assetUrl(def.asset), false, true);
  const walls = useRef<{ side: string; show: (visible: boolean) => void }[]>([]);
  useEffect(() => {
    const found: { side: string; show: (visible: boolean) => void }[] = [];
    model.traverse((o) => {
      const m = o as Mesh;
      if (m.isMesh) {
        // Meshes are merged by material, so the material says what they are.
        const mat = Array.isArray(m.material) ? m.material[0] : m.material;
        const kind = mat?.name ?? "";
        m.receiveShadow = !/cloud/.test(kind);
        m.castShadow = !/grass|stone|path|hill|cloud|water|baby_blue|floor|cream|sunshine|wall_|trim_|win_|art_|door_/.test(kind);
        const wall = WALL_MATERIAL.exec(kind);
        if (wall) found.push({ side: wall[2], show: (v) => void (m.visible = v) });
      }
    });
    walls.current = found;
  }, [model]);
  // Indoors, the wall between the camera and the child fades away, like a doll's house.
  const room = def.data.markers.ROOM;
  const halfX = Number(room?.half_x ?? 0);
  const halfZ = Number(room?.half_z ?? 0);
  useFrame(({ camera }) => {
    if (!def.indoor || !walls.current.length) return;
    const p = camera.position;
    const out: Record<string, boolean> = { n: p.z < -halfZ + 1, s: p.z > halfZ - 1, e: p.x > halfX - 1, w: p.x < -halfX + 1 };
    for (const w of walls.current) w.show(!out[w.side]);
  });
  return <primitive object={model} />;
}

/** The approved logo, shown flat on the welcome arch exactly as supplied. */
export function ArchLogo() {
  const slot = COURTYARD.markers.LOGO_SLOT;
  const texture = useTexture("/brand/growing-up-academy-logo-sticker.png", (t) => {
    t.colorSpace = SRGBColorSpace;
  });
  if (!slot) return null;
  const img = texture.image as { width: number; height: number } | undefined;
  const aspect = img ? img.width / img.height : 1;
  const h = Number(slot.height ?? 2);
  return (
    <mesh position={[slot.position[0], slot.position[1], slot.position[2] - 0.02]} rotation={[0, Math.PI, 0]}>
      <planeGeometry args={[h * aspect, h]} />
      <meshBasicMaterial map={texture} transparent toneMapped={false} />
    </mesh>
  );
}

/** Draws a name on a canvas, so signs need no font download. */
function signTexture(text: string, width: number, height: number): CanvasTexture {
  const scale = 128;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#0B3A7E";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let size = canvas.height * 0.56;
  const font = (px: number) => `600 ${px}px Fredoka, "Trebuchet MS", system-ui, sans-serif`;
  ctx.font = font(size);
  while (ctx.measureText(text).width > canvas.width * 0.92 && size > 12) {
    size -= 2;
    ctx.font = font(size);
  }
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + size * 0.04);
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** The name boards on the campus buildings. */
export function BuildingSigns({ list, names }: { list: SignSpot[]; names: Record<string, string> }) {
  const textures = useMemo(() => list.map((s) => signTexture(names[s.place] ?? s.place, s.width, s.height)), [list, names]);
  useEffect(() => () => textures.forEach((t) => t.dispose()), [textures]);
  return (
    <>
      {list.map((s, i) => (
        <mesh key={s.place} position={s.position} rotation={[0, s.yaw, 0]}>
          <planeGeometry args={[s.width, s.height]} />
          <meshBasicMaterial map={textures[i]} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

function Colliders({ list }: { list: SceneData["colliders"] }) {
  return (
    <>
      {list.map((c) =>
        c.shape === "cylinder" ? (
          <CylinderCollider key={c.name} args={[c.size[1] / 2, c.size[0] / 2]} position={c.center} />
        ) : (
          <CuboidCollider key={c.name} args={[c.size[0] / 2, c.size[1] / 2, c.size[2] / 2]} position={c.center} rotation={[0, c.yaw, 0]} />
        ),
      )}
    </>
  );
}

export function SceneColliders({ scene }: { scene: SceneId }) {
  const all = SCENES[scene].data.colliders;
  // Room walls and the Crew kids stop the child but never the camera, which looks over them.
  const walls = [...all.filter((c) => c.name.startsWith("wall_")), ...(scene === "courtyard" ? CREW_COLLIDERS : [])];
  const rest = all.filter((c) => !c.name.startsWith("wall_"));
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <Colliders list={rest} />
      </RigidBody>
      {walls.length > 0 && (
        <RigidBody type="fixed" colliders={false} userData={{ noCamera: true }}>
          <Colliders list={walls} />
        </RigidBody>
      )}
    </>
  );
}

/** A soft glowing ring and a floating star over each place a child can visit. */
export function SpotMarkers({ spots, comfort, next }: { spots: Spot[]; comfort: WorldComfort; next: string | null }) {
  const stars = useRef<(Group | null)[]>([]);
  useFrame(({ clock }) => {
    if (comfort.reducedMotion) return;
    stars.current.forEach((g, i) => {
      if (g) {
        g.position.y = 3.1 + Math.sin(clock.elapsedTime * 1.6 + i) * 0.15;
        g.rotation.y = clock.elapsedTime * 0.8;
      }
    });
  });
  const ring = comfort.largeTargets ? 1.5 : 1.1;
  return (
    <>
      {spots.map((s, i) => (
        <group key={s.id} position={s.position}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.09, 0]}>
            <ringGeometry args={[ring * 0.75, ring, 40]} />
            <meshBasicMaterial color={s.id === next ? "#FFD21F" : "#FFFFFF"} transparent opacity={0.85} />
          </mesh>
          <group ref={(g) => { stars.current[i] = g; }} position={[0, 3.1, 0]}>
            <mesh>
              <octahedronGeometry args={[comfort.largeTargets ? 0.42 : 0.32, 0]} />
              <meshStandardMaterial color="#FFD21F" emissive="#FFB800" emissiveIntensity={0.5} roughness={0.3} />
            </mesh>
          </group>
        </group>
      ))}
    </>
  );
}

/** Footprints from the player toward the next suggested place (guided path). */
export function GuidedPath({ from, to }: { from: React.RefObject<Vector3>; to: Spot | null }) {
  const group = useRef<Group>(null);
  const dots = 8;
  useFrame(() => {
    const g = group.current;
    if (!g || !to || !from.current) return;
    const a = from.current;
    g.children.forEach((child, i) => {
      const t = (i + 1) / (dots + 1);
      child.position.set(MathUtils.lerp(a.x, to.position[0], t), 0.08, MathUtils.lerp(a.z, to.position[2], t));
    });
  });
  if (!to) return null;
  return (
    <group ref={group}>
      {Array.from({ length: dots }, (_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.16, 16]} />
          <meshBasicMaterial color="#FFD21F" />
        </mesh>
      ))}
    </group>
  );
}

type PlayerProps = {
  avatar: AvatarChoice;
  input: React.RefObject<WorldInput>;
  comfort: WorldComfort;
  paused: boolean;
  spawn: [number, number, number];
  facing: number;
  spots: Spot[];
  /** Round things tap-to-move walks around (the fountain). */
  obstacles?: RoundObstacle[];
  /** Avatar Studio: turn to face the camera. */
  faceCamera?: boolean;
  /** Through the child's own eyes: the avatar is hidden and the joystick turns instead of side-stepping. */
  firstPerson?: boolean;
  /** Shared with the camera and the guided path. */
  position: React.RefObject<Vector3>;
  onNearest: (spot: Spot | null) => void;
};

export function Player({ avatar, input: inputRef, comfort, paused, spawn, facing: startFacing, spots, obstacles = [], faceCamera = false, firstPerson = false, position, onNearest }: PlayerProps) {
  const body = useRef<RapierRigidBody>(null);
  const collider = useRef<RapierCollider>(null);
  const look = useRef<Group>(null);
  const { world } = useRapier();
  // Made in an effect (not a memo) so a remount never reuses a freed controller.
  const controllerRef = useRef<ReturnType<typeof world.createCharacterController> | null>(null);
  useEffect(() => {
    const c = world.createCharacterController(0.05);
    c.setSlideEnabled(true);
    controllerRef.current = c;
    return () => {
      controllerRef.current = null;
      world.removeCharacterController(c);
    };
  }, [world]);
  const facing = useRef(startFacing);
  const nearest = useRef<string | null>(null);
  const step = useRef(0);
  const walk = useRef(createWalk());

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1); // slow devices still walk at full speed
    const input = inputRef.current;
    const b = body.current;
    const col = collider.current;
    const controller = controllerRef.current;
    if (!b || !col || !controller) return;
    // "Go there" from the map: jump to the spot, facing it.
    if (input.teleport) {
      const { to, facing: turn } = input.teleport;
      input.teleport = null;
      input.target = null;
      const at = { x: to[0], y: spawn[1], z: to[1] };
      b.setNextKinematicTranslation(at);
      position.current.set(at.x, at.y, at.z);
      facing.current = turn;
      if (look.current) {
        look.current.position.set(at.x, at.y, at.z);
        look.current.rotation.y = turn;
      }
      return;
    }
    let dir: [number, number] = [0, 0];
    if (!paused) {
      const keys = keyDirection(input.keys);
      const stick = Math.hypot(input.move.x, input.move.y) > 0.1 ? input.move : keys;
      if (firstPerson && (stick.x || stick.y)) {
        // Through their own eyes: left and right turn the view, up and down walk.
        input.target = null;
        input.faceAt = null;
        input.cameraYaw -= stick.x * STICK_TURN * dt;
        if (Math.abs(stick.y) > 0.15) dir = toWorld({ x: 0, y: Math.sign(stick.y) }, input.cameraYaw);
      } else if (stick.x || stick.y) {
        input.target = null; // steering by hand cancels tap-to-move
        input.faceAt = null;
        dir = toWorld(stick, input.cameraYaw);
      } else if (input.target) {
        const t = b.translation();
        const aim = walkStep(walk.current, [t.x, t.z], input.target, obstacles, dt);
        if (!aim) input.target = null;
        else {
          const d = Math.hypot(aim[0] - t.x, aim[1] - t.z) || 1;
          dir = [(aim[0] - t.x) / d, (aim[1] - t.z) / d];
          if (firstPerson) {
            // Turn the view gently toward where the child is walking.
            let diff = Math.atan2(-dir[0], -dir[1]) - input.cameraYaw;
            diff = Math.atan2(Math.sin(diff), Math.cos(diff));
            input.cameraYaw += comfort.reducedMotion ? diff : diff * Math.min(1, AUTO_TURN * dt);
          }
        }
      }
    }
    if (!paused && firstPerson && !input.target && input.faceAt) {
      // Arrived beside a friend or a place: turn to look at it.
      const t = b.translation();
      let diff = Math.atan2(-(input.faceAt[0] - t.x), -(input.faceAt[1] - t.z)) - input.cameraYaw;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      if (comfort.reducedMotion || Math.abs(diff) < 0.01) {
        input.cameraYaw += diff;
        input.faceAt = null;
      } else input.cameraYaw += diff * Math.min(1, AUTO_TURN * dt);
    }
    const speed = Math.hypot(dir[0], dir[1]) > 0 ? WALK_SPEED : 0;
    controller.computeColliderMovement(col, { x: dir[0] * speed * dt, y: 0, z: dir[1] * speed * dt });
    const m = controller.computedMovement();
    const t = b.translation();
    const next = { x: t.x + m.x, y: spawn[1], z: t.z + m.z };
    b.setNextKinematicTranslation(next);
    position.current.set(next.x, next.y, next.z);
    // If a wall stopped a tap-to-move walk, stop trying.
    if (input.target && speed > 0 && Math.hypot(m.x, m.z) < speed * dt * 0.1) input.target = null;

    if (speed > 0) {
      const want = Math.atan2(-dir[0], -dir[1]);
      let diff = want - facing.current;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      facing.current += diff * Math.min(1, TURN_SPEED * dt);
      step.current += dt * 9;
    }
    if (faceCamera) {
      const yaw = comfort.fixedCamera ? 0 : input.cameraYaw;
      let diff = yaw + Math.PI - facing.current;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      facing.current += comfort.reducedMotion ? diff : diff * Math.min(1, TURN_SPEED * dt);
    }
    const g = look.current;
    if (g) {
      g.position.set(next.x, next.y + (speed > 0 && !comfort.reducedMotion ? Math.abs(Math.sin(step.current)) * 0.06 : 0), next.z);
      g.rotation.y = facing.current;
    }
    // Tell the page which place is close enough to use, only when it changes.
    let best: Spot | null = null;
    let bestD = REACH;
    for (const s of spots) {
      const d = Math.hypot(s.position[0] - next.x, s.position[2] - next.z);
      if (d < bestD) {
        best = s;
        bestD = d;
      }
    }
    if ((best?.id ?? null) !== nearest.current) {
      nearest.current = best?.id ?? null;
      onNearest(best);
    }
  });

  return (
    <>
      <RigidBody ref={body} type="kinematicPosition" colliders={false} position={spawn}>
        <CapsuleCollider ref={collider} args={[0.4, 0.38]} position={[0, 0.8, 0]} />
      </RigidBody>
      <group visible={!firstPerson || faceCamera}>
        <DraftAvatar ref={look} avatar={avatar} />
      </group>
    </>
  );
}

/**
 * The camera. Normally first person: the child's own eyes, at a child's eye
 * level, with no head bob and a slow, eased turn. "Keep the camera still"
 * keeps the calm, fixed view from above and behind; the Avatar Studio uses a
 * close view of the child's avatar; a mission uses a fixed view of the table.
 * The third-person camera never goes through walls.
 */
export function CameraRig({ comfort, input, target, view, closeUp = false, firstPerson = false }: { comfort: WorldComfort; input: React.RefObject<WorldInput>; target: React.RefObject<Vector3>; view: CameraView | null; closeUp?: boolean; firstPerson?: boolean }) {
  const { camera, size } = useThree();
  const { world, rapier } = useRapier();
  const desired = useMemo(() => new Vector3(), []);
  const focus = useMemo(() => new Vector3(), []);
  const lookAt = useMemo(() => new Vector3(), []);
  const smoothYaw = useRef(0);
  useFrame((state, dt) => {
    const ease = comfort.reducedMotion ? 1 : 1 - Math.exp(-dt * 5);
    if (view) {
      // A calm, fixed view of the table while a mission is open.
      desired.set(...view.position);
      camera.position.lerp(desired, ease);
      lookAt.lerp(focus.set(...view.target), ease);
      camera.lookAt(lookAt);
      return;
    }
    const p = target.current;
    const eyes = firstPerson && !closeUp;
    const fov = eyes ? 70 : 50;
    const lens = state.camera as PerspectiveCamera;
    if (lens.fov !== fov) {
      lens.fov = fov;
      lens.updateProjectionMatrix();
    }
    if (eyes) {
      // Through the child's own eyes. The view turns smoothly (never snaps) unless "Less movement" is on.
      let diff = input.current.cameraYaw - smoothYaw.current;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      smoothYaw.current += comfort.reducedMotion ? diff : diff * Math.min(1, dt * 8);
      const yaw = smoothYaw.current;
      desired.set(p.x, p.y + EYE_HEIGHT, p.z);
      camera.position.copy(desired);
      lookAt.set(p.x - Math.sin(yaw) * Math.cos(LOOK_DOWN), p.y + EYE_HEIGHT - Math.sin(LOOK_DOWN), p.z - Math.cos(yaw) * Math.cos(LOOK_DOWN));
      camera.lookAt(lookAt);
      return;
    }
    smoothYaw.current = input.current.cameraYaw;
    const { distance, height } = CAMERA[comfort.cameraDistance];
    // Fixed camera: a calm, higher view that never turns.
    const yaw = comfort.fixedCamera ? 0 : input.current.cameraYaw;
    // Avatar Studio: a close, friendly view of the child's avatar.
    const dist = closeUp ? 2.8 : comfort.fixedCamera ? distance * 1.25 : distance;
    const up = closeUp ? 0.5 : comfort.fixedCamera ? height * 1.9 : height;
    focus.set(p.x, p.y + (closeUp ? 0.9 : 1.4), p.z);
    const dir = new Vector3(Math.sin(yaw), up / dist, Math.cos(yaw)).normalize();
    let reach = Math.hypot(dist, up);
    // Pull the camera in front of anything between it and the player (room walls fade instead).
    const hit = world.castRay(new rapier.Ray(focus, dir), reach, true, undefined, undefined, undefined, undefined, (c) => {
      const body = c.parent();
      return !!body?.isFixed() && !(body.userData as { noCamera?: boolean } | undefined)?.noCamera;
    });
    if (hit) {
      const toi = (hit as unknown as { timeOfImpact?: number; toi?: number }).timeOfImpact ?? (hit as unknown as { toi: number }).toi;
      reach = Math.max(1.2, toi - 0.3);
    }
    // In landscape the studio panel sits on the right, so move the avatar to the left of the screen.
    // In portrait it sits at the bottom, so look lower to show the avatar near the top.
    const portrait = size.width <= size.height;
    if (closeUp && !portrait) {
      const shift = 0.75;
      focus.set(focus.x + Math.cos(yaw) * shift, focus.y, focus.z - Math.sin(yaw) * shift);
    }
    desired.copy(focus).addScaledVector(dir, closeUp && portrait ? reach * 1.35 : reach);
    if (comfort.reducedMotion) camera.position.copy(desired);
    else camera.position.lerp(desired, 1 - Math.exp(-dt * 6));
    // Look a little above the player's head so the child sees where they're going.
    lookAt.set(focus.x, focus.y + (closeUp ? (portrait ? -0.6 : 0) : 0.9), focus.z);
    camera.lookAt(lookAt);
  });
  return null;
}

export function Lights({ shadows, shadowMapSize }: { shadows: boolean; shadowMapSize: number }) {
  return (
    <>
      <hemisphereLight args={["#CFEAFF", "#7CCB5A", 1.4]} />
      <directionalLight
        position={[18, 30, 14]}
        intensity={2.4}
        color="#FFF6E8"
        castShadow={shadows}
        shadow-mapSize={[shadowMapSize || 512, shadowMapSize || 512]}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
        shadow-bias={-0.0005}
      />
    </>
  );
}

/** An invisible floor that turns a tap into "walk here". */
export function TapFloor({ radius, onTap }: { radius: number; onTap: (x: number, z: number) => void }) {
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0.01, 0]}
      onClick={(e) => {
        if (e.delta > 10) return; // that was a camera drag
        e.stopPropagation();
        onTap(e.point.x, e.point.z);
      }}
    >
      <circleGeometry args={[radius, 48]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

/**
 * A draft 3D character (Ms. Grace or a Charm Crew kid). They turn gently toward
 * the child, breathe in a slow idle loop, and wave or nod when asked. With
 * greet on, they wave once when the child first comes close. With "Less
 * movement" on they stand still and only turn.
 */
type CharacterProps = { asset: string; position: [number, number, number]; player: React.RefObject<Vector3>; gesture?: { name: "wave" | "nod"; n: number } | null; greet?: boolean; reducedMotion: boolean };

/** A character loads on its own (about 1 MB each), so the scene shows first and each character appears when ready. */
export function Character(props: CharacterProps) {
  return (
    <Suspense fallback={null}>
      <CharacterModel {...props} />
    </Suspense>
  );
}

/** The voice id of a character asset: "crew_maya_meshy" is "maya", "ms_grace_meshy" is "ms-grace". */
export function speakerOf(asset: string): string {
  return asset.replace(/_meshy$/, "").replace(/^crew_/, "").replace(/_/g, "-");
}

function CharacterModel({ asset, position, player, gesture = null, greet = false, reducedMotion }: CharacterProps) {
  const group = useRef<Group>(null);
  const { scene, animations } = useGLTF(assetUrl(asset), false, true);
  // Their mouth opens and closes in time with whatever line they are saying.
  const mouth = useMemo(() => {
    const anchor = mouthAnchor(asset);
    return anchor ? attachMouth(scene, anchor) : null;
  }, [asset, scene]);
  const speaker = speakerOf(asset);
  const talk = useSpeech();
  const talking = !!talk && talk.character === speaker;
  const { actions, mixer } = useAnimations(animations, group);
  const [hello, setHello] = useState<{ name: "wave"; n: number } | null>(null);
  const greeted = useRef(false);
  useEffect(() => {
    scene.traverse((o) => {
      if ((o as Mesh).isMesh) o.castShadow = true;
    });
  }, [scene]);
  useEffect(() => {
    const idle = actions.idle;
    if (!idle || reducedMotion) return;
    idle.reset().fadeIn(0.3).play();
    return () => {
      idle.fadeOut(0.2);
    };
  }, [actions, reducedMotion]);
  // While they talk, they gesture with their hands and nod along (not with "Less movement").
  useEffect(() => {
    const loop = actions.talk;
    if (!talking || !loop || reducedMotion) return;
    actions.idle?.fadeOut(0.3);
    loop.reset().fadeIn(0.3).play();
    return () => {
      loop.fadeOut(0.3);
      actions.idle?.reset().fadeIn(0.3).play();
    };
  }, [talking, actions, reducedMotion]);
  const play = gesture ?? hello;
  useEffect(() => {
    if (!play || reducedMotion) return;
    const act = actions[play.name];
    if (!act) return;
    actions.idle?.fadeOut(0.2);
    act.reset().setLoop(LoopOnce, 1).fadeIn(0.15).play();
    const back = (e: { action: unknown }) => {
      if (e.action === act) {
        act.fadeOut(0.2);
        actions.idle?.reset().fadeIn(0.3).play();
      }
    };
    mixer.addEventListener("finished", back);
    return () => mixer.removeEventListener("finished", back);
  }, [play, actions, mixer, reducedMotion]);
  useFrame((_, dt) => {
    if (mouth) {
      const talk = speechStore.get();
      mouth.set(talk && talk.character === speaker ? mouthAt(talk, performance.now()) : "X");
    }
    const g = group.current;
    const p = player.current;
    if (!g || !p) return;
    const dx = p.x - position[0];
    const dz = p.z - position[2];
    const d = Math.hypot(dx, dz);
    // Kids only turn toward a child who is nearby; Ms. Grace always does.
    if (greet && d > 9) return;
    const want = Math.atan2(dx, dz);
    let diff = want - g.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    g.rotation.y += diff * Math.min(1, dt * 3);
    if (greet && !greeted.current && d < 4) {
      greeted.current = true;
      setHello({ name: "wave", n: 1 });
    } else if (greet && greeted.current && d > 8) {
      greeted.current = false;
    }
  });
  return (
    <group ref={group} position={position}>
      <primitive object={scene} />
    </group>
  );
}

/** Ms. Grace (draft Meshy character) in the restaurant. */
export function MsGrace(props: { position: [number, number, number]; player: React.RefObject<Vector3>; gesture: { name: "wave" | "nod"; n: number } | null; reducedMotion: boolean }) {
  return <Character asset="ms_grace_meshy" {...props} />;
}

/** The Charm Crew kids standing around the Welcome Plaza. */
export function CrewMembers({ player, reducedMotion }: { player: React.RefObject<Vector3>; reducedMotion: boolean }) {
  return (
    <>
      {CREW_MEMBERS.map((m) => (
        <Character key={m.slug} asset={m.asset} position={onFloor("courtyard", crewPosition(m))} player={player} greet reducedMotion={reducedMotion} />
      ))}
    </>
  );
}

/** Simple draft tableware: each piece appears on the 3D table when the child places it. */
const PIECES: Record<string, { color: string; render: () => React.ReactNode }> = {
  fork: {
    color: "#C9D3DE",
    render: () => (
      <>
        <mesh position={[0, 0.006, 0.02]}><boxGeometry args={[0.025, 0.008, 0.16]} /><meshStandardMaterial color="#C9D3DE" metalness={0.6} roughness={0.3} /></mesh>
        {[-0.012, 0, 0.012].map((x) => (
          <mesh key={x} position={[x, 0.006, -0.08]}><boxGeometry args={[0.006, 0.008, 0.05]} /><meshStandardMaterial color="#C9D3DE" metalness={0.6} roughness={0.3} /></mesh>
        ))}
      </>
    ),
  },
  knife: {
    color: "#C9D3DE",
    render: () => (
      <>
        <mesh position={[0, 0.006, 0.04]}><boxGeometry args={[0.024, 0.01, 0.1]} /><meshStandardMaterial color="#0B3A7E" roughness={0.5} /></mesh>
        <mesh position={[-0.004, 0.005, -0.05]}><boxGeometry args={[0.03, 0.004, 0.1]} /><meshStandardMaterial color="#DCE3EA" metalness={0.7} roughness={0.25} /></mesh>
      </>
    ),
  },
  spoon: {
    color: "#C9D3DE",
    render: () => (
      <>
        <mesh position={[0, 0.006, 0.03]}><boxGeometry args={[0.02, 0.008, 0.13]} /><meshStandardMaterial color="#C9D3DE" metalness={0.6} roughness={0.3} /></mesh>
        <mesh position={[0, 0.01, -0.06]} scale={[1, 0.35, 1.4]}><sphereGeometry args={[0.025, 12, 8]} /><meshStandardMaterial color="#C9D3DE" metalness={0.6} roughness={0.3} /></mesh>
      </>
    ),
  },
  glass: {
    color: "#BFE6FF",
    render: () => (
      <>
        <mesh position={[0, 0.06, 0]}><cylinderGeometry args={[0.04, 0.034, 0.12, 20]} /><meshStandardMaterial color="#BFE6FF" transparent opacity={0.55} roughness={0.1} /></mesh>
        <mesh position={[0, 0.045, 0]}><cylinderGeometry args={[0.036, 0.032, 0.085, 20]} /><meshStandardMaterial color="#FFFFFF" roughness={0.4} /></mesh>
      </>
    ),
  },
  napkin: {
    color: "#FFD21F",
    render: () => <mesh position={[0, 0.01, 0]} rotation={[0, 0.1, 0]}><boxGeometry args={[0.1, 0.02, 0.16]} /><meshStandardMaterial color="#FFD21F" roughness={0.8} /></mesh>,
  },
};

export function PlaceSetting({ scene, placements }: { scene: SceneData; placements: Record<string, string> }) {
  return (
    <>
      {Object.entries(placements).map(([item, slot]) => {
        const marker = scene.markers[`SLOT_${slot.replace(/-/g, "_")}`];
        const piece = PIECES[item];
        if (!marker || !piece) return null;
        return (
          <group key={item} position={marker.position} scale={1.25}>
            {piece.render()}
          </group>
        );
      })}
    </>
  );
}

for (const s of Object.values(SCENES)) useGLTF.preload(assetUrl(s.asset), false, true);
// Characters (about 1 MB each) load when their scene first shows them, not up front.
