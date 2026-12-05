# Growing Up Academy design system

**All Growing Up Academy pages, components, features, and future development must follow the approved Growing Up Academy design references and centralized design system. Do not introduce unrelated visual styles or generic interface templates.**

This is the central design instruction document (owner's master prompt, 4 December 2026, section 43). The approved references live in `design/references/`. The live component preview is at `/admin/design-system` (staff only).

## 1. Approved references

| File | What it is | How to use it |
| --- | --- | --- |
| `design/references/01-student-dashboard.png` (1672 x 941) | The simplified student dashboard | **Primary reference.** Wins wherever references disagree: navigation, layout, type, colors, buttons, cards, density |
| `design/references/02-ui-showcase-1.png` | 20 panels: home, registration, onboarding, plan, learning, classroom, library, reader, games, journey, challenges, trophies, avatar, Every Ability, routines, Calm Corner, parent, graduation, admin, devices | Page-by-page layout reference |
| `design/references/03-ui-showcase-2.png` | 16 panels, same pages with a top icon bar | Tablet and alternative layouts |

Sample names, numbers and book titles in the references are placeholders. Always show real data and the real Charm School Kids titles.

## 2. Rules for every page

1. Build from `src/components/gua/` and the `gua-*` classes in `src/app/globals.css`. Never hard-code a new color, font, radius or shadow in a page.
2. One clear purpose and one sunshine yellow primary button per screen. Progressive disclosure: show what is needed now; put the rest one tap away.
3. Real data only. Development samples live only in `src/app/design-fixtures/` (needs `DESIGN_FIXTURES=on`, never set on the preview or live site).
4. Every visible button works, opens a real page, or says "Coming soon".
5. Status is never shown by color alone: a check plus words.
6. Text is real text, never baked into artwork.
7. Every component honors the learning-profile attributes: reduced motion, high contrast, simple backgrounds, readable font, text size, large targets.
8. No public profiles, child-to-child messaging, prices or purchases in the child's area. No fabricated testimonials or statistics.
9. Legal, billing and security pages stay calm and professional.

## 3. Colors

Defined in `@theme` in `src/app/globals.css` as `--color-gua-*`.

| Token | Hex | Use | Contrast on white |
| --- | --- | --- | --- |
| `gua-baby` | #87D7FA | Card rims, borders, progress start | decoration only |
| `gua-sky` | #38BDF8 | Fills, icons | 2.1:1, never text |
| `gua-sun` | #FFD629 | Primary buttons, active navigation | fill |
| `gua-sun-bright` | #FFE65C | Button and tab highlight | fill |
| `gua-academy` | #102D80 | Headings and body text | 12.3:1 (8.7:1 on sunshine) |
| `gua-academy-soft` | #3A5A9F | Secondary text | 6.7:1 |
| `gua-link` | #0A6FC9 | Links, program names | 5.1:1 |
| `gua-soft-blue` | #DDF3FF | Tiles, dividers | fill |
| `gua-pale-yellow` | #FFF4C5 | Tiles, highlights | fill |
| `gua-success` / `-ink` | #22A447 / #146B2E | Completed | ink 6.6:1 |
| `gua-lavender` / `-ink` | #C9B8F5 / #5B3FA8 | Calm Corner, wellness | ink 7.7:1 |
| `gua-pink` / `-ink` | #FFC7DD / #A33162 | Kindness | ink 6.6:1 |
| `gua-gold` / `-ink` | #F5B700 / #8A5C00 | Trophies | ink 5.8:1 |

Older token names (`navy`, `royal`, `sun`, `sky`...) still exist for pages not yet redesigned. Do not use them in new work.

## 4. Typography

| Role | Font | Size desktop / phone |
| --- | --- | --- |
| Greeting | Fredoka 700 | 54 / 37 px |
| Page title | Fredoka 700 | 45 / 35 px |
| Card title | Fredoka 700 | 30 / 26 px |
| Body | Nunito 600 | 18 / 17 px |
| Labels, navigation | Nunito 800 or Fredoka 600 | 18-22 px |
| Smallest text | Nunito 600 | 15 px |

Chosen after comparing Fredoka, Nunito, Baloo 2 and Quicksand with the dashboard reference: its headings are a heavy rounded sans (Fredoka 700 matches), its body a softer rounded sans (Nunito matches). Parent and admin areas use Nunito 800 headings for a more grown-up feel. Atkinson Hyperlegible remains for the readable-font setting.

## 5. Shape, depth and motion

- Radius: cards 28 px (`--radius-gua-card`), tiles 20 px, buttons and navigation fully round.
- Cards: white at 92% with a 3 px baby blue rim and `--shadow-gua-card`.
- Buttons: glossy gradient with a darker lower lip that presses in (150 ms).
- Motion: hover 200-250 ms, entrances 400 ms, the greeting wave twice. All motion stops with reduced motion or the in-app "Stop moving". No autoplay sound.

## 6. Layout and breakpoints

| Name | Width | Student navigation |
| --- | --- | --- |
| phone | under 640 px | Bottom bar: Home, Learn, Achievements, My Family. Calm Corner under the header |
| `tab:` | 640-1099 px | Icon bar under the logo; Calm Corner button below it. iPad landscape (1024) is tested first |
| `desk:` | 1100 px and up | Left sidebar (300 px) with logo, six items, Calm Corner |

## 7. Components (`src/components/gua/`)

| Component | File | Purpose |
| --- | --- | --- |
| `Icon`, `IconDefs` | `icons.tsx` | Code-drawn 3D-style icons. `IconDefs` is rendered once in the root layout |
| `AcademySky`, `Meadow`, `DiningScene` | `scenery.tsx` | Scenery stand-ins until painted art |
| `AcademyButton`, `AcademyActionButton` | `ui.tsx` | Sun (primary), blue, white; `sm` size |
| `GlassCard`, `TabHeader` | `ui.tsx` | Card and its yellow tab title |
| `ProgressBar`, `CheckRow`, `StarBalance`, `ShortcutTile`, `PageTitle`, `EmptyState` | `ui.tsx` | Shared pieces |
| `SidebarNav`, `TabletNav`, `PhoneNav`, `CalmCornerButton` | `student-nav.tsx` | Student navigation |
| `StudentShellView` | `student-shell.tsx` | The student frame |
| `StudentDashboardView` | `student-dashboard.tsx` | The approved dashboard |

## 8. Characters and illustration

- The Charm Crew (Jordan, Maya, Cameron, Sofia, Elijah, Ms. Grace) must look the same everywhere. Personalities: `docs/CHARACTER_BIBLE.md`.
- Today's characters and scenery are code-drawn stand-ins. Painted art replaces them one slot at a time; see `design/documentation/ASSET_INVENTORY.md` for every missing piece with its prompt and size.
- New art is generated from approved character sheets only, labeled draft until the owner approves it, and stored under `design/characters/` or `design/environments/` with an optimized copy in `public/art/`.
- Formats: SVG for icons drawn in code, transparent PNG for characters, WebP for backgrounds, with `sizes` and lazy loading.

## 9. Page implementation checklist

For every page: (1) find its reference panel; (2) list its parts; (3) list missing art; (4) build from shared components; (5) connect real data; (6) render at 1672 x 941, 1024 x 768, 820 x 1180 and 390 x 844; (7) screenshot; (8) compare with the reference; (9) fix differences; (10) run axe and keyboard checks; (11) save screenshots in `design/screenshots/`; (12) send for the owner's approval.

## 10. Accessibility

WCAG 2.2 AA. Visible 4 px focus ring, 48 px minimum targets (56 px with large targets), real landmarks, `aria-current` on navigation, progress bars with text values, decorative art hidden from screen readers, axe checks in the end-to-end tests.

## Public website (phase 5)

- The `(site)` layout wraps every public page in `data-site-root` with `gua gua-site`, so older utilities (bg-midnight, text-royal, kid-btn, Card, inputs) take the design-system look through the same theme bridge as the student and parent areas.
- Header links: Home, Programs, For Parents, Pricing, plus Log In (white button) and Get Started (yellow). Other pages live in the Menu and footer.
- Dark panels on the public site use a deeper academy blue so white and sunshine text pass WCAG AA. Headings inside them are white; cards inside them keep academy blue text.
- Page headers end in the meadow. Log In and Get Started sit beside an illustrated campus scene (`src/components/site/auth-scene.tsx`).
- Homepage sections live in `src/components/site/home-view.tsx`; the screenshot fixture is `/design-fixtures/home` (DESIGN_FIXTURES=on, sample catalog copied from the seed).

## Admin center (phase 6)

- `src/components/gua/admin-shell.tsx` wraps every staff page in `data-admin-root` with `gua gua-admin`: a white sidebar of compact nav pills (current page sunshine yellow) on the sky wash. Older admin utilities take the design-system look through the theme bridge.
- `smallButton` is a compact blue academy button (`gua-btn gua-btn-blue gua-btn-xs`), `smallInput` a rounded baby-blue field, `Table` a glass card with a soft blue header, `AdminMetrics` the overview count tiles.
- Fixture: `/design-fixtures/admin` (DESIGN_FIXTURES=on, sample counts only).
