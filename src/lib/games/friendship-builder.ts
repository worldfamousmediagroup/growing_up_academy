import type { CrewSlug } from "@/components/crew";
import type { Choice } from "./core";

/** Each turn the friend says something; a kind reply adds one plank to the bridge. */
export type FriendTurn = { says: string; replies: Choice[] };
export type FriendStory = { slug: CrewSlug; name: string; title: string; scene: string; turns: FriendTurn[]; ending: string };

export const PLANKS = 5;

export const FRIEND_STORIES: FriendStory[] = [
  {
    slug: "elijah",
    name: "Elijah",
    title: "A seat at lunch",
    scene: "It's lunchtime. Elijah is standing by himself with his tray.",
    turns: [
      {
        says: "Um… hi. Is anybody sitting here?",
        replies: [
          { icon: "🪑", label: "“Hi, Elijah! Come sit with us.”", good: true, why: "Elijah smiles. He feels welcome." },
          { icon: "🙄", label: "“There's no room.”", good: false, why: "Elijah looks down at his tray. How could you help him feel welcome?" },
          { icon: "🤐", label: "Look away and say nothing", good: false, why: "Elijah isn't sure what to do. He needs a friendly word." },
        ],
      },
      {
        says: "Thanks. I'm a little nervous today.",
        replies: [
          { icon: "😂", label: "“That's silly!”", good: false, why: "Elijah goes quiet. Feelings aren't silly. Try again." },
          { icon: "💛", label: "“I feel that way sometimes too.”", good: true, why: "Elijah's shoulders relax. He knows he isn't the only one." },
          { icon: "👂", label: "“Do you want to talk about it?”", good: true, why: "Elijah nods. It feels good when someone listens." },
        ],
      },
      {
        says: "I brought my bug book. Most people think bugs are weird.",
        replies: [
          { icon: "🐞", label: "“Cool! Which bug is your favorite?”", good: true, why: "Elijah's eyes light up. Asking questions shows you care." },
          { icon: "🤢", label: "“Ew, bugs are gross.”", good: false, why: "Elijah closes his book. You don't have to love bugs to be kind about them." },
          { icon: "📱", label: "Change the subject to yourself", good: false, why: "Elijah was excited to share. Friends take turns talking." },
        ],
      },
      {
        says: "Oops! I dropped my crackers everywhere.",
        replies: [
          { icon: "🤣", label: "Point and laugh", good: false, why: "Elijah's face gets hot. He feels embarrassed. What would help?" },
          { icon: "🧹", label: "“I'll help you clean up.”", good: true, why: "You clean up together, and it's done in no time." },
          { icon: "🍎", label: "“That's okay! Let's tell a grown-up and clean up.”", good: true, why: "Elijah laughs. A small spill isn't so bad with a friend." },
        ],
      },
      {
        says: "Lunch was fun today.",
        replies: [
          { icon: "⏭️", label: "“Bye.” Then run off", good: false, why: "Elijah wonders if you had fun too. What could you tell him?" },
          { icon: "🌟", label: "“I had fun too! Want to play at recess?”", good: true, why: "Elijah grins. “Yes! Let's go!”" },
          { icon: "🗓️", label: "“Let's sit together tomorrow!”", good: true, why: "Elijah can't wait for tomorrow." },
        ],
      },
    ],
    ending: "Elijah was all by himself. Now he has you!",
  },
  {
    slug: "cameron",
    name: "Cameron",
    title: "The big game",
    scene: "Cameron's team just lost at kickball. He kicks the grass.",
    turns: [
      {
        says: "We lost! I wanted to win so badly.",
        replies: [
          { icon: "🏆", label: "“Ha ha, we won and you lost!”", good: false, why: "Cameron turns away. Bragging hurts. What would a good sport say?" },
          { icon: "💛", label: "“That's hard. You tried really hard.”", good: true, why: "Cameron takes a breath. It helps that you noticed." },
          { icon: "🤷", label: "“Who cares? It's only a game.”", good: false, why: "It matters to Cameron right now. Try showing that you understand." },
        ],
      },
      {
        says: "I missed the last kick. It's all my fault.",
        replies: [
          { icon: "🫶", label: "“Everyone misses sometimes. I do too.”", good: true, why: "Cameron looks up. It's nice to hear that he's not the only one." },
          { icon: "👉", label: "“Yeah, it was your fault.”", good: false, why: "Cameron feels even worse. A team wins and loses together." },
          { icon: "👏", label: "“You made two great catches!”", good: true, why: "Cameron had forgotten about those. He almost smiles." },
        ],
      },
      {
        says: "I'm sorry I yelled at you during the game.",
        replies: [
          { icon: "🤝", label: "“Thanks for saying sorry. We're okay.”", good: true, why: "Cameron feels so much better. Forgiving helps friends start fresh." },
          { icon: "😠", label: "“I'll never talk to you again!”", good: false, why: "Cameron looks hurt. You can be upset and still talk kindly." },
          { icon: "🗣️", label: "“It hurt my feelings. Thank you for saying sorry.”", good: true, why: "You were honest and kind. Cameron nods. “I'll do better.”" },
        ],
      },
      {
        says: "Do you want to practise kicking with me?",
        replies: [
          { icon: "⚽", label: "“Sure! We can take turns.”", good: true, why: "You both get better, one kick at a time." },
          { icon: "🥱", label: "“You're too bad at it.”", good: false, why: "Ouch! Friends cheer each other on. Try again." },
          { icon: "⏰", label: "“I can't today. How about tomorrow?”", good: true, why: "Saying no kindly is okay! Cameron says, “Tomorrow is great.”" },
        ],
      },
      {
        says: "Hey, Maya wants to play too. What do you think?",
        replies: [
          { icon: "🚫", label: "“No, only us.”", good: false, why: "Maya hears you and feels left out. How could you include her?" },
          { icon: "🎉", label: "“Yes! The more, the merrier.”", good: true, why: "Now three friends are playing. Best practice ever!" },
          { icon: "👋", label: "“Come on over, Maya!”", good: true, why: "Maya runs over with a big smile." },
        ],
      },
    ],
    ending: "You turned a hard day into a good one for Cameron!",
  },
  {
    slug: "maya",
    name: "Maya",
    title: "Maya's painting",
    scene: "Maya is painting a picture for the art show. She looks worried.",
    turns: [
      {
        says: "I don't think my painting is any good.",
        replies: [
          { icon: "🎨", label: "“I love the colors you picked!”", good: true, why: "Maya looks at her sky again. You told her something real that you liked." },
          { icon: "😬", label: "“Yeah, mine is better.”", good: false, why: "Maya puts down her brush. Friends don't have to compete." },
          { icon: "👂", label: "“What part are you worried about?”", good: true, why: "Maya shows you the tree. Asking helps her feel heard." },
        ],
      },
      {
        says: "Can I please use the blue paint when you're done?",
        replies: [
          { icon: "🔒", label: "“No, it's all mine.”", good: false, why: "There's plenty of blue. Maya needs some for her sky." },
          { icon: "💙", label: "“Yes! We can share it.”", good: true, why: "You put the blue between you. Sharing makes painting more fun." },
          { icon: "⏳", label: "“Sure, I'll pass it in a minute.”", good: true, why: "Maya knows that her turn is coming. You kept your word, too." },
        ],
      },
      {
        says: "Oh no, your elbow smudged my tree!",
        replies: [
          { icon: "🙏", label: "“I'm so sorry! Can I help fix it?”", good: true, why: "Maya says, “It's okay. Maybe it can be a bush!”" },
          { icon: "🤷", label: "“It wasn't me.”", good: false, why: "Maya saw it happen. The truth helps friends trust you." },
          { icon: "😒", label: "“You shouldn't sit so close.”", good: false, why: "Blaming Maya makes her sad. It was an accident, so what could you say?" },
        ],
      },
      {
        says: "I'm scared to show it to the whole class.",
        replies: [
          { icon: "🐔", label: "“Don't be a chicken.”", good: false, why: "Maya feels smaller. Being scared is okay. How can you help?" },
          { icon: "🧑‍🤝‍🧑", label: "“I can stand next to you.”", good: true, why: "Maya takes a big breath. Brave is easier with a friend." },
          { icon: "💪", label: "“You can do it. I'll be cheering!”", good: true, why: "Maya stands a little taller." },
        ],
      },
      {
        says: "I did it! Everyone clapped!",
        replies: [
          { icon: "🎉", label: "“I'm so proud of you!”", good: true, why: "Maya hugs her painting. Being happy for a friend is a gift." },
          { icon: "😑", label: "“They clap for everyone.”", good: false, why: "Maya's smile fades. You can be happy for her, even if you want claps too." },
          { icon: "🙌", label: "“You were so brave!”", good: true, why: "Maya beams. “Thank you for helping me!”" },
        ],
      },
    ],
    ending: "Maya shared her art because you believed in her!",
  },
];
