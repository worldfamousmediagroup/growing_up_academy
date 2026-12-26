import { CanvasTexture, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, SRGBColorSpace, Vector3, type Bone, type Object3D, type SkinnedMesh } from "three";
import MOUTHS from "../mouths.json";
import type { MouthShape } from "../speech";

/**
 * The talking mouth for a Meshy character (Academy World).
 *
 * Meshy characters have their smile painted into the texture and no mouth
 * shapes to animate, so while a character speaks a small cartoon mouth opening
 * is drawn over the painted smile, on the head bone so it follows every nod.
 * The painted smile's corners stay visible around it, so it reads as the
 * character's own mouth opening. When they stop talking it disappears and the
 * painted smile is all you see. Where each mouth sits comes from
 * scripts/blender/mouth_anchors.py (src/world/mouths.json).
 */

export type MouthAnchor = { position: [number, number, number]; normal: [number, number, number]; width: number; lip: string };

const SHAPES: MouthShape[] = ["X", "B", "C", "D", "E"];
const CELL_W = 128;
const CELL_H = 80;

export function mouthAnchor(asset: string): MouthAnchor | null {
  const a = (MOUTHS as Record<string, unknown>)[asset];
  return a && typeof a === "object" && "position" in a ? (a as MouthAnchor) : null;
}

/** The five mouth pictures side by side: closed (empty), slightly open, open, wide, round. */
function drawAtlas(lip: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = CELL_W * SHAPES.length;
  c.height = CELL_H;
  const g = c.getContext("2d")!;
  // [width, height] of the opening as a share of the cell, per shape.
  const sizes: Record<MouthShape, [number, number]> = { X: [0, 0], B: [0.7, 0.24], C: [0.66, 0.5], D: [0.74, 0.78], E: [0.36, 0.56] };
  SHAPES.forEach((shape, i) => {
    const [w, h] = sizes[shape];
    if (!w) return;
    const cx = CELL_W * (i + 0.5);
    const cy = CELL_H * 0.45;
    const rx = (CELL_W * w) / 2;
    const ry = (CELL_H * h) / 2;
    // A smiling opening: a flatter top edge and a rounder bottom.
    const path = new Path2D();
    path.moveTo(cx - rx, cy);
    path.quadraticCurveTo(cx, cy - ry * 0.9, cx + rx, cy);
    path.quadraticCurveTo(cx, cy + ry * 1.9, cx - rx, cy);
    path.closePath();
    g.save();
    g.clip(path);
    g.fillStyle = "#4a1a1f";
    g.fillRect(cx - rx - 2, cy - ry * 2, rx * 2 + 4, ry * 4);
    // Top teeth and the tongue.
    g.fillStyle = "#fffaf2";
    g.fillRect(cx - rx, cy - ry, rx * 2, Math.max(4, ry * (shape === "B" ? 0.9 : 0.55)));
    if (shape !== "B") {
      g.fillStyle = "#d9686f";
      g.beginPath();
      g.ellipse(cx, cy + ry * 1.05, rx * 0.6, ry * 0.45, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
    g.lineWidth = 5;
    g.lineJoin = "round";
    g.strokeStyle = lip;
    g.stroke(path);
  });
  return c;
}

export type TalkingMouth = { set: (shape: MouthShape) => void };

/**
 * Puts a talking mouth on a character's head bone, placed with the bind pose
 * (so it works whatever pose the character is in). It is kept on the model, so
 * calling again returns the same mouth.
 */
export function attachMouth(root: Object3D, anchor: MouthAnchor): TalkingMouth | null {
  const existing = root.userData.talkingMouth as TalkingMouth | undefined;
  if (existing) return existing;
  let skinned: SkinnedMesh | undefined;
  root.traverse((o) => {
    if (!skinned && (o as SkinnedMesh).isSkinnedMesh) skinned = o as SkinnedMesh;
  });
  const bones = skinned?.skeleton.bones ?? [];
  const index = bones.findIndex((b: Bone) => /Head$/.test(b.name));
  if (!skinned || index < 0) return null;
  const head = bones[index];

  // Model space -> head-bone space in the bind pose, without moving the bones:
  // a glTF inverse bind matrix takes model space to its joint's space, and the
  // anchors are measured on the bind-pose body (scripts/blender/mouth_anchors.py).
  const toHead = skinned.skeleton.boneInverses[index].clone();
  const rot = new Quaternion();
  const scale = new Vector3();
  toHead.decompose(new Vector3(), rot, scale);
  // Face direction and "across the mouth" (the model's x), in model space.
  const n = new Vector3(...anchor.normal).normalize();
  const across = new Vector3(1, 0, 0).addScaledVector(n, -n.x).normalize();
  const up = new Vector3().crossVectors(n, across);
  const inModel = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(across, up, n));
  const at = new Vector3(...anchor.position).addScaledVector(n, 0.004).addScaledVector(up, 0.003);

  const atlas = new CanvasTexture(drawAtlas(anchor.lip));
  atlas.colorSpace = SRGBColorSpace;
  atlas.repeat.set(1 / SHAPES.length, 1);
  const width = anchor.width * 0.95;
  const mesh = new Mesh(
    new PlaneGeometry(width, width * (CELL_H / CELL_W)),
    new MeshStandardMaterial({ map: atlas, transparent: true, roughness: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }),
  );
  mesh.name = "GUA_talking_mouth";
  mesh.renderOrder = 2;
  mesh.visible = false;
  // Into head-bone space, so it follows the head.
  mesh.position.copy(at.applyMatrix4(toHead));
  mesh.quaternion.copy(rot.multiply(inModel));
  mesh.scale.copy(scale);
  head.add(mesh);

  let shown: MouthShape = "X";
  const mouth: TalkingMouth = {
    set(shape) {
      if (shape === shown) return;
      shown = shape;
      mesh.visible = shape !== "X";
      atlas.offset.x = SHAPES.indexOf(shape) / SHAPES.length;
    },
  };
  root.userData.talkingMouth = mouth;
  return mouth;
}
