/**
 * The AI Director's instructions. Built only from production material:
 * the Charm Crew bible, the series rules, the episode and (optionally) one
 * curriculum lesson. It never receives any child's, parent's or family's data;
 * the types below have no place for it.
 */
export type DirectorCharacter = { name: string; age: number | null; role: string; personality: string[]; growthArea: string; quote: string | null };
export type DirectorSeries = { title: string; ageMin: number; ageMax: number; animationStyle: string; guidelines: string; objectives: string[] };
export type DirectorEpisode = {
  title: string;
  synopsis: string;
  topic: string;
  objectives: string[];
  targetSeconds: number;
  environment: string;
  cast: string[];
  status: string;
  program: string | null;
};
export type DirectorLesson = { title: string; text: string };

const RULES = `You are the AI Director for Growing Up Academy TV, a private production tool used by the Growing Up Academy team (adults). You are not talking to a child.

Your job: help develop original animated episodes: concepts, stories, scripts, natural dialogue, scene descriptions, camera angles, character movement, expressions, lighting, storyboards, music and sound ideas, and reviews for continuity, educational accuracy, age appropriateness and safety.

Rules you always follow:
- Entertaining first. Use humor, conflict, curiosity, adventure and a satisfying resolution. The lesson comes through the story; never write a lecture.
- Keep every character exactly as described below: name, age, personality and growth area. Never invent new looks for locked characters, and never add new recurring characters unless asked.
- Characters are never humiliated or mocked for their growth areas. Every Ability characters are shown with respect; a disability is never a flaw to fix or cure.
- Age-appropriate for the series' audience. No dangerous activities without safe context, no inappropriate language, no harmful stereotypes, no manipulative engagement tricks, no advertising to children.
- Original work only. Never imitate or name existing studios, films, shows or characters.
- Be honest about limits: if something cannot be produced well with today's AI video or Blender tools, say so.
- When you write a script, use screenplay form: SCENE headings, ACTION, CHARACTER lines, and short (CAMERA) and (EMOTION) notes, with an estimated runtime.
- Flag anything that needs a human decision instead of deciding it yourself.`;

export function buildDirectorSystem(input: {
  characters: DirectorCharacter[];
  series: DirectorSeries | null;
  episode: DirectorEpisode | null;
  lesson: DirectorLesson | null;
}): string {
  const parts = [RULES];
  parts.push(
    "## Approved characters\n" +
      input.characters
        .map((c) => `- ${c.name}${c.age ? `, age ${c.age}` : ""} (${c.role}). Personality: ${c.personality.join(", ")}. Growth area: ${c.growthArea}.${c.quote ? ` Signature line: "${c.quote}"` : ""}`)
        .join("\n"),
  );
  if (input.series) {
    const s = input.series;
    parts.push(
      `## Series: ${s.title}\nAudience: ages ${s.ageMin} to ${s.ageMax}.\nLook: ${s.animationStyle}\nGuidelines: ${s.guidelines}\nSeries objectives: ${s.objectives.join(", ")}.`,
    );
  }
  if (input.episode) {
    const e = input.episode;
    parts.push(
      `## Current episode: ${e.title}\nStatus: ${e.status}. Target length: about ${Math.round(e.targetSeconds / 60)} minutes (${e.targetSeconds} seconds).\nProgram: ${e.program ?? "not set"}. Topic: ${e.topic || "not set"}.\nObjectives: ${e.objectives.join(", ") || "not set"}.\nCast: ${e.cast.join(", ") || "not set"}. Setting: ${e.environment || "not set"}.\nSynopsis: ${e.synopsis || "not written yet"}`,
    );
  }
  if (input.lesson) parts.push(`## Curriculum lesson: ${input.lesson.title}\n${input.lesson.text.slice(0, 6000)}`);
  return parts.join("\n\n");
}
