import raw from "../../../supabase/content/growth-journey.json";
import type { Definitions, GoalDef, InterestDef, ObjectiveDef, Rules } from "./engine";
import type { QuestionBank } from "./questions";

/**
 * The starting My Growth Journey question bank and objective map (SAMPLE wording,
 * version 1). Phase One seeds it into the database; admins edit it there in
 * Phase Two. Nothing in the onboarding screens hardcodes questions.
 */
export const bank = raw as unknown as QuestionBank & {
  status_note: string;
  goals: GoalDef[];
  interests: InterestDef[];
  objectives: ObjectiveDef[];
  rules: Rules;
  catalog: {
    programs: Record<string, { themes: string[]; objectives: string[]; courses: Record<string, string[]> }>;
    storybooks: Record<string, string[]>;
    badges: Record<string, string[]>;
  };
};

export function definitions(source = bank): Definitions {
  return {
    goals: source.goals,
    interests: source.interests,
    objectives: source.objectives,
    skills: source.categories.flatMap((c) => c.skills.map((s) => ({ key: s.key, objectives: s.objectives }))),
    scale: source.skill_scale,
    rules: source.rules,
  };
}
