"use client";

import { PerformanceMonitor, useProgress } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Physics } from "@react-three/rapier";
import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Vector3 } from "three";
import { saveMyAvatar } from "@/app/student/avatar-actions";
import { restartMission, saveMissionStep } from "@/app/student/world/actions";
import { AvatarControls } from "@/components/avatar-studio";
import type { AvatarChoice } from "@/lib/avatars";
import { CAMERA_DISTANCES, loadComfort, saveComfort, type WorldComfort } from "../accessibility/comfort";
import { chooseQuality, lowerQuality, QUALITY_LEVELS, QUALITY_SETTINGS, readDeviceHints, type Quality } from "../engine/graphics";
import { createInput, isMoveKey, type RoundObstacle, type WorldInput } from "../controllers/input";
import { getMission, MISSION_DOORS } from "../missions";
import { MissionPlayer, type SaveResult } from "../missions/MissionPlayer";
import { CHARACTER_NAMES, type MissionStep, type StepAnswer } from "../missions/schema";
import { CAMPUS_SPOTS, type CampusPlace } from "../campus";
import { approachPoint, CREW_COLLIDERS, CREW_LINES, CREW_SPOTS } from "../crew";
import { frontOf, onFloor, SCENES, signs, spots, type SceneData, type SceneId, type Spot } from "../scenes";
import { COURTYARD_LINES, GROCERY_LINES, MAP_PLACES, RESTAURANT_LINES } from "../scenes/courtyard-lines";
import { sayLine, stopSpeaking } from "../speech";
import TALK_LINES from "../talk-lines.json";
import { Joystick } from "./Joystick";
import { SpokenLine } from "./SpokenLine";
import { ArchLogo, BuildingSigns, CameraRig, Character, CrewMembers, GuidedPath, Lights, MsGrace, PlaceSetting, Player, SceneColliders, SceneModel, SpotMarkers, TapFloor, type CameraView } from "./Scene";

export type WorldMission = { slug: string; nextStep: number; timesCompleted: number; locked?: boolean };

type Props = {
  nickname: string;
  avatar: AvatarChoice;
  /** Comfort settings from the child's learning profile. */
  baseComfort: WorldComfort;
  /** Classic Learning Mode (the student dashboard). */
  homeHref: string;
  /** Every adventure and where this child is in it. The first one is the free starter adventure. */
  missions: WorldMission[];
  /** Picture cards for a mission (no 3D) are at this address followed by the mission slug. */
  cardsBase: string;
  /** Test fixture: play everything, save nothing. */
  demo?: boolean;
  startScene?: SceneId;
  /** The campus buildings around the plaza and whether this child can go in. */
  campus?: CampusPlace[];
};

type Panel =
  | { kind: "talk"; spot: Spot; line: number }
  | { kind: "map" }
  | { kind: "adventure" }
  | { kind: "avatar" }
  | { kind: "settings" }
  | { kind: "mission" }
  | { kind: "place"; spot: Spot }
  | null;

const LINES: Record<SceneId, Record<string, { title: string; lines: string[] }>> = { courtyard: { ...COURTYARD_LINES, ...CREW_LINES }, restaurant: RESTAURANT_LINES, grocery: GROCERY_LINES };
// The Charm Crew kids stand in the plaza, so they are places to visit there too.
const SPOTS: Record<SceneId, Spot[]> = { courtyard: [...spots(SCENES.courtyard.data), ...CREW_SPOTS], restaurant: spots(SCENES.restaurant.data), grocery: spots(SCENES.grocery.data) };
/** Round colliders (fountain, tables) that tap-to-move walks around. */
const OBSTACLES: Record<SceneId, RoundObstacle[]> = {
  courtyard: roundObstacles({ ...SCENES.courtyard.data, colliders: [...SCENES.courtyard.data.colliders, ...CREW_COLLIDERS] }),
  restaurant: roundObstacles(SCENES.restaurant.data),
  grocery: roundObstacles(SCENES.grocery.data),
};
function roundObstacles(data: SceneData): RoundObstacle[] {
  return data.colliders.filter((c) => c.shape === "cylinder").map((c) => [c.center[0], c.center[2], Math.max(c.size[0], c.size[2]) / 2]);
}
const SIGNS = signs(SCENES.courtyard.data);
const MAP_SCENE: Record<string, SceneId> = { plaza: "courtyard", restaurant: "restaurant" };
/** A calm, fixed view while a mission is open: the practice table and Ms. Grace, or Cameron and the shelves. */
const MISSION_VIEWS: Partial<Record<SceneId, CameraView>> = {
  restaurant: { position: [-0.6, 3.4, 2.3], target: [0.5, -1.4, -2.4] },
  grocery: { position: [-1.4, 3.2, 4.6], target: [1.6, -0.9, -2.2] },
};

function spawnOf(scene: SceneId): [number, number, number] {
  return (SCENES[scene].data.markers.SPAWN?.position ?? [0, 0, 0]) as [number, number, number];
}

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

export default function WorldExperience({ nickname, avatar, baseComfort, homeHref, missions, cardsBase, demo = false, startScene = "courtyard", campus = [] }: Props) {
  const input = useRef<WorldInput>(createInput());
  const [scene, setScene] = useState<SceneId>(startScene);
  const position = useRef(new Vector3(...spawnOf(startScene)));
  const [comfort, setComfort] = useState(baseComfort);
  const [quality, setQuality] = useState<Quality | null | undefined>(undefined);
  const [touch, setTouch] = useState(false);
  const [nearest, setNearest] = useState<Spot | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [visited, setVisited] = useState<string[]>([]);
  const [tooSlow, setTooSlow] = useState(false);
  const [placements, setPlacements] = useState<Record<string, string>>({});
  const [gesture, setGesture] = useState<{ name: "wave" | "nod"; n: number } | null>(null);
  // Where the child is in each adventure: the saved step and how many times it was finished.
  const [progress, setProgress] = useState<Record<string, { next: number; done: number }>>(() =>
    Object.fromEntries(missions.map((m) => [m.slug, { next: m.nextStep, done: m.timesCompleted }])),
  );
  // The adventure that happens in this scene (the starter adventure in the plaza).
  const activeSlug = missions.find((m) => getMission(m.slug)?.scene === scene)?.slug ?? missions[0]?.slug ?? "";
  const mission = getMission(activeSlug);
  const nextStep = progress[activeSlug]?.next ?? 0;
  const finishedCount = progress[activeSlug]?.done ?? 0;
  const classicHref = `${cardsBase}${missions[0]?.slug ?? ""}`;
  // Avatar Studio: the look being tried on, and the one last saved.
  const [look, setLook] = useState(avatar);
  const [savedLook, setSavedLook] = useState(avatar);
  const [lookStatus, setLookStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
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
  const walkTo = useCallback((x: number, z: number, faceAt: [number, number] | null = null) => {
    input.current.target = [x, z];
    input.current.faceAt = faceAt;
  }, []);

  const places = useMemo(() => Object.fromEntries(campus.map((p) => [p.slug, p])), [campus]);
  const signNames = useMemo(() => Object.fromEntries(CAMPUS_SPOTS.map((s) => [s.place!, places[s.place!]?.name ?? s.label])), [places]);

  const go = useCallback((to: SceneId) => {
    input.current.target = null;
    input.current.faceAt = null;
    input.current.cameraYaw = 0;
    position.current.set(...spawnOf(to));
    setNearest(null);
    setPanel(null);
    setScene(to);
  }, []);

  const saveLook = useCallback(async () => {
    setLookStatus("saving");
    const ok = demo ? true : await saveMyAvatar(look).catch(() => false);
    setLookStatus(ok ? "saved" : "error");
    if (ok) setSavedLook(look);
  }, [demo, look]);

  /** "Go there" for a campus building: straight to its door, facing it. */
  const travel = useCallback(
    (spot: Spot) => {
      if (scene !== "courtyard") go("courtyard");
      const front = frontOf(spot);
      input.current.teleport = front;
      if (!comfort.fixedCamera) input.current.cameraYaw = front.facing;
      setPanel(null);
    },
    [scene, go, comfort.fixedCamera],
  );

  const openSpot = useCallback((spot: Spot) => {
    setVisited((v) => (v.includes(spot.id) ? v : [...v, spot.id]));
    if (spot.kind === "talk") setPanel({ kind: "mission" });
    else if (spot.kind === "place") setPanel({ kind: "place", spot });
    else setPanel({ kind: "talk", spot, line: 0 });
  }, []);

  // Mission saves: the real database for a child, nothing at all in the test fixture.
  const save = useCallback(
    async (step: string, answer: StepAnswer): Promise<SaveResult> => {
      const res: SaveResult = demo ? { ok: true, correct: true, finished: step === mission?.steps.at(-1)?.id, first_time: finishedCount === 0 } : await saveMissionStep(activeSlug, step, answer);
      if (res.ok && res.correct) {
        const i = mission?.steps.findIndex((s) => s.id === step) ?? -1;
        setProgress((all) => {
          const was = all[activeSlug] ?? { next: 0, done: 0 };
          return { ...all, [activeSlug]: { next: res.finished ? 0 : i + 1, done: was.done + (res.finished ? 1 : 0) } };
        });
      }
      return res;
    },
    [demo, activeSlug, mission, finishedCount],
  );
  const restart = useCallback(async () => {
    setProgress((all) => ({ ...all, [activeSlug]: { next: 0, done: all[activeSlug]?.done ?? 0 } }));
    setPlacements({});
    if (!demo) await restartMission(activeSlug);
  }, [demo, activeSlug]);
  const onStep = useCallback((step: MissionStep | null) => {
    if (step?.animation) setGesture((g) => ({ name: step.animation!, n: (g?.n ?? 0) + 1 }));
    // A table set in an earlier visit shows again when the child comes back to it.
    if (step && step.type !== "place" && mission) {
      const place = mission.steps.find((s) => s.type === "place");
      const idx = mission.steps.indexOf(step);
      if (place && place.type === "place" && idx > mission.steps.indexOf(place)) {
        setPlacements(Object.fromEntries(place.items.map((i) => [i.id, i.slot])));
      }
    }
  }, [mission]);
  const closeMission = useCallback(() => setPanel(null), []);
  /** Through a door. Leaving an adventure building comes back out in front of it on the plaza. */
  const leave = useCallback(
    (to: SceneId) => {
      const door = Object.entries(MISSION_DOORS).find(([slug]) => getMission(slug)?.scene === scene)?.[1]?.place;
      const outside = door && to === "courtyard" ? CAMPUS_SPOTS.find((s) => s.place === door) : undefined;
      if (outside) travel(outside);
      else go(to);
    },
    [scene, travel, go],
  );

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

  const sceneSpots = SPOTS[scene];
  const lines = LINES[scene];
  // Guided path: in the plaza, the Main Academy door is the way to today's
  // adventure; inside, Ms. Grace.
  const guideOrder = scene === "courtyard" ? (finishedCount > 0 ? ["fountain", "sign_east", "academy_door"] : ["academy_door"]) : scene === "grocery" ? ["cameron", "checkout", "exit"] : ["ms_grace", "kitchen", "exit"];
  const nextSpot = comfort.guidedPath ? sceneSpots.find((s) => s.id === guideOrder.find((id) => !visited.includes(id))) ?? null : null;
  const spotButtons = useMemo(
    // Campus buildings are on My Map instead, so this list stays short.
    () => sceneSpots.filter((s, i, all) => s.kind !== "place" && all.findIndex((x) => lines[x.id]?.title === lines[s.id]?.title) === i),
    [sceneSpots, lines],
  );
  const graceAt = SCENES.restaurant.data.markers.NPC_ms_grace?.position as [number, number, number] | undefined;
  const cameronAt = SCENES.grocery.data.markers.NPC_cameron?.position as [number, number, number] | undefined;
  /** Start an adventure: walk in through its building's door (or play it right here when already inside). */
  const playMission = useCallback(
    (slug: string) => {
      const m = getMission(slug);
      if (!m) return;
      if (scene !== m.scene) go(m.scene);
      else setPanel({ kind: "mission" });
    },
    [scene, go],
  );
  /** Why an adventure can't start yet, in the same words as its building's door. */
  const missionLock = (w: WorldMission): string | null => {
    const door = MISSION_DOORS[w.slug]?.place;
    const place = door ? places[door] : undefined;
    if (place && place.state !== "open") return place.message ?? "This building isn't open yet.";
    if (w.locked) return "This adventure opens with the Premium plan. Ask your grown-up!";
    return null;
  };
  const big = comfort.largeTargets;
  const btn = `kid-btn pointer-events-auto flex items-center gap-2 rounded-full font-semibold ${big ? "min-h-16 px-6 text-xl" : "min-h-12 px-4 text-base"}`;

  // Who says this line out loud (a Crew kid, Ms. Grace or Cameron); places have no voice.
  const talker = panel?.kind === "talk" ? ((TALK_LINES as Record<string, { speaker?: string } | string>)[panel.spot.id] as { speaker?: string } | undefined)?.speaker ?? null : null;
  const talkText = panel?.kind === "talk" ? (lines[panel.spot.id]?.lines[panel.line] ?? null) : null;
  // The character says each line as it appears, mouth moving in time; closing the panel stops them.
  useEffect(() => {
    if (!talker || !talkText) return;
    void sayLine(talker, talkText, comfort.soundOn);
    return () => stopSpeaking();
  }, [talker, talkText, comfort.soundOn]);
  if (quality === undefined) return <div className="fixed inset-0 z-50 bg-sky/30" aria-busy="true" />;

  if (quality === null) {
    return (
      <div className="fixed inset-0 z-50 grid place-items-center bg-gradient-to-b from-sky/40 to-white p-6">
        <div className="max-w-lg rounded-[2rem] border-4 border-white bg-white p-8 text-center shadow-card">
          <h1 className="kid-font text-3xl font-semibold text-navy">Academy World can&apos;t open on this device</h1>
          <p className="mt-3 text-lg text-ink">That&apos;s okay! You can still play your adventures as picture cards, and every lesson is waiting in Classic Learning.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {missions.filter((w) => !w.locked).map((w) => (
              <Link key={w.slug} href={`${cardsBase}${w.slug}`} className="kid-btn kid-btn-sun inline-flex min-h-14 items-center rounded-full px-6 text-lg" aria-label={`Play ${getMission(w.slug)?.title ?? "the adventure"} with picture cards`}>
                {getMission(w.slug)?.title ?? "Picture cards"}
              </Link>
            ))}
            <Link href={homeHref} className="kid-btn kid-btn-sky inline-flex min-h-14 items-center rounded-full px-6 text-lg">Go to Classic Learning</Link>
          </div>
        </div>
      </div>
    );
  }

  const settings = QUALITY_SETTINGS[quality];
  const talk = panel?.kind === "talk" ? lines[panel.spot.id] : null;
  // A Crew kid's last line invites the child to a building: "Go there" takes them to its door.
  const crewTarget = panel?.kind === "talk" && panel.spot.kind === "crew" ? CAMPUS_SPOTS.find((s) => s.place === panel.spot.place) ?? null : null;
  const missionOpen = panel?.kind === "mission";
  const studioOpen = panel?.kind === "avatar";
  // Through the child's own eyes, unless "Keep the camera still" asks for the calm view from above.
  const firstPerson = !comfort.fixedCamera;

  return (
    <div className="fixed inset-0 z-50 select-none bg-[#8FCBFF]" data-testid="academy-world" data-quality={quality} data-scene={scene}>
      <h1 className="sr-only">Academy World, {nickname}&apos;s visit to {SCENES[scene].name}</h1>
      <div
        className="absolute inset-0"
        onPointerDown={(e) => {
          if (!comfort.fixedCamera && !missionOpen) drag.current = { id: e.pointerId, x: e.clientX };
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
          camera={{ fov: 50, near: 0.2, far: 200, position: [0, 6, 28] }}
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
            <Physics gravity={[0, 0, 0]} key={scene}>
              <SceneModel scene={scene} />
              {scene === "courtyard" && <ArchLogo />}
              {scene === "courtyard" && <BuildingSigns list={SIGNS} names={signNames} />}
              <SceneColliders scene={scene} />
              <Player
                avatar={look}
                faceCamera={studioOpen}
                firstPerson={firstPerson}
                input={input}
                comfort={comfort}
                paused={!!panel}
                spawn={spawnOf(scene)}
                facing={Number(SCENES[scene].data.markers.SPAWN?.facing ?? 0)}
                spots={sceneSpots}
                obstacles={OBSTACLES[scene]}
                position={position}
                onNearest={setNearest}
              />
              <CameraRig comfort={comfort} input={input} target={position} view={missionOpen ? MISSION_VIEWS[scene] ?? null : null} closeUp={studioOpen} firstPerson={firstPerson} />
            </Physics>
            {scene === "courtyard" && <CrewMembers player={position} reducedMotion={comfort.reducedMotion} />}
            {scene === "restaurant" && graceAt && <MsGrace position={onFloor("restaurant", graceAt)} player={position} gesture={gesture} reducedMotion={comfort.reducedMotion} />}
            {scene === "grocery" && cameronAt && <Character asset="crew_cameron_meshy" position={onFloor("grocery", cameronAt)} player={position} gesture={gesture} reducedMotion={comfort.reducedMotion} />}
            {scene === "restaurant" && <PlaceSetting scene={SCENES.restaurant.data} placements={placements} />}
            {!missionOpen && <SpotMarkers spots={sceneSpots} comfort={comfort} next={nextSpot?.id ?? null} />}
            {comfort.guidedPath && !panel && <GuidedPath from={position} to={nextSpot} />}
            <TapFloor radius={SCENES[scene].floorRadius} onTap={walkTo} />
          </Suspense>
        </Canvas>
      </div>
      {firstPerson && !panel && (
        // A small, steady dot in the middle of the screen: it gives eyes a fixed point, which eases motion sickness.
        <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/90 shadow-[0_0_0_2px_rgba(11,58,126,0.55)]" data-testid="world-center-dot" />
      )}
      <Suspense>
        <Loading />
      </Suspense>

      {/* Top bar and right column: always there, always in the same place. */}
      {!missionOpen && !studioOpen && (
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
      )}

      <p className={`pointer-events-none absolute rounded-full bg-white/85 px-3 py-1 text-sm font-bold text-navy shadow ${missionOpen || studioOpen ? "left-3 top-3" : "bottom-3 right-3"}`}>Draft 3D art</p>
      {tooSlow && !missionOpen && !studioOpen && (
        <p role="status" className="absolute left-1/2 top-24 -translate-x-1/2 rounded-2xl bg-white px-5 py-3 text-lg text-navy shadow-card">
          The world is running slowly here. <Link className="font-bold underline" href={classicHref}>Picture cards</Link> work everywhere.
        </p>
      )}

      {/* Bottom: joystick on touch screens, and the big "use" button when close to something. */}
      {!panel && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 pb-10">
          <div>{(touch || comfort.showJoystick) && <Joystick onMove={moveStick} large={big} />}</div>
          {nearest && (
            <button type="button" className={`${btn} kid-btn-sun ${big ? "min-h-20 text-2xl" : "min-h-16 text-xl"}`} onClick={() => openSpot(nearest)}>
              <span aria-hidden="true">✨</span>
              {nearest.kind === "door" ? (nearest.destination === "courtyard" ? "Go outside" : "Look inside") : nearest.kind === "map" ? "Read the sign" : nearest.kind === "talk" ? `Talk to ${nearest.label}` : nearest.kind === "crew" ? `Talk to ${nearest.label}` : nearest.kind === "place" ? `Visit ${places[nearest.place!]?.name ?? nearest.label}` : "Look"}
            </button>
          )}
          <div />
        </div>
      )}

      {/* Every place can be reached without steering: one tap walks there. */}
      {!panel && (
        <div className="pointer-events-none absolute left-3 top-1/2 hidden max-h-[40vh] -translate-y-1/2 flex-col gap-2 overflow-y-auto md:flex" aria-label="Places to visit" role="group">
          {spotButtons.map((s) => (
            <button
              key={s.id}
              type="button"
              className="pointer-events-auto min-h-12 rounded-full border-2 border-white bg-white/85 px-4 text-left text-base font-bold text-navy shadow hover:bg-white"
              onClick={() => walkTo(...approachPoint(s), [s.position[0], s.position[2]])}
            >
              Go to {lines[s.id]?.title ?? s.label}
            </button>
          ))}
        </div>
      )}

      {missionOpen && mission && (
        // The mission sits low on the screen so the table and Ms. Grace stay in view above it.
        <div className="absolute inset-x-0 bottom-0 z-20 flex justify-center p-3 sm:p-4">
          <section role="dialog" aria-modal="true" aria-labelledby="world-panel-title" className="max-h-[58vh] w-full max-w-2xl overflow-y-auto rounded-[2rem] border-4 border-white bg-white/95 p-5 shadow-card">
            <MissionPlayer
              mission={mission}
              startStep={nextStep}
              finishedBefore={finishedCount > 0}
              big={big}
              reducedMotion={comfort.reducedMotion}
              soundOn={comfort.soundOn}
              talking
              save={save}
              restart={restart}
              onClose={closeMission}
              onStep={onStep}
              onPlaced={setPlacements}
            />
          </section>
        </div>
      )}

      {studioOpen && (
        // The Avatar Studio sits to the side so the 3D avatar stays in view and changes as you tap.
        <div className="absolute inset-x-0 bottom-0 z-20 flex justify-end p-3 landscape:inset-y-0 landscape:left-auto landscape:right-0 landscape:items-center">
          <section role="dialog" aria-modal="true" aria-labelledby="world-panel-title" className="max-h-[52vh] w-full overflow-y-auto rounded-[2rem] border-4 border-white bg-white/95 p-5 shadow-card landscape:max-h-[92vh] landscape:w-[25rem]">
            <h2 id="world-panel-title" className="kid-font text-2xl font-semibold text-navy">Avatar Studio</h2>
            <p className="mt-1 text-base text-ink-soft">Tap to try a new look. Your 3D self changes right away.</p>
            <div className="mt-4">
              <AvatarControls value={look} onChange={(a) => { setLook(a); setLookStatus("idle"); }} big={big} />
            </div>
            <p role="status" className="mt-3 min-h-6 font-bold text-navy">{lookStatus === "saved" ? "Saved! Looking great." : lookStatus === "error" ? "That didn't save. Please try again." : ""}</p>
            <div className="mt-2 flex flex-wrap gap-3">
              <button type="button" className={`${btn} kid-btn-sun`} disabled={lookStatus === "saving"} onClick={saveLook}>
                {lookStatus === "saving" ? "Saving…" : "Save my look"}
              </button>
              <button
                type="button"
                className={`${btn} kid-btn-sky`}
                onClick={() => {
                  setLook(savedLook);
                  setLookStatus("idle");
                  setPanel(null);
                }}
              >
                {JSON.stringify(look) === JSON.stringify(savedLook) ? "Close" : "Cancel"}
              </button>
            </div>
          </section>
        </div>
      )}

      {panel && !missionOpen && !studioOpen && (
        // A character talking sits low, like subtitles, so you can see their face move above it.
        <div className={talker ? "absolute inset-0 z-20 flex items-end justify-center p-3 sm:p-4" : "absolute inset-0 z-20 grid place-items-end justify-center bg-navy/20 p-4 sm:place-items-center"} onClick={() => setPanel(null)}>
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="world-panel-title"
            className={`w-full max-w-xl overflow-y-auto rounded-[2rem] border-4 border-white bg-white shadow-card ${talker ? "max-h-[42vh] p-5" : "max-h-[90vh] p-6"}`}
            onClick={(e) => e.stopPropagation()}
          >
            {panel.kind === "talk" && talk && (
              <>
                <h2 id="world-panel-title" className="kid-font text-2xl font-semibold text-navy">{talk.title}</h2>
                <div className="mt-3 flex items-start gap-3">
                  <SpokenLine character={talker} text={talk.lines[panel.line]} speaker={talker ? talk.title : undefined} className="flex-1" />
                  {talker && (
                    <button type="button" aria-label={`Hear ${talk.title} say it again`} className="grid size-12 shrink-0 place-items-center rounded-full border-2 border-sky/40 bg-white text-2xl" onClick={() => void sayLine(talker, talk.lines[panel.line], comfort.soundOn)}>
                      <span aria-hidden="true">{comfort.soundOn ? "🔊" : "💬"}</span>
                    </button>
                  )}
                </div>
                <div className="mt-5 flex flex-wrap gap-3">
                  {panel.line > 0 && <button type="button" className={`${btn} kid-btn-sky`} onClick={() => setPanel({ ...panel, line: panel.line - 1 })}>Back</button>}
                  {panel.line < talk.lines.length - 1 ? (
                    <button type="button" autoFocus className={`${btn} kid-btn-sun`} onClick={() => setPanel({ ...panel, line: panel.line + 1 })}>Next</button>
                  ) : panel.spot.destination ? (
                    <>
                      <button type="button" autoFocus className={`${btn} kid-btn-sun`} onClick={() => leave(panel.spot.destination!)}>
                        {panel.spot.destination === "courtyard" ? "Go outside" : "Go inside"}
                      </button>
                      <button type="button" className={`${btn} kid-btn-sky`} onClick={() => setPanel(null)}>Not now</button>
                    </>
                  ) : panel.spot.kind === "crew" && crewTarget ? (
                    <>
                      <button type="button" autoFocus className={`${btn} kid-btn-sun`} onClick={() => travel(crewTarget)}>
                        Go to {places[crewTarget.place!]?.name ?? crewTarget.label}
                      </button>
                      <button type="button" className={`${btn} kid-btn-sky`} onClick={() => setPanel(null)}>Not now</button>
                    </>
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
                  {MAP_PLACES.filter((p) => p.open).map((p) => {
                    const target = MAP_SCENE[p.id];
                    const here = target === scene;
                    return (
                      <li key={p.id} className={`rounded-2xl border-2 p-3 ${p.open ? "border-sun bg-sun/20" : "border-sky/30 bg-sky/10"}`}>
                        <p className="font-bold text-navy">{p.name}{here && <span className="ml-2 rounded-full bg-royal px-2 py-0.5 text-xs text-white">You are here</span>}</p>
                        <p className="text-sm text-ink-soft">{p.open ? p.note : `Coming soon: ${p.note}`}</p>
                        {target && !here && (
                          <button type="button" className="mt-2 min-h-12 rounded-full bg-royal px-4 font-bold text-white" onClick={() => go(target)}>Go there</button>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <h3 className="kid-font mt-5 text-xl font-semibold text-navy">Campus buildings</h3>
                <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                  {CAMPUS_SPOTS.map((s) => {
                    const p = places[s.place!];
                    const open = !p || p.state === "open";
                    return (
                      <li key={s.id} className={`flex items-center justify-between gap-2 rounded-2xl border-2 p-3 ${open ? "border-sun bg-sun/10" : "border-sky/30 bg-sky/10"}`}>
                        <span className="font-bold text-navy">
                          {!open && <span aria-hidden="true">🔒 </span>}
                          {p?.name ?? s.label}
                          {!open && <span className="sr-only"> (closed for now)</span>}
                        </span>
                        <button type="button" className="min-h-12 shrink-0 rounded-full bg-royal px-4 font-bold text-white" onClick={() => travel(s)} aria-label={`Go to ${p?.name ?? s.label}`}>Go there</button>
                      </li>
                    );
                  })}
                </ul>
                <button type="button" autoFocus className={`${btn} kid-btn-sky mt-5`} onClick={() => setPanel(null)}>Close</button>
              </>
            )}
            {panel.kind === "place" && (
              <PlacePanel
                spot={panel.spot}
                place={places[panel.spot.place!]}
                btn={btn}
                onClose={() => setPanel(null)}
                adventure={missions.find((m) => !m.locked && MISSION_DOORS[m.slug]?.place === panel.spot.place)?.slug ?? null}
                onPlay={playMission}
              />
            )}
            {panel.kind === "adventure" && (
              <>
                <h2 id="world-panel-title" className="kid-font text-2xl font-semibold text-navy">Today&apos;s Adventures</h2>
                <ul className="mt-3 grid gap-3">
                  {missions.map((w) => {
                    const m = getMission(w.slug);
                    if (!m) return null;
                    const p = progress[w.slug] ?? { next: 0, done: 0 };
                    const lock = missionLock(w);
                    const here = scene === m.scene;
                    return (
                      <li key={w.slug} className="rounded-3xl border-2 border-sky/30 bg-white p-4">
                        <p className="text-xl text-ink">
                          <span aria-hidden="true">{m.reward.icon} </span>
                          <b>{m.title}</b>: {MISSION_DOORS[w.slug]?.where ?? ""}
                        </p>
                        <p className="mt-1 text-lg text-ink-soft">
                          {p.done > 0 ? `You have the ${m.reward.title}. You can play again any time!` : p.next > 0 ? `You're on step ${p.next + 1} of ${m.steps.length}. Your place is saved.` : `About ${m.minutes} minutes.`}
                        </p>
                        {lock ? (
                          <p className="mt-2 rounded-2xl bg-sun/20 p-3 text-lg font-semibold text-navy"><span aria-hidden="true">🔒 </span>{lock}</p>
                        ) : (
                          <div className="mt-3 flex flex-wrap gap-3">
                            <button type="button" className={`${btn} kid-btn-sun`} onClick={() => playMission(w.slug)}>
                              {here ? `Start with ${CHARACTER_NAMES[m.characters[0]] ?? "your guide"}` : `Take me to ${m.title}`}
                            </button>
                            <Link href={`${cardsBase}${w.slug}`} className={`${btn} kid-btn-sky`} aria-label={`Play ${m.title} with picture cards`}>Picture cards</Link>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <button type="button" autoFocus className={`${btn} kid-btn-sky mt-4`} onClick={() => setPanel(null)}>Close</button>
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
                  {comfort.fixedCamera && <fieldset>
                    <legend className="font-bold">Camera distance</legend>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {CAMERA_DISTANCES.map((d) => (
                        <button key={d} type="button" aria-pressed={comfort.cameraDistance === d} className={`min-h-12 rounded-full border-2 px-4 font-bold capitalize ${comfort.cameraDistance === d ? "border-royal bg-royal text-white" : "border-sky/40 bg-white"}`} onClick={() => change({ cameraDistance: d })}>{d}</button>
                      ))}
                    </div>
                  </fieldset>}
                  {(
                    [
                      ["fixedCamera", "Keep the camera still (view from above)"],
                      ["reducedMotion", "Less movement"],
                      ["calmVisuals", "Calm colors"],
                      ["largeTargets", "Bigger buttons"],
                      ["guidedPath", "Show me where to go"],
                      ["showJoystick", "Show the joystick"],
                      ["soundOn", "Read-aloud button"],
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

/** A campus building's door: go inside (to its Classic Learning page), or why it is closed. */
function PlacePanel({ spot, place, btn, onClose, adventure: slug, onPlay }: { spot: Spot; place: CampusPlace | undefined; btn: string; onClose: () => void; adventure: string | null; onPlay: (slug: string) => void }) {
  const name = place?.name ?? spot.label;
  // The building's 3D adventure, when it has one this child may play.
  const m = slug ? getMission(slug) : null;
  const adventure = m ? { title: m.title, icon: m.reward.icon, onPlay: () => onPlay(m.slug) } : null;
  return (
    <>
      <h2 id="world-panel-title" className="kid-font text-2xl font-semibold text-navy">{name}</h2>
      {place?.description && <p className="mt-3 text-xl leading-relaxed text-ink">{place.description}</p>}
      {place?.state === "locked" && (
        <p className="mt-3 rounded-2xl bg-sun/20 p-4 text-lg font-semibold text-navy"><span aria-hidden="true">🔒 </span>{place.message}</p>
      )}
      {place?.state === "coming_later" && <p className="mt-3 rounded-2xl bg-sky/15 p-4 text-lg text-navy">This building is still being built. Come back soon!</p>}
      {!place && <p className="mt-3 text-lg text-ink-soft">This building is part of the campus.</p>}
      <div className="mt-5 flex flex-wrap gap-3">
        {place?.state === "open" && adventure && (
          <button type="button" autoFocus className={`${btn} kid-btn-sun`} onClick={adventure.onPlay}>
            <span aria-hidden="true">{adventure.icon}</span>Play {adventure.title}
          </button>
        )}
        {place?.state === "open" && (
          <Link href={place.href} autoFocus={!adventure} className={`${btn} ${adventure ? "kid-btn-teal" : "kid-btn-sun"}`}>
            <span aria-hidden="true">🚪</span>{adventure ? "Lessons inside" : "Go inside"}
          </Link>
        )}
        {place?.state === "locked" && place.needsCharm && (
          <Link href="/student/place/charm-school" className={`${btn} kid-btn-sun`}>Go to Charm School</Link>
        )}
        <button type="button" autoFocus={place?.state !== "open"} className={`${btn} kid-btn-sky`} onClick={onClose}>Not now</button>
      </div>
    </>
  );
}
