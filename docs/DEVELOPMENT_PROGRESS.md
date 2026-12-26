# Development progress

Updated 2026-12-05. "Done" means implemented **and** covered by a passing test. "Built, not yet tested" means the code exists and builds but has no automated test yet. Nothing is deployed.

## Every Ability, Phase Three part 2: talk boards, goal steps, printables (2026-12-05)

| Area | Status | Notes |
| --- | --- | --- |
| Talk boards (builder, templates, child board, print) | Done | Database, unit and E2E tested |
| Goal milestones (parent steps, child view) | Done | Database, unit and E2E tested |
| Printables hub (goal chart, picture cards) | Done | E2E tested |
| Inclusive Crew drafts | Not started | Needs Jay's approval of the art approach |

## Every Ability, Phase Three part 1: all ten courses (2026-12-05)

| Area | Status | Notes |
| --- | --- | --- |
| Seven more courses (42 DRAFT lessons with simplified versions and quizzes) | Done | Unit tests validate every lesson, variant and quiz plus the safety wording; E2E opens a Safe and Strong lesson |
| Every Ability Handbook complete (10 badges, 100 DRAFT challenges) | Done | Database and unit tested |
| Growth Journey suggests the new courses | Done | Unit tested |
| Talk boards, goal milestones, printables, inclusive Crew drafts | Not started | Phase Three part 2 |

## Every Ability, Phase Two: first three courses (2026-12-04)

| Area | Status | Notes |
| --- | --- | --- |
| My Everyday Life, Social Stars, Understanding My Feelings (18 DRAFT lessons with simplified versions and quizzes) | Done | Unit tests validate every lesson, variant and quiz; E2E opens a lesson |
| Free first lesson per course, rest Premium | Done | Database and E2E tested |
| Social stories, story library, parent picks | Done | Database and E2E tested |
| Routine builder, templates, First–Then, printable schedule | Done | E2E tested (build, reorder, save, print) |
| Child routine ticks per day | Done | Database and E2E tested |
| Every Ability Handbook, first 30 DRAFT challenges | Done | Database and unit tested |
| How-it-was-done on approvals | Built | Database check tested; approval form not yet E2E tested |
| Reviewer sign-off of the draft content | Not started | Needs named reviewers |

## Every Ability, Phase One: inclusive foundation (2026-12-04)

| Area | Status | Notes |
| --- | --- | --- |
| Approved palette (baby blue, white, sunshine yellow) | Done | PR #22 |
| Learning profiles, presets, support levels, goals | Done | Database (27 assertions), unit and E2E tested |
| Platform-wide display settings (text size, spacing, readable font, contrast, motion, backgrounds, large targets) | Done | E2E tested for text size, contrast, motion; others by unit test of the attributes |
| Comfort controls on every student page, break reminder | Done | E2E tested (sound off, stop moving, take a break); reminder built, not yet tested |
| Calm Corner | Done | E2E tested |
| Simple home screen, My goals | Done | E2E tested |
| Lesson versions and one-step-at-a-time lessons | Done | E2E tested (child and editor) |
| Review sign-offs | Done | Database tested; reviewer form built, not yet E2E tested |
| Automated accessibility checks (axe, WCAG 2.2 A/AA rules) | Done for the new pages | No serious or critical issues on parent settings, simple home, campus, Calm Corner, adapted lesson. Manual screen reader testing still required |

See `docs/EVERY_ABILITY.md`.

## Phase One: platform foundation

| Area | Status | Notes |
| --- | --- | --- |
| Private repository, CI workflow, `.env.example` | Done | CI added; first run happens on the pull request |
| Brand implementation (approved logo unaltered, palette, fonts) | Done | No favicon or app icon until a derivative is approved |
| Design system (tokens, components, division themes, reduced motion, text size) | Done | |
| Public website (all brief pages, demo, QR redirects) | Done | Built and rendered; homepage checked at iPad size; legal pages marked draft for review |
| Contact and school inquiry forms | Built, not yet tested | Store support tickets; honeypot and rate limit (limiter tested on sign-in) |
| Parent registration, sign-in, sign-out, password reset | Done | E2E tested (sign-up, sign-in); reset email verified only locally |
| Consent architecture | Done | Database-enforced, E2E and database tested. Launch method needs approval |
| Child profiles (nickname rules, birth year, avatar, interests, edit, delete) | Done | E2E and unit tested |
| Plan child-profile limit | Done | Database and E2E tested |
| Child mode (open, guard, password exit) | Done | Restricted child session: parent signed out on the device, token limited to child actions. Database and E2E tested |
| Student campus (data-driven map, list alternative, building states) | Done | E2E tested at iPad size; sample map art |
| Lesson reader and progress | Done | E2E tested |
| Real-world challenges and parent approvals | Done | Workflow built and database tested; handbook achievements are drafts, so children see none until published |
| Badge and level awards | Done | Database trigger, database tested |
| Trophy room | Built, not yet tested | Renders awards; certificates planned |
| Parent dashboard, calendar, resources, printable checklists, settings | Dashboard done; others built, not yet tested | Dashboard E2E tested; calendar and checklists verified by build only |
| Data export, child deletion, account deletion | Built, not yet tested | Built; export and account deletion not yet covered by an automated test |
| Admin center with two-step sign-in | Done | E2E tested (enroll, verify, role limits) |
| Curriculum management (workflow, versions, rollback) | Editor workflow done; reviewer publish and rollback built, not yet tested | E2E tested for editors |
| Campus, characters, plans, flags, QR, media queue, brand assets, support, audit log | Built, not yet tested | Built; QR and plans not yet covered by an automated test |
| Subscription infrastructure (Stripe test mode) | In progress | Webhook logic tested against the local database; checkout and portal need a Stripe test account to test end to end |
| Media management | In progress | Production queue and asset approval done; file uploads to storage planned |
| Security headers and CSP | Done | Verified in the end-to-end run (pages work under the policy) |
| Rate limiting and bot protection | Done (managed challenge not added) | Sign-in, sign-up, reset, contact, child-mode exit; honeypots on sign-up and contact. Sign-in limit E2E tested, limiter database tested |
| Storybook reader (Phase Two) | Done | Page turns (none with reduced motion), read by myself, read to me with word highlighting, speed, text size, transcript, full screen, swipe and arrow keys, decision moments with kind retries, place saved after every page. E2E tested except narration audio (needs a device voice) |
| All five Charm School storybooks | Built, sample | Each has 2 intro pages, 30 story pages with dialogue, 3 to 4 decision moments and a challenge page linked to a handbook challenge. **Sample text written for development, not approved.** Placeholder art (character tokens in signature colors). Source: `supabase/content/*.json` |
| Narration | Built, stand-in voices | Every Crew line (storybooks, Academy World adventures) plays the character's own recording from `public/voices/` (docs/VOICES.md); other text uses the device's own voices. ElevenLabs voices Jay picked for all six characters |
| Visual quizzes (5 per book, 25 in all) | Done, sample | Pick the picture, true or false, put steps in order, match, spot the mistake, and a tap-to-place table-setting game (Book Two). Results saved per child, retries counted, never penalized. E2E tested |
| All 100 challenges and 10 badges | Done, sample wording | Titles are the handbook's approved copy; instructions and reflection questions are sample text. Published in the local seed only |
| Bronze, Silver and Gold levels | Done | Awarded by the database (30, 60, then all 100 and every badge). Database tested |
| Certificates | Done | Issued by the database with each badge and level, with a serial number; trophy room lists them; parents print them (nickname only). Database and E2E tested |
| Virtual graduation | Done | Graduation Auditorium shows progress; at Gold the child gets a ceremony (welcome, pledge, diploma, confetti off with reduced motion) and a Charm School Diploma. E2E tested |
| Parent view of reading and quizzes | Done | Child profile page. E2E tested |
| Book companion page and QR (`/q/b1`) | Done | Uses the same quiz games, no account, nothing saved. E2E tested |
| Money Masters program (sample) | Done | 3 courses, 10 sample lessons (needs and wants, saving, savings goals, budgeting, spending wisely, banks, interest, scams), one quiz each. Premium. E2E tested |
| Money Lab simulator, Coin Jar Challenge (sample) | Done | Pretend coins only: earn with jobs (once a day), sort into spend, save and share jars, shop needs and wants, save toward a goal, share with a cause. Saved per child. Unit, database and E2E tested |
| Money Masters challenges and badge (sample wording) | Done | 10 challenges, counted on their own: they never count toward Charm School levels or graduation |
| Confidence Academy program (sample) | Done | Confidence Center: 3 courses, 10 sample lessons (strengths, confidence without bragging, kind self-talk, introducing yourself, speaking to a group, asking for help, standing up for yourself, facing fears, feedback, trying again), a picture game each, and a badge with 10 sample challenges. Premium. Database, unit and E2E tested |
| Emotional Intelligence program (sample) | Done | Emotional Intelligence Center: 3 courses (Name Your Feelings, Calm and in Control, Understanding Others), 10 sample lessons (naming feelings, body clues, all feelings are okay, anger, frustration, calm-down toolbox, empathy, reading faces, working out disagreements, real apologies), a picture game each, and a badge with 10 sample challenges. Big feelings always point to a trusted grown-up. Premium. Database, unit and E2E tested |
| Digital Citizenship program (sample) | Done | Digital Safety Center: 3 courses (Safe Online, Kind Online, Balanced and Smart), 10 sample lessons (private information, people online, passwords, pop-ups, cyberbullying, digital footprint, kind comments, screen-time balance, checking what is true, AI helpers), a picture game each, and a badge with 10 sample challenges. Safety lessons always point to a trusted grown-up. Premium. Database, unit and E2E tested |
| Everyday Independence program (sample) | Done | New Independence Workshop building on campus: 3 courses (My Space, My Time, Kitchen Helper), 10 sample lessons (making the bed, organizing, laundry helper, morning routine, using time wisely, ready for school, kitchen safety, making a sandwich, measuring and pouring, clean-up crew), a picture game each, and a badge with 10 sample challenges. Kitchen lessons always keep a grown-up there. Premium. Database, unit and E2E tested |
| Leadership Academy program (sample) | Done | Leadership Hall: 3 courses (Lead Yourself, Lead by Example, Lead Together), 10 sample lessons (owning mistakes, telling the truth, keeping promises, being the example, helping without being asked, fair choices, teamwork, every voice counts, solving team problems, encouraging others), a picture game each, and a badge with 10 sample challenges. Premium. Database, unit and E2E tested |
| Young Entrepreneurs program (sample) | Done | Entrepreneur Center: 3 courses (Big Ideas, Business Math, Running Your Business), 10 sample lessons (spotting problems, problem to idea, customers, money in and out, profit, fair prices, customer service, honest advertising, a simple business plan, selling safely), a picture game each, and a badge with 10 sample challenges. Business math uses pretend coins; selling always happens with a trusted grown-up. Premium. Database, unit and E2E tested |
| Healthy Habits program (sample) | Done | New Wellness Center building on campus: 3 courses (Clean and Healthy, Fuel Your Body, Move and Rest), 10 sample lessons (handwashing, teeth, staying fresh, rainbow plate, water, everyday and sometimes foods, moving, sleep, wind-down routine, feeling unwell), a picture game each, and a badge with 10 sample challenges. General wellness only, no diet talk; medicine only from a grown-up. Premium. Database, unit and E2E tested |
| Friendships and Relationships program (sample) | Done | New Friendship Lounge building on campus: 3 courses (Making Friends, Healthy Friendships, Friendship Troubles), 10 sample lessons (making a friend, being a good friend, including others, kind friendships, saying no to pressure, my boundaries, respecting others' boundaries, making up, unkind behavior and bullying, my trusted grown-ups), a picture game each, and a badge with 10 sample challenges. Body-safety and bullying lessons always point to a trusted grown-up. Premium. Database, unit and E2E tested |
| Safety and Awareness program (sample) | Done | New Safety Station building on campus: 3 courses (Safe Grown-Ups, Out and About, Emergencies), 10 sample lessons (safe helpers, tricky situations, surprises and secrets, crossing the street, if you get lost, car and bike safety, what an emergency is, calling 911 (practice only, never the real number), knowing your information, fire safety), a picture game each, and a badge with 10 sample challenges. Every lesson points to a trusted grown-up. Premium. Database, unit and E2E tested | |
| Resilience and Mindset program (sample) | Done | New Growth Tower building on campus: 3 courses (Growing My Brain, Keep Going, Goals and Good Habits), 10 sample lessons (the power of yet, mistakes help us learn, bouncing back, keep trying, waiting patiently, asking for help, setting a goal, kind words to myself, building good habits, proud of my effort), a picture game each, and a badge with 10 sample challenges. Premium. Database, unit and E2E tested | |
| Community and Compassion program (sample) | Done | Kindness Garden building on campus now open: 3 courses (Caring for Others, My Community, Caring for Our World), 10 sample lessons (walking in their shoes, little helpers, the joy of giving, community helpers, volunteering together, different and together, reduce reuse recycle, kind to animals and nature, thank you every day, I can make a difference), a picture game each, and a badge with 10 sample challenges. Giving and volunteering always happen with a grown-up. Premium. Database, unit and E2E tested | |
| My Games: six mini games (sample wording) | Done | Manners Match, Responsibility Challenge, Friendship Builder, Safety Explorer, Emotion Explorer and Leadership Quest at `/student/games/<name>`. Tap only, no timers, no losing, read aloud with the device voice, free on every plan. Nothing is saved, so they add no stars or progress. Content in `src/lib/games/`, screens in `src/components/games/`. Unit and E2E tested |
| Program buildings link to their own challenges | Done | Any program with its own badge shows a "See the challenges" card |
| Background music, sound effects, animated characters | Planned | Need licensed or original audio and approved art |
| Storybook editing in the admin center | Planned | Pages live in `supabase/content/*.json` and the database for now |
| Picture PIN for children | Planned | Optional, column exists |
| Email notifications (approvals, weekly report, reminders) | Planned | Preferences stored; no email provider connected |
| Localization | Planned | Table exists; English only |
| Institutions | Planned | Tables exist behind a flag |
| Kid-friendly look: cartoon Charm Crew, playful campus map, rounded buttons and Fredoka headings in the child area and public site | Done (draft art) | Characters are placeholders until approved art arrives; parent and admin areas keep the calmer style |
| Private preview password gate | Done, tested locally | Set `PREVIEW_PASSWORD` on the host. Not yet deployed anywhere |

## Needs the owner's approval

- Decisions 5 to 12 in the proposal (palette finalization, character art, voices, consent method, legal review, market, prices, domain and marketing budget).
- Any logo derivative (favicon, app icon, light version).
- Publishing the handbook achievements beyond the first 20 sample ones, and approving the sample wording.
- The sample *First Class* story text, quiz wording and challenge wording.
- The Confidence Academy sample lessons, picture games and challenge wording (also marked available in the local seed for review).
- The Emotional Intelligence sample lessons, picture games and challenge wording (also marked available in the local seed for review).
- The Digital Citizenship sample lessons, picture games and challenge wording (also marked available in the local seed for review). Its online-safety advice should be reviewed by someone qualified before launch.
- The Everyday Independence sample lessons, picture games and challenge wording (also marked available in the local seed for review).
- The Leadership Academy sample lessons, picture games and challenge wording (also marked available in the local seed for review).
- The Young Entrepreneurs sample lessons, picture games and challenge wording (also marked available in the local seed for review).
- The Healthy Habits sample lessons, picture games and challenge wording (also marked available in the local seed for review).
- The Friendships and Relationships sample lessons, picture games and challenge wording (also marked available in the local seed for review).
- The Safety and Awareness sample lessons, picture games and challenge wording (also marked available in the local seed for review).
- The Resilience and Mindset sample lessons, picture games and challenge wording (also marked available in the local seed for review).
- The Community and Compassion sample lessons, picture games and challenge wording (also marked available in the local seed for review).
- The wording of the six My Games mini games (`src/lib/games/`). Safety Explorer should be reviewed by a child-safety professional before launch.
- The Money Masters sample lessons, quizzes, simulator items and challenge wording. The seed marks Money Masters as available so it can be reviewed locally; set it back to "coming later" in the admin center if it is not approved before launch.
- The draft cartoon looks of the Charm Crew and the draft campus map.
- Where to host the private preview (Vercel's free plan is non-commercial only).
- Paid services, public deployment and live billing.

## Next

Approved art and recorded voices once decisions 6 and 7 are made, the owner's review of all sample wording, the admin storybook editor, and lessons for the Dining and Golden Heart modules.
