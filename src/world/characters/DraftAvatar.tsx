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
      {/* hair cap */}
      {avatar.hair !== "none" && avatar.hair !== "buzz" && (
        <mesh position={[0, 1.36, 0.03]} scale={[1.06, 0.82, 1.06]} castShadow>
          <sphereGeometry args={[0.34, 24, 12, 0, Math.PI * 2, 0, Math.PI / 1.9]} />
          <meshStandardMaterial color={hair} roughness={0.8} />
        </mesh>
      )}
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
      {avatar.accessory === "glasses" && (
        <mesh position={[0, 1.3, -0.33]}>
          <torusGeometry args={[0.2, 0.015, 6, 24]} />
          <meshStandardMaterial color="#1A1A2E" />
        </mesh>
      )}
    </group>
  );
});
