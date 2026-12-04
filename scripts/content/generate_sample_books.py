"""Generator for the SAMPLE books 2 to 5 (run once; the JSON files in supabase/content are the source afterwards)."""
import json
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / "supabase" / "content"
CREW = ["ms-grace", "jordan", "maya", "cameron", "sofia", "elijah"]
NOTE = "SAMPLE story text written for development. Not approved by the owner. Placeholder art and computer voice."


def P(scene, cast, narration, lines=(), tip=None, decision=None):
    page = {"scene": scene, "cast": cast, "narration": narration}
    if lines:
        page["lines"] = [{"speaker": s, "text": t} for s, t in lines]
    if tip:
        page["tip"] = tip
    if decision:
        prompt, choices, why = decision
        page["decision"] = {
            "prompt": prompt,
            "choices": [{"text": t, "best": b, "response": r} for t, b, r in choices],
            "why": why,
        }
    return page


def book(slug, title, number, intro, story, challenge_text, achievement, quizzes):
    pages = [
        {"layout": "intro", "scene": "title", "cast": CREW, "title": title, "narration": f"Charm School Kids: The Art of Growing Up. Book {number}."},
        {"layout": "intro", "scene": "title", "cast": CREW[1:], "title": "Before we begin", "narration": intro},
        *story,
        {"layout": "challenge", "scene": "title", "cast": ["ms-grace"], "title": "Your real-world challenge", "narration": challenge_text, "achievement": achievement},
    ]
    assert len(story) == 30, (slug, len(story))
    (OUT / f"{slug}.json").write_text(json.dumps({"slug": slug, "status_note": NOTE, "pages": pages, "quizzes": quizzes}, indent=2, ensure_ascii=False) + "\n")


# --------------------------------------------------------------- Book Two
book(
    "a-seat-at-the-table", "A Seat at the Table", "Two",
    "Tonight the Charm Crew are invited to a special dinner. Everyone wants to be a wonderful guest, but there is so much to remember!",
    [
        P("classroom", ["ms-grace", "jordan", "maya", "cameron", "sofia", "elijah"], "Ms. Grace held up a golden envelope.", [("ms-grace", "You are all invited to a Charm Crew dinner on Friday!"), ("cameron", "Is there dessert?")]),
        P("classroom", ["ms-grace", "cameron"], "Everyone laughed, even Ms. Grace.", [("ms-grace", "There is dessert. But first, we learn how to be wonderful dinner guests.")]),
        P("dining", ["ms-grace", "maya", "elijah"], "In the dining room, a long table waited with plates, glasses and shiny forks, knives and spoons.", [("elijah", "There are so many pieces!")]),
        P("dining", ["ms-grace", "maya"], "Ms. Grace pointed to a plate.", [("ms-grace", "Forks go on the left. Knives and spoons go on the right. The glass sits above the knife.")], tip="Fork on the left, knife and spoon on the right, glass above the knife."),
        P("dining", ["maya", "elijah"], "Maya whispered a trick to Elijah.", [("maya", "Fork and left both have four letters. Knife and right both have five!"), ("elijah", "That's clever!")]),
        P("dining", ["jordan", "sofia"], "Jordan and Sofia set their places. Jordan put his knife with the sharp edge facing out.", [("sofia", "I think the blade faces the plate, Jordan.")]),
        P("dining", ["jordan", "sofia"], "Jordan frowned. He didn't like being corrected.", decision=(
            "What should Jordan say?",
            [("\"I knew that already.\"", False, "Sofia shrugs and walks away. Jordan's place is still not quite right."),
             ("\"Thanks, Sofia. Like this?\"", True, "Sofia smiles and nods. Now both of their places look perfect."),
             ("Say nothing and leave it wrong.", False, "The knife stays the wrong way, and Jordan misses a chance to learn.")],
            "Saying thank you when someone helps us, even with a mistake, shows respect and helps us grow.",
        )),
        P("dining", ["jordan", "sofia"], "Jordan turned the knife around.", [("jordan", "Thanks, Sofia. Like this?"), ("sofia", "Perfect!")]),
        P("dining", ["ms-grace", "cameron"], "Ms. Grace picked up a napkin.", [("ms-grace", "When we sit down, the napkin goes on our lap. It catches crumbs and keeps us tidy.")], tip="Napkin on your lap."),
        P("dining", ["cameron"], "Cameron tucked his napkin into his collar like a superhero cape.", [("cameron", "Captain Napkin, ready for dinner!")]),
        P("dining", ["ms-grace", "cameron"], "Ms. Grace smiled.", [("ms-grace", "A wonderful hero! And heroes keep their capes on their laps at the table."), ("cameron", "Captain Napkin, lap mode.")]),
        P("home", ["maya", "elijah", "cameron", "jordan", "sofia"], "On Friday, the Charm Crew arrived at the dinner in their nicest clothes.", [("elijah", "Good evening!"), ("maya", "Thank you for inviting us.")]),
        P("dining", ["maya", "elijah", "cameron", "jordan", "sofia"], "Everyone found their seat. The food smelled delicious.", [("cameron", "I'm sooo hungry.")]),
        P("dining", ["cameron", "ms-grace"], "Cameron picked up his fork. Nobody else had started eating yet.", decision=(
            "What should Cameron do?",
            [("Start eating right away.", False, "Cameron takes a big bite, then notices everyone is still waiting. He feels a little embarrassed."),
             ("Wait until the host sits down and begins.", True, "The host sits, smiles, and says, \"Please, enjoy!\" Now everyone begins together."),
             ("Ask loudly why nobody is eating.", False, "Everyone turns to look. Waiting quietly would have been kinder.")],
            "Waiting until the host begins shows respect for the person who made and served the meal.",
        )),
        P("dining", ["cameron"], "Cameron put his fork down and waited. When the host began, he took a small bite.", [("cameron", "Mmm, this is so good!")]),
        P("dining", ["sofia", "maya"], "Sofia started telling a story with her mouth full of potatoes.", [("sofia", "And thff the dmmf...")]),
        P("dining", ["sofia", "maya"], "Maya waited, smiling, until Sofia swallowed.", [("sofia", "Oops. Let me finish chewing first."), ("maya", "Then I want to hear the whole story!")], tip="Chew with your mouth closed, and finish chewing before you speak."),
        P("dining", ["elijah", "jordan"], "Elijah wanted the bread, but it was all the way at the other end.", [("elijah", "Hmm...")]),
        P("dining", ["elijah", "jordan"], "The bread basket was far away.", decision=(
            "What should Elijah do?",
            [("Stand up and reach across everyone's plates.", False, "Elijah's sleeve almost dips into the soup! Reaching across the table can cause spills."),
             ("Say, \"Jordan, could you please pass the bread?\"", True, "Jordan passes the basket right away. Elijah says thank you, and nothing spills."),
             ("Go without bread.", False, "Elijah stays hungry. It's okay to ask politely for what you need.")],
            "Asking someone to pass an item, with please and thank you, is safe and polite.",
        )),
        P("dining", ["elijah", "jordan"], "Elijah took a breath.", [("elijah", "Jordan, could you please pass the bread?"), ("jordan", "Here you go."), ("elijah", "Thank you!")]),
        P("dining", ["jordan"], "Jordan's tablet buzzed in his pocket. He pulled it out under the table.", [("jordan", "Just one quick look...")]),
        P("dining", ["jordan", "ms-grace"], "Then he noticed everyone laughing at Maya's funny story. He had missed it.", [("jordan", "What did I miss?"), ("ms-grace", "Mealtime is for the people at the table. Our devices can wait.")]),
        P("dining", ["jordan"], "Jordan put his tablet away in his coat.", [("jordan", "Maya, can you tell it again? I'm listening now.")], tip="Devices away during meals."),
        P("restaurant", ["ms-grace", "maya", "sofia"], "The next week, Ms. Grace took the Charm Crew to a real restaurant.", [("ms-grace", "When the server comes, look at them, smile, and say please and thank you.")]),
        P("restaurant", ["maya"], "Maya felt shy, but she looked up at the server and smiled.", [("maya", "May I please have the pasta? Thank you.")]),
        P("restaurant", ["sofia", "cameron"], "When the food came, Sofia's order was a little wrong.", [("sofia", "Excuse me. I think I ordered the soup, please. Thank you for checking!")]),
        P("restaurant", ["ms-grace", "sofia"], "Ms. Grace leaned over.", [("ms-grace", "Polite words work even when something goes wrong. Well done, Sofia.")]),
        P("restaurant", ["cameron", "elijah"], "At the end of the meal, Cameron and Elijah folded their napkins and put them beside their plates.", [("elijah", "That was the best dinner.")]),
        P("restaurant", ["maya", "elijah", "cameron", "jordan", "sofia"], "Before they left, the Charm Crew went to thank the cook.", [("cameron", "Thank you for the delicious food!"), ("elijah", "The bread was my favorite.")]),
        P("sunset", ["ms-grace", "maya", "elijah", "cameron", "jordan", "sofia"], "Walking home, Ms. Grace smiled at her students.", [("ms-grace", "Good manners at the table make everyone feel welcome. You were wonderful guests.")]),
    ],
    "Help set the table for a family meal: plate in the middle, fork on the left, knife and spoon on the right, glass above the knife, napkin on the left or on the plate. Then tell your grown-up!",
    {"badge": "dining", "number": 1},
    [
        {"type": "table_setting", "title": "Set the table", "prompt": "Tap an item, then tap where it goes.", "config": {
            "slots": [
                {"id": "left", "label": "Left of the plate"},
                {"id": "right-inner", "label": "Right of the plate, next to it"},
                {"id": "right-outer", "label": "Right of the plate, on the outside"},
                {"id": "top-right", "label": "Above the knife"},
                {"id": "napkin", "label": "On the left, under or beside the fork"},
            ],
            "items": [
                {"id": "fork", "icon": "🍴", "label": "Fork", "slot": "left"},
                {"id": "knife", "icon": "🔪", "label": "Knife (blade facing the plate)", "slot": "right-inner"},
                {"id": "spoon", "icon": "🥄", "label": "Spoon", "slot": "right-outer"},
                {"id": "glass", "icon": "🥛", "label": "Glass", "slot": "top-right"},
                {"id": "napkin", "icon": "🧻", "label": "Napkin", "slot": "napkin"},
            ],
            "explanation": "Fork on the left, knife and spoon on the right, glass above the knife. Just like Maya's trick: fork and left have four letters!",
        }},
        {"type": "true_false", "title": "Table talk", "prompt": "Tap True or False for each one.", "config": {"statements": [
            {"text": "It's okay to talk with food in your mouth if your story is exciting.", "answer": False, "explanation": "Finish chewing first, like Sofia learned."},
            {"text": "Waiting until the host begins eating is polite.", "answer": True, "explanation": "Cameron waited, and everyone began together."},
            {"text": "Reaching across the table is faster, so it's best.", "answer": False, "explanation": "Ask someone to pass it, please!"},
        ]}},
        {"type": "choose_illustration", "title": "Where does the napkin go?", "prompt": "When you sit down to eat, where does your napkin go?", "config": {"options": [
            {"icon": "🦸", "label": "Tucked in like a cape", "correct": False},
            {"icon": "🪑", "label": "On your lap", "correct": True},
            {"icon": "🧢", "label": "On your head", "correct": False},
        ], "explanation": "The napkin goes on your lap to catch crumbs. Captain Napkin, lap mode!"}},
        {"type": "order_steps", "title": "A restaurant visit", "prompt": "Put these restaurant steps in order.", "config": {"steps": [
            "Look at the server and smile", "Order with please", "Say thank you when the food arrives", "Thank the cook or server before you leave",
        ], "explanation": "Polite words from start to finish make the visit nice for everyone."}},
        {"type": "spot_the_mistake", "title": "Spot the mistake", "prompt": "Which of these is NOT good table manners?", "config": {"options": [
            {"icon": "🙏", "label": "Asking someone to pass the bread", "correct": False},
            {"icon": "📱", "label": "Playing on a tablet during dinner", "correct": True},
            {"icon": "😋", "label": "Chewing with your mouth closed", "correct": False},
            {"icon": "💬", "label": "Thanking the cook", "correct": False},
        ], "explanation": "Devices away during meals, so we can enjoy the people at the table."}},
    ],
)

# --------------------------------------------------------------- Book Three
book(
    "a-heart-of-gold", "A Heart of Gold", "Three",
    "This week, the Charm Crew discover that the best treasures are the ones we share.",
    [
        P("classroom", ["ms-grace", "jordan", "maya", "cameron", "sofia", "elijah"], "Ms. Grace held up a little golden heart.", [("ms-grace", "This week we're learning about having a heart of gold.")]),
        P("classroom", ["ms-grace", "sofia"], "Sofia raised her hand.", [("sofia", "Is it a real gold heart?"), ("ms-grace", "Even better. It's about how generous and kind we are.")]),
        P("playground", ["cameron", "elijah"], "At recess, Cameron had a big bag of toys. Elijah sat nearby with nothing to play with.", [("cameron", "Vroom! Zoom!")]),
        P("playground", ["cameron", "elijah"], "Cameron looked at his toys. Then he looked at Elijah.", decision=(
            "What should Cameron do?",
            [("Keep all the toys for himself.", False, "Cameron plays alone. Elijah watches quietly, and recess feels long for both of them."),
             ("Laugh at Elijah for not having any toys.", False, "Elijah looks down at the ground. Laughing at someone hurts their feelings."),
             ("Offer to share and take turns.", True, "Elijah's eyes light up. Soon they are racing cars together and laughing.")],
            "Sharing and taking turns turns playing alone into playing together.",
        )),
        P("playground", ["cameron", "elijah"], "Cameron held out a red race car.", [("cameron", "Want to race? You can go first."), ("elijah", "Really? Thanks, Cameron!")]),
        P("playground", ["maya", "sofia"], "Nearby, Maya and Sofia both wanted the same jump rope.", [("sofia", "I had it first!"), ("maya", "No, I did!")]),
        P("playground", ["maya", "sofia"], "Maya took a breath.", [("maya", "What if we take turns? You jump ten, then I jump ten."), ("sofia", "Deal! Want to count for me?")], tip="Taking turns means everyone gets a chance."),
        P("classroom", ["ms-grace", "jordan"], "Back in class, Jordan won the spelling contest.", [("jordan", "Yes! I won!")]),
        P("classroom", ["jordan", "maya"], "Maya came second. She felt a bit sad, but she walked over to Jordan.", [("maya", "Congratulations, Jordan. You spelled 'necessary' perfectly!")]),
        P("classroom", ["jordan", "maya"], "Jordan was surprised.", [("jordan", "Thanks, Maya. You were really good too. Want to practice together next time?")], tip="Celebrate other people's success."),
        P("classroom", ["ms-grace", "elijah"], "Ms. Grace asked everyone to name something they were grateful for.", [("elijah", "I'm grateful for my new friend, Cameron.")]),
        P("classroom", ["ms-grace", "sofia", "cameron"], "One by one, the Charm Crew shared.", [("sofia", "I'm grateful for my grandma's cooking."), ("cameron", "I'm grateful for recess!")]),
        P("classroom", ["ms-grace"], "Ms. Grace smiled.", [("ms-grace", "Gratitude means noticing the good things we have and the people who help us.")], tip="Gratitude is noticing the good."),
        P("classroom", ["ms-grace", "jordan", "maya", "cameron", "sofia", "elijah"], "Then Ms. Grace announced a project: the Charm Crew would collect books for the school library.", [("cameron", "Can we bring our old books?")]),
        P("home", ["elijah"], "At home, Elijah looked at his shelf. His favorite dragon book was there.", [("elijah", "This is my favorite. But maybe someone else would love it too.")]),
        P("home", ["elijah"], "Elijah thought hard.", decision=(
            "What could Elijah give?",
            [("Nothing, because giving is hard.", False, "Elijah feels a little left out of the project. Even something small can make a big difference."),
             ("A book in good condition that someone else would enjoy, with his grown-up's permission.", True, "Elijah's grown-up helps him choose. He feels proud to share something he loves."),
             ("A torn book with missing pages.", False, "The library can't use it. Giving means sharing something that's still useful.")],
            "Generous giving means sharing something useful, with a grown-up's permission, and feeling glad to help.",
        )),
        P("home", ["elijah"], "With his grown-up's help, Elijah chose two dragon books in great condition.", [("elijah", "I hope someone loves these as much as I do.")]),
        P("classroom", ["jordan", "maya", "cameron", "sofia", "elijah"], "The book box filled up fast. Everyone brought something.", [("sofia", "Look, it's overflowing!")]),
        P("playground", ["sofia", "maya"], "But at lunch, a classmate kept asking Sofia for her snacks every single day.", [("sofia", "I like sharing... but I'm hungry too.")]),
        P("classroom", ["ms-grace", "sofia"], "Sofia asked Ms. Grace what to do.", [("ms-grace", "Being generous doesn't mean giving away everything. It's okay to say, 'Not today, but thank you for asking.'")], tip="Generous hearts have healthy boundaries."),
        P("playground", ["sofia"], "The next day, Sofia tried it.", [("sofia", "Not today, but I'll share my grapes on Friday!")]),
        P("playground", ["maya", "elijah"], "Later, Maya saw a new student sitting alone at lunch.", decision=(
            "What could Maya and Elijah do?",
            [("Keep eating and talking to each other.", False, "The new student keeps eating alone. Nobody notices how lonely she feels."),
             ("Walk over and invite her to sit with them.", True, "The new student smiles and picks up her tray. Lunch is more fun with three."),
             ("Whisper about her.", False, "The new student sees them whispering and feels even more alone.")],
            "Including someone who is left out can turn a lonely day into a happy one.",
        )),
        P("playground", ["maya", "elijah"], "Maya and Elijah walked over together.", [("maya", "Hi! I'm Maya. Would you like to sit with us?"), ("elijah", "We have room!")], tip="Include someone who is left out."),
        P("classroom", ["cameron", "ms-grace"], "Cameron saw Ms. Grace carrying a heavy stack of books.", [("cameron", "Can I help you carry those?"), ("ms-grace", "Thank you, Cameron. That's very kind.")]),
        P("classroom", ["cameron", "jordan"], "Jordan noticed.", [("jordan", "Did she give you a prize for helping?"), ("cameron", "Nope. It just felt good.")]),
        P("classroom", ["ms-grace", "jordan", "maya", "cameron", "sofia", "elijah"], "At the end of the week, Ms. Grace gathered everyone around.", [("ms-grace", "This week you shared, took turns, celebrated each other, and gave without expecting anything back.")]),
        P("library", ["ms-grace", "jordan", "maya", "cameron", "sofia", "elijah"], "They carried the book box to the library together.", [("elijah", "Our books have a new home!")]),
        P("library", ["maya", "elijah"], "The new student picked up one of Elijah's dragon books.", [("elijah", "That one's really good. The dragon learns to share!")]),
        P("sunset", ["ms-grace", "jordan", "maya", "cameron", "sofia", "elijah"], "Ms. Grace gave each of them a tiny paper heart, painted gold.", [("ms-grace", "Not because you're perfect. Because you're kind.")]),
        P("sunset", ["cameron", "elijah"], "Walking home, Cameron and Elijah held up their golden hearts.", [("cameron", "Same time tomorrow, partner?"), ("elijah", "Same time tomorrow!")]),
    ],
    "Share something you enjoy with someone today, like a toy, a game or a snack. Then tell your grown-up how it felt!",
    {"badge": "golden-heart", "number": 1},
    [
        {"type": "choose_illustration", "title": "Sharing toys", "prompt": "Cameron has lots of toys. Elijah has none. What's the kindest choice?", "config": {"options": [
            {"icon": "🎒", "label": "Keep all the toys", "correct": False},
            {"icon": "🤝", "label": "Offer to share and take turns", "correct": True},
            {"icon": "😆", "label": "Laugh at Elijah", "correct": False},
        ], "explanation": "Sharing and taking turns means everyone gets to play."}},
        {"type": "true_false", "title": "Golden hearts", "prompt": "Tap True or False for each one.", "config": {"statements": [
            {"text": "Celebrating a friend's win is kind, even if you wanted to win.", "answer": True, "explanation": "Maya congratulated Jordan, and they became study partners."},
            {"text": "Being generous means you must give away everything you have.", "answer": False, "explanation": "Sofia learned it's okay to say 'not today'."},
            {"text": "Helping without getting a prize can still feel good.", "answer": True, "explanation": "Cameron helped Ms. Grace just because."},
        ]}},
        {"type": "match", "title": "Kind actions", "prompt": "Match each moment to a kind action.", "config": {"pairs": [
            {"left": "🧍 Someone is sitting alone", "right": "Invite them to join"},
            {"left": "🏆 A friend wins a contest", "right": "Say congratulations"},
            {"left": "🪢 Two kids want the same rope", "right": "Take turns"},
            {"left": "📦 Someone carries a heavy load", "right": "Offer to help"},
        ], "explanation": "A heart of gold notices what others need."}},
        {"type": "order_steps", "title": "Giving with care", "prompt": "Put the steps for donating a book in order.", "config": {"steps": [
            "Ask your grown-up for permission", "Choose a book in good condition", "Bring it to the collection box", "Feel glad that someone will enjoy it",
        ], "explanation": "Generous giving is thoughtful, just like Elijah's dragon books."}},
        {"type": "spot_the_mistake", "title": "Spot the mistake", "prompt": "Which of these is NOT generous?", "config": {"options": [
            {"icon": "🍇", "label": "Sharing grapes with a friend", "correct": False},
            {"icon": "📕", "label": "Donating a torn book with missing pages", "correct": True},
            {"icon": "🪑", "label": "Inviting someone to sit with you", "correct": False},
            {"icon": "🙌", "label": "Helping carry books", "correct": False},
        ], "explanation": "Giving means sharing something that's still useful to someone else."}},
    ],
)

# --------------------------------------------------------------- Book Four
book(
    "confidence-with-class", "Confidence with Class", "Four",
    "The Charm Crew are getting ready for Talent Day. Some of them feel brave, and some feel butterflies. Confidence, it turns out, is something we can practice.",
    [
        P("classroom", ["ms-grace", "jordan", "maya", "cameron", "sofia", "elijah"], "Ms. Grace pinned a poster to the wall: TALENT DAY, NEXT FRIDAY!", [("cameron", "I'm going to do skateboard tricks!")]),
        P("classroom", ["maya"], "Maya stared at her notebook full of stories. Her stomach felt fluttery.", [("maya", "Maybe I'll just watch.")]),
        P("classroom", ["ms-grace", "maya"], "Ms. Grace knelt beside her.", [("ms-grace", "Nervous feelings are normal, Maya. Even brave people feel them.")]),
        P("classroom", ["ms-grace", "jordan", "maya", "cameron", "sofia", "elijah"], "Ms. Grace asked everyone to write five good things about themselves.", [("elijah", "Only five? I'll try.")], tip="Confidence starts with knowing your strengths."),
        P("classroom", ["maya"], "Maya wrote: kind, creative, a good listener, funny sometimes, a storyteller.", [("maya", "Huh. That's a pretty good list.")]),
        P("classroom", ["jordan", "elijah"], "Jordan finished first and read his list out loud.", [("jordan", "Fast, smart, strong, the best at soccer, the best at everything!")]),
        P("classroom", ["jordan", "elijah"], "Elijah looked down at his short list.", decision=(
            "What could Jordan do?",
            [("Keep saying he's the best at everything.", False, "Elijah closes his notebook. When one person brags, others can feel small."),
             ("Ask Elijah what's on his list and cheer him on.", True, "Elijah shares that he's a great artist. Jordan says, 'That's awesome!' and Elijah sits up taller."),
             ("Tell Elijah his list is too short.", False, "Elijah feels worse. Confidence grows when we lift each other up.")],
            "Real confidence doesn't need to put anyone down. It can lift others up too.",
        )),
        P("classroom", ["jordan", "elijah"], "Jordan turned to Elijah.", [("jordan", "What's on your list?"), ("elijah", "I'm a good artist. And I'm a good friend."), ("jordan", "Both are true!")]),
        P("hallway", ["ms-grace", "sofia", "cameron"], "The next morning, Ms. Grace talked about getting ready each day.", [("ms-grace", "Washing up, brushing our teeth and wearing clean clothes is a way of respecting ourselves.")], tip="Self-care is self-respect."),
        P("home", ["cameron"], "At home, Cameron rushed out the door with messy hair and yesterday's muddy shirt.", [("cameron", "Who cares? I'm just skateboarding!")]),
        P("hallway", ["cameron", "ms-grace"], "But on Talent Day, he wanted to look his best.", [("cameron", "Ms. Grace, should I wear my muddy shirt to perform?")]),
        P("hallway", ["cameron", "ms-grace"], "Ms. Grace smiled.", decision=(
            "What should Cameron wear on Talent Day?",
            [("The muddy shirt from yesterday.", False, "Cameron feels a bit uncomfortable on stage. Clean clothes help us feel ready."),
             ("Clean clothes that are right for the occasion.", True, "Cameron feels fresh and ready. He grins as he grabs his skateboard."),
             ("A fancy suit he can't move in.", False, "Cameron can't do his tricks! The right clothes fit the activity.")],
            "Choosing clean clothes that fit the occasion helps us feel confident and shows respect.",
        )),
        P("home", ["cameron"], "Cameron picked a clean T-shirt and combed his hair.", [("cameron", "Now I look like a real skateboarding star!")]),
        P("playground", ["sofia", "jordan"], "At recess, some older kids dared Jordan to climb over the fence.", [("jordan", "Uh...")]),
        P("playground", ["sofia", "jordan"], "Jordan's heart pounded. He didn't want to, but he didn't want to look scared either.", [("sofia", "You don't have to, Jordan.")]),
        P("playground", ["jordan", "sofia"], "Jordan stood tall.", [("jordan", "No, thanks. That's not safe. I'm going to play soccer instead."), ("sofia", "I'll come too!")], tip="Saying no to peer pressure is brave."),
        P("classroom", ["ms-grace", "jordan"], "Later, Jordan told Ms. Grace what happened.", [("ms-grace", "That took real confidence, Jordan. Saying no to something unsafe is what leaders do.")]),
        P("classroom", ["maya", "sofia"], "Maya practiced reading her story to Sofia. Sofia started to give ideas right away.", [("sofia", "You should change the ending, and the dragon should be purple, and...")]),
        P("classroom", ["maya", "sofia"], "Maya felt her voice get small. Then she remembered her list.", [("maya", "Thanks, Sofia, but I like my ending. Can you just listen first?"), ("sofia", "You're right. I'm listening.")], tip="You can share your opinion kindly."),
        P("classroom", ["maya", "ms-grace"], "Maya still felt butterflies.", [("maya", "Ms. Grace, can you help me practice?"), ("ms-grace", "Of course. Asking for help is a brave thing to do.")]),
        P("classroom", ["ms-grace", "maya"], "Ms. Grace showed her a trick.", [("ms-grace", "Stand tall, take three slow breaths, look at a friendly face, and begin.")], tip="Stand tall, breathe, look at a friendly face, begin."),
        P("library", ["jordan", "maya", "cameron", "sofia", "elijah"], "Finally, Talent Day arrived. The hall was full of families.", [("elijah", "So many people!")]),
        P("library", ["cameron"], "Cameron went first. He did three tricks and fell on the fourth.", [("cameron", "Oops! Let me try that again.")]),
        P("library", ["cameron"], "He tried again, and this time he landed it. Everyone cheered.", [("cameron", "Thank you, everyone!")]),
        P("library", ["elijah"], "Elijah showed his dragon drawings, one by one.", [("elijah", "This one is a friendly dragon who shares his treasure.")]),
        P("library", ["maya"], "Then it was Maya's turn. Her knees wobbled.", decision=(
            "What could Maya do to feel ready?",
            [("Run off the stage.", False, "Maya misses the chance to share her story. Nervous feelings pass if we give them a moment."),
             ("Stand tall, take three slow breaths and look at a friendly face.", True, "Maya sees Elijah smiling in the front row. She takes a breath, and begins."),
             ("Read super fast to get it over with.", False, "Nobody can understand the words. Slow and steady helps everyone hear.")],
            "Calm breathing and a friendly face can turn butterflies into bravery.",
        )),
        P("library", ["maya", "elijah"], "Maya took three slow breaths, found Elijah's smiling face, and began to read.", [("maya", "Once upon a time, a little dragon was afraid to fly...")]),
        P("library", ["maya", "ms-grace"], "When she finished, the room clapped and clapped.", [("ms-grace", "Bravo, Maya!"), ("maya", "I did it!")]),
        P("sunset", ["ms-grace", "jordan", "maya", "cameron", "sofia", "elijah"], "After the show, Ms. Grace gathered the Charm Crew.", [("ms-grace", "Confidence isn't about being the best. It's about believing in yourself and treating others with respect.")]),
        P("sunset", ["maya", "elijah"], "Maya hugged her notebook.", [("maya", "Next year, I'm going to read two stories."), ("elijah", "And I'll draw the pictures!")]),
    ],
    "Write or say five good things about yourself. Then share one of them with your grown-up and tell them why you're proud of it!",
    {"badge": "confidence", "number": 1},
    [
        {"type": "order_steps", "title": "Ready to perform", "prompt": "Put Ms. Grace's brave steps in order.", "config": {"steps": [
            "Stand tall", "Take three slow breaths", "Look at a friendly face", "Begin",
        ], "explanation": "That's how Maya turned butterflies into bravery."}},
        {"type": "choose_illustration", "title": "Ready for the day", "prompt": "Which choice shows self-respect?", "config": {"options": [
            {"icon": "👕", "label": "Clean clothes that fit the occasion", "correct": True},
            {"icon": "🟫", "label": "Yesterday's muddy shirt", "correct": False},
            {"icon": "🤵", "label": "A suit you can't move in for skateboarding", "correct": False},
        ], "explanation": "Clean clothes that fit the occasion help us feel ready."}},
        {"type": "true_false", "title": "Real confidence", "prompt": "Tap True or False for each one.", "config": {"statements": [
            {"text": "Confident people never feel nervous.", "answer": False, "explanation": "Everyone feels nervous sometimes, even brave people."},
            {"text": "Asking for help can be a brave thing to do.", "answer": True, "explanation": "Maya asked Ms. Grace to help her practice."},
            {"text": "Saying no to something unsafe is a sign of confidence.", "answer": True, "explanation": "Jordan said no to climbing the fence."},
        ]}},
        {"type": "match", "title": "Brave words", "prompt": "Match each moment to brave, kind words.", "config": {"pairs": [
            {"left": "🧗 Someone dares you to do something unsafe", "right": "No, thanks."},
            {"left": "😟 You're stuck on something", "right": "Can you help me?"},
            {"left": "🗣️ A friend talks over your idea", "right": "Can you listen first?"},
            {"left": "🎨 A friend shares their art", "right": "That's awesome!"},
        ], "explanation": "Confident words are kind and clear."}},
        {"type": "spot_the_mistake", "title": "Spot the mistake", "prompt": "Which of these is NOT confidence with class?", "config": {"options": [
            {"icon": "💪", "label": "Trying again after a fall", "correct": False},
            {"icon": "📣", "label": "Saying you're the best at everything", "correct": True},
            {"icon": "👏", "label": "Cheering for a friend", "correct": False},
            {"icon": "🙋", "label": "Sharing your opinion kindly", "correct": False},
        ], "explanation": "Real confidence doesn't need to brag. It lifts others up too."}},
    ],
)

# --------------------------------------------------------------- Book Five
book(
    "leaders-of-tomorrow", "Leaders of Tomorrow", "Five",
    "The Charm Crew have a big job: plan the academy's Garden Day. They're about to find out what being a leader really means.",
    [
        P("classroom", ["ms-grace", "jordan", "maya", "cameron", "sofia", "elijah"], "Ms. Grace had exciting news.", [("ms-grace", "The Charm Crew will plan Garden Day for the whole academy!")]),
        P("classroom", ["jordan"], "Jordan jumped up.", [("jordan", "I'll be the leader! I'll tell everyone what to do!")]),
        P("classroom", ["ms-grace", "jordan"], "Ms. Grace smiled.", [("ms-grace", "Leaders don't just give orders, Jordan. They listen, they help, and they set a good example.")], tip="Leaders listen, help and set an example."),
        P("classroom", ["jordan", "maya", "cameron", "sofia", "elijah"], "Everyone had ideas.", [("cameron", "A race!"), ("maya", "A story corner!"), ("sofia", "Flowers everywhere!"), ("elijah", "A painted sign!")]),
        P("classroom", ["jordan", "maya", "cameron", "sofia", "elijah"], "Jordan wanted to pick his own idea, a soccer game.", decision=(
            "How should the group decide?",
            [("Jordan picks, because he wants to be the leader.", False, "The others go quiet. When one person decides everything, people stop sharing ideas."),
             ("Everyone shares, then they choose together fairly.", True, "They vote and find a way to fit in a garden race, a story corner and a painted sign."),
             ("Whoever shouts loudest wins.", False, "Now everyone is shouting! Loud doesn't mean fair.")],
            "Fair decisions give everyone a voice. Good leaders make sure everyone is heard.",
        )),
        P("classroom", ["jordan", "maya", "cameron", "sofia", "elijah"], "Jordan took a breath.", [("jordan", "Let's all share, then vote."), ("sofia", "Great idea, Jordan!")]),
        P("classroom", ["jordan", "maya", "cameron", "sofia", "elijah"], "They made a plan: planting, a story corner, a garden relay and a big painted sign.", [("maya", "Everyone's idea made it in!")]),
        P("classroom", ["ms-grace", "elijah"], "Each person took a job. Elijah would paint the sign.", [("elijah", "I promise I'll finish it by Friday.")]),
        P("garden", ["cameron", "jordan"], "On Monday, they began. Cameron was in charge of the watering cans.", [("cameron", "I'll fill them later. First, skateboard break!")]),
        P("garden", ["cameron", "jordan", "sofia"], "But later, the seedlings were drooping. Nobody had watered them.", [("sofia", "Oh no, the little plants!")]),
        P("garden", ["cameron", "jordan", "sofia"], "Everyone looked at Cameron.", decision=(
            "What should Cameron do?",
            [("Say, \"It wasn't my job.\"", False, "The others feel let down, and the seedlings still need water."),
             ("Say, \"That was my job. I'm sorry. I'll water them now.\"", True, "Cameron grabs the watering cans. The seedlings perk up, and the team trusts him more."),
             ("Blame the hot weather.", False, "The excuse doesn't help the plants. Owning a mistake is the first step to fixing it.")],
            "Taking responsibility for a mistake, and fixing it, earns trust. That's accountability.",
        )),
        P("garden", ["cameron"], "Cameron filled every can and watered every seedling.", [("cameron", "That was my job. I'm sorry. I'll set a reminder so I don't forget again.")], tip="Own it, fix it, learn from it."),
        P("classroom", ["maya", "sofia"], "Maya found a beautiful idea for the story corner in Sofia's notebook.", [("maya", "Sofia, this is your idea. I'll tell everyone it came from you.")]),
        P("classroom", ["ms-grace", "maya", "sofia"], "At the planning meeting, Maya spoke up.", [("maya", "The reading tent was Sofia's idea!"), ("sofia", "Thanks, Maya!")], tip="Give credit to others."),
        P("classroom", ["elijah"], "On Thursday, Elijah's sign wasn't finished. He was tired, and his friends were going to play.", [("elijah", "I could finish it tomorrow morning...")]),
        P("classroom", ["elijah"], "But Elijah remembered his promise.", decision=(
            "What should Elijah do?",
            [("Go play and hope there's time tomorrow.", False, "In the morning, the paint isn't dry, and the sign isn't ready. A promise is hard to keep at the last minute."),
             ("Finish the sign, like he promised.", True, "Elijah paints the last letters. It's ready, and he feels proud."),
             ("Ask someone else to finish it without asking first.", False, "His friend is surprised and has no time. Promises are ours to keep.")],
            "Keeping a promise, even when it's hard, shows people they can count on you.",
        )),
        P("classroom", ["elijah", "jordan"], "Elijah stayed and painted the last letters. Jordan stayed to help hold the brushes.", [("jordan", "I'm your assistant today!"), ("elijah", "Thanks, Jordan.")]),
        P("garden", ["jordan", "maya", "cameron", "sofia", "elijah"], "Garden Day arrived. The sign was bright: WELCOME TO GARDEN DAY!", [("sofia", "Elijah, it's beautiful!")]),
        P("garden", ["cameron", "jordan"], "During the garden relay, Jordan's team lost.", [("cameron", "We win! We win!")]),
        P("garden", ["cameron", "jordan"], "Jordan felt grumpy, but he walked over to Cameron's team.", [("jordan", "Good game, everyone. That was fun!"), ("cameron", "Good game, Jordan. Rematch next year?")], tip="Good sportsmanship, win or lose."),
        P("garden", ["sofia", "elijah"], "Then Sofia saw an older kid tease a little one for spilling dirt.", [("sofia", "That's not okay.")]),
        P("garden", ["sofia", "ms-grace"], "Sofia didn't argue with the older kid. She went straight to Ms. Grace.", [("sofia", "Ms. Grace, someone needs help over there."), ("ms-grace", "Thank you for telling me, Sofia.")], tip="Speak up safely: tell a trusted adult."),
        P("garden", ["sofia", "elijah"], "Sofia and Elijah helped the little one plant a flower.", [("elijah", "Everybody spills dirt sometimes. Look, mine's crooked too!")]),
        P("garden", ["maya"], "In the story corner, Maya read to a group of younger kids.", [("maya", "And the little dragon learned that leaders help others fly.")]),
        P("garden", ["ms-grace", "jordan"], "Jordan noticed that the trash was piling up. Nobody had asked him, but he picked up a bag.", [("jordan", "Who wants to help me clean up?")]),
        P("garden", ["jordan", "maya", "cameron", "sofia", "elijah"], "One by one, everyone joined in. Soon the garden sparkled.", [("cameron", "Team Clean-Up!")]),
        P("garden", ["ms-grace", "jordan"], "Ms. Grace walked over to Jordan.", [("ms-grace", "Do you know what I saw today? A real leader. You listened, you helped, and others followed your example.")]),
        P("garden", ["ms-grace", "jordan", "maya", "cameron", "sofia", "elijah"], "Ms. Grace looked at all of them.", [("ms-grace", "Every one of you led today, in your own way: by being honest, keeping promises, giving credit, and helping.")]),
        P("sunset", ["ms-grace", "jordan", "maya", "cameron", "sofia", "elijah"], "The Charm Crew stood together and said their pledge.", [("jordan", "I will be kind, honest and respectful."), ("maya", "I will listen and help others."), ("elijah", "I will keep my promises.")]),
        P("sunset", ["ms-grace", "jordan", "maya", "cameron", "sofia", "elijah"], "As the sun set over the garden, Ms. Grace smiled.", [("ms-grace", "You are the leaders of tomorrow. And tomorrow starts today.")]),
    ],
    "Lead a family-approved activity, like a game or a cleanup, and make sure everyone gets a turn and a voice. Then tell your grown-up how it went!",
    {"badge": "leadership", "number": 1},
    [
        {"type": "choose_illustration", "title": "Choosing fairly", "prompt": "Which is the fairest way for a group to decide?", "config": {"options": [
            {"icon": "👑", "label": "One person decides everything", "correct": False},
            {"icon": "🗳️", "label": "Everyone shares ideas, then votes", "correct": True},
            {"icon": "📢", "label": "Whoever shouts loudest wins", "correct": False},
        ], "explanation": "Fair decisions give everyone a voice."}},
        {"type": "order_steps", "title": "Fixing a mistake", "prompt": "Put the steps for owning a mistake in order.", "config": {"steps": [
            "Say it was your job", "Say sorry", "Fix it", "Plan how to do better next time",
        ], "explanation": "Own it, fix it, learn from it, just like Cameron."}},
        {"type": "true_false", "title": "Leaders of tomorrow", "prompt": "Tap True or False for each one.", "config": {"statements": [
            {"text": "Leaders only give orders.", "answer": False, "explanation": "Leaders listen, help and set a good example."},
            {"text": "Saying 'good game' after losing is good sportsmanship.", "answer": True, "explanation": "Jordan congratulated the other team."},
            {"text": "If someone is being mistreated, telling a trusted adult is a safe way to help.", "answer": True, "explanation": "Sofia went straight to Ms. Grace."},
        ]}},
        {"type": "match", "title": "Leader moments", "prompt": "Match each moment to what a leader does.", "config": {"pairs": [
            {"left": "🤝 You made a promise", "right": "Keep it"},
            {"left": "💡 A friend had a great idea", "right": "Give them credit"},
            {"left": "🥀 You forgot your job", "right": "Own it and fix it"},
            {"left": "🗑️ The garden needs cleaning", "right": "Start helping"},
        ], "explanation": "Leaders are honest, dependable and helpful."}},
        {"type": "spot_the_mistake", "title": "Spot the mistake", "prompt": "Which of these is NOT what a good leader does?", "config": {"options": [
            {"icon": "👂", "label": "Listening to everyone's ideas", "correct": False},
            {"icon": "🙅", "label": "Blaming others for your mistake", "correct": True},
            {"icon": "🎨", "label": "Keeping a promise", "correct": False},
            {"icon": "🧹", "label": "Helping clean up without being asked", "correct": False},
        ], "explanation": "Leaders take responsibility. That's how they earn trust."}},
    ],
)
print("ok")
