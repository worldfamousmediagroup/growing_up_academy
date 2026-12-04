# Brand guidelines

## Names and tagline

- **Growing Up Academy** is the flagship brand. Tagline: **"Ready for Life."** (capital R, capital L, with the period).
- Mission line: "Teaching children the lessons of life, not just the lessons of school."
- Homepage headline: "The Lessons of Life Start Here."
- Motto: "Carry yourself with confidence. Treat others with kindness. Lead with character."
- **Charm School Kids** is the publishing franchise; **Charm School** the first program; **the Charm Crew** the characters; **The Official Achievement Handbook** the achievement system.

All approved copy lives in `src/lib/brand.ts` so it is written once and reused.

## The logo

The site's logo is `public/brand/growing-up-academy-logo-sticker.png`, byte-identical to the sticker logo the owner supplied on 2026-12-04 (the same kid-friendly artwork with a transparent background and a soft glow). The owner asked for it to be used everywhere with no background, so it sits directly on every page color.

The white-background version, `public/brand/growing-up-academy-logo-kids.png`, is kept unchanged and is used only for link previews (the Open Graph image), because many chat apps show transparent images on black.

The earlier logo, `public/brand/growing-up-academy-logo-primary.png` (gold globe, graduation cap, dark background), is kept unchanged in the repository but is no longer shown.

- Never recreate, redraw, crop, distort, stretch, recolor, add effects to or otherwise modify either logo.
- Always show it at its original 3:2 aspect ratio (`src/components/logo.tsx` does this). It is shown with no card or frame behind it.
- **Derivatives need the owner's approval before they are made:** favicon, app icon, horizontal logo, emblem, light-background version, social avatar. None exist yet. The owner said "not now" to other versions on 2026-12-04, so only the primary logo is used, and the site has no favicon or app icon until one is approved.
- The `brand_assets` table records every asset and its approval; only approved assets are shown.

## Color palette

| Token | Hex | Use |
| --- | --- | --- |
| midnight | `#0D1530` | Headers, footers, dark sections behind the logo |
| navy | `#1B2550` | Text on light backgrounds, secondary surfaces |
| royal | `#4B2A7B` | Primary buttons, links, headings in child areas |
| gold | `#C9A227` (with gold-light and gold-deep) | Accents, calls to action (metallic gradient) |
| platinum / silver | `#E3E6EB` / `#A9B0BA` | Secondary text on dark, borders |
| ivory | `#FBF7EE` | Page background |
| white | `#FFFFFF` | Cards |
| Program accents | coral `#E8735A`, teal `#2E9C93`, sky `#4FA3E0`, leaf `#6DAE4F`, sun `#F2B33D` | Programs and the children's interface |

The children's interface stays colorful and light, never dark. Each division has its own theme (`data-division` in `globals.css`): Junior is brightest with larger text, Intermediate is calmer, Senior is more mature.

## Typography

- **Display:** Fraunces (variable), self-hosted.
- **Body and interface:** Atkinson Hyperlegible, chosen for readability by young and early readers.
- Both are self-hosted through Fontsource, so no font requests go to third parties.

## Voice

Warm, encouraging and clear. Speak to children simply and kindly; speak to parents as partners. Never shame, never use fear, never promise outcomes.

## Accessibility

Touch targets at least 44 px, visible focus outlines, a skip link, text-size and reduced-motion support, AA color contrast, and a text list alternative to the campus map.
