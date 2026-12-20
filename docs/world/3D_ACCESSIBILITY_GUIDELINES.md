# 3D accessibility guidelines

Every Academy World mission can be finished without moving through 3D space, and every setting is free on every plan. Accessibility is part of Phase One, not saved for later.

## Built in Phase One

| Need | How |
| --- | --- |
| No steering | "Go to ..." buttons walk the avatar there; tap the ground to walk; every place has a big "Look" button when near |
| Keyboard | Up/down (W/S) walk, left/right (A/D) turn in the first-person view, E or Enter to use, Q and R to turn, Escape closes panels |
| Touch | Large joystick on touch screens (optional on others), tap-to-move, drag to turn |
| Calm | First-person view at a child's eye level with no head bob, eased turning and a steady center dot; reduced motion (camera snaps, no floating stars, no bobbing), calm colors; "Keep the camera still" gives a fixed view from above that never turns |
| Seeing | Bigger buttons, guided path footprints to the next place, camera distance near, middle or far (for the view from above) |
| Screen readers | The 3D canvas is hidden from them; every action is a real button and every message a labeled dialog |
| Leaving | Home, Exit World and Calm Corner are always on screen |
| Devices | Classic Learning offered automatically when 3D cannot run or runs too slowly |

Starting values come from the child's learning profile (`src/world/accessibility/comfort.ts`): reduced motion, quiet mode, large buttons, one step at a time, tap instead of drag and mute all. Changes in World settings are kept on the device; Phase Two saves them to the account and lets parents lock them.

## Rules

- Never require fast movement, precise camera control, spoken answers or complex navigation to show learning.
- Never use timers in missions.
- Every 3D step has a 2D equivalent.
- Captions on every line; narration optional.

## Testing

Automated axe checks of the world's screens run in `tests/e2e/academy-world.spec.ts`. Keyboard-only, VoiceOver on iPad and reduced-motion runs are manual. Do not call the world accessible or compliant until specialists and families with lived experience have tested it.
