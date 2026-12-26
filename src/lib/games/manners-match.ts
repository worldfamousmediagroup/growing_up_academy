import { pick } from "./core";

export type MannersPair = { icon: string; moment: string; manners: string; why: string };
export type MannersRound = { id: string; title: string; pairs: MannersPair[] };

/** Within a round, each moment has exactly one good match. */
export const MANNERS_ROUNDS: MannersRound[] = [
  {
    id: "kind-words",
    title: "Kind words",
    pairs: [
      { icon: "🎁", moment: "Someone gives you a gift.", manners: "“Thank you so much!”", why: "Saying thank you shows you noticed their kindness." },
      { icon: "🥨", moment: "You would like a snack.", manners: "“May I have some, please?”", why: "Asking with please is polite and friendly." },
      { icon: "💥", moment: "You bump into someone.", manners: "“I'm sorry. Are you okay?”", why: "Saying sorry and checking on them shows you care." },
      { icon: "🙂", moment: "Someone thanks you.", manners: "“You're welcome!”", why: "It tells them you were happy to help." },
    ],
  },
  {
    id: "at-the-table",
    title: "At the table",
    pairs: [
      { icon: "🍽️", moment: "You sit down to eat.", manners: "Put your napkin on your lap.", why: "Your napkin is ready and your clothes stay clean." },
      { icon: "😶", moment: "You have a mouth full of food.", manners: "Finish chewing, then talk.", why: "It's safer, and people can understand you." },
      { icon: "🍞", moment: "The bread is too far away.", manners: "Ask someone to pass it.", why: "Asking is better than reaching across people." },
      { icon: "🧑‍🍳", moment: "Dinner is over.", manners: "Thank the cook and clear your plate.", why: "Helping is a lovely way to say thank you." },
    ],
  },
  {
    id: "with-people",
    title: "With other people",
    pairs: [
      { icon: "👋", moment: "You meet someone new.", manners: "Say hello and tell them your name.", why: "A friendly hello helps everyone feel welcome." },
      { icon: "💬", moment: "Two grown-ups are talking and you need something small.", manners: "Wait for a pause, then say “Excuse me.”", why: "Waiting shows respect. In an emergency, always speak up right away!" },
      { icon: "🚪", moment: "Someone is coming in right behind you.", manners: "Hold the door open.", why: "It takes one second and makes someone's day easier." },
      { icon: "👂", moment: "A friend is telling a story.", manners: "Listen until they finish.", why: "Good listening tells a friend that they matter." },
    ],
  },
  {
    id: "out-and-about",
    title: "Out and about",
    pairs: [
      { icon: "📚", moment: "You're in a quiet library.", manners: "Use a whisper voice.", why: "Quiet voices help everyone read." },
      { icon: "🛝", moment: "There's a line for the slide.", manners: "Wait for your turn.", why: "Taking turns is fair for everyone." },
      { icon: "🤧", moment: "You need to sneeze.", manners: "Sneeze into your elbow.", why: "Covering a sneeze helps stop germs from spreading." },
      { icon: "🍬", moment: "You have a wrapper to throw away.", manners: "Hold on to it until you find a trash can.", why: "Our parks and streets belong to all of us." },
    ],
  },
  {
    id: "visiting",
    title: "Visiting a friend",
    pairs: [
      { icon: "🏠", moment: "You arrive at a friend's house.", manners: "Say hello to their family.", why: "Greeting everyone is a great way to be a guest." },
      { icon: "🤖", moment: "You see a toy you'd like to try.", manners: "Ask before you touch it.", why: "Asking first shows respect for their things." },
      { icon: "🧩", moment: "Playtime is over and toys are everywhere.", manners: "Help put the toys away.", why: "Helpful guests are always welcome back." },
      { icon: "🚗", moment: "It's time to go home.", manners: "“Thank you for having me!”", why: "It tells the family you enjoyed your visit." },
    ],
  },
];

export const ROUNDS_PER_PLAY = 3;

export function mannersRounds(seed: string): MannersRound[] {
  return pick(MANNERS_ROUNDS, ROUNDS_PER_PLAY, seed);
}
