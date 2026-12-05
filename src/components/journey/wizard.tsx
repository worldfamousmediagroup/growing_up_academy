"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { SpeechBubble } from "@/components/crew";
import { finishJourney, saveJourneyStep } from "@/app/parent/journey/actions";
import { deepSkills, skillWording, standardSkills, type QuestionBank } from "@/lib/journey/questions";

type Option = { value: string; label: string };
type Answer = { value?: unknown; accommodated?: boolean; more_practice?: boolean };
type Schedule = { days: string; minutes: string; times: string[]; involvement: string };

export type WizardProps = {
  childId: string;
  nickname: string;
  age: number;
  bank: QuestionBank;
  options: Record<string, Option[]>;
  prompts: Record<string, string>;
  sensitive: string[];
  schedule: Record<string, Option[]>;
  initialAnswers: Record<string, Answer>;
  initialStep: string;
  initialDepth: "standard" | "deep";
  isSample: boolean;
};

type Step =
  | { id: string; chapter: number; type: "single" | "multi"; key: string; max?: number }
  | { id: string; chapter: number; type: "rank"; key: "goals" }
  | { id: string; chapter: number; type: "skill"; key: string; text: string; category: string; sensitive: boolean }
  | { id: string; chapter: number; type: "about" }
  | { id: string; chapter: number; type: "schedule" }
  | { id: string; chapter: number; type: "finish" };

const CHAPTERS = ["About your child", "What they love", "What they do well", "Goals", "Everyday skills", "How they learn best", "Ready"];
/** The quick setup from the redesign brief: five short steps, about four minutes. */
const QUICK_CHAPTERS = ["Meet your child", "Goals", "Personalize", "Schedule", "Review plan"];
const QUICK_STEPS: Step[] = [
  { id: "quick-child", chapter: 0, type: "about" },
  { id: "quick-goals", chapter: 1, type: "rank", key: "goals" },
  { id: "quick-personalize", chapter: 2, type: "multi", key: "comfort" },
  { id: "quick-schedule", chapter: 3, type: "schedule" },
  { id: "quick-finish", chapter: 4, type: "finish" },
];

const GUIDE_LINES: Record<string, (n: string) => string> = {
  about: (n) => `Let's start with a few basics about ${n}.`,
  interests: (n) => `What lights ${n} up? Pick as many as you like.`,
  traits: (n) => `How would you describe ${n}? There are no wrong answers.`,
  strengths: (n) => `Let's celebrate what ${n} already does well.`,
  goals: () => `Pick up to five goals that matter most right now. You can put them in order.`,
  "progress-hopes": () => `What would meaningful progress look like for your family?`,
  comfort: (n) => `How can we make learning more comfortable for ${n}? You never need to explain why.`,
  communication: (n) => `How does ${n} like to communicate? Choose all that fit, or skip.`,
  environment: (n) => `What kind of learning space does ${n} enjoy?`,
  schedule: () => `Last one! When would you like learning time to happen?`,
  "quick-child": (n) => `Hello! Let's meet ${n}. Just two quick choices.`,
  "quick-goals": () => `What matters most right now? Pick up to five goals and put them in order.`,
  "quick-personalize": (n) => `Anything that makes learning easier for ${n}? Choose any that help, or skip. No diagnosis needed.`,
  "quick-schedule": () => `When would you like learning time to happen?`,
  "quick-finish": (n) => `That's everything! Let's build ${n}'s Growth Journey.`,
  finish: (n) => `Thank you! You've told us so much about ${n}.`,
};

function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
}

export function JourneyWizard(props: WizardProps) {
  const { childId, nickname, age, bank, options, prompts } = props;
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, Answer>>(props.initialAnswers);
  const [depth, setDepth] = useState<"standard" | "deep">(props.initialDepth);
  const [stepId, setStepId] = useState(props.initialStep);
  // Sessions started with the quick setup keep quick step ids, so they resume in the same flow.
  const quick = props.initialStep.startsWith("quick-");
  const chapters = quick ? QUICK_CHAPTERS : CHAPTERS;
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);
  const sensitive = useMemo(() => new Set(props.sensitive), [props.sensitive]);

  const goals = useMemo(() => (Array.isArray(answers.goals?.value) ? (answers.goals.value as string[]) : []), [answers.goals]);
  const interests = useMemo(() => (Array.isArray(answers.interests?.value) ? (answers.interests.value as string[]) : []), [answers.interests]);

  const steps: Step[] = useMemo(() => {
    if (quick) return QUICK_STEPS;
    const ctx = { age, goals, interests };
    const skills = depth === "deep" ? deepSkills(bank, ctx) : standardSkills(bank, ctx);
    return [
      { id: "about", chapter: 0, type: "about" },
      { id: "interests", chapter: 1, type: "multi", key: "interests" },
      { id: "traits", chapter: 1, type: "multi", key: "traits" },
      { id: "strengths", chapter: 2, type: "multi", key: "strengths" },
      { id: "goals", chapter: 3, type: "rank", key: "goals" },
      { id: "progress-hopes", chapter: 3, type: "multi", key: "progress-hopes" },
      ...skills.map(({ category, skill }) => ({
        id: `skill-${skill.key}`,
        chapter: 4,
        type: "skill" as const,
        key: skill.key,
        text: skillWording(skill, age),
        category: category.name,
        sensitive: category.sensitive,
      })),
      { id: "comfort", chapter: 5, type: "multi", key: "comfort" },
      { id: "communication", chapter: 5, type: "multi", key: "communication" },
      { id: "environment", chapter: 5, type: "multi", key: "environment" },
      { id: "schedule", chapter: 5, type: "schedule" },
      { id: "finish", chapter: 6, type: "finish" },
    ];
  }, [quick, bank, age, depth, goals, interests]);

  const index = Math.max(0, steps.findIndex((s) => s.id === stepId));
  const step = steps[index];

  useEffect(() => {
    heading.current?.focus();
  }, [step.id]);

  const set = (key: string, patch: Answer) => setAnswers((a) => ({ ...a, [key]: { ...a[key], ...patch } }));

  const payloadFor = (s: Step) => {
    if (s.type === "about") return ["language", "difficulty"].filter((k) => answers[k]).map((k) => ({ key: k, value: answers[k].value }));
    if (s.type === "schedule") return answers.schedule ? [{ key: "schedule", value: answers.schedule.value }] : [];
    if (s.type === "finish") return [];
    const a = answers[s.key];
    return a ? [{ key: s.key, value: a.value, accommodated: !!a.accommodated, more_practice: !!a.more_practice }] : [];
  };

  const go = (to: number, save = true, nextDepth = depth) => {
    setError(null);
    const target = steps[Math.min(Math.max(0, to), steps.length - 1)];
    startTransition(async () => {
      const res = await saveJourneyStep(childId, { step: target.id, answers: save ? payloadFor(step) : [], depth: nextDepth });
      if (!res.ok) {
        setError(res.message ?? "Something went wrong. Please try again.");
        return;
      }
      setStepId(target.id);
      window.scrollTo({ top: 0 });
    });
  };

  const finish = () => {
    setError(null);
    startTransition(async () => {
      const res = await finishJourney(childId);
      if (!res.ok) setError(res.message ?? "Something went wrong.");
      else router.push(`/parent/journey/${childId}/plan`);
    });
  };

  const prompt =
    step.type === "skill"
      ? `${nickname}: ${step.text}`
      : step.type === "about"
        ? quick ? `Meet ${nickname}` : `About ${nickname}`
        : step.type === "finish"
          ? `${nickname}'s answers are saved`
          : step.type === "schedule"
            ? prompts.schedule ?? "Learning schedule"
            : prompts[step.key] ?? step.key;
  const guide = step.type === "skill" ? `Thinking about everyday life, how does ${nickname} do with this right now?` : GUIDE_LINES[step.id]?.(nickname) ?? "";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Chapter progress, by name rather than question count. */}
      <nav aria-label="Onboarding progress">
        <ol className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${chapters.length}, minmax(0, 1fr))` }}>
          {chapters.map((c, i) => (
            <li key={c} className="text-center">
              <span
                className={`block h-2.5 rounded-full ${i < step.chapter ? "bg-royal" : i === step.chapter ? "bg-metallic-gold" : "bg-navy/10"}`}
                aria-hidden="true"
              />
              <span className={`mt-1 hidden text-xs sm:block ${i === step.chapter ? "font-bold text-navy" : "text-ink-soft"}`}>{c}</span>
            </li>
          ))}
        </ol>
        <p className="sr-only" aria-live="polite">
          {quick ? "Step" : "Chapter"} {step.chapter + 1} of {chapters.length}: {chapters[step.chapter]}
        </p>
      </nav>

      {props.isSample && <p className="text-sm text-ink-soft">Sample question wording, not final.</p>}

      <div className="motion-safe:animate-[fade-in_250ms_ease-out]" key={step.id}>
        {guide && <SpeechBubble slug="ms-grace" size={110}>{guide}</SpeechBubble>}
        <div className="mt-4 flex items-start justify-between gap-3">
          <h1 ref={heading} tabIndex={-1} className="text-3xl outline-none md:text-4xl">
            {step.type === "skill" ? step.text : prompt}
          </h1>
          <button
            type="button"
            onClick={() => speak(`${guide} ${step.type === "skill" ? step.text : prompt}`)}
            className="min-h-11 shrink-0 rounded-full px-4 font-bold text-navy ring-1 ring-navy/15 hover:ring-navy/35"
          >
            <span aria-hidden="true">🔊</span> Read aloud
          </button>
        </div>
        {step.type === "skill" && <p className="mt-1 text-ink-soft">{step.category}{step.sensitive ? " · optional" : ""}</p>}
        {step.type !== "finish" && step.type !== "skill" && step.type !== "about" && sensitive.has(step.id) && (
          <p className="mt-1 text-ink-soft">This question is optional.</p>
        )}

        <div className="mt-6">
          {step.type === "about" && <AboutStep answers={answers} set={set} languages={options.language ?? []} nickname={nickname} />}
          {(step.type === "multi" || step.type === "single") && (
            <Cards
              name={step.key}
              multiple={step.type === "multi"}
              options={options[step.key] ?? []}
              value={answers[step.key]?.value}
              onChange={(v) => set(step.key, { value: v })}
            />
          )}
          {step.type === "rank" && <GoalPicker options={options.goals ?? []} value={goals} max={bank.max_goals} onChange={(v) => set("goals", { value: v })} />}
          {step.type === "skill" && (
            <SkillStep
              name={step.key}
              scale={bank.skill_scale}
              answer={answers[step.key]}
              onChange={(patch) => set(step.key, patch)}
            />
          )}
          {step.type === "schedule" && (
            <ScheduleStep schedule={props.schedule} value={answers.schedule?.value as Schedule | undefined} onChange={(v) => set("schedule", { value: v })} />
          )}
          {step.type === "finish" && (
            <div className="space-y-4 rounded-3xl bg-white p-6 shadow-card">
              <p className="text-lg">
                Next, we&apos;ll suggest a personal learning plan for {nickname}. It&apos;s a starting point you can change at any time,
                not a test result or a diagnosis.
              </p>
              {quick ? (
                <p className="text-ink-soft">
                  Want deeper personalization later? The detailed assessment is always available from {nickname}&apos;s Growth Journey page.
                </p>
              ) : depth === "standard" && (
                <p className="text-ink-soft">
                  Want deeper personalization? You can answer more everyday-skills questions now (about 8 minutes), or any time later.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 font-bold text-red-800">
          {error}
        </p>
      )}

      <div className="sticky bottom-0 -mx-5 flex flex-wrap items-center justify-between gap-3 border-t border-navy/10 bg-ivory/95 px-5 py-4 backdrop-blur sm:mx-0 sm:rounded-2xl">
        <button
          type="button"
          disabled={index === 0 || pending}
          onClick={() => go(index - 1)}
          className="min-h-12 rounded-full px-5 font-bold text-navy ring-1 ring-navy/15 disabled:opacity-40"
        >
          Back
        </button>
        <div className="flex flex-wrap gap-3">
          {step.type === "finish" ? (
            <>
              {!quick && depth === "standard" && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    setDepth("deep");
                    const firstSkill = steps.findIndex((s) => s.type === "skill");
                    go(firstSkill >= 0 ? firstSkill : index, false, "deep");
                  }}
                  className="min-h-12 rounded-full px-5 font-bold text-navy ring-1 ring-navy/15"
                >
                  Answer more questions
                </button>
              )}
              <button type="button" disabled={pending} onClick={finish} className="min-h-12 rounded-full bg-royal px-6 font-bold text-white shadow-card">
                {pending ? "Building the plan…" : `Build ${nickname}'s plan`}
              </button>
            </>
          ) : (
            <>
              {step.type !== "about" && (
                <button type="button" disabled={pending} onClick={() => go(index + 1, false)} className="min-h-12 rounded-full px-5 font-bold text-navy hover:bg-navy/5">
                  Skip
                </button>
              )}
              <button type="button" disabled={pending} onClick={() => go(index + 1)} className="min-h-12 rounded-full bg-royal px-6 font-bold text-white shadow-card">
                {pending ? "Saving…" : "Next"}
              </button>
            </>
          )}
        </div>
      </div>
      <p className="text-center text-sm text-ink-soft">Every answer saves as you go. You can leave and pick up where you left off.</p>
    </div>
  );
}

function Cards({ name, multiple, options, value, onChange }: { name: string; multiple: boolean; options: Option[]; value: unknown; onChange: (v: unknown) => void }) {
  const selected = new Set(Array.isArray(value) ? (value as string[]) : typeof value === "string" ? [value] : []);
  return (
    <fieldset>
      <legend className="sr-only">{multiple ? "Choose all that apply" : "Choose one"}</legend>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {options.map((o) => {
          const checked = selected.has(o.value);
          return (
            <label
              key={o.value}
              className={`flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl bg-white px-4 py-3 text-lg font-semibold shadow-card ring-2 transition focus-within:ring-4 focus-within:ring-royal/50 ${
                checked ? "ring-royal" : "ring-transparent hover:ring-navy/20"
              }`}
            >
              <input
                type={multiple ? "checkbox" : "radio"}
                name={name}
                value={o.value}
                checked={checked}
                onChange={() => {
                  if (!multiple) return onChange(o.value);
                  const next = new Set(selected);
                  if (checked) next.delete(o.value);
                  else next.add(o.value);
                  onChange(options.map((x) => x.value).filter((v) => next.has(v)));
                }}
                className="size-6 accent-royal"
              />
              {o.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function GoalPicker({ options, value, max, onChange }: { options: Option[]; value: string[]; max: number; onChange: (v: string[]) => void }) {
  const label = (v: string) => options.find((o) => o.value === v)?.label ?? v;
  const move = (i: number, d: -1 | 1) => {
    const next = [...value];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };
  return (
    <div className="space-y-6">
      {value.length > 0 && (
        <div className="rounded-3xl bg-white p-4 shadow-card">
          <h2 className="text-xl">Your top goals, in order</h2>
          <ol className="mt-3 space-y-2">
            {value.map((g, i) => (
              <li key={g} className="flex items-center gap-3 rounded-2xl bg-ivory px-4 py-2">
                <span className="grid size-8 place-items-center rounded-full bg-royal font-bold text-white">{i + 1}</span>
                <span className="flex-1 font-semibold">{label(g)}</span>
                <button type="button" aria-label={`Move ${label(g)} up`} disabled={i === 0} onClick={() => move(i, -1)} className="min-h-11 min-w-11 rounded-full ring-1 ring-navy/15 disabled:opacity-30">
                  ↑
                </button>
                <button type="button" aria-label={`Move ${label(g)} down`} disabled={i === value.length - 1} onClick={() => move(i, 1)} className="min-h-11 min-w-11 rounded-full ring-1 ring-navy/15 disabled:opacity-30">
                  ↓
                </button>
                <button type="button" aria-label={`Remove ${label(g)}`} onClick={() => onChange(value.filter((x) => x !== g))} className="min-h-11 min-w-11 rounded-full ring-1 ring-navy/15">
                  ✕
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
      <p className="text-ink-soft" aria-live="polite">
        {value.length} of {max} chosen
      </p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {options
          .filter((o) => !value.includes(o.value))
          .map((o) => (
            <button
              key={o.value}
              type="button"
              disabled={value.length >= max}
              onClick={() => onChange([...value, o.value])}
              className="min-h-16 rounded-2xl bg-white px-4 py-3 text-left text-lg font-semibold shadow-card ring-2 ring-transparent hover:ring-navy/20 disabled:opacity-40"
            >
              + {o.label}
            </button>
          ))}
      </div>
    </div>
  );
}

function SkillStep({
  name,
  scale,
  answer,
  onChange,
}: {
  name: string;
  scale: { value: string; label: string }[];
  answer: Answer | undefined;
  onChange: (patch: Answer) => void;
}) {
  return (
    <div className="space-y-5">
      <Cards name={name} multiple={false} options={scale} value={answer?.value} onChange={(v) => onChange({ value: v })} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex min-h-14 items-center gap-3 rounded-2xl bg-white/70 px-4 py-3 ring-1 ring-navy/10">
          <input type="checkbox" className="size-6 accent-royal" checked={!!answer?.accommodated} onChange={(e) => onChange({ accommodated: e.target.checked })} />
          Does this with tools or accommodations that work for them
        </label>
        <label className="flex min-h-14 items-center gap-3 rounded-2xl bg-white/70 px-4 py-3 ring-1 ring-navy/10">
          <input type="checkbox" className="size-6 accent-royal" checked={!!answer?.more_practice} onChange={(e) => onChange({ more_practice: e.target.checked })} />
          I&apos;d like more practice on this anyway
        </label>
      </div>
    </div>
  );
}

function AboutStep({ answers, set, languages, nickname }: { answers: Record<string, Answer>; set: (k: string, a: Answer) => void; languages: Option[]; nickname: string }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl">Preferred language</h2>
        <div className="mt-3">
          <Cards name="language" multiple={false} options={languages} value={answers.language?.value ?? "en"} onChange={(v) => set("language", { value: v })} />
        </div>
      </div>
      <div>
        <h2 className="text-xl">Starting difficulty</h2>
        <p className="text-ink-soft">This is set apart from age. You can change it any time, and {nickname} keeps the look made for their age.</p>
        <div className="mt-3">
          <Cards
            name="difficulty"
            multiple={false}
            options={[
              { value: "easier", label: "Start gently" },
              { value: "matched", label: "Matched to age" },
              { value: "challenging", label: "A bit more challenging" },
            ]}
            value={answers.difficulty?.value ?? "matched"}
            onChange={(v) => set("difficulty", { value: v })}
          />
        </div>
      </div>
    </div>
  );
}

function ScheduleStep({ schedule, value, onChange }: { schedule: Record<string, Option[]>; value: Schedule | undefined; onChange: (v: Schedule) => void }) {
  const v: Schedule = value ?? { days: "3", minutes: "10", times: [], involvement: "flexible" };
  const custom = !["5", "10", "15", "20"].includes(v.minutes);
  return (
    <div className="space-y-6">
      <section>
        <h2 className="text-xl">Days per week</h2>
        <div className="mt-3">
          <Cards name="days" multiple={false} options={schedule.days ?? []} value={v.days} onChange={(d) => onChange({ ...v, days: String(d) })} />
        </div>
      </section>
      <section>
        <h2 className="text-xl">Session length</h2>
        <div className="mt-3">
          <Cards name="minutes" multiple={false} options={schedule.minutes ?? []} value={custom ? "custom" : v.minutes} onChange={(m) => onChange({ ...v, minutes: m === "custom" ? "25" : String(m) })} />
        </div>
        {custom && (
          <label className="mt-3 flex items-center gap-3 font-semibold">
            Minutes per session
            <input type="number" min={3} max={60} value={v.minutes} onChange={(e) => onChange({ ...v, minutes: e.target.value })} className="min-h-11 w-24 rounded-xl px-3 ring-1 ring-navy/20" />
          </label>
        )}
      </section>
      <section>
        <h2 className="text-xl">Best times</h2>
        <div className="mt-3">
          <Cards name="times" multiple options={schedule.times ?? []} value={v.times} onChange={(t) => onChange({ ...v, times: t as string[] })} />
        </div>
      </section>
      <section>
        <h2 className="text-xl">How involved would you like to be?</h2>
        <div className="mt-3">
          <Cards name="involvement" multiple={false} options={schedule.involvement ?? []} value={v.involvement} onChange={(i) => onChange({ ...v, involvement: String(i) })} />
        </div>
      </section>
      <p className="text-ink-soft">Missed days never count against anyone. There are no streaks to lose.</p>
    </div>
  );
}
