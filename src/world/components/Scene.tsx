"use client";

import { useGLTF, useTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { CapsuleCollider, CuboidCollider, CylinderCollider, RigidBody, useRapier, type RapierCollider, type RapierRigidBody } from "@react-three/rapier";
import { useEffect, useMemo, useRef } from "react";
import { MathUtils, SRGBColorSpace, Vector3, type Group, type Mesh } from "three";
import type { AvatarChoice } from "@/lib/avatars";
import type { WorldComfort } from "../accessibility/comfort";
import { DraftAvatar } from "../characters/DraftAvatar";
import { keyDirection, toWorld, type WorldInput } from "../controllers/input";
import { assetUrl, COURTYARD, spots, type Spot } from "../scenes";

const WALK_SPEED = 3.2; // meters per second: a calm walking pace
const TURN_SPEED = 10;
const REACH = 2.6; // how close a child must be to use a spot
const CAMERA: Record<WorldComfort["cameraDistance"], { distance: number; height: number }> = {
  near: { distance: 5.5, height: 2.6 },
  middle: { distance: 7.5, height: 3.4 },
  far: { distance: 11, height: 5 },
};

const SPOTS = spots(COURTYARD);
const SPAWN = COURTYARD.markers.SPAWN?.position ?? [0, 0, 0];

export function CourtyardModel() {
  const { scene } = useGLTF(assetUrl("courtyard"), false, true);
  useEffect(() => {
    scene.traverse((o) => {
      const m = o as Mesh;
      if (m.isMesh) {
        // Meshes are merged by material, so the material says what they are.
        // Ground only receives shadows; clouds neither cast nor receive them.
        const mat = Array.isArray(m.material) ? m.material[0] : m.material;
        const kind = mat?.name ?? "";
        m.receiveShadow = !/cloud/.test(kind);
        m.castShadow = !/grass|stone|path|hill|cloud|water|baby_blue/.test(kind);
      }
    });
  }, [scene]);
  return <primitive object={scene} />;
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

export function SceneColliders() {
  return (
    <RigidBody type="fixed" colliders={false}>
      {COURTYARD.colliders.map((c) =>
        c.shape === "cylinder" ? (
          <CylinderCollider key={c.name} args={[c.size[1] / 2, c.size[0] / 2]} position={c.center} />
        ) : (
          <CuboidCollider key={c.name} args={[c.size[0] / 2, c.size[1] / 2, c.size[2] / 2]} position={c.center} rotation={[0, c.yaw, 0]} />
        ),
      )}
    </RigidBody>
  );
}

/** A soft glowing ring and a floating star over each place a child can visit. */
export function SpotMarkers({ comfort, next }: { comfort: WorldComfort; next: string | null }) {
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
      {SPOTS.map((s, i) => (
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
  /** Shared with the camera and the guided path. */
  position: React.RefObject<Vector3>;
  onNearest: (spot: Spot | null) => void;
};

export function Player({ avatar, input: inputRef, comfort, paused, position, onNearest }: PlayerProps) {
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
  const facing = useRef(Number(COURTYARD.markers.SPAWN?.facing ?? 0));
  const nearest = useRef<string | null>(null);
  const step = useRef(0);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1); // slow devices still walk at full speed
    const input = inputRef.current;
    const b = body.current;
    const col = collider.current;
    const controller = controllerRef.current;
    if (!b || !col || !controller) return;
    let dir: [number, number] = [0, 0];
    if (!paused) {
      const keys = keyDirection(input.keys);
      const stick = Math.hypot(input.move.x, input.move.y) > 0.1 ? input.move : keys;
      if (stick.x || stick.y) {
        input.target = null; // steering by hand cancels tap-to-move
        dir = toWorld(stick, input.cameraYaw);
      } else if (input.target) {
        const t = b.translation();
        const dx = input.target[0] - t.x;
        const dz = input.target[1] - t.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.35) input.target = null;
        else dir = [dx / dist, dz / dist];
      }
    }
    const speed = Math.hypot(dir[0], dir[1]) > 0 ? WALK_SPEED : 0;
    controller.computeColliderMovement(col, { x: dir[0] * speed * dt, y: 0, z: dir[1] * speed * dt });
    const m = controller.computedMovement();
    const t = b.translation();
    const next = { x: t.x + m.x, y: SPAWN[1], z: t.z + m.z };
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
    const g = look.current;
    if (g) {
      g.position.set(next.x, next.y + (speed > 0 && !comfort.reducedMotion ? Math.abs(Math.sin(step.current)) * 0.06 : 0), next.z);
      g.rotation.y = facing.current;
    }
    // Tell the page which place is close enough to use, only when it changes.
    let best: Spot | null = null;
    let bestD = REACH;
    for (const s of SPOTS) {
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
      <RigidBody ref={body} type="kinematicPosition" colliders={false} position={SPAWN as [number, number, number]}>
        <CapsuleCollider ref={collider} args={[0.4, 0.38]} position={[0, 0.8, 0]} />
      </RigidBody>
      <DraftAvatar ref={look} avatar={avatar} />
    </>
  );
}

/** Third-person camera that follows the player and never goes through walls. */
export function CameraRig({ comfort, input, target }: { comfort: WorldComfort; input: React.RefObject<WorldInput>; target: React.RefObject<Vector3> }) {
  const { camera } = useThree();
  const { world, rapier } = useRapier();
  const desired = useMemo(() => new Vector3(), []);
  const focus = useMemo(() => new Vector3(), []);
  useFrame((_, dt) => {
    const p = target.current;
    const { distance, height } = CAMERA[comfort.cameraDistance];
    // Fixed camera: a calm, higher view that never turns.
    const yaw = comfort.fixedCamera ? 0 : input.current.cameraYaw;
    const dist = comfort.fixedCamera ? distance * 1.25 : distance;
    const up = comfort.fixedCamera ? height * 1.9 : height;
    focus.set(p.x, p.y + 1.4, p.z);
    const dir = new Vector3(Math.sin(yaw), up / dist, Math.cos(yaw)).normalize();
    let reach = Math.hypot(dist, up);
    // Pull the camera in front of anything between it and the player.
    const hit = world.castRay(new rapier.Ray(focus, dir), reach, true, undefined, undefined, undefined, undefined, (c) => c.parent()?.isFixed() ?? false);
    if (hit) {
      const toi = (hit as unknown as { timeOfImpact?: number; toi?: number }).timeOfImpact ?? (hit as unknown as { toi: number }).toi;
      reach = Math.max(1.2, toi - 0.3);
    }
    desired.copy(focus).addScaledVector(dir, reach);
    if (comfort.reducedMotion) camera.position.copy(desired);
    else camera.position.lerp(desired, 1 - Math.exp(-dt * 6));
    // Look a little above the player's head so the child sees where they're going.
    camera.lookAt(focus.x, focus.y + 0.9, focus.z);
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
export function TapFloor({ onTap }: { onTap: (x: number, z: number) => void }) {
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
      <circleGeometry args={[28, 48]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

useGLTF.preload(assetUrl("courtyard"), false, true);
