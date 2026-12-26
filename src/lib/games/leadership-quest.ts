import type { CrewSlug } from "@/components/crew";
import type { Question } from "./core";

export type Teammate = { slug: CrewSlug; name: string; strength: string };
export type TeamJob = { id: string; icon: string; title: string; needs: string; best: CrewSlug; why: string };
export type Mission = { id: string; icon: string; title: string; about: string; jobs: TeamJob[]; choices: Question[]; ending: string };

/** Strengths come from the approved personalities in docs/CHARACTER_BIBLE.md. */
export const TEAM: Teammate[] = [
  { slug: "maya", name: "Maya", strength: "Loves art and new ideas" },
  { slug: "cameron", name: "Cameron", strength: "Has lots of energy" },
  { slug: "sofia", name: "Sofia", strength: "Loves talking to people" },
  { slug: "elijah", name: "Elijah", strength: "Notices how others feel" },
];

export const MISSIONS: Mission[] = [
  {
    id: "park", icon: "🌳", title: "Clean up the park", about: "Make the park beautiful again, with grown-ups along to help.",
    jobs: [
      { id: "poster", icon: "🖍️", title: "Make the poster", needs: "Someone who loves art", best: "maya", why: "Maya paints a bright poster that everyone can see." },
      { id: "carry", icon: "🏃", title: "Rake the leaves", needs: "Someone with lots of energy", best: "cameron", why: "Cameron zooms around the park with a rake." },
      { id: "invite", icon: "📣", title: "Invite the neighbors", needs: "Someone who loves talking to people", best: "sofia", why: "Sofia and her mom invite the whole street." },
      { id: "care", icon: "🧃", title: "Check that everyone is okay", needs: "Someone who notices feelings", best: "elijah", why: "Elijah spots who needs water or a rest." },
    ],
    choices: [
      {
        id: "two-ideas", icon: "💡", text: "Maya wants to start at the pond. Cameron wants to start at the playground. What does a good leader do?",
        choices: [
          { icon: "👂", label: "Listen to both, then choose a fair plan", good: true, why: "Both ideas got heard, so everyone is happy to help." },
          { icon: "📢", label: "Shout, “I'm the boss!”", good: false, why: "The team goes quiet. Leaders listen first. Try again." },
          { icon: "🤷", label: "Let them argue", good: false, why: "Time goes by, and nothing gets clean. Try again." },
        ],
      },
      {
        id: "tired-team", icon: "😮‍💨", text: "Elijah is tired and moving slowly. What does a good leader do?",
        choices: [
          { icon: "⏩", label: "Tell him to hurry up", good: false, why: "Now Elijah is tired and sad. Try again." },
          { icon: "💧", label: "Take a water break and offer to help", good: true, why: "Elijah feels better, and so does everyone else." },
          { icon: "🚪", label: "Tell him to go home", good: false, why: "Elijah wants to be part of the team. Try again." },
        ],
      },
      {
        id: "thanks", icon: "🎉", text: "The park looks amazing! A neighbor says, “Wow, great job!” What does a good leader say?",
        choices: [
          { icon: "😎", label: "“Thanks, I did it all.”", good: false, why: "Hmm, the team worked hard too. Try again." },
          { icon: "🤫", label: "Say nothing about the team", good: false, why: "Your team would love to hear that they did well. Try again." },
          { icon: "🙌", label: "“Thank you! We did it together.”", good: true, why: "Your whole team stands taller." },
        ],
      },
    ],
    ending: "The park is clean, and your team is proud.",
  },
  {
    id: "show", icon: "🎭", title: "Put on a class show", about: "Help the class get ready for the big day.",
    jobs: [
      { id: "scenery", icon: "🎨", title: "Paint the scenery", needs: "Someone who loves art", best: "maya", why: "Maya paints a castle that looks almost real." },
      { id: "dance", icon: "🕺", title: "Lead the warm-up", needs: "Someone with lots of energy", best: "cameron", why: "Cameron gets everybody jumping and laughing." },
      { id: "host", icon: "🎤", title: "Welcome the audience", needs: "Someone who loves talking to people", best: "sofia", why: "Sofia says hello with a big, clear voice." },
      { id: "nerves", icon: "💛", title: "Cheer up nervous actors", needs: "Someone who notices feelings", best: "elijah", why: "Elijah knows just what to say to someone who feels shy." },
    ],
    choices: [
      {
        id: "quiet-idea", icon: "🙋", text: "Elijah has an idea, but nobody hears his quiet voice. What does a good leader do?",
        choices: [
          { icon: "👐", label: "“Let's hear Elijah's idea.”", good: true, why: "His idea is a good one! Every voice counts." },
          { icon: "🗣️", label: "Tell him to speak louder next time", good: false, why: "Elijah stops sharing. How could you help him be heard?" },
          { icon: "⏭️", label: "Move on. There's no time", good: false, why: "The team misses a great idea. Try again." },
        ],
      },
      {
        id: "leader-mistake", icon: "😳", text: "Oops! You forgot to bring the music. What does a good leader do?",
        choices: [
          { icon: "👉", label: "Say that Cameron forgot it", good: false, why: "That isn't true, and it isn't fair. Try again." },
          { icon: "🙈", label: "Hope that nobody notices", good: false, why: "The show starts soon, and the team needs to know. Try again." },
          { icon: "🗣️", label: "“That was my mistake. Let's fix it.”", good: true, why: "The team trusts you more. Together you decide to clap the beat!" },
        ],
      },
      {
        id: "forgot-line", icon: "🎬", text: "During the show, Maya forgets her line. What does a good leader do?",
        choices: [
          { icon: "😆", label: "Laugh with the audience", good: false, why: "Maya feels embarrassed. Try again." },
          { icon: "🤫", label: "Whisper the line and give her a smile", good: true, why: "Maya smiles back and keeps going. The crowd claps!" },
          { icon: "🎭", label: "Say her line for her, very loudly", good: false, why: "Maya wants to do her own part. How can you help her do it?" },
        ],
      },
    ],
    ending: "The curtain falls, and the crowd cheers for the whole team.",
  },
  {
    id: "welcome", icon: "🎈", title: "Plan a welcome party", about: "A new student named Leah starts on Monday. Help her feel at home.",
    jobs: [
      { id: "banner", icon: "🖌️", title: "Make a welcome banner", needs: "Someone who loves art", best: "maya", why: "Maya's banner says “Welcome, Leah!” in rainbow letters." },
      { id: "games", icon: "🏐", title: "Run the games", needs: "Someone with lots of energy", best: "cameron", why: "Cameron has a game ready for everyone." },
      { id: "tour", icon: "🗺️", title: "Introduce Leah to everyone", needs: "Someone who loves talking to people", best: "sofia", why: "Sofia helps Leah meet the whole class." },
      { id: "buddy", icon: "🤝", title: "Be Leah's buddy", needs: "Someone who notices feelings", best: "elijah", why: "Elijah remembers how it feels to be new." },
    ],
    choices: [
      {
        id: "what-she-likes", icon: "❓", text: "Nobody knows what Leah likes. What does a good leader do?",
        choices: [
          { icon: "🎯", label: "Plan only the things that you like", good: false, why: "It's Leah's party. How could you find out what she likes?" },
          { icon: "💬", label: "Ask her teacher, and ask Leah too", good: true, why: "Good leaders ask. It turns out that Leah loves music and quiet games." },
          { icon: "❌", label: "Cancel the party", good: false, why: "There's an easier way to find out. Try again." },
        ],
      },
      {
        id: "loud-party", icon: "🔊", text: "The party gets loud, and Leah covers her ears. What does a good leader do?",
        choices: [
          { icon: "🔉", label: "Turn the music down and ask what would help", good: true, why: "Leah smiles. A quieter party is just right for her." },
          { icon: "🥳", label: "Tell her to have fun", good: false, why: "It's hard to have fun when it's too loud. Try again." },
          { icon: "👀", label: "Point at her", good: false, why: "Now everyone is staring. How could you help kindly?" },
        ],
      },
      {
        id: "clean-up", icon: "🧹", text: "The party is over, and there's a big mess. What does a good leader do?",
        choices: [
          { icon: "🛋️", label: "Rest while the others clean", good: false, why: "Leaders do their share too. Try again." },
          { icon: "🏃", label: "Go home quickly", good: false, why: "Then the team has to do it all. Try again." },
          { icon: "🧽", label: "Start cleaning, and ask the team to join in", good: true, why: "When you go first, others follow. It's clean in no time!" },
        ],
      },
    ],
    ending: "Leah says, “This is the best first day ever!”",
  },
];
