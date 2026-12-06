"use client";

import { useState, type ReactNode } from "react";
import { QuizCard } from "@/components/storybook/quiz";
import { AcademyActionButton, ProgressBar, TabHeader } from "@/components/gua/ui";
import type { Quiz } from "@/lib/storybook";

type RecordFn = (activityId: string, solved: boolean) => Promise<unknown> | void;

/**
 * Every lesson is taught first, then ends with its quiz, one question at a time.
 * The Finish button opens once every question has been answered right. A child
 * can always try again, so nobody fails; the database is told about each try.
 */
export function LessonQuizFlow({
  lesson,
  quizzes,
  solvedIds,
  record,
  startInQuiz = false,
  finish,
}: {
  lesson: ReactNode;
  quizzes: Quiz[];
  solvedIds: string[];
  record: RecordFn;
  startInQuiz?: boolean;
  finish: ReactNode;
}) {
  const [step, setStep] = useState<"learn" | "quiz">(startInQuiz && quizzes.length > 0 ? "quiz" : "learn");
  const [solved, setSolved] = useState<Set<string>>(() => new Set(solvedIds.filter((id) => quizzes.some((q) => q.id === id))));
  const firstOpen = quizzes.findIndex((q) => !solved.has(q.id));
  const [current, setCurrent] = useState(firstOpen === -1 ? 0 : firstOpen);
  const allDone = quizzes.every((q) => solved.has(q.id));

  if (quizzes.length === 0) {
    return (
      <>
        {lesson}
        {finish}
      </>
    );
  }

  if (step === "learn") {
    return (
      <>
        {lesson}
        <div className="gua-card space-y-3 text-center">
          <p className="text-xl font-bold">
            {allDone ? "You already finished this quiz. Want to play it again?" : `Now show what you learned! ${quizzes.length} quick questions.`}
          </p>
          <AcademyActionButton type="button" icon="controller" onClick={() => { setStep("quiz"); window.scrollTo({ top: 0 }); }}>
            {allDone ? "See my quiz" : "I'm ready for the quiz!"}
          </AcademyActionButton>
        </div>
      </>
    );
  }

  const quiz = quizzes[current];
  const isLast = current === quizzes.length - 1;
  return (
    <section aria-label="Lesson quiz" className="space-y-5">
      <div className="gua-card space-y-3">
        <TabHeader icon="controller">Quiz time!</TabHeader>
        <p className="text-lg font-bold" role="status">
          Question {current + 1} of {quizzes.length} · {solved.size} {solved.size === 1 ? "star" : "stars"} so far
        </p>
        <ProgressBar value={solved.size} max={quizzes.length} label="Quiz questions answered" />
      </div>
      <QuizCard
        key={quiz.id}
        quiz={quiz}
        number={current + 1}
        solved={solved.has(quiz.id)}
        onResult={(ok) => {
          void record(quiz.id, ok);
          if (ok) setSolved((s) => new Set(s).add(quiz.id));
        }}
      />
      {!solved.has(quiz.id) && <p className="mx-auto w-fit rounded-full bg-white/90 px-5 py-2 text-center text-lg font-bold shadow-card">Find the right answer to go on. You can try as many times as you like!</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {current > 0 ? (
          <AcademyActionButton type="button" tone="white" size="sm" onClick={() => setCurrent(current - 1)}>← Previous question</AcademyActionButton>
        ) : (
          <AcademyActionButton type="button" tone="white" size="sm" onClick={() => setStep("learn")}>← Read the lesson again</AcademyActionButton>
        )}
        {!isLast && (
          <AcademyActionButton type="button" tone="blue" disabled={!solved.has(quiz.id)} onClick={() => setCurrent(current + 1)}>
            Next question →
          </AcademyActionButton>
        )}
      </div>
      {isLast && allDone && (
        <div className="space-y-3">
          <p className="text-center font-display text-3xl text-royal">🎉 You answered every question!</p>
          {finish}
        </div>
      )}
    </section>
  );
}
