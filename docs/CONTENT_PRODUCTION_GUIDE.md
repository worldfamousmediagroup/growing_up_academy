# Content production guide

How lessons, stories, art and narration go from idea to children.

## Principles

1. **Nothing unapproved reaches children.** Drafts are invisible to the public; only reviewers publish.
2. **Samples are labeled.** Until final content is approved, anything shown is marked "Sample content, not final".
3. **Create once, reuse everywhere.** The same illustrations serve the printed book, the digital storybook, quizzes and the website. Narration is generated once per book and cached, never on demand.
4. **No child data in production tools.** AI tools may help staff draft, but nothing a child enters is ever sent to an AI provider, and there is no child-facing AI.

## Roles

| Role | Can |
| --- | --- |
| Content editor | Create courses and lessons, edit drafts, submit for review, manage campus, QR codes and media requests |
| Content reviewer | Everything an editor can, plus publish, schedule, archive, roll back, edit live lessons, approve media |
| Owner | Everything, plus character approvals, plans, feature flags, brand assets, audit log |

All staff must use two-step sign-in.

## Lesson workflow

1. **Draft.** An editor writes the lesson in the admin. Plain text: a blank line between blocks, "Tip:" for a tip, "Ask:" for a question.
2. **In review.** The editor submits it. Educational review checks accuracy, age-appropriateness, inclusion and tone.
3. **Published or scheduled.** A reviewer publishes now or at a set time. Public pages refresh immediately.
4. **Changes.** Every save stores the previous version; a reviewer can restore any earlier version. Editors cannot change a live lesson without moving it back to draft.
5. **Archived** content leaves the academy but is kept.

## Media production queue

The admin "Media queue" tracks each asset: what is needed, the kind (illustration, narration, animation, video, script, quiz, music), provider, production status, review status, approval, estimated and actual cost, and license notes. An asset is used only once a reviewer approves it.

No AI generation provider is connected. Connecting one needs the owner's approval and a cost review.

## Writing for children

- Short sentences, concrete situations, one idea per block.
- Show the Charm Crew practicing, making mistakes and improving.
- Inclusive by default: many family types, cultures, abilities and budgets. Challenges must be possible without spending money.
- Real-world challenges need an adult to verify them and must be safe; anything involving strangers, phones or cooking is supervised.

## Localization

`content_translations` stores reviewed translations per language, following the same workflow. Launch is English only.
