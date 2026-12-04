"use client";

import { useState } from "react";

/**
 * The virtual graduation ceremony: a short, step-by-step celebration the child
 * taps through. Confetti is skipped when the device asks for reduced motion.
 */
export function GraduationCeremony({ nickname, pledge, quote, issuedOn, serial }: { nickname: string; pledge: readonly string[]; quote: string; issuedOn: string | null; serial: string | null }) {
  const steps = ["welcome", "pledge", "diploma"] as const;
  const [step, setStep] = useState(0);
  const current = steps[step];
  return (
    <div className="relative mx-auto max-w-3xl overflow-hidden rounded-[2rem] bg-midnight p-8 text-center text-white shadow-card sm:p-12">
      {current === "diploma" && (
        <div aria-hidden="true" className="confetti pointer-events-none absolute inset-0">
          {Array.from({ length: 24 }, (_, i) => (
            <span key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 8) * 0.15}s`, background: ["#D9A441", "#E8735A", "#6FB7E8", "#7DB462"][i % 4] }} />
          ))}
        </div>
      )}
      <p className="text-sm font-bold uppercase tracking-[0.3em] text-gold-light">Charm School graduation</p>
      {current === "welcome" && (
        <div className="mt-6 space-y-4">
          <p className="font-display text-3xl">Welcome, graduates, families and friends.</p>
          <p className="text-lg text-platinum">Ms. Grace steps up to the podium.</p>
          <blockquote className="font-display text-2xl text-gold-light">&ldquo;{quote}&rdquo;</blockquote>
          <p className="text-lg">Today we celebrate {nickname}, who has shown that character is the greatest achievement.</p>
        </div>
      )}
      {current === "pledge" && (
        <div className="mt-6 space-y-3">
          <p className="font-display text-3xl">Please stand for the Charm Crew pledge.</p>
          {pledge.map((line) => <p key={line} className="text-lg sm:text-xl">{line}</p>)}
        </div>
      )}
      {current === "diploma" && (
        <div className="relative mt-6 space-y-4 rounded-3xl bg-ivory p-8 text-ink">
          <p className="text-sm font-bold uppercase tracking-widest text-gold-deep">Growing Up Academy</p>
          <p className="font-display text-4xl text-royal">Charm School Diploma</p>
          <p className="text-lg">This certifies that</p>
          <p className="font-display text-5xl">{nickname}</p>
          <p className="text-lg">has completed every challenge of the Official Achievement Handbook and earned the title</p>
          <p className="font-display text-3xl text-gold-deep">Charm School Graduate</p>
          {issuedOn && <p className="text-sm text-ink-soft">Awarded {issuedOn}{serial ? ` · No. ${serial}` : ""}</p>}
          <p className="text-sm text-ink-soft">Your grown-up can print this diploma from the parent area.</p>
        </div>
      )}
      <div className="mt-8 flex justify-center gap-3">
        {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className="min-h-14 rounded-full px-6 font-bold ring-2 ring-white/40">Back</button>}
        {step < steps.length - 1 && (
          <button type="button" onClick={() => setStep(step + 1)} className="min-h-14 rounded-full bg-gold px-8 text-lg font-bold text-ink">
            {step === 0 ? "Say the pledge" : "Receive my diploma"}
          </button>
        )}
      </div>
    </div>
  );
}
