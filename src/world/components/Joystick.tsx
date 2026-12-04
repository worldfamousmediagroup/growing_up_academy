"use client";

import { useRef, useState } from "react";

/** A large on-screen joystick for touch screens. Drag the knob; let go to stop. */
export function Joystick({ onMove, large }: { onMove: (x: number, y: number) => void; large: boolean }) {
  const size = large ? 168 : 136;
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const active = useRef<number | null>(null);

  function update(clientX: number, clientY: number) {
    const r = base.current?.getBoundingClientRect();
    if (!r) return;
    const max = size / 2 - 24;
    let x = clientX - (r.left + r.width / 2);
    let y = clientY - (r.top + r.height / 2);
    const len = Math.hypot(x, y);
    if (len > max) {
      x = (x / len) * max;
      y = (y / len) * max;
    }
    setKnob({ x, y });
    onMove(x / max, -y / max);
  }
  function stop() {
    active.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  }

  return (
    <div
      ref={base}
      role="presentation"
      data-testid="joystick"
      className="pointer-events-auto relative touch-none rounded-full border-4 border-white/90 bg-white/35 shadow-card backdrop-blur"
      style={{ width: size, height: size }}
      onPointerDown={(e) => {
        e.stopPropagation();
        active.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        update(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (active.current === e.pointerId) update(e.clientX, e.clientY);
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
    >
      <div
        className="absolute left-1/2 top-1/2 rounded-full border-4 border-white bg-royal shadow-lg"
        style={{ width: 56, height: 56, transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
      />
    </div>
  );
}
