import { pick, type Question } from "./core";

/**
 * Safety Explorer. Every answer follows the Safety and Awareness and Digital
 * Citizenship lessons (supabase/content/), so a child never hears two
 * different rules. Safety wording needs a child-safety reviewer before launch.
 */
export type Place = { id: string; name: string; icon: string; rule: string; questions: Question[] };

export const PLACES: Place[] = [
  {
    id: "home", name: "Home", icon: "🏡", rule: "Get out, stay out, and meet at your meeting place.",
    questions: [
      {
        id: "smoke-alarm", icon: "🚨", text: "Beep, beep, beep! The smoke alarm is going off. What is the safe choice?",
        choices: [
          { icon: "🌳", label: "Get out fast and go to the family meeting place", good: true, why: "Get out and stay out. Once you're outside, a grown-up calls 911." },
          { icon: "🛏️", label: "Hide under the bed", good: false, why: "Never hide. Helpers need to be able to find you. Look again!" },
          { icon: "🧸", label: "Go back for your favorite toy", good: false, why: "Toys can be replaced, but you can't. Look again!" },
        ],
      },
      {
        id: "clothes-on-fire", icon: "🔥", text: "In a fire drill, your teacher asks, “What if your clothes caught fire?” What is the safe choice?",
        choices: [
          { icon: "🤸", label: "Stop, drop and roll", good: true, why: "Stop, drop and roll helps put the fire out." },
          { icon: "🏃", label: "Run as fast as you can", good: false, why: "Running can make a fire bigger. Look again!" },
          { icon: "🙈", label: "Close your eyes and wait", good: false, why: "There's something you can do right away. Look again!" },
        ],
      },
    ],
  },
  {
    id: "street", name: "Street", icon: "🚦", rule: "Stop, look, listen and hold hands.",
    questions: [
      {
        id: "ball-in-street", icon: "⚽", text: "Your ball rolls into the street. What is the safe choice?",
        choices: [
          { icon: "🏃", label: "Run after it quickly", good: false, why: "Drivers can't always see children. A ball is never worth it. Look again!" },
          { icon: "🛑", label: "Stop at the curb and get your grown-up", good: true, why: "Never run into the street after a ball. Your grown-up can help." },
          { icon: "🚲", label: "Ride your bike out to get it", good: false, why: "The street is still busy on a bike. Look again!" },
        ],
      },
      {
        id: "helmet", icon: "🚲", text: "You're taking a very short bike ride with your family. What do you need?",
        choices: [
          { icon: "⛑️", label: "A helmet with the strap buckled", good: true, why: "Helmet on before wheels roll, every single time." },
          { icon: "🧢", label: "Only a cap, because it's a short ride", good: false, why: "Falls can happen on short rides too. Look again!" },
          { icon: "🎧", label: "Headphones and loud music", good: false, why: "You need your ears to hear cars. Look again!" },
        ],
      },
    ],
  },
  {
    id: "park", name: "Park", icon: "🌳", rule: "Say no, get away, and tell a grown-up.",
    questions: [
      {
        id: "lost-puppy", icon: "🐶", text: "A grown-up you don't know says, “Help me find my puppy! I'll give you candy.” What is the safe choice?",
        choices: [
          { icon: "🍬", label: "Take the candy and help", good: false, why: "Safe grown-ups don't ask kids for this kind of help. Look again!" },
          { icon: "📢", label: "Say “No!”, get away and tell your grown-up", good: true, why: "No, go, tell. You will never be in trouble for this." },
          { icon: "🤫", label: "Go home and keep it to yourself", good: false, why: "Always tell a grown-up you trust, so they can keep you safe. Look again!" },
        ],
      },
      {
        id: "cant-see-dad", icon: "🔭", text: "You're at the playground and can't see your grown-up. Who is a safe helper to ask?",
        choices: [
          { icon: "🚗", label: "Someone calling you over to their car", good: false, why: "Never go to a car. Look again!" },
          { icon: "🙈", label: "Nobody. Walk around until you find them", good: false, why: "Wandering makes you harder to find. Look again!" },
          { icon: "👩‍👧", label: "A parent who has kids with them", good: true, why: "Parents with kids, police officers and store workers are safe helpers." },
        ],
      },
    ],
  },
  {
    id: "store", name: "Store", icon: "🛒", rule: "Stop, stay inside, and find a helper at the counter.",
    questions: [
      {
        id: "lost-in-store", icon: "🏬", text: "You turn around in a big store, and your grown-up is gone. What is the safe choice?",
        choices: [
          { icon: "🧑‍💼", label: "Stay inside and tell a worker at the counter", good: true, why: "The worker can call your grown-up for you." },
          { icon: "🅿️", label: "Go outside and look for your car", good: false, why: "Parking lots are busy, and your grown-up will look inside. Look again!" },
          { icon: "🧦", label: "Hide between the clothes", good: false, why: "Hiding makes it harder to find you. Look again!" },
        ],
      },
      {
        id: "ride-offer", icon: "🚙", text: "Outside the store, someone says, “Your mom asked me to drive you home.” Your mom never told you that. What is the safe choice?",
        choices: [
          { icon: "🚙", label: "Get in, because they know your mom", good: false, why: "Some people only pretend to know your family. Look again!" },
          { icon: "🏃", label: "Say no, go back inside and get help", good: true, why: "Only ride with someone when your own grown-up has told you it's okay." },
          { icon: "🗺️", label: "Tell them where you live", good: false, why: "Don't share your address with strangers who ask. Look again!" },
        ],
      },
    ],
  },
  {
    id: "school", name: "School", icon: "🏫", rule: "Secrets that feel bad should always be told.",
    questions: [
      {
        id: "bad-secret", icon: "🤐", text: "An older kid does something that scares you and says, “Don't tell anyone, or else.” What is the safe choice?",
        choices: [
          { icon: "😶", label: "Keep the secret", good: false, why: "A secret that feels bad is too heavy to carry alone. Look again!" },
          { icon: "👩‍🏫", label: "Tell a grown-up you trust", good: true, why: "Always tell, even if someone told you not to. You won't be in trouble." },
          { icon: "🥊", label: "Fight them after school", good: false, why: "Someone could get hurt. You don't have to fix this alone. Look again!" },
        ],
      },
      {
        id: "friend-hurt", icon: "🤕", text: "Your friend falls off the climbing frame and can't get up. What is the safe choice?",
        choices: [
          { icon: "🙋", label: "Get a teacher right away", good: true, why: "When someone is badly hurt, get a grown-up right away." },
          { icon: "💪", label: "Pull your friend up by the arms", good: false, why: "Moving someone who is hurt can make it worse. Look again!" },
          { icon: "🛝", label: "Keep playing. They'll be fine", good: false, why: "Your friend needs help now. Look again!" },
        ],
      },
    ],
  },
  {
    id: "online", name: "Online", icon: "💻", rule: "Keep private things private, and ask a grown-up.",
    questions: [
      {
        id: "asks-address", icon: "🎮", text: "Someone in an online game asks, “What's your real name, and where do you live?” What is the safe choice?",
        choices: [
          { icon: "🏠", label: "Tell them, because they seem nice", good: false, why: "You can't be sure who someone is online. Look again!" },
          { icon: "🔁", label: "Ask where they live first", good: false, why: "It's best to stop the chat, not swap answers. Look again!" },
          { icon: "🛡️", label: "Don't answer, and show a grown-up", good: true, why: "Your name, address and school are private online." },
        ],
      },
      {
        id: "popup-prize", icon: "🎁", text: "A pop-up says, “You won a free tablet! Tap here!” What is the safe choice?",
        choices: [
          { icon: "👆", label: "Tap it before it goes away", good: false, why: "Pop-ups like this are tricks. Look again!" },
          { icon: "🙋", label: "Don't tap it. Ask a grown-up for help", good: true, why: "If it sounds too good to be true, get a grown-up." },
          { icon: "⌨️", label: "Type in your password to win", good: false, why: "Passwords are only for you and your grown-up. Look again!" },
        ],
      },
    ],
  },
];

/** One question for every place. */
export function townQuestions(seed: string): Record<string, Question> {
  return Object.fromEntries(PLACES.map((p) => [p.id, pick(p.questions, 1, `${seed}-${p.id}`)[0]]));
}
