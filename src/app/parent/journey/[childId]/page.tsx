import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { SpeechBubble } from "@/components/crew";
import { JourneyWizard } from "@/components/journey/wizard";
import { Button, Container } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { approximateAge } from "@/lib/divisions";
import { loadQuestionnaire } from "@/lib/journey/server";
import { createClient } from "@/lib/supabase/server";
import { startJourney } from "../actions";

export const metadata = { title: "My Growth Journey" };

const PROMISES = [
  "Every child learns differently.",
  "There are no perfect answers.",
  "This is not a medical diagnosis or an evaluation.",
  "You can change your answers and preferences anytime.",
  "Your answers are private to your family.",
  "Sensitive questions are always optional.",
  "The learning plan is a recommendation, not a fixed placement.",
];

export default async function JourneyPage({ params, searchParams }: { params: Promise<{ childId: string }>; searchParams: Promise<{ step?: string }> }) {
  const adult = await requireParent();
  const { childId } = await params;
  const { step } = await searchParams;
  const supabase = await createClient();
  const { data: child } = await supabase
    .from("child_profiles")
    .select("id, nickname, birth_year, preferred_language, difficulty")
    .eq("id", childId)
    .eq("household_id", adult.householdId)
    .maybeSingle();
  if (!child) notFound();
  const { data: consent } = await supabase.rpc("has_active_consent", { target: adult.householdId });
  if (!consent) redirect("/parent/consent");

  const { data: session } = await supabase
    .from("onboarding_sessions")
    .select("id, current_step, depth")
    .eq("child_id", child.id)
    .eq("status", "in_progress")
    .maybeSingle();

  if (!session) {
    return (
      <Container className="max-w-3xl space-y-8 py-10">
        <p className="kid-font text-sm font-bold uppercase tracking-[0.18em] text-royal">My Growth Journey</p>
        <h1 className="text-4xl md:text-5xl">Every Child Has Their Own Journey.</h1>
        <SpeechBubble slug="ms-grace" size={120}>
          Tell us a little about your child, and we&apos;ll help create a personalized learning experience designed around their strengths,
          interests, and opportunities for growth.
        </SpeechBubble>
        <ul className="grid gap-3 sm:grid-cols-2">
          {PROMISES.map((p) => (
            <li key={p} className="flex items-start gap-3 rounded-2xl bg-white p-4 shadow-card">
              <span aria-hidden="true" className="mt-0.5 text-xl text-royal">✓</span>
              <span className="text-lg">{p}</span>
            </li>
          ))}
        </ul>
        <p className="text-ink-soft">Five quick steps, about 4 minutes for {child.nickname}. Every answer saves as you go.</p>
        <div className="flex flex-wrap items-center gap-3">
          <form action={startJourney}>
            <input type="hidden" name="childId" value={child.id} />
            <input type="hidden" name="mode" value="quick" />
            <Button type="submit" variant="gold" className="min-h-14 px-7 text-lg">Start the 5-step setup</Button>
          </form>
          <form action={startJourney}>
            <input type="hidden" name="childId" value={child.id} />
            <Button type="submit" variant="secondary" className="min-h-14 px-6">Let&apos;s Get to Know Your Child</Button>
          </form>
          <Link href={`/parent?added=${child.id}`} className="min-h-11 rounded-full px-5 py-3 font-bold text-navy hover:bg-navy/5">
            Complete This Later
          </Link>
        </div>
        <p className="text-sm text-gua-academy-soft">&quot;Let&apos;s Get to Know Your Child&quot; is the detailed assessment (about 10 minutes). You can also do it any time later.</p>
      </Container>
    );
  }

  const questionnaire = await loadQuestionnaire(supabase);
  if (!questionnaire) redirect("/parent?journey=unavailable");
  const { data: saved } = await supabase.from("assessment_responses").select("question_key, value, accommodated, more_practice").eq("session_id", session.id);
  const initialAnswers = Object.fromEntries(
    (saved ?? []).map((r) => [r.question_key, { value: r.value, accommodated: r.accommodated, more_practice: r.more_practice }]),
  );
  if (!initialAnswers.difficulty) initialAnswers.difficulty = { value: child.difficulty, accommodated: false, more_practice: false };
  if (!initialAnswers.language) initialAnswers.language = { value: child.preferred_language, accommodated: false, more_practice: false };

  return (
    <Container className="py-8">
      <JourneyWizard
        childId={child.id}
        nickname={child.nickname}
        age={approximateAge(child.birth_year)}
        bank={questionnaire.bank}
        options={questionnaire.options}
        prompts={questionnaire.prompts}
        sensitive={[...questionnaire.sensitive]}
        schedule={questionnaire.schedule}
        initialAnswers={initialAnswers}
        initialStep={step ?? session.current_step}
        initialDepth={session.depth === "deep" ? "deep" : "standard"}
        isSample={questionnaire.isSample}
      />
    </Container>
  );
}
