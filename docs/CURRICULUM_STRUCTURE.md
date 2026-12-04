# Curriculum structure

All curriculum is data in the database, edited in the admin center. Nothing educational is hardcoded in pages.

## Hierarchy

```
Program (e.g. Charm School)            release state: available | coming later | hidden
 └─ offered to Divisions               Junior 7-9, Intermediate 10-13, Senior 14-17
 └─ Course (e.g. First Impressions)
     └─ Module (optional grouping)
         └─ Lesson                     ordered blocks: paragraph, tip, question; estimated minutes
             └─ Activities             quiz, matching, sorting, scenario... (engine in Phase Two)
Storybook ── pages (layered: text, speaker, narration, illustration, interactions)
Campus location ── links to a program or a feature (welcome, library, achievements, trophies, graduation)
Learning path ── ordered steps across lessons, books and achievements
```

Every content row has a workflow status (draft, in review, scheduled, published, archived) and an `is_sample` flag. The public and children see only published content.

## Divisions

| Division | Ages | Status | Theme |
| --- | --- | --- | --- |
| Junior | 7 to 9 | launched | brightest, larger text |
| Intermediate | 10 to 13 | launched | calmer, standard text |
| Senior | 14 to 17 | not launched (Phase Six) | more mature |

A child's division is chosen from the birth year. Teenagers use the Intermediate Division until Senior opens.

## Programs (seeded)

| Program | State | Premium |
| --- | --- | --- |
| Charm School | available | no (free) |
| Money Masters, Confidence Academy, Emotional Intelligence, Digital Citizenship, Everyday Independence, Leadership Academy, Young Entrepreneurs, Healthy Habits, Friendships and Relationships, Safety and Awareness, Resilience and Mindset, Community and Compassion | coming later | yes |
| Preparing for Life | hidden | yes |

## What exists today (all sample content)

- Course **First Impressions** in Charm School with three sample lessons: Hello and Welcome, The Magic Words, Introducing Yourself.
- Five sample storybook entries for *Charm School Kids: The Art of Growing Up*: The First Class, A Seat at the Table, A Heart of Gold, Confidence with Class, Leaders of Tomorrow. Interactive reading arrives in Phase Two.
- **The Official Achievement Handbook**: ten badges (Manners, Dining, Golden Heart, Respect, Responsibility, Confidence, Integrity, Gratitude, Self-Control, Leadership) and the 100 achievements from the brief, all in **draft** until the owner approves them. Levels: Bronze 30, Silver 60, Gold 100 approved achievements.
- 14 campus locations, from the Welcome Hall to the Graduation Auditorium.
- Two sample parent resources.

## Achievements and badges

1. A child starts a challenge and, when done, sends it to a grown-up with an optional reflection.
2. An adult in the household approves it or asks for more practice, with an optional note.
3. The database awards the badge once the badge's required number of achievements is approved, and a level once enough achievements are approved overall. Clients cannot write awards.
4. Parents can adapt a challenge for a particular child (`achievement_adaptations`).

## Adding a program, course or lesson

See ADMIN_USER_GUIDE. In short: add the course and lessons on the program page in the admin, write the lesson text, submit for review, and a reviewer publishes. Set the program to "available" on campus when it is ready.
