# World performance budgets

Targets: 30 frames per second on a 2019-era iPad, 60 where hardware allows; first scene ready in under 10 seconds on school Wi-Fi. These are starting budgets; replace them with measured numbers after real-device tests.

## Graphics levels (`src/world/engine/graphics.ts`)

| | Low | Medium (iPad default) | High |
| --- | --- | --- | --- |
| Pixel ratio | 0.6 to 0.85 | 0.8 to 1.25 | 1 to 2 |
| Shadows | Off | 1024 px sun shadow | 2048 px |
| Antialiasing | Off | On | On |
| Fog distance | 70 m | 90 m | 110 m |

The device check picks a start: no WebGL 2 means Classic Learning; software GPUs, 2 GB memory or 2 cores mean low; touch devices start at medium; fast desktops start at high. If frame rate stays low the world drops one level, and at low it offers Classic Learning. Children and grown-ups can pick a level in Settings.

## Asset budgets (`scripts/asset-validation/budgets.mjs`, enforced at build)

| Category | File | Triangles | Draw calls | Texture side |
| --- | --- | --- | --- | --- |
| Scene | 15 MB | 300,000 | 150 | 2048 |
| Character | 4 MB | 15,000 | 8 | 1024 |
| Prop | 1 MB | 5,000 | 4 | 1024 |

## Measured (Phase One)

| Asset | File | Triangles | Draw calls | Colliders |
| --- | --- | --- | --- | --- |
| Courtyard | 311 KB | 28,636 | 23 | 53 |
| Courtyard with the campus ring (Phase Three) | 864 KB | 63,056 | 31 | 97 |
| Restaurant (Phase Two) | 323 KB | 27,220 | 36 | 30 |
| Academy Market (Phase Four) | 369 KB | 38,036 | 32 | 12 |
| Ms. Grace (Phase Two) | 77 KB | 5,316 | 4 | 0 |
| Jordan from Meshy (1024 px textures) | 884 KB | 10,000 | 1 | 0 |
| Maya from Meshy | 1,220 KB | 10,000 | 1 | 0 |
| Cameron from Meshy | 1,036 KB | 10,000 | 1 | 0 |
| Sofia from Meshy | 829 KB | 10,000 | 1 | 0 |
| Elijah from Meshy | 1,146 KB | 10,395 | 1 | 0 |
| Ms. Grace from Meshy | 904 KB | 10,000 | 1 | 0 |

Real frame rates need a real iPad: Jay tests the first playable on his iPad in Phase Two.

## Loading rules

- The 3D code is a separate bundle that loads only on `/student/world` (`WorldLoader` uses `next/dynamic` with `ssr: false`). The dashboard never downloads it.
- One scene at a time; leaving a scene frees it.
- Characters (about 1 MB each from Meshy) load on their own after the scene, so the plaza shows first and each friend appears when ready.
- File URLs carry a content version (`?v=`), so browsers cache them until they change.
