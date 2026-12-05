import type { EaCrewSlug } from "@/components/crew";

/**
 * Character sheets for the DRAFT Every Ability Crew. Each character is a whole
 * person first: the assistive device is part of their life, never the point of
 * their story, never a joke and never a "superpower". No diagnosis is named.
 * Full sheets (look, outfit, device details, painting notes) are in
 * design/documentation/EVERY_ABILITY_CREW.md.
 */
export type CrewSheet = { age: number; device: string; personality: string; loves: string; teaches: string; quote: string };

export const EA_CREW_SHEETS: Record<EaCrewSlug, CrewSheet> = {
  leo: {
    age: 10, device: "a manual wheelchair he pushes himself",
    personality: "Quick-witted, competitive, a natural team captain",
    loves: "Wheelchair basketball, comics and inventing secret handshakes",
    teaches: "Asking before helping, and planning places so everyone can get in",
    quote: "Ask me first. Then let's go!",
  },
  amara: {
    age: 11, device: "hearing aids, and she signs as well as speaks",
    personality: "Bright, expressive, a careful observer",
    loves: "Dance, drawing and teaching friends new signs",
    teaches: "Many ways to communicate, facing people when you talk, and patience",
    quote: "My hands can say a lot!",
  },
  kai: {
    age: 9, device: "a talker (AAC tablet) to speak",
    personality: "Funny, curious, the joke-teller of the group",
    loves: "Dinosaurs, building blocks and telling jokes on his talker",
    teaches: "Waiting for someone to finish, and that every way of talking is real talking",
    quote: "Wait for it... the punchline is worth it!",
  },
  rosa: {
    age: 12, device: "a white cane, and she reads braille",
    personality: "Calm, confident, a great storyteller",
    loves: "Audiobooks, music and cooking with her grandmother",
    teaches: "Describing things out loud, offering an arm only when asked, and keeping paths clear",
    quote: "Tell me what you see, and I'll tell you what I hear.",
  },
  noah: {
    age: 10, device: "ear defenders when places get loud, and a fidget in his pocket",
    personality: "Thoughtful, honest, an expert in everything about trains",
    loves: "Trains, maps and quiet corners with a good book",
    teaches: "Knowing what helps your body feel okay, and asking for a break",
    quote: "It's okay to need a quieter space.",
  },
  zara: {
    age: 11, device: "forearm crutches",
    personality: "Determined, warm, the friend who checks everyone is included",
    loves: "Swimming, science experiments and her pet rabbit",
    teaches: "Going at your own pace, and making games everyone can play",
    quote: "We'll all get there. Let's go together.",
  },
};
