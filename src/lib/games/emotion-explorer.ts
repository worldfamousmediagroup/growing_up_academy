import type { CrewSlug } from "@/components/crew";
import { pick, type Choice } from "./core";

export type FeelingStory = {
  id: string;
  who: CrewSlug;
  name: string;
  story: string;
  /** A clue in the body. */
  clue: string;
  feeling: { icon: string; name: string };
  others: { icon: string; name: string }[];
  /** Asked once the feeling has a name. */
  ask: string;
  ideas: Choice[];
};

export const FEELINGS_PER_PLAY = 5;

export const FEELING_STORIES: FeelingStory[] = [
  {
    id: "spelling-test", who: "elijah", name: "Elijah", story: "Elijah has a spelling test today. He keeps thinking, “What if I forget?”", clue: "His tummy feels twisty.",
    feeling: { icon: "😟", name: "Worried" }, others: [{ icon: "😄", name: "Happy" }, { icon: "😠", name: "Angry" }, { icon: "😴", name: "Sleepy" }],
    ask: "What could help Elijah feel calmer?",
    ideas: [
      { icon: "🌬️", label: "Take three slow breaths", good: true, why: "Slow breaths tell the body that it's safe." },
      { icon: "🗣️", label: "Tell a teacher how he feels", good: true, why: "Sharing a worry can make it feel smaller." },
      { icon: "🙈", label: "Hide so nobody can find him", good: false, why: "Hiding might feel good for a minute, but the worry stays. Try another idea." },
    ],
  },
  {
    id: "block-tower", who: "cameron", name: "Cameron", story: "Someone knocks over Cameron's block tower on purpose. He wants to yell.", clue: "His face is hot, and his hands are fists.",
    feeling: { icon: "😠", name: "Angry" }, others: [{ icon: "😊", name: "Calm" }, { icon: "🤩", name: "Excited" }, { icon: "😨", name: "Scared" }],
    ask: "What could help Cameron cool down?",
    ideas: [
      { icon: "🔟", label: "Step back and count to ten", good: true, why: "A little space gives the anger time to shrink." },
      { icon: "💬", label: "Say “I'm mad because you knocked it over”", good: true, why: "Strong words, said safely, help people understand." },
      { icon: "👊", label: "Knock over their tower too", good: false, why: "It's okay to feel angry, but not to be unkind. Try another idea." },
    ],
  },
  {
    id: "friend-moves", who: "maya", name: "Maya", story: "Maya's best friend is moving to a new city. She already misses her.", clue: "There are tears in her eyes.",
    feeling: { icon: "😢", name: "Sad" }, others: [{ icon: "😂", name: "Silly" }, { icon: "😌", name: "Calm" }, { icon: "😤", name: "Proud" }],
    ask: "What could help Maya?",
    ideas: [
      { icon: "🤗", label: "Ask someone she loves for a hug", good: true, why: "Being close to someone who cares helps when we're sad." },
      { icon: "💌", label: "Make a card for her friend", good: true, why: "Making something kind lets the love out." },
      { icon: "🎭", label: "Pretend that she's fine", good: false, why: "It's okay to be sad. Sharing it helps more than hiding it." },
    ],
  },
  {
    id: "birthday", who: "sofia", name: "Sofia", story: "Tomorrow is Sofia's birthday party! She can't stop talking about it.", clue: "She feels bouncy, and her heart is beating fast.",
    feeling: { icon: "🤩", name: "Excited" }, others: [{ icon: "😢", name: "Sad" }, { icon: "😠", name: "Angry" }, { icon: "😞", name: "Left out" }],
    ask: "What could Sofia do with all that energy?",
    ideas: [
      { icon: "💃", label: "Dance it out", good: true, why: "Moving is a great way to use bouncy energy." },
      { icon: "🎈", label: "Help get ready for the party", good: true, why: "Now her excitement is helping someone, too." },
      { icon: "📣", label: "Interrupt everyone to talk about it", good: false, why: "Excitement is great! Other people need a turn to talk, too. Try another idea." },
    ],
  },
  {
    id: "dark-storm", who: "elijah", name: "Elijah", story: "BOOM! Thunder shakes the window, and the lights go out.", clue: "His eyes are wide, and he is holding his breath.",
    feeling: { icon: "😨", name: "Scared" }, others: [{ icon: "😊", name: "Happy" }, { icon: "😠", name: "Angry" }, { icon: "🥱", name: "Bored" }],
    ask: "What could help Elijah feel safe?",
    ideas: [
      { icon: "👨‍👩‍👦", label: "Go to his grown-up", good: true, why: "Grown-ups who love us help us feel safe." },
      { icon: "🧸", label: "Hold something soft", good: true, why: "Something cozy can help our bodies settle." },
      { icon: "🤐", label: "Tell nobody that he's scared", good: false, why: "Everyone gets scared. Telling someone helps. Try another idea." },
    ],
  },
  {
    id: "not-picked", who: "jordan", name: "Jordan", story: "Jordan sees his friends playing a game. Nobody asked him to join.", clue: "His chest feels heavy, and he looks at the ground.",
    feeling: { icon: "😞", name: "Left out" }, others: [{ icon: "🤩", name: "Excited" }, { icon: "😌", name: "Calm" }, { icon: "😂", name: "Silly" }],
    ask: "What could help Jordan?",
    ideas: [
      { icon: "🙋", label: "Ask, “Can I play too?”", good: true, why: "Sometimes friends just didn't notice. Asking is brave." },
      { icon: "🧑‍🤝‍🧑", label: "Find someone else to play with", good: true, why: "Someone else might be hoping for a friend, too." },
      { icon: "🛑", label: "Mess up their game", good: false, why: "That would make everyone feel bad. Try another idea." },
    ],
  },
  {
    id: "model-plane", who: "cameron", name: "Cameron", story: "Cameron has tried to fix his model plane four times. It keeps falling apart!", clue: "His jaw is tight, and he groans, “Ugh!”",
    feeling: { icon: "😣", name: "Frustrated" }, others: [{ icon: "😨", name: "Scared" }, { icon: "😌", name: "Calm" }, { icon: "😄", name: "Happy" }],
    ask: "What could help Cameron keep going?",
    ideas: [
      { icon: "💧", label: "Take a break and drink some water", good: true, why: "A short rest helps your brain find new ideas." },
      { icon: "🤝", label: "Ask someone for help", good: true, why: "Asking for help is a smart way to learn." },
      { icon: "🗑️", label: "Throw the plane at the wall", good: false, why: "It could break, or hurt someone. Try another idea." },
    ],
  },
  {
    id: "swim", who: "sofia", name: "Sofia", story: "Sofia practised for weeks. Today she swam all the way across the pool!", clue: "She stands tall, with a big smile.",
    feeling: { icon: "🥳", name: "Proud" }, others: [{ icon: "😟", name: "Worried" }, { icon: "😢", name: "Sad" }, { icon: "😠", name: "Angry" }],
    ask: "What could Sofia do with this good feeling?",
    ideas: [
      { icon: "📖", label: "Write or draw about it", good: true, why: "She can look back at it on a hard day." },
      { icon: "🙏", label: "Thank the person who helped her", good: true, why: "Sharing a good feeling makes it grow." },
      { icon: "😏", label: "Tease someone who can't swim yet", good: false, why: "We can be proud and kind at the same time. Try another idea." },
    ],
  },
];

export function feelingStories(seed: string): FeelingStory[] {
  return pick(FEELING_STORIES, FEELINGS_PER_PLAY, seed);
}
