import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { expectPageButtonsInView, familyWithChild, serviceClient, totp } from "./helpers";

/**
 * Digital Library, end to end: a member of staff loads a finished book as a
 * private draft, uploads its pictures and approves it; a child on the free
 * plan gets the preview, then the whole book, the activities and the
 * certificate; the parent sees the reading report.
 *
 * It runs on a copy of The First Class under its own address, so the sample
 * books the other tests read stay as they are. BOOK_ART=<folder> uses the real
 * pictures (for screenshots); otherwise every picture is one small stand-in.
 */
const stamp = Date.now().toString(36);
const SLUG = `test-book-${stamp}`;
const TITLE = `Test Book ${stamp}`;
const source = JSON.parse(readFileSync("supabase/content/books/the-first-class.json", "utf8"));
const book = { ...source, slug: SLUG, title: TITLE, number: 90 };
const names: string[] = [...new Set([...JSON.stringify(source).matchAll(/"file":"([^"]+)"/g)].map((m) => m[1]))];
const dot = Buffer.from("UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==", "base64");
const picture = (name: string) => (process.env.BOOK_ART ? readFileSync(`${process.env.BOOK_ART}/${name}`) : dot);
const shot = async (page: Page, name: string) => {
  if (!process.env.BOOK_ART) return;
  // Pictures further down only load when they are near, so visit each one first.
  for (const img of await page.locator('img[src^="/book-files/"]').all()) {
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `test-results/library/${name}.jpg`, type: "jpeg", quality: 85, fullPage: name === "library" });
};

async function reviewerSignIn(page: Page) {
  const db = serviceClient();
  const email = `books.${Date.now()}@example.test`;
  const password = "correct-horse-battery";
  const { data: created, error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { display_name: "Books" } });
  expect(error).toBeNull();
  await db.from("staff_roles").insert({ user_id: created.user!.id, role: "owner" });
  await page.goto("/sign-in?next=/admin");
  await page.getByLabel("Email").first().fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByRole("button", { name: "Set up two-step sign-in" }).click();
  const secret = (await page.locator("code").textContent())!.trim();
  await page.getByLabel("6-digit code").fill(totp(secret));
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

test.afterAll(async () => {
  const db = serviceClient();
  await db.from("storybooks").delete().eq("slug", SLUG);
  await db.storage.from("books").remove(names.map((n) => `${SLUG}/2/${n}`));
});

test("a finished book: load, approve, preview lock, read, certificate, parent report", async ({ page, browser, request }) => {
  test.setTimeout(150_000);

  // Staff: the words arrive as a draft and nothing can be published without the pictures.
  await reviewerSignIn(page);
  await page.goto("/admin/books");
  // Tried again if the page was not ready for the files yet; loading a draft twice only replaces it.
  await expect(async () => {
    await page.getByLabel(/Add a finished book/).setInputFiles([{ name: `${SLUG}.json`, mimeType: "application/json", buffer: Buffer.from(JSON.stringify(book)) }], { timeout: 1000 });
    await expect(page).toHaveURL(new RegExp(`/admin/books/${SLUG}$`), { timeout: 6000 });
  }).toPass({ timeout: 25_000 });
  await expect(page.getByText(/Still needs 48 pictures/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Approve and publish" })).toHaveCount(0);
  await page.getByLabel(/Add or replace files/).setInputFiles(names.map((n) => ({ name: n, mimeType: "image/webp", buffer: picture(n) })));
  await expect(page.getByText("Done. 48 files added.")).toBeVisible({ timeout: 40_000 });
  await shot(page, "admin-book");

  // A draft is private: no shelf, no page, no picture.
  expect((await request.get(`/book-files/${SLUG}/2/cover.webp`)).status()).toBe(404);
  expect(await (await request.get("/books")).text()).not.toContain(TITLE);
  await page.goto(`/admin/books/${SLUG}/2/preview`);
  await expect(page.getByText(/of 40$/).first()).toBeVisible();

  // One page's words change without touching the rest.
  await page.goto(`/admin/books/${SLUG}/2`);
  await page.getByText("Page 2: Meet the Charm Crew").click();
  const form = page.locator("details[open]");
  await form.getByLabel("Page title").fill("Meet the Crew");
  await form.getByRole("button", { name: "Save this page" }).click();
  await expect(form.getByText("Saved.")).toBeVisible();

  await page.goto(`/admin/books/${SLUG}`);
  await page.getByRole("button", { name: "Approve and publish" }).click();
  await expect(page.getByText("Tick the box to say you have read")).toBeVisible();
  await page.getByLabel("Who can read it").selectOption("premium");
  await page.getByLabel("Preview pages for everyone else").fill("4");
  await page.getByLabel("I have read this book and I approve it.").check();
  await page.getByRole("button", { name: "Approve and publish" }).click();
  await expect(page.getByRole("button", { name: "Unpublish" })).toBeVisible();

  // A child on the free plan: the preview opens, the rest is refused by the server.
  const family = await (await browser.newContext({ viewport: { width: 1080, height: 810 } })).newPage();
  const { password } = await familyWithChild(family, "Robin");
  await family.getByRole("button", { name: "Open the academy for Robin" }).click();
  await expect(family).toHaveURL(/\/student$/);
  await family.goto("/student/place/storybook-library");
  await expect(family.getByRole("heading", { name: "New Books" })).toBeVisible();
  await shot(family, "library");
  await family.goto(`/student/book/${SLUG}`);
  await expect(family.getByText("Page 1 of 40")).toBeVisible();
  await expect(family.getByRole("img", { name: /Morning light on a kitchen table/ })).toBeVisible();
  await expectPageButtonsInView(family);
  for (let i = 0; i < 3; i++) await family.getByRole("button", { name: "Next →" }).click();
  await expect(family.getByText("Page 4 of 40")).toBeVisible();
  await expect(family.getByRole("link", { name: "Library →" })).toBeVisible();
  expect(await family.evaluate((s) => fetch(`/book-files/${s}/2/page-04.webp`).then((r) => r.status), SLUG)).toBe(200);
  expect(await family.evaluate((s) => fetch(`/book-files/${s}/2/page-05.webp`).then((r) => r.status), SLUG)).toBe(404);
  await expect(family.getByText(/\$\d/)).toHaveCount(0);

  // Opened to everyone, the same child reads on from the saved place.
  await page.getByLabel("Who can read it").selectOption("free");
  await page.getByRole("button", { name: "Save access" }).click();
  await expect.poll(async () => (await family.evaluate((s) => fetch(`/book-files/${s}/2/page-05.webp`).then((r) => r.status), SLUG))).toBe(200);
  await family.reload();
  await expect(family.getByText("Page 4 of 40")).toBeVisible();
  await shot(family, "reader-one-page");

  // A phone shows one page and never scrolls sideways.
  await family.setViewportSize({ width: 390, height: 844 });
  const sideways = () => family.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(await sideways()).toBeLessThanOrEqual(0);
  await shot(family, "reader-phone");
  await family.goto("/student/place/storybook-library");
  await expect(family.getByRole("heading", { name: "Continue Reading" })).toBeVisible();
  expect(await sideways()).toBeLessThanOrEqual(0);
  await shot(family, "library-phone");
  await family.goto(`/student/book/${SLUG}`);

  // Two pages side by side on a wide screen, the cover beside page 1.
  await family.setViewportSize({ width: 1440, height: 900 });
  await expect(family.getByText("Pages 4 and 5 of 40", { exact: true })).toBeVisible();
  await shot(family, "reader-two-pages");
  await family.getByRole("button", { name: "Two pages" }).click();
  await expect(family.getByText("Page 4 of 40")).toBeVisible();

  const axe = await new AxeBuilder({ page: family }).include("[data-student-root]").withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);

  // The last page asks for the activities before it gives the certificate.
  await family.getByRole("button", { name: "Transcript" }).click();
  const jump = (n: number) => family.getByRole("button", { name: `Page ${n}`, exact: true }).click();
  await jump(40);
  await expect(family.getByRole("heading", { name: "Your certificate is almost ready" })).toBeVisible();
  await jump(33);
  await family.getByRole("button", { name: /Cameron races through/ }).click();
  await expect(family.getByText(/Try one more time!/)).toBeVisible();
  await family.getByRole("button", { name: /Jordan looks at him/ }).click();
  await expect(family.getByText(/It took three seconds/)).toBeVisible();
  await shot(family, "activity-charm");
  await jump(34);
  await family.getByRole("button", { name: /Sofia is standing on a chair/ }).click();
  await expect(family.getByText("Found: 0 of 5")).toBeVisible();
  for (const text of [/Sofia is talking while/, /reaching across Kai/, /leaning on Elijah/, /backpack is open/, /new student standing/]) await family.getByRole("button", { name: text }).click();
  await expect(family.getByText(/You found all five!/)).toBeVisible();
  await jump(35);
  await family.getByRole("button", { name: "Check my order" }).click();
  await jump(36);
  await family.getByRole("button", { name: /Maya gives a big wave/ }).click();
  await jump(37);
  await family.getByRole("button", { name: /Sit nearby and say/ }).click();
  await jump(40);
  await expect(family.getByRole("heading", { name: "Certificate of Achievement" })).toBeVisible();
  await expect(family.getByText("Robin", { exact: true }).filter({ visible: true }).last()).toBeVisible();
  await family.getByRole("button", { name: "Transcript" }).click();
  await shot(family, "certificate");

  // The shelf remembers, and so does the parent's report.
  await family.waitForTimeout(500);
  await family.goto("/student/place/storybook-library");
  await expect(family.getByText("You have finished 1 book.")).toBeVisible();
  await family.goto("/student/grown-up");
  await family.getByLabel("Parent password").fill(password);
  await family.getByRole("button", { name: "Open the parent area" }).click();
  await expect(family).toHaveURL(/\/parent$/);
  await family.getByRole("link", { name: "Edit", exact: true }).click();
  await family.getByRole("link", { name: "Open reading report" }).click();
  await expect(family.getByText("Finished · 5 of 5 activities tried")).toBeVisible();
  await shot(family, "parent-report");
  await family.getByRole("link", { name: "Print the certificate" }).click();
  await expect(family.getByText("has read from the first page to the last")).toBeVisible();

  // Taken back, the book is gone from the shelf at once.
  await page.getByRole("button", { name: "Unpublish" }).click();
  await expect(page.getByRole("button", { name: "Approve and publish" })).toBeVisible();
  expect((await request.get(`/book-files/${SLUG}/2/cover.webp`)).status()).toBe(404);
});
