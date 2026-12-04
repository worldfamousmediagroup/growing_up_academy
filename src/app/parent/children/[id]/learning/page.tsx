import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Button, Card, Container, Notice } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import {
  CHILD_CHANGEABLE, COMMUNICATION, DASHBOARD_SECTIONS, PRESET_INFO, PRESETS, readProfile, SUPPORT_INFO, SUPPORT_LEVELS,
  type LearningProfile,
} from "@/lib/learning-profile";
import { createClient } from "@/lib/supabase/server";
import { addLearningGoal, chooseLearningPreset, resetLearningProfile, saveLearningProfile, saveSupportLevels, updateLearningGoal } from "../../../learning-actions";

export const metadata = { title: "Learning settings" };

const SAVED: Record<string, string> = {
  settings: "Settings saved. They apply the next time a page opens in child mode.",
  preset: "Starting point applied. You can adjust any setting below.",
  reset: "Settings are back to the standard ones.",
  support: "Support levels saved.",
  goal: "Goals updated.",
};
const ERRORS: Record<string, string> = {
  save: "We could not save that. Please try again.",
  preset: "Please choose one of the starting points.",
  goal: "A goal needs 3 to 140 characters.",
  "goal-limit": "We could not add that goal. Each child can have up to 20 active goals.",
};

const LABEL: Record<string, string> = {
  goals: "My goals", routines: "My routines", stories: "Social stories", challenges: "Challenges", trophies: "Trophies", calm: "Calm Corner", settings: "Settings",
  text_size: "Text size", read_aloud: "Read-aloud", reduced_motion: "Moving pictures", high_contrast: "High contrast",
  picture: "Pictures", symbol: "Symbols", text: "Writing or typing", spoken: "Speaking", touch: "Pointing or touch", sign: "Sign language", device: "A communication device or app",
};

function Check({ name, label, hint, on }: { name: keyof LearningProfile; label: string; hint?: string; on: boolean }) {
  return (
    <label className="flex min-h-12 items-start gap-3 rounded-xl p-2 hover:bg-sky/5">
      <input type="checkbox" name={name} defaultChecked={on} className="mt-1 size-6 shrink-0 accent-royal" />
      <span><span className="font-bold">{label}</span>{hint && <span className="block text-sm text-ink-soft">{hint}</span>}</span>
    </label>
  );
}

function Choice({ name, label, value, options }: { name: string; label: string; value: string; options: [string, string][] }) {
  return (
    <label className="block space-y-1 p-2">
      <span className="font-bold">{label}</span>
      <select name={name} defaultValue={value} className="block min-h-12 w-full rounded-xl border border-navy/20 bg-white px-3">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="rounded-2xl border border-navy/10 p-4">
      <legend className="px-2 font-display text-xl text-navy">{title}</legend>
      <div className="grid gap-1 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

export default async function LearningSettingsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  const adult = await requireParent();
  const [{ id }, { saved, error }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data: child } = await supabase.from("child_profiles").select("id, nickname").eq("id", id).eq("household_id", adult.householdId).maybeSingle();
  if (!child) notFound();
  const [{ data: row }, { data: programs }, { data: levels }, { data: goals }] = await Promise.all([
    supabase.from("learning_profiles").select("*").eq("child_id", child.id).maybeSingle(),
    supabase.from("programs").select("id, name, collection").neq("release_state", "hidden").order("sort_order"),
    supabase.from("support_levels").select("program_id, level").eq("child_id", child.id),
    supabase.from("learning_goals").select("id, title, status, program_id, created_at").eq("child_id", child.id).order("status").order("rank", { nullsFirst: false }).order("created_at"),
  ]);
  const p = readProfile(row);
  const levelFor = Object.fromEntries((levels ?? []).map((l) => [l.program_id, l.level]));
  const name = child.nickname;
  const hidden = <input type="hidden" name="childId" value={child.id} />;

  return (
    <Container className="max-w-4xl space-y-6 py-10">
      <Link href={`/parent/children/${child.id}`} className="font-bold text-royal">← {name}&apos;s profile</Link>
      <div className="space-y-2">
        <p className="text-sm font-bold uppercase tracking-wide text-royal">Every Ability · Different Abilities. Endless Possibilities.</p>
        <h1 className="text-4xl">How {name} learns best</h1>
        <p className="text-lg text-ink-soft">
          These settings change how every program looks, sounds and moves for {name}. They are free on every plan. We never ask for a diagnosis,
          and nothing here is shared, used for advertising or sent to any AI service.
        </p>
      </div>
      {saved && SAVED[saved] && <Notice tone="success">{SAVED[saved]}</Notice>}
      {error && ERRORS[error] && <Notice tone="error">{ERRORS[error]}</Notice>}

      <Card className="space-y-4">
        <h2 className="text-2xl">Quick starting points</h2>
        <p className="text-ink-soft">Pick one to start, then adjust anything below. {p.preset ? <>Current starting point: <b>{PRESET_INFO[p.preset].name}</b>.</> : null}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {PRESETS.map((key) => (
            <form key={key} action={chooseLearningPreset}>
              {hidden}
              <input type="hidden" name="preset" value={key} />
              <button className={`flex min-h-24 w-full flex-col items-start rounded-2xl p-4 text-left ring-2 transition hover:bg-sky/10 ${p.preset === key ? "bg-sky/15 ring-royal" : "bg-white ring-navy/10"}`}>
                <span className="text-lg font-bold text-navy">{PRESET_INFO[key].name}</span>
                <span className="text-sm text-ink-soft">{PRESET_INFO[key].description}</span>
              </button>
            </form>
          ))}
        </div>
      </Card>

      <Card id="settings" className="space-y-4">
        <h2 className="text-2xl">All settings</h2>
        <form action={saveLearningProfile} className="space-y-4">
          {hidden}
          {p.preset && <input type="hidden" name="preset" value={p.preset} />}
          <Group title="Instructions">
            <Choice name="instruction_level" label="How much explanation" value={p.instruction_level} options={[["simplified", "Simplified: short, plain words"], ["standard", "Standard"], ["detailed", "Detailed: extra explanation"]]} />
            <Choice name="lesson_length" label="Lesson length" value={p.lesson_length} options={[["short", "Short"], ["standard", "Standard"], ["long", "Longer, with more practice"]]} />
            <Choice name="reading_level" label="Reading level" value={p.reading_level ? String(p.reading_level) : ""} options={[["", "Match the age group"], ["1", "1: first words"], ["2", "2: short sentences"], ["3", "3: everyday reading"], ["4", "4: confident reader"], ["5", "5: advanced reader"]]} />
            <Check name="one_step_at_a_time" label="One instruction at a time" hint="Lessons show one step, with Back, Next and Show me again." on={p.one_step_at_a_time} />
            <Check name="picture_instructions" label="Picture instructions where available" on={p.picture_instructions} />
            <Check name="extra_practice" label="Offer extra practice" on={p.extra_practice} />
          </Group>
          <Group title="Reading and seeing">
            <Choice name="text_size" label="Text size" value={p.text_size} options={[["standard", "Standard"], ["large", "Large"], ["larger", "Larger"], ["largest", "Largest"]]} />
            <Choice name="spacing" label="Letter and line spacing" value={p.spacing} options={[["standard", "Standard"], ["wide", "Wide"], ["wider", "Wider"]]} />
            <Check name="dyslexia_font" label="Easy-to-read font everywhere" hint="One plain, very legible font for all text, no italics." on={p.dyslexia_font} />
            <Check name="high_contrast" label="High contrast" hint="Black text on white, strong outlines." on={p.high_contrast} />
            <Check name="simplified_layout" label="Simpler layout" hint="Hides the decorative campus map; the list of places stays." on={p.simplified_layout} />
            <Check name="large_buttons" label="Large buttons" on={p.large_buttons} />
            <Check name="symbols_with_words" label="Symbols beside words where available" on={p.symbols_with_words} />
          </Group>
          <Group title="Sound">
            <Check name="read_aloud" label="Read-aloud available" hint="Uses the device's own voices; nothing leaves the device." on={p.read_aloud} />
            <Check name="captions" label="Captions and words always shown" on={p.captions} />
            <Check name="mute_all" label="Mute everything" on={p.mute_all} />
            <Choice name="narration_rate" label="Narration speed" value={String(p.narration_rate)} options={[["0.75", "Slow"], ["0.85", "A little slow"], ["1", "Normal"], ["1.15", "A little fast"]]} />
            <label className="block space-y-1 p-2"><span className="font-bold">Sound effects volume: {p.sound_effects}%</span><input type="range" name="sound_effects" min={0} max={100} step={10} defaultValue={p.sound_effects} className="w-full accent-royal" /></label>
            <label className="block space-y-1 p-2"><span className="font-bold">Background music volume: {p.music}%</span><input type="range" name="music" min={0} max={100} step={10} defaultValue={p.music} className="w-full accent-royal" /></label>
          </Group>
          <Group title="Comfort">
            <Check name="reduced_motion" label="Still pictures (reduce animation)" on={p.reduced_motion} />
            <Check name="quiet_mode" label="Quiet learning mode" on={p.quiet_mode} />
            <Check name="simple_backgrounds" label="Plain backgrounds" on={p.simple_backgrounds} />
            <Check name="celebrations" label="Celebration animations" hint="Turn off for quiet, calm celebrations." on={p.celebrations} />
            <Choice name="break_reminder_minutes" label="Gentle break reminder" value={p.break_reminder_minutes ? String(p.break_reminder_minutes) : ""} options={[["", "Off"], ["10", "Every 10 minutes"], ["15", "Every 15 minutes"], ["20", "Every 20 minutes"], ["30", "Every 30 minutes"]]} />
          </Group>
          <Group title="Interaction">
            <Check name="tap_instead_of_drag" label="Tap instead of drag" on={p.tap_instead_of_drag} />
            <Check name="no_timers" label="No timers" on={p.no_timers} />
            <Check name="extra_time" label="Extra time for every answer" on={p.extra_time} />
          </Group>
          <Group title="Home screen">
            <Check name="simplified_dashboard" label="Simple home screen" hint="Only a few very large buttons." on={p.simplified_dashboard} />
            <div className="p-2">
              <p className="font-bold">Hide these sections</p>
              {DASHBOARD_SECTIONS.map((s) => (
                <label key={s} className="flex min-h-11 items-center gap-3"><input type="checkbox" name="hidden_sections" value={s} defaultChecked={p.hidden_sections.includes(s)} className="size-5 accent-royal" />{LABEL[s]}</label>
              ))}
            </div>
          </Group>
          <Group title={`What ${name} can change alone`}>
            <p className="p-2 text-sm text-ink-soft sm:col-span-2">Sound off, Stop moving and Take a Break are always available to {name}, on every screen.</p>
            {CHILD_CHANGEABLE.map((s) => (
              <label key={s} className="flex min-h-11 items-center gap-3 p-2"><input type="checkbox" name="child_can_change" value={s} defaultChecked={p.child_can_change.includes(s)} className="size-5 accent-royal" />{LABEL[s]}</label>
            ))}
          </Group>
          <Group title={`How ${name} likes to communicate`}>
            <p className="p-2 text-sm text-ink-soft sm:col-span-2">Every way is valid. Activities never require speaking.</p>
            {COMMUNICATION.map((s) => (
              <label key={s} className="flex min-h-11 items-center gap-3 p-2"><input type="checkbox" name="communication" value={s} defaultChecked={p.communication.includes(s)} className="size-5 accent-royal" />{LABEL[s]}</label>
            ))}
          </Group>
          <Button className="w-full text-lg">Save settings</Button>
        </form>
        <form action={resetLearningProfile}>
          {hidden}
          <button className="text-sm font-bold text-ink-soft underline">Go back to the standard settings</button>
        </form>
      </Card>

      <Card id="support" className="space-y-4">
        <h2 className="text-2xl">Support level for each program</h2>
        <p className="text-ink-soft">Choose per program. {name} can be guided in one and independent in another, and you can change it any time. Guided lessons show one step at a time.</p>
        <ul className="grid gap-2 text-sm sm:grid-cols-3">
          {SUPPORT_LEVELS.map((l) => <li key={l} className="rounded-xl bg-ivory p-3"><b>{SUPPORT_INFO[l].name}:</b> {SUPPORT_INFO[l].description}</li>)}
        </ul>
        <form action={saveSupportLevels} className="space-y-2">
          {hidden}
          <div className="divide-y divide-navy/10">
            {(programs ?? []).map((prog) => (
              <label key={prog.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
                <span className="font-bold">{prog.name}</span>
                <select name={`level-${prog.id}`} defaultValue={levelFor[prog.id] ?? ""} className="min-h-12 rounded-xl border border-navy/20 bg-white px-3">
                  <option value="">Not set</option>
                  {SUPPORT_LEVELS.map((l) => <option key={l} value={l}>{SUPPORT_INFO[l].name}</option>)}
                </select>
              </label>
            ))}
          </div>
          <Button className="w-full">Save support levels</Button>
        </form>
      </Card>

      <Card id="goals" className="space-y-4">
        <h2 className="text-2xl">{name}&apos;s goals</h2>
        <p className="text-ink-soft">Personal goals appear on {name}&apos;s home screen. Write them in {name}&apos;s own terms, for example &ldquo;Finish my morning routine&rdquo;.</p>
        {(goals ?? []).length === 0 ? <p className="text-ink-soft">No goals yet.</p> : (
          <ul className="divide-y divide-navy/10">
            {(goals ?? []).map((g) => (
              <li key={g.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span><b>{g.title}</b> <span className="text-sm text-ink-soft">({g.status === "achieved" ? "achieved" : g.status === "paused" ? "paused" : "active"})</span></span>
                <span className="flex flex-wrap gap-2">
                  {(g.status === "active" ? [["achieved", "Achieved!"], ["paused", "Pause"], ["delete", "Remove"]] : [["active", "Make active"], ["delete", "Remove"]]).map(([value, label]) => (
                    <form key={value} action={updateLearningGoal}>
                      {hidden}
                      <input type="hidden" name="goalId" value={g.id} />
                      <input type="hidden" name="do" value={value} />
                      <button className="min-h-11 rounded-full bg-navy/5 px-4 text-sm font-bold text-navy hover:bg-navy/10">{label}</button>
                    </form>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        )}
        <form action={addLearningGoal} className="flex flex-wrap items-end gap-3">
          {hidden}
          <label className="min-w-64 flex-1 space-y-1">
            <span className="font-bold">New goal</span>
            <input name="title" required minLength={3} maxLength={140} className="block min-h-12 w-full rounded-xl border border-navy/20 px-3" placeholder="Ask for a break when I need one" />
          </label>
          <Button>Add goal</Button>
        </form>
      </Card>
    </Container>
  );
}
