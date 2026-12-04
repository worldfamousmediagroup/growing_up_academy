"use client";

import { PerformanceMonitor, useProgress } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Physics } from "@react-three/rapier";
import Link from "next/link";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Vector3 } from "three";
import type { AvatarChoice } from "@/lib/avatars";
import { CAMERA_DISTANCES, loadComfort, saveComfort, type WorldComfort } from "../accessibility/comfort";
import { chooseQuality, lowerQuality, QUALITY_LEVELS, QUALITY_SETTINGS, readDeviceHints, type Quality } from "../engine/graphics";
import { createInput, isMoveKey, type WorldInput } from "../controllers/input";
import { COURTYARD, spots, type Spot } from "../scenes";
import { COURTYARD_LINES, MAP_PLACES } from "../scenes/courtyard-lines";
import { Joystick } from "./Joystick";
import { ArchLogo, CameraRig, CourtyardModel, GuidedPath, Lights, Player, SceneColliders, SpotMarkers, TapFloor } from "./Scene";

type Props = {
  nickname: string;
  avatar: AvatarChoice;
  /** Comfort settings from the child's learning profile. */
  baseComfort: WorldComfort;
  /** Classic Learning Mode (the student dashboard). */
  homeHref: string;
};

type Panel = { kind: "talk"; spot: Spot; line: number } | { kind: "map" } | { kind: "adventure" } | { kind: "avatar" } | { kind: "settings" } | null;

const SPOT_LIST = spots(COURTYARD);
const GUIDE_ORDER = ["fountain", "sign_east", "academy_door"];

function Loading() {
  const { progress, active } = useProgress();
  const [done, setDone] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hide for good once everything has loaded
    if (!active && progress === 100) setDone(true);
  }, [active, progress]);
  if (done) return null;
  return (
    <div className="absolute inset-0 z-10 grid place-items-center bg-gradient-to-b from-sky/40 to-white">
      <div className="rounded-[2rem] border-4 border-white bg-white/90 px-8 py-6 text-center shadow-card">
        <p className="kid-font text-3xl font-semibold text-navy">Opening Academy World…</p>
        <div className="mx-auto mt-4 h-4 w-64 overflow-hidden rounded-full bg-sky/20" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} aria-label="Loading">
          <div className="h-full rounded-full bg-sun transition-[width]" style={{ width: `${progress}%` }} />
        </div>
      </div>
    </div>
  );
}

export default function WorldExperience({ nickname, avatar, baseComfort, homeHref }: Props) {
  const input = useRef<WorldInput>(createInput());
  const position = useRef(new Vector3(...(COURTYARD.markers.SPAWN?.position ?? [0, 0, 0])));
  const [comfort, setComfort] = useState(baseComfort);
  const [quality, setQuality] = useState<Quality | null | undefined>(undefined);
  const [touch, setTouch] = useState(false);
  const [nearest, setNearest] = useState<Spot | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [visited, setVisited] = useState<string[]>([]);
  const [tooSlow, setTooSlow] = useState(false);
  const drag = useRef<{ id: number; x: number } | null>(null);

  // Device check and this device's saved comfort choices, once, in the browser.
  useEffect(() => {
    const hints = readDeviceHints();
    const saved = loadComfort(baseComfort);
    /* eslint-disable react-hooks/set-state-in-effect -- browser-only facts, read once after hydration */
    setComfort(saved);
    setTouch(hints.touch);
    setQuality(saved.quality ?? chooseQuality(hints));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [baseComfort]);

  const change = useCallback((patch: Partial<WorldComfort>) => {
    setComfort((c) => {
      const next = { ...c, ...patch };
      saveComfort(next);
      return next;
    });
    if (patch.quality) setQuality(patch.quality);
  }, []);

  const moveStick = useCallback((x: number, y: number) => {
    input.current.move = { x, y };
  }, []);
  const walkTo = useCallback((x: number, z: number) => {
    input.current.target = [x, z];
  }, []);

  const openSpot = useCallback((spot: Spot) => {
    setVisited((v) => (v.includes(spot.id) ? v : [...v, spot.id]));
    setPanel({ kind: "talk", spot, line: 0 });
  }, []);

  // Keyboard: arrows/WASD move, E or Enter uses the nearest place, Escape closes a panel.
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || ["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName));
      if (typing) return;
      if (e.key === "Escape") setPanel(null);
      if (panel) return;
      if (isMoveKey(e.code)) {
        input.current.keys.add(e.code);
        if (e.target === document.body) e.preventDefault();
      }
      if ((e.code === "KeyE" || (e.code === "Enter" && e.target === document.body)) && nearest) openSpot(nearest);
      if (e.code === "KeyQ") input.current.cameraYaw += 0.3;
      if (e.code === "KeyR") input.current.cameraYaw -= 0.3;
    };
    const up = (e: KeyboardEvent) => input.current.keys.delete(e.code);
    const clear = () => input.current.keys.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, [input, nearest, panel, openSpot]);

  const nextSpot = comfort.guidedPath ? SPOT_LIST.find((s) => s.id === GUIDE_ORDER.find((id) => !visited.includes(id))) ?? null : null;
  const big = comfort.largeTargets;
  const btn = `kid-btn pointer-events-auto flex items-center gap-2 rounded-full font-semibold ${big ? "min-h-16 px-6 text-xl" : "min-h-12 px-4 text-base"}`;

  if (quality === undefined) return <div className="fixed inset-0 z-50 bg-sky/30" aria-busy="true" />;

  if (quality === null) {
    return (
      <div className="fixed inset-0 z-50 grid place-items-center bg-gradient-to-b from-sky/40 to-white p-6">
        <div className="max-w-lg rounded-[2rem] border-4 border-white bg-white p-8 text-center shadow-card">
          <h1 className="kid-font text-3xl font-semibold text-navy">Academy World can&apos;t open on this device</h1>
          <p className="mt-3 text-lg text-ink">That&apos;s okay! Every lesson, game and challenge is waiting for you in Classic Learning.</p>
          <Link href={homeHref} className="kid-btn kid-btn-sky mt-6 inline-flex min-h-14 items-center rounded-full px-6 text-lg">Go to Classic Learning</Link>
        </div>
      </div>
    );
  }

  const settings = QUALITY_SETTINGS[quality];
  const talk = panel?.kind === "talk" ? COURTYARD_LINES[panel.spot.id] : null;

  return (
    <div className="fixed inset-0 z-50 select-none bg-[#8FCBFF]" data-testid="academy-world" data-quality={quality}>
      <h1 className="sr-only">Academy World, {nickname}&apos;s visit to the Welcome Plaza</h1>
      <div
        className="absolute inset-0"
        onPointerDown={(e) => {
          if (!comfort.fixedCamera) drag.current = { id: e.pointerId, x: e.clientX };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (d && d.id === e.pointerId) {
            input.current.cameraYaw -= (e.clientX - d.x) * 0.006;
            d.x = e.clientX;
          }
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        aria-hidden="true"
      >
        <Canvas
          shadows={settings.shadows ? "percentage" : false}
          dpr={settings.dpr}
          gl={{ antialias: settings.antialias, powerPreference: "high-performance" }}
          camera={{ fov: 50, near: 0.3, far: 200, position: [0, 6, 28] }}
          key={quality}
        >
          <color attach="background" args={[comfort.calmVisuals ? "#B9DEFA" : "#8FCBFF"]} />
          <fog attach="fog" args={[comfort.calmVisuals ? "#B9DEFA" : "#8FCBFF", 40, settings.fogFar]} />
          <PerformanceMonitor
            onDecline={() => {
              const lower = lowerQuality(quality);
              if (lower && !comfort.quality) setQuality(lower);
              else if (!lower) setTooSlow(true);
            }}
          />
          <Lights shadows={settings.shadows} shadowMapSize={settings.shadowMapSize} />
          <Suspense fallback={null}>
            <Physics gravity={[0, 0, 0]}>
              <CourtyardModel />
              <ArchLogo />
              <SceneColliders />
              <Player avatar={avatar} input={input} comfort={comfort} paused={!!panel} position={position} onNearest={setNearest} />
              <CameraRig comfort={comfort} input={input} target={position} />
            </Physics>
            <SpotMarkers comfort={comfort} next={nextSpot?.id ?? null} />
            {comfort.guidedPath && <GuidedPath from={position} to={nextSpot} />}
            <TapFloor onTap={walkTo} />
          </Suspense>
        </Canvas>
      </div>
      <Suspense>
        <Loading />
      </Suspense>

      {/* Top bar and right column: always there, always in the same place. */}
      <nav aria-label="Academy World" className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
        <div className="flex flex-wrap gap-2">
          <Link href={homeHref} className={`${btn} kid-btn-sky`}><span aria-hidden="true">🏠</span>Home</Link>
          <button type="button" className={`${btn} kid-btn-sun`} onClick={() => setPanel({ kind: "map" })}><span aria-hidden="true">🗺️</span>My Map</button>
          <button type="button" className={`${btn} kid-btn-teal`} onClick={() => setPanel({ kind: "adventure" })}><span aria-hidden="true">⭐</span>Today&apos;s Adventure</button>
        </div>
        <div className="flex flex-col items-end gap-2">
          <Link href={homeHref} className={`${btn} kid-btn-coral`}>Exit World</Link>
          <button type="button" aria-label="Settings" className={`${btn} kid-btn-sky`} onClick={() => setPanel({ kind: "settings" })}><span aria-hidden="true">⚙️</span><span className="hidden sm:inline">Settings</span></button>
          <Link href="/student/calm?from=/student/world" aria-label="Calm Corner" className={`${btn} kid-btn-teal`}><span aria-hidden="true">🌿</span><span className="hidden sm:inline">Calm Corner</span></Link>
          <button type="button" aria-label="My Avatar" className={`${btn} kid-btn-coral`} onClick={() => setPanel({ kind: "avatar" })}><span aria-hidden="true">🙂</span><span className="hidden sm:inline">My Avatar</span></button>
          <Link href="/student/trophies" aria-label="My Achievements" className={`${btn} kid-btn-sun`}><span aria-hidden="true">🏆</span><span className="hidden sm:inline">My Achievements</span></Link>
        </div>
      </nav>

      <p className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-white/85 px-3 py-1 text-sm font-bold text-navy shadow">Draft 3D art</p>
      {tooSlow && (
        <p role="status" className="absolute left-1/2 top-24 -translate-x-1/2 rounded-2xl bg-white px-5 py-3 text-lg text-navy shadow-card">
          The world is running slowly here. <Link className="font-bold underline" href={homeHref}>Classic Learning</Link> has everything too.
        </p>
      )}

      {/* Bottom: joystick on touch screens, and the big "use" button when close to something. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 pb-10">
        <div>{(touch || comfort.showJoystick) && !panel && <Joystick onMove={moveStick} large={big} />}</div>
        {nearest && !panel && (
          <button type="button" className={`${btn} kid-btn-sun ${big ? "min-h-20 text-2xl" : "min-h-16 text-xl"}`} onClick={() => openSpot(nearest)}>
            <span aria-hidden="true">✨</span>
            {nearest.kind === "door" ? "Look inside" : nearest.kind === "map" ? "Read the sign" : "Look"}
          </button>
        )}
        <div />
      </div>

      {/* Every place can be reached without steering: one tap walks there. */}
      {!panel && (
        <div className="pointer-events-none absolute left-3 top-1/2 hidden -translate-y-1/2 flex-col gap-2 md:flex" aria-label="Places to visit" role="group">
          {SPOT_LIST.filter((s, i, all) => all.findIndex((x) => COURTYARD_LINES[x.id]?.title === COURTYARD_LINES[s.id]?.title) === i).map((s) => (
            <button
              key={s.id}
              type="button"
              className="pointer-events-auto min-h-12 rounded-full border-2 border-white bg-white/85 px-4 text-left text-base font-bold text-navy shadow hover:bg-white"
              onClick={() => walkTo(s.position[0], s.position[2])}
            >
              Go to {COURTYARD_LINES[s.id]?.title ?? s.label}
            </button>
          ))}
        </div>
      )}

      {panel && (
        <div className="absolute inset-0 z-20 grid place-items-end justify-center bg-navy/20 p-4 sm:place-items-center" onClick={() => setPanel(null)}>
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="world-panel-title"
            className="w-full max-w-xl rounded-[2rem] border-4 border-white bg-white p-6 shadow-card"
            onClick={(e) => e.stopPropagation()}
          >
            {panel.kind === "talk" && talk && (
              <>
                <h2 id="world-panel-title" className="kid-font text-2xl font-semibold text-navy">{talk.title}</h2>
                <p className="mt-3 text-xl leading-relaxed text-ink" aria-live="polite">{talk.lines[panel.line]}</p>
                <div className="mt-5 flex flex-wrap gap-3">
                  {panel.line > 0 && <button type="button" autoFocus className={`${btn} kid-btn-sky`} onClick={() => setPanel({ ...panel, line: panel.line - 1 })}>Back</button>}
                  {panel.line < talk.lines.length - 1 ? (
                    <button type="button" autoFocus className={`${btn} kid-btn-sun`} onClick={() => setPanel({ ...panel, line: panel.line + 1 })}>Next</button>
                  ) : panel.spot.kind === "map" ? (
                    <button type="button" autoFocus className={`${btn} kid-btn-sun`} onClick={() => setPanel({ kind: "map" })}>Open My Map</button>
                  ) : (
                    <button type="button" autoFocus className={`${btn} kid-btn-sun`} onClick={() => setPanel(null)}>Done</button>
                  )}
                </div>
              </>
            )}
            {panel.kind === "map" && (
              <>
                <h2 id="world-panel-title" className="kid-font text-2xl font-semibold text-navy">My Map</h2>
                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                  {MAP_PLACES.map((p) => (
                    <li key={p.id} className={`rounded-2xl border-2 p-3 ${p.open ? "border-sun bg-sun/20" : "border-sky/30 bg-sky/10"}`}>
                      <p className="font-bold text-navy">{p.name}</p>
                      <p className="text-sm text-ink-soft">{p.open ? p.note : `Coming soon: ${p.note}`}</p>
                    </li>
                  ))}
                </ul>
                <button type="button" autoFocus className={`${btn} kid-btn-sky mt-5`} onClick={() => setPanel(null)}>Close</button>
              </>
            )}
            {panel.kind === "adventure" && (
              <>
                <h2 id="world-panel-title" className="kid-font text-2xl font-semibold text-navy">Today&apos;s Adventure</h2>
                <p className="mt-3 text-xl text-ink">Explore the Welcome Plaza! Visit the Kindness Fountain, read a signpost and peek at the Main Academy.</p>
                <p className="mt-2 text-lg text-ink-soft">Your first big adventure, A Seat at the Table, opens here soon.</p>
                <button type="button" autoFocus className={`${btn} kid-btn-sun mt-5`} onClick={() => setPanel(null)}>Let&apos;s go</button>
              </>
            )}
            {panel.kind === "avatar" && (
              <>
                <h2 id="world-panel-title" className="kid-font text-2xl font-semibold text-navy">My Avatar</h2>
                <p className="mt-3 text-xl text-ink">You&apos;re wearing your academy look. The Avatar Studio, where you can try new clothes in 3D, is coming soon. Ask your grown-up if you want to change your look today.</p>
                <button type="button" autoFocus className={`${btn} kid-btn-sky mt-5`} onClick={() => setPanel(null)}>Close</button>
              </>
            )}
            {panel.kind === "settings" && (
              <>
                <h2 id="world-panel-title" className="kid-font text-2xl font-semibold text-navy">World settings</h2>
                <div className="mt-4 space-y-4 text-lg text-navy">
                  <fieldset>
                    <legend className="font-bold">Picture quality</legend>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {QUALITY_LEVELS.map((q) => (
                        <button key={q} type="button" aria-pressed={quality === q} className={`min-h-12 rounded-full border-2 px-4 font-bold capitalize ${quality === q ? "border-royal bg-royal text-white" : "border-sky/40 bg-white"}`} onClick={() => change({ quality: q })}>{q}</button>
                      ))}
                    </div>
                  </fieldset>
                  <fieldset>
                    <legend className="font-bold">Camera distance</legend>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {CAMERA_DISTANCES.map((d) => (
                        <button key={d} type="button" aria-pressed={comfort.cameraDistance === d} className={`min-h-12 rounded-full border-2 px-4 font-bold capitalize ${comfort.cameraDistance === d ? "border-royal bg-royal text-white" : "border-sky/40 bg-white"}`} onClick={() => change({ cameraDistance: d })}>{d}</button>
                      ))}
                    </div>
                  </fieldset>
                  {(
                    [
                      ["fixedCamera", "Keep the camera still"],
                      ["reducedMotion", "Less movement"],
                      ["calmVisuals", "Calm colors"],
                      ["largeTargets", "Bigger buttons"],
                      ["guidedPath", "Show me where to go"],
                      ["showJoystick", "Show the joystick"],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="flex min-h-12 items-center gap-3">
                      <input type="checkbox" className="size-6" checked={comfort[key]} onChange={(e) => change({ [key]: e.target.checked })} />
                      {label}
                    </label>
                  ))}
                </div>
                <button type="button" autoFocus className={`${btn} kid-btn-sun mt-5`} onClick={() => setPanel(null)}>Done</button>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
