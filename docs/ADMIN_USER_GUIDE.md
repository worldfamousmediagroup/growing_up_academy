# Admin user guide

The admin center is at `/admin`. It is for Growing Up Academy staff only.

## Signing in

1. Sign in with your email and password at `/sign-in`.
2. Go to `/admin`. The first time, choose **Set up two-step sign-in**, scan the QR code with an authenticator app (1Password, Google Authenticator, Authy), and enter the 6-digit code.
3. After that, each new sign-in asks for a code from the app.

Without two-step sign-in, the database ignores staff permissions, even with the right role.

## Roles

| Role | Sees |
| --- | --- |
| Owner | Everything |
| Content editor | Overview, Curriculum, Campus, Characters (view), Media queue, Brand assets, QR codes |
| Content reviewer | Editor pages, plus publishing, rollback and media approval |
| Support | Overview, Support tickets, Brand assets |

Roles are granted by the owner in the database (`staff_roles`); an admin screen for this is planned.

## Pages

**Overview.** Totals only: families, child profiles, paid memberships, open tickets, lessons waiting for review, media awaiting approval. No personal information.

**Curriculum.** Each program's summary, campus release state (available, coming later, hidden), workflow status and premium flag. Open a program to add courses and lessons.

**Lesson editor.** Title, summary and lesson text. Write one block per paragraph with a blank line between blocks. Start a block with `Tip:` for a tip box or `Ask:` for a question. Set minutes, status and, for scheduled lessons, a publish time. Tick **Sample content** for anything not final. Add a change note and Save. The preview shows what children will see. Every save keeps the previous version; reviewers can **Restore** any version from the history (the lesson returns to draft).

Editors can submit for review but cannot publish, and cannot change a live lesson without moving it back to draft.

**Manage Books.** Every storybook and its editions.

1. *Add a finished book*: choose the book's `.json` file. It loads as a private draft; families still see the edition that is live.
2. *Add or replace files*: choose all the pictures at once (`cover.webp`, `page-01.webp` and so on), and later any narration (`page-01.mp3`), one PDF and one EPUB. A file with the same name takes the place of the old one.
3. *Preview the book* shows the draft exactly as a child would read it. *Edit its pages* changes the words or picture description of a single page.
4. Choose who can read it (everyone, Premium and Family plans, or Family plan), how many pages everyone else can preview, and a release date if it should wait.
5. Tick **I have read this book and I approve it**, then **Approve and publish**. Nothing reaches families without this step.

**Unpublish** takes the edition back at once; families return to the edition before it. The page also shows how many children started and finished, as totals only.

**Campus.** Rename buildings, edit descriptions, move them on the map (percent across and down) and hide or show them.

**Characters.** The Charm Crew with their growth areas. Only the owner can mark a character's appearance as approved.

**Media queue.** Request an asset (what, kind, provider, estimated cost, license notes), then track production, review and approval. Only approved assets are used.

**Brand assets.** The approved logo and any future approved variants. Nothing here is edited from the site.

**QR codes.** Each printed book code (`/q/<code>`) is permanent. Change its destination or turn it off at any time without reprinting. Scans are counted without any personal data. Print the QR image shown.

**Plans.** Owner only. Names, descriptions, child-profile limits, prices, active and listed switches. Changing a price here never charges anyone; live billing is separately locked.

**Feature flags.** Owner only. Turn unfinished features on or off: institutions, live_billing (does not by itself enable charges), storybook_engine, achievement_workflow, background_music.

**Support.** Messages from the contact and school forms. Reply by email, then mark answered or closed.

**Audit log.** Owner only. Every admin change and every consent, child and account event, with time and actor. Entries cannot be edited or deleted.
