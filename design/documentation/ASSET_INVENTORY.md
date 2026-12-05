# Asset inventory and production plan

Status on 4 December 2026. The approved logo is the only finished artwork. Everything else is a code-drawn stand-in that renders today and will be replaced slot by slot. The owner approved generating art with OpenAI's image API under a $30 cap (decision card, 4 December 2026); character sheets are approved first, then everything else is made from them.

## Style line (start every prompt with it)

> Premium 3D animated children's film style, soft rounded shapes, bright natural sunlight, baby blue sky with soft white clouds, sunshine yellow and baby blue color accents, warm friendly expressions, clean detailed rendering, soft shadows, no text, no logos, original characters.

## Existing

| Asset | Where | Status |
| --- | --- | --- |
| Sticker logo, transparent | `public/brand/growing-up-academy-logo-sticker.png` | Approved. Never alter |
| Kids logo on white | `public/brand/growing-up-academy-logo-kids.png` | Approved, link previews |
| Charm Crew (6) | `src/components/crew.tsx` | Code-drawn draft |
| Avatar parts | `src/components/avatar.tsx` | Code-drawn, working |
| Icons (16) | `src/components/gua/icons.tsx` | Code-drawn stand-ins |
| Academy, meadow, dining room | `src/components/gua/scenery.tsx` | Code-drawn stand-ins |
| Campus map buildings | `src/app/student/learning/page.tsx` | Code-drawn draft |
| Charm School Kids book covers | none | **Owner to supply the real covers** |

## Batch 1: student dashboard (16 pieces)

| Slot | Size and format | Prompt after the style line |
| --- | --- | --- |
| Character sheet: Jordan, 12 | 2048 x 2048 PNG, transparent | Turnaround sheet of Jordan, a confident 12-year-old Black boy with short curly dark hair, warm brown skin, blue hoodie with a small yellow star, jeans, white sneakers; front, three-quarter, side and back views plus six expressions; full body; plain white background |
| Character sheet: Maya, 11 | same | Maya, a creative 11-year-old girl with light brown skin, big curly dark hair with a yellow bow, coral top, purple leggings |
| Character sheet: Cameron, 10 | same | Cameron, an energetic 10-year-old boy with fair skin, freckles, spiky ginger hair, blue cap, teal T-shirt |
| Character sheet: Sofia, 12 | same | Sofia, an expressive 12-year-old Latina girl with tan skin, long dark ponytail, golden yellow top, navy skirt |
| Character sheet: Elijah, 9 | same | Elijah, a kind, shy 9-year-old Black boy with deep brown skin, round glasses, sky blue sweater, holding books |
| Character sheet: Ms. Grace | same | Ms. Grace, a warm, stylish Black woman mentor in her thirties, hair in a neat bun, navy blazer with a gold brooch |
| Dashboard sky with academy | 2400 x 900 WebP (+1200 wide) | Wide panoramic scene: a cheerful cream and pale yellow academy building with blue roofs, a golden dome with a smiling sun and a flag, on a green hill with round trees and flower beds, big blue sky with soft clouds; the left 40 percent is open sky for text |
| Meadow footer | 2400 x 400 PNG, transparent top | A strip of green grass with yellow, pink and white daisies and small blue flowers along the bottom edge, transparent above |
| Continue Learning: dinner table | 1200 x 800 WebP | Jordan (from his sheet) sitting at a set dining table, smiling, thumbs up, warm home dining room with window light |
| Navigation icons (7) | 256 x 256 PNG, transparent | One glossy 3D icon of a [house / open book / gold star / gold trophy / family of three / gear / lavender lotus], baby blue and sunshine yellow, centered |
| Shortcut icons (4) | 512 x 512 PNG, transparent | One chunky glossy 3D icon of a [stack of three books / open storybook with sparkles / blue game controller / gold trophy with a star] |

## Batch 2: student pages (about 60)

- Environments, 2400 x 1350 WebP: classroom; storybook library with tall wooden shelves; games arcade; trophy room with columns and display cases; Calm Corner room with cushions and plants in lavender and baby blue; graduation stage with blue and yellow curtains; winding Growth Journey road over hills to the academy; home kitchen and living room for real-world challenges; Every Ability learning room; Money Lab shop counter.
- Course icons, 512 x 512 PNG: 14 programs and 10 Every Ability courses.
- Game tiles, 512 x 512 PNG: 10 (see My Games).
- Character poses, 1200 x 1600 PNG transparent: 6 characters x 10 poses (welcoming, celebrating, reading, learning, thinking, encouraging, playing, helping, graduating, demonstrating).

## Batch 3: parent, public, admin, Every Ability (about 45)

- Homepage hero (2400 x 1400), parent and child at a laptop (1200 x 1400).
- Six Every Ability characters on sheets, shown with dignity: a wheelchair user, a child with a hearing aid, a child with sound-reducing headphones, a child using a communication tablet, a child with glasses and a cane, a child with Down syndrome.
- Routine cards (12), Calm Corner activities (5), 20 badge designs (512 x 512), certificate frame.

## Every Ability Crew (6 draft characters)

Character sheets and painting notes: [EVERY_ABILITY_CREW.md](EVERY_ABILITY_CREW.md). Code-drawn drafts in `src/components/crew.tsx` (`EA_CREW`); staff preview at `/admin/characters/every-ability`. Paint them together with the original Crew once the owner approves the sheets.

## Delivery

Originals go in `design/characters/` and `design/environments/`; optimized WebP or PNG copies in `public/art/` with responsive sizes. Each piece is labeled draft until the owner approves it.
