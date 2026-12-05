# Every Ability Crew: character sheets (DRAFT)

Six new Charm Crew members for the Every Ability division, from the approved Every Ability proposal (4 December 2026: "draft emblem + 6 draft inclusive Crew for approval"). Status on 5 December 2026: **draft, awaiting the owner's approval.** They are not shown to children or on public pages yet. Staff can see them at `/admin/characters/every-ability`.

The current drawings are code-drawn SVG in `src/components/crew.tsx` (`EA_CREW`), in the same style as the existing Crew. When painted art is made, these sheets become the prompts. Start each prompt with the style line in [ASSET_INVENTORY.md](ASSET_INVENTORY.md).

## Rules for every character

- Each is a whole person first. The device is part of their life, never the point of their story, never a joke, and never a "superpower".
- No diagnosis is named or implied.
- Devices are drawn accurately: real proportions, real colors, held or worn the way people use them.
- Before painted art is final, a reviewer with lived experience of each disability checks the sheet and the drawing (the `content_reviews` flow, representation sign-off).
- Palette from `GROWING_UP_ACADEMY_DESIGN_SYSTEM.md`: baby blue #87D7FA, sky #38BDF8, sun #FFD629, academy blue #102D80, success #22A447, lavender #C9B8F5 / #5B3FA8, pink #FFC7DD / #A33162, gold #F5B700.

## Leo, 10

- **Look:** warm brown skin, short dark flat-top hair, brown eyes, big grin.
- **Outfit:** sky-blue hoodie (#38BDF8) with sunshine-yellow trim, academy-blue trousers, yellow sneakers.
- **Device:** a manual wheelchair he pushes himself: academy-blue frame, dark tyres, silver push rims, small front casters, footplate.
- **Personality:** quick-witted, competitive, a natural team captain.
- **Loves:** wheelchair basketball, comics, inventing secret handshakes.
- **Shows children:** ask before helping; plan places so everyone can get in.
- **Line:** "Ask me first. Then let's go!"
- **Painting notes:** seated naturally, hands on the push rims or giving a thumbs-up; the chair is sporty and his own, with a sticker on the frame.

## Amara, 11

- **Look:** deep brown skin, black curly hair in a puff, dark brown eyes.
- **Outfit:** sunshine-yellow top (#FFD629) with sky-blue trim, mid-blue trousers, sky-blue sneakers.
- **Device:** behind-the-ear hearing aids in berry pink (#A33162). She signs and speaks.
- **Personality:** bright, expressive, a careful observer.
- **Loves:** dance, drawing, teaching friends new signs.
- **Shows children:** many ways to communicate, face people when you talk, be patient.
- **Line:** "My hands can say a lot!"
- **Painting notes:** one hand mid-sign (an accurate, simple sign such as "hello", checked by a signer); hearing aids visible but small.

## Kai, 9

- **Look:** light golden skin, black spiky hair, dark eyes.
- **Outfit:** green top (#22A447) with white trim, academy-blue trousers, yellow sneakers.
- **Device:** a talker (AAC tablet) in an academy-blue case, with a grid of colorful picture buttons, on a strap.
- **Personality:** funny, curious, the joke-teller of the group.
- **Loves:** dinosaurs, building blocks, telling jokes on his talker.
- **Shows children:** wait for someone to finish; every way of talking is real talking.
- **Line:** "Wait for it... the punchline is worth it!"
- **Painting notes:** holding or tapping the talker; never shown as unable to understand.

## Rosa, 12

- **Look:** medium tan skin, dark brown hair in a ponytail, brown eyes.
- **Outfit:** lavender top (#C9B8F5) with deep purple trim (#5B3FA8), academy-blue trousers, purple sneakers.
- **Device:** a long white cane with a red band near the tip; reads braille.
- **Personality:** calm, confident, a great storyteller.
- **Loves:** audiobooks, music, cooking with her grandmother.
- **Shows children:** describe things out loud; offer an arm only when asked; keep paths clear.
- **Line:** "Tell me what you see, and I'll tell you what I hear."
- **Painting notes:** cane held forward and down, tip on the ground. Eyes drawn like everyone else's; no dark glasses unless she chooses them for sun.

## Noah, 10

- **Look:** fair skin with freckles, wavy light-brown hair, blue eyes.
- **Outfit:** baby-blue top (#87D7FA) with academy-blue trim, mid-blue trousers, green sneakers.
- **Device:** green ear defenders (sensory headphones) for loud places; a fidget in his pocket.
- **Personality:** thoughtful, honest, an expert on trains.
- **Loves:** trains, maps, quiet corners with a good book.
- **Shows children:** know what helps your body feel okay; ask for a break.
- **Line:** "It's okay to need a quieter space."
- **Painting notes:** relaxed and happy wearing the ear defenders, never distressed; Calm Corner scenes suit him.

## Zara, 11

- **Look:** brown skin, black hair in a bun with a gold band, brown eyes.
- **Outfit:** soft pink top (#FFC7DD) with berry trim (#A33162), academy-blue trousers, gold sneakers.
- **Device:** two forearm crutches in mid-blue (#3A5A9F) with cuffs and grips.
- **Personality:** determined, warm, the friend who checks everyone is included.
- **Loves:** swimming, science experiments, her pet rabbit.
- **Shows children:** go at your own pace; make games everyone can play.
- **Line:** "We'll all get there. Let's go together."
- **Painting notes:** standing tall, cuffs on her forearms, hands on the grips.

## After approval

Jay approved the six drafts on 2026-12-05 (PR 45).

1. Done: the six are in the `characters` table (role `student`, educational role "Every Ability Crew student", appearance `proposed` until the painted art is approved).
2. Done: Zara greets children at the Every Ability Center door and one friend welcomes them to each Every Ability program (`EA_PROGRAM_HOSTS` in `src/lib/every-ability-crew.ts`). The Charm Crew page has a "Meet the Every Ability Crew" section. Still to do: stories.
3. Paint them together with the original Crew from these sheets.
