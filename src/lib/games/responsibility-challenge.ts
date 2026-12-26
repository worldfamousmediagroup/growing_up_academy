import { pick, type Choice, type Question } from "./core";

export type DayPart = { id: string; title: string; icon: string; jobs: Choice[]; surprises: Question[] };

/** Jobs a child chooses for each part of the day. */
export const JOBS_PER_PART = 2;

export const DAY: DayPart[] = [
  {
    id: "morning",
    title: "Morning",
    icon: "🌅",
    jobs: [
      { icon: "🛏️", label: "Make my bed", good: true, why: "A made bed is a great first win." },
      { icon: "🎒", label: "Pack my backpack", good: true, why: "Now everything you need is ready." },
      { icon: "🪥", label: "Brush my teeth", good: true, why: "Taking care of your body is your job too." },
      { icon: "📺", label: "Watch shows until it's time to go", good: false, why: "Shows are fun, but the morning would run out. Pick a job that gets you ready." },
    ],
    surprises: [
      {
        id: "lost-shoe", icon: "👟", text: "Oh no! You can't find one of your shoes.",
        choices: [
          { icon: "🔎", label: "Look for it, and ask for help if you need it", good: true, why: "You stayed calm and solved it. Tonight you can put your shoes by the door." },
          { icon: "😤", label: "Blame your little brother", good: false, why: "Blaming doesn't find the shoe, and it might hurt his feelings." },
          { icon: "🛋️", label: "Sit down and wait for someone to notice", good: false, why: "Nobody knows you need help yet. What could you do?" },
        ],
      },
      {
        id: "spilled-milk", icon: "🥛", text: "Splash! You spill milk on the table.",
        choices: [
          { icon: "🧽", label: "Wipe it up and tell someone it happened", good: true, why: "Everyone spills. Cleaning it up is what responsible people do." },
          { icon: "🚶", label: "Walk away quickly", good: false, why: "Someone else would have to clean it, or might slip." },
          { icon: "🙈", label: "Hide it under a napkin", good: false, why: "The mess would still be there. It's okay to make a mistake." },
        ],
      },
    ],
  },
  {
    id: "after-school",
    title: "After school",
    icon: "🏫",
    jobs: [
      { icon: "📖", label: "Do my homework", good: true, why: "Getting it done early feels good." },
      { icon: "🐶", label: "Feed our pet", good: true, why: "Your pet is counting on you." },
      { icon: "🥪", label: "Empty my lunchbox", good: true, why: "No more surprise smells tomorrow!" },
      { icon: "🧥", label: "Drop my things on the floor", good: false, why: "Someone could trip, and it's hard to find things later. Try another one." },
    ],
    surprises: [
      {
        id: "friend-calls", icon: "⚽", text: "Cameron wants to play right now, but your jobs aren't done yet.",
        choices: [
          { icon: "🗣️", label: "“I'll come as soon as I finish my jobs!”", good: true, why: "You kept your promise, and you still get to play." },
          { icon: "🏃", label: "Go now and hope nobody asks", good: false, why: "The jobs would still be waiting, and you'd worry while you play." },
          { icon: "🤥", label: "Say that they're already done", good: false, why: "Telling the truth is how people learn to trust you." },
        ],
      },
      {
        id: "forgot-plant", icon: "🪴", text: "You forgot to water the class plant you brought home yesterday.",
        choices: [
          { icon: "💧", label: "Water it now, and make a reminder", good: true, why: "You fixed it and made a plan for next time. That's responsibility!" },
          { icon: "🤷", label: "Say it was someone else's job", good: false, why: "It was your job this time. It's okay to say “I forgot.”" },
          { icon: "🗄️", label: "Put it in a cupboard", good: false, why: "The plant still needs water. What would help it?" },
        ],
      },
    ],
  },
  {
    id: "evening",
    title: "Evening",
    icon: "🌙",
    jobs: [
      { icon: "🍴", label: "Help set the table", good: true, why: "Your whole family feels the help." },
      { icon: "🧺", label: "Put dirty clothes in the hamper", good: true, why: "Your room stays tidy, and laundry gets easier." },
      { icon: "👕", label: "Lay out clothes for tomorrow", good: true, why: "Tomorrow-you will say thank you!" },
      { icon: "🙃", label: "Leave everything for someone else", good: false, why: "When everyone does a little, nobody has to do it all. Try another one." },
    ],
    surprises: [
      {
        id: "broken-glass", icon: "🫗", text: "A glass slips and breaks on the floor.",
        choices: [
          { icon: "🙋", label: "Step back and get a grown-up", good: true, why: "Broken glass is sharp. Telling a grown-up is the safe and honest choice." },
          { icon: "✋", label: "Pick up the pieces with your hands", good: false, why: "It's kind to want to help, but glass can cut you. Who could help?" },
          { icon: "🤫", label: "Don't tell anyone", good: false, why: "Someone could get hurt. Accidents happen, and it's okay to tell." },
        ],
      },
      {
        id: "tired", icon: "🥱", text: "You feel tired, and one job is still left.",
        choices: [
          { icon: "🤝", label: "Tell a grown-up and make a plan together", good: true, why: "Being responsible also means asking for help when you need it." },
          { icon: "🤥", label: "Say that you did it", good: false, why: "It's okay to be tired. You can be honest about it." },
          { icon: "😡", label: "Throw your things and yell", good: false, why: "Being tired makes feelings big. Take a breath. What else could you do?" },
        ],
      },
    ],
  },
];

export function daySurprises(seed: string): Question[] {
  return DAY.map((part) => pick(part.surprises, 1, `${seed}-${part.id}`)[0]);
}
