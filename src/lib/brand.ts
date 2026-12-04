/** Approved brand copy from the master brief. Stored once, reused everywhere. */
export const BRAND = {
  name: "Growing Up Academy",
  tagline: "Ready for Life.",
  mission: "Teaching children the lessons of life, not just the lessons of school.",
  headline: "The Lessons of Life Start Here.",
  supporting:
    "Give your child the confidence, character, independence, and essential life skills they need to succeed beyond the classroom.",
  motto: ["Carry yourself with confidence.", "Treat others with kindness.", "Lead with character."],
  franchise: "Charm School Kids",
  series: "Charm School Kids: The Art of Growing Up",
  handbook: "The Official Achievement Handbook",
  pledge: [
    "I promise to carry myself with confidence, treat others with kindness, and lead with character.",
    "I will be respectful, honest, responsible, and generous. I will learn from my mistakes, celebrate the success of others, and strive to become a better person every day.",
    "I am a member of the Charm Crew.",
    "My character is my greatest achievement.",
  ],
  msGraceQuote:
    "True charm isn't about how you look, what you wear, or how much you have. It's about how you carry yourself and how you treat others.",
} as const;

/** Version of the parental consent notice the parent agrees to. Bump on every change. */
export const CONSENT_NOTICE_VERSION = "2026-12-04-draft";

/** The ten original Charm School badges (approved brief copy, shown as planned until released). */
export const ORIGINAL_BADGES = [
  ["The Manners Badge", "Everyday politeness, greetings and patience."],
  ["The Dining Badge", "Table setting, table manners and thanking the cook."],
  ["The Golden Heart Badge", "Sharing, generosity and including others."],
  ["The Respect Badge", "Listening, personal space and kind disagreement."],
  ["The Responsibility Badge", "Routines, chores and keeping things organized."],
  ["The Confidence Badge", "Speaking up, trying new things and self-care."],
  ["The Integrity Badge", "Honesty, fairness and making amends."],
  ["The Gratitude Badge", "Noticing, thanking and appreciating others."],
  ["The Self-Control Badge", "Naming feelings, calming down and waiting."],
  ["The Leadership Badge", "Teaching, encouraging and leading with fairness."],
] as const;
