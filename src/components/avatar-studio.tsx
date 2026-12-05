"use client";

import { useState, useTransition } from "react";
import { saveMyAvatar } from "@/app/student/avatar-actions";
import { Avatar } from "@/components/avatar";
import { accessoriesFor, AVATAR_OPTIONS, COLOR_LABELS, hairFor, OPTION_LABELS, switchLook, type AvatarChoice, type Look } from "@/lib/avatars";

type Part = keyof AvatarChoice;

/**
 * The Avatar Studio controls: preset parts only, no uploads. Every hair style
 * and accessory is open to every child; the chosen look's styles come first.
 * Used on My Settings (2D) and inside Academy World (3D), so both save the
 * same avatar.
 */
export function AvatarControls({ value, onChange, big = false }: { value: AvatarChoice; onChange: (next: AvatarChoice) => void; big?: boolean }) {
  const set = (part: Part) => (v: string) => onChange(part === "look" ? switchLook(value, v as Look) : { ...value, [part]: v });
  const groups: { part: Part; label: string; values: readonly string[] }[] = [
    { part: "look", label: "Body style", values: AVATAR_OPTIONS.look },
    { part: "skin", label: "Skin", values: AVATAR_OPTIONS.skin },
    { part: "hair", label: "Hair style", values: hairFor(value.look) },
    { part: "hairColor", label: "Hair color", values: AVATAR_OPTIONS.hairColor },
    { part: "outfit", label: "Outfit", values: AVATAR_OPTIONS.outfit },
    { part: "accessory", label: "Extras", values: accessoriesFor(value.look) },
  ];
  const size = big ? "min-h-14 text-lg" : "min-h-12 text-base";
  return (
    <div className="space-y-4">
      {groups.map((g) => (
        <fieldset key={g.part}>
          <legend className="kid-font text-lg font-semibold text-navy">{g.label}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {g.values.map((v) => {
              const on = value[g.part] === v;
              const name = v.startsWith("#") ? (COLOR_LABELS[v] ?? v) : (OPTION_LABELS[v] ?? v);
              return v.startsWith("#") ? (
                <button
                  key={v}
                  type="button"
                  aria-pressed={on}
                  aria-label={name}
                  title={name}
                  onClick={() => set(g.part)(v)}
                  className={`${big ? "size-14" : "size-12"} rounded-full border-4 ${on ? "border-royal ring-4 ring-sun" : "border-white"} shadow`}
                  style={{ background: v }}
                />
              ) : (
                <button
                  key={v}
                  type="button"
                  aria-pressed={on}
                  onClick={() => set(g.part)(v)}
                  className={`${size} rounded-full border-2 px-4 font-semibold ${on ? "border-royal bg-royal text-white" : "border-sky/40 bg-white text-navy"}`}
                >
                  {name}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

/** My Settings: the 2D Avatar Studio with a picture preview. */
export function AvatarStudio({ initial, nickname }: { initial: AvatarChoice; nickname: string }) {
  const [avatar, setAvatar] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [pending, start] = useTransition();
  const changed = JSON.stringify(avatar) !== JSON.stringify(saved);
  return (
    <div className="grid w-full gap-5 tab:grid-cols-[auto_1fr]">
      <div className="flex flex-col items-center gap-3">
        <Avatar avatar={avatar} size={180} label={`${nickname}'s avatar`} />
        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            disabled={!changed || pending}
            className="gua-btn gua-btn-sm disabled:opacity-60"
            onClick={() =>
              start(async () => {
                const ok = await saveMyAvatar(avatar);
                setStatus(ok ? "saved" : "error");
                if (ok) setSaved(avatar);
              })
            }
          >
            {pending ? "Saving…" : "Save my look"}
          </button>
          {changed && (
            <button type="button" className="gua-btn gua-btn-white gua-btn-sm" onClick={() => setAvatar(saved)}>
              Undo
            </button>
          )}
        </div>
        <p role="status" className="min-h-6 text-base font-bold text-gua-academy-soft">
          {status === "saved" && !changed ? "Saved! Looking great." : status === "error" ? "That didn't save. Please try again." : ""}
        </p>
      </div>
      <AvatarControls value={avatar} onChange={(a) => { setAvatar(a); setStatus("idle"); }} />
    </div>
  );
}
