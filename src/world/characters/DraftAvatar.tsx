"use client";

import { forwardRef } from "react";
import type { Group } from "three";
import type { AvatarChoice } from "@/lib/avatars";

/**
 * DRAFT 3D AVATAR. A friendly stand-in built from simple shapes and the
 * child's saved avatar colors, so the world can be tested before the modular
 * avatar system (Phase Three) exists. Not final art.
 */
export const DraftAvatar = forwardRef<Group, { avatar: AvatarChoice }>(function DraftAvatar({ avatar }, ref) {
  const skin = avatar.skin;
  const hair = avatar.hairColor;
  const outfit = avatar.outfit;
  return (
    <group ref={ref}>
      {/* body */}
      <mesh position={[0, 0.62, 0]} castShadow>
        <capsuleGeometry args={[0.3, 0.42, 6, 16]} />
        <meshStandardMaterial color={outfit} roughness={0.7} />
      </mesh>
      {/* legs */}
      {[-0.13, 0.13].map((x) => (
        <mesh key={x} position={[x, 0.2, 0]} castShadow>
          <capsuleGeometry args={[0.09, 0.22, 4, 10]} />
          <meshStandardMaterial color="#0B3A7E" roughness={0.8} />
        </mesh>
      ))}
      {/* arms */}
      {[-0.36, 0.36].map((x) => (
        <mesh key={x} position={[x, 0.68, 0]} rotation={[0, 0, x > 0 ? -0.25 : 0.25]} castShadow>
          <capsuleGeometry args={[0.08, 0.3, 4, 10]} />
          <meshStandardMaterial color={skin} roughness={0.7} />
        </mesh>
      ))}
      {/* head */}
      <mesh position={[0, 1.28, 0]} castShadow>
        <sphereGeometry args={[0.34, 24, 18]} />
        <meshStandardMaterial color={skin} roughness={0.65} />
      </mesh>
      <Hair style={avatar.hair} color={hair} />
      {/* eyes and smile face the way the avatar walks (-z) */}
      {[-0.11, 0.11].map((x) => (
        <mesh key={x} position={[x, 1.3, -0.31]}>
          <sphereGeometry args={[0.045, 12, 8]} />
          <meshStandardMaterial color="#1A1A2E" roughness={0.3} />
        </mesh>
      ))}
      <mesh position={[0, 1.18, -0.315]} rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[0.07, 0.018, 6, 16, Math.PI]} />
        <meshStandardMaterial color="#7A2E2E" />
      </mesh>
      <Accessory kind={avatar.accessory} outfit={outfit} />
    </group>
  );
});

const HEAD_Y = 1.28;

function Mat({ color }: { color: string }) {
  return <meshStandardMaterial color={color} roughness={0.8} />;
}

/** A hair cap over the top and back of the head; `down` lowers its edge (0.5 = ears, 0.75 = chin). */
function Cap({ color, down = 0.53, scale = 1.06 }: { color: string; down?: number; scale?: number }) {
  return (
    <mesh position={[0, HEAD_Y + 0.06, 0.03]} scale={[scale, scale * 0.86, scale]} castShadow>
      <sphereGeometry args={[0.34, 24, 12, 0, Math.PI * 2, 0, Math.PI * down]} />
      <Mat color={color} />
    </mesh>
  );
}

function Ball({ at, r, color }: { at: [number, number, number]; r: number; color: string }) {
  return (
    <mesh position={at} castShadow>
      <sphereGeometry args={[r, 16, 12]} />
      <Mat color={color} />
    </mesh>
  );
}

function Strand({ at, length, r = 0.05, color, tilt = 0 }: { at: [number, number, number]; length: number; r?: number; color: string; tilt?: number }) {
  return (
    <mesh position={at} rotation={[tilt, 0, 0]} castShadow>
      <capsuleGeometry args={[r, length, 4, 8]} />
      <Mat color={color} />
    </mesh>
  );
}

/** Every hair style, drawn from simple shapes. Draft art. */
function Hair({ style, color }: { style: string; color: string }) {
  const y = HEAD_Y;
  switch (style) {
    case "none":
      return null;
    case "buzz":
      return <Cap color={color} down={0.5} scale={1.01} />;
    case "short":
    case "fade":
    case "waves":
    case "cornrows":
      return <Cap color={color} down={style === "fade" ? 0.45 : 0.5} scale={1.04} />;
    case "spiky":
      return (
        <>
          <Cap color={color} down={0.5} />
          {[-0.16, 0, 0.16].map((x) => (
            <mesh key={x} position={[x, y + 0.36, 0.02]} rotation={[0, 0, -x * 2]} castShadow>
              <coneGeometry args={[0.08, 0.22, 8]} />
              <Mat color={color} />
            </mesh>
          ))}
        </>
      );
    case "curly":
      return (
        <>
          <Cap color={color} down={0.55} scale={1.1} />
          {[[-0.22, 0.2], [0, 0.32], [0.22, 0.2], [-0.12, 0.3], [0.12, 0.3]].map(([x, dy]) => (
            <Ball key={`${x}${dy}`} at={[x, y + dy, 0.05]} r={0.11} color={color} />
          ))}
        </>
      );
    case "afro":
      // Big and round, set back so the face stays clear.
      return <Ball at={[0, y + 0.18, 0.17]} r={0.45} color={color} />;
    case "puffs":
      return (
        <>
          <Cap color={color} down={0.5} />
          <Ball at={[-0.3, y + 0.28, 0.04]} r={0.17} color={color} />
          <Ball at={[0.3, y + 0.28, 0.04]} r={0.17} color={color} />
        </>
      );
    case "pigtails":
      return (
        <>
          <Cap color={color} down={0.55} />
          <Strand at={[-0.36, y - 0.12, 0.06]} length={0.22} r={0.07} color={color} />
          <Strand at={[0.36, y - 0.12, 0.06]} length={0.22} r={0.07} color={color} />
        </>
      );
    case "bun":
      return (
        <>
          <Cap color={color} down={0.55} />
          <Ball at={[0, y + 0.38, 0.06]} r={0.13} color={color} />
        </>
      );
    case "ponytail":
      return (
        <>
          <Cap color={color} down={0.55} />
          <Strand at={[0, y - 0.05, 0.36]} length={0.3} r={0.075} color={color} tilt={0.35} />
        </>
      );
    case "bob":
      return <Cap color={color} down={0.72} scale={1.12} />;
    case "long":
      return (
        <>
          <Cap color={color} down={0.6} scale={1.1} />
          <mesh position={[0, y - 0.25, 0.14]} castShadow>
            <boxGeometry args={[0.66, 0.5, 0.3]} />
            <Mat color={color} />
          </mesh>
        </>
      );
    case "locs":
    case "braids":
      return (
        <>
          <Cap color={color} down={0.58} />
          {[-0.3, -0.18, 0, 0.18, 0.3].map((x) => (
            <Strand key={x} at={[x, y - 0.2, Math.abs(x) > 0.25 ? 0.08 : 0.26]} length={style === "locs" ? 0.3 : 0.36} r={0.045} color={color} />
          ))}
        </>
      );
    default:
      return <Cap color={color} />;
  }
}

/** Glasses, caps, headphones, bows and headbands. Draft art. */
function Accessory({ kind, outfit }: { kind: string; outfit: string }) {
  const y = HEAD_Y;
  switch (kind) {
    case "glasses":
      return (
        <>
          {[-0.11, 0.11].map((x) => (
            <mesh key={x} position={[x, y + 0.02, -0.33]}>
              <torusGeometry args={[0.075, 0.014, 6, 20]} />
              <meshStandardMaterial color="#1A1A2E" />
            </mesh>
          ))}
          <mesh position={[0, y + 0.03, -0.335]} rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.01, 0.06, 2, 6]} />
            <meshStandardMaterial color="#1A1A2E" />
          </mesh>
        </>
      );
    case "cap":
      return (
        <>
          <mesh position={[0, y + 0.1, 0.01]} scale={[1.1, 0.8, 1.1]} castShadow>
            <sphereGeometry args={[0.34, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <Mat color={outfit} />
          </mesh>
          <mesh position={[0, y + 0.12, -0.36]} castShadow>
            <boxGeometry args={[0.42, 0.03, 0.22]} />
            <Mat color={outfit} />
          </mesh>
        </>
      );
    case "headphones":
      return (
        <>
          <mesh position={[0, y + 0.05, 0]} castShadow>
            <torusGeometry args={[0.37, 0.03, 8, 24, Math.PI]} />
            <meshStandardMaterial color="#1F2A4D" />
          </mesh>
          {[-0.37, 0.37].map((x) => (
            <mesh key={x} position={[x, y + 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.09, 0.09, 0.07, 16]} />
              <meshStandardMaterial color="#E8735A" />
            </mesh>
          ))}
        </>
      );
    case "bow":
      return (
        <group position={[0.2, y + 0.3, -0.05]} rotation={[0, 0, -0.4]}>
          {[-0.08, 0.08].map((x) => (
            <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, x > 0 ? -Math.PI / 2 : Math.PI / 2]}>
              <coneGeometry args={[0.07, 0.14, 12]} />
              <meshStandardMaterial color="#F7A8C8" />
            </mesh>
          ))}
          <Ball at={[0, 0, 0]} r={0.04} color="#E06A9A" />
        </group>
      );
    case "headband":
      return (
        <mesh position={[0, y + 0.12, 0.02]} rotation={[Math.PI / 2 - 0.35, 0, 0]}>
          <torusGeometry args={[0.33, 0.028, 8, 32]} />
          <meshStandardMaterial color="#F7A8C8" />
        </mesh>
      );
    default:
      return null;
  }
}
