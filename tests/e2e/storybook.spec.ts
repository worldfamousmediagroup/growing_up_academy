import { expect, test } from "@playwright/test";
import { expectPageButtonsInView, familyWithChild, finishCharmSchool, serviceClient } from "./helpers";

/**
 * Phase Two: a child reads The First Class (sample), makes a decision with a
 * kind retry, is returned to their page later, plays the quiz games, and the
 * parent sees the progress.
 */
test("a child reads Book One, decides, resumes and plays the quiz", async ({ page }) => {
  const { password } = await familyWithChild(page, "Remy");
  await page.getByRole("button", { name: "Open the academy for Remy" }).click();
  await expect(page).toHaveURL(/\/student$/);

  await page.getByRole("link", { name: /^(My Learning|Learn)$/ }).first().click();
  await page.getByRole("link", { name: /Storybook Library/ }).first().click();
  await page.getByRole("link", { name: "Read this book" }).first().click();
  await expect(page).toHaveURL(/\/student\/book\/the-first-class$/);
  await expect(page.getByText("Page 1 of 33")).toBeVisible();
  await expect(page.getByText("Sample story", { exact: true }).filter({ visible: true })).toHaveCount(1);

  // Pages 1 to 4, then the first decision on page 5.
  for (let i = 0; i < 4; i++) await page.getByRole("button", { name: "Next →" }).click();
  await expect(page.getByText("Page 5 of 33")).toBeVisible();
  await expect(page.getByRole("button", { name: "Next →" })).toBeDisabled();
  await expectPageButtonsInView(page);
  await page.getByRole("button", { name: /B\. Laugh/ }).click();
  await expect(page.getByText("Try another choice!")).toBeVisible();
  await page.getByRole("button", { name: /C\. Say "Excuse me, I'm sorry,"/ }).click();
  await expect(page.getByText(/shows we care about how they feel/)).toBeVisible();
  await page.getByRole("button", { name: "Next →" }).click();
  await expect(page.getByText("Page 6 of 33")).toBeVisible();

  // The place is saved: coming back opens page 6.
  await page.waitForTimeout(500);
  await page.goto("/student/book/the-first-class");
  await expect(page.getByText("Page 6 of 33")).toBeVisible();

  // The transcript lists the whole book and can jump to any page.
  await page.getByRole("button", { name: "Transcript" }).click();
  await page.getByRole("button", { name: "Page 33" }).click();
  await expect(page.getByText("Page 33 of 33")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Your real-world challenge" })).toBeVisible();

  await page.getByRole("link", { name: "Quiz →" }).click();
  await expect(page).toHaveURL(/\/quiz$/);
  await expect(page.getByText("0 of 5 games finished")).toBeVisible();
  await page.getByRole("button", { name: /Looking away/ }).click();
  await expect(page.getByText("Not quite. Have another try!")).toBeVisible();
  await page.getByRole("button", { name: /smiling and saying/ }).click();
  await expect(page.getByText("1 of 5 games finished")).toBeVisible();
  // No prices anywhere in the child's area.
  await expect(page.getByText(/\$\d/)).toHaveCount(0);

  // Back in the parent area, the progress shows on the child's profile.
  await page.waitForTimeout(500);
  await page.goto("/student/grown-up");
  await page.getByLabel("Parent password").fill(password);
  await page.getByRole("button", { name: "Open the parent area" }).click();
  await expect(page).toHaveURL(/\/parent$/);
  await page.getByRole("link", { name: "Edit", exact: true }).click();
  await expect(page.getByText(/The First Class/)).toBeVisible();
  await expect(page.getByText("Quiz games finished: 1.")).toBeVisible();
});

/** On desktop the shell's stars and avatar float top right; the reader's own buttons must stay clear of them. */
test("the reading options never sit under the stars and avatar", async ({ page }) => {
  await familyWithChild(page, "Wren");
  await page.getByRole("button", { name: "Open the academy for Wren" }).click();
  await expect(page).toHaveURL(/\/student$/);
  await page.goto("/student/book/the-first-class");
  await expect(page.getByText("Page 1 of 33")).toBeVisible();
  await expectPageButtonsInView(page);
  for (const width of [390, 820, 1080, 1100, 1366, 1821]) {
    await page.setViewportSize({ width, height: 1000 });
    const header = (await page.locator("[data-student-root] header").filter({ visible: true }).boundingBox())!;
    const controls = page.getByRole("toolbar", { name: "Reading options" }).filter({ visible: true }).locator("button, label");
    const boxes = [
      await page.getByRole("link", { name: "← Library" }).filter({ visible: true }).boundingBox(),
      ...(await Promise.all((await controls.all()).map((c) => c.boundingBox()))),
    ];
    expect(boxes.length).toBe(8);
    for (const b of boxes) {
      const overlaps = b!.x < header.x + header.width && b!.x + b!.width > header.x && b!.y < header.y + header.height && b!.y + b!.height > header.y;
      expect(overlaps, `a reader button is under the stars at ${width}px wide`).toBe(false);
    }
  }

  // Full screen keeps the light sky, so the dark title stays readable.
  await page.getByRole("button", { name: "Full screen" }).click();
  const sky = page.locator(".gua-sky-fullscreen:fullscreen");
  await expect(sky).toHaveCount(1);
  expect(await sky.evaluate((e) => getComputedStyle(e).backgroundImage)).toContain("gradient");
  await page.evaluate(() => document.exitFullscreen());

  // The Calm Corner's way back stays clear of the stars too.
  await page.goto("/student/calm");
  const back = page.getByRole("link", { name: "I'm ready to go back" }).filter({ visible: true }).first();
  await expect(back).toBeVisible();
  for (const width of [390, 820, 1080, 1100, 1366, 1821]) {
    await page.setViewportSize({ width, height: 1000 });
    const header = (await page.locator("[data-student-root] header").filter({ visible: true }).first().boundingBox())!;
    expect((await back.boundingBox())!.y, `the Calm Corner button is under the stars at ${width}px wide`).toBeGreaterThanOrEqual(header.y + header.height);
  }
});

test("the free companion page plays the same quizzes without an account", async ({ page }) => {
  await page.goto("/q/b1");
  await expect(page).toHaveURL(/\/books\/the-first-class\/companion/);
  await expect(page.getByRole("heading", { name: /Spot the mistake/ })).toBeVisible();
  await page.getByRole("button", { name: /Talking while someone else is talking/ }).click();
  await expect(page.getByText("Good listeners wait their turn to talk.")).toBeVisible();
});

/** Book Two's table-setting game: tap an item, then its place. */
test("the table-setting game checks every place", async ({ page }) => {
  await page.goto("/books/a-seat-at-the-table/companion");
  const game = page.locator("section", { has: page.getByRole("heading", { name: /Set the table/ }) });
  const put = async (item: RegExp, slot: string) => {
    await game.getByRole("button", { name: item }).click();
    await game.getByRole("button", { name: new RegExp(slot) }).click();
  };
  await put(/Fork/, "Right of the plate, next to it");
  await put(/Knife/, "Left of the plate");
  await put(/Spoon/, "on the outside");
  await put(/Glass/, "Above the knife");
  await put(/Napkin/, "under or beside the fork");
  await game.getByRole("button", { name: "Check my table" }).click();
  await expect(game.getByText("Not quite. Have another try!")).toBeVisible();
  // Tap a placed item to take it back, then fix fork and knife.
  await game.getByRole("button", { name: /next to it.*Fork/ }).click();
  await game.getByRole("button", { name: /Left of the plate.*Knife/ }).click();
  await put(/Fork/, "Left of the plate");
  await put(/Knife/, "Right of the plate, next to it");
  await game.getByRole("button", { name: "Check my table" }).click();
  await expect(game.getByText(/Yes! Fork on the left/)).toBeVisible();
});

/**
 * Graduation: a child who has every challenge approved by their parent reaches
 * Gold, sees the ceremony and diploma, and the parent can print certificates.
 */
test("a graduate sees the ceremony and the parent prints the diploma", async ({ page }) => {
  const nickname = `Grad${Date.now().toString().slice(-5)}`.replace(/\d/g, (d) => "abcdefghij"[Number(d)]);
  const { password } = await familyWithChild(page, nickname);
  await finishCharmSchool(nickname);
  const db = serviceClient();
  const { data: child } = await db.from("child_profiles").select("id, household_id").eq("nickname", nickname).single();
  const { data: member } = await db.from("household_members").select("user_id").eq("household_id", child!.household_id).single();
  const { data: all } = await db.from("achievements").select("id");
  const rows = all!.map((a) => ({ household_id: child!.household_id, child_id: child!.id, achievement_id: a.id, status: "approved", reviewed_by: member!.user_id }));
  const { error } = await db.from("achievement_submissions").insert(rows);
  expect(error).toBeNull();

  await page.goto("/parent/certificates");
  await expect(page.getByText("Charm School Diploma", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: /Charm School Diploma/ }).click();
  await expect(page.getByText("Charm School Graduate")).toBeVisible();
  await expect(page.getByRole("button", { name: "Print certificate" })).toBeVisible();

  await page.goto("/parent");
  await page.getByRole("button", { name: `Open the academy for ${nickname}` }).click();
  await expect(page).toHaveURL(/\/student$/);
  await page.goto("/student/place/graduation-auditorium");
  await page.getByRole("link", { name: "Open my graduation ceremony" }).click();
  await expect(page.getByText("Welcome, graduates, families and friends.")).toBeVisible();
  await page.getByRole("button", { name: "Say the pledge" }).click();
  await expect(page.getByText("I am a member of the Charm Crew.")).toBeVisible();
  await page.getByRole("button", { name: "Receive my diploma" }).click();
  await expect(page.getByText(nickname, { exact: true }).filter({ visible: true }).last()).toBeVisible();
  void password;
});

test("a new child sees how far they are from graduating", async ({ page }) => {
  // A unique name, so the database lookup finds only this child.
  const nickname = `Nova${Date.now().toString().slice(-5)}`.replace(/\d/g, (d) => "abcdefghij"[Number(d)]);
  await familyWithChild(page, nickname);
  await finishCharmSchool(nickname);
  await page.getByRole("button", { name: `Open the academy for ${nickname}` }).click();
  await expect(page).toHaveURL(/\/student$/);
  await page.goto("/student/place/graduation-auditorium");
  await expect(page.getByText("0 of 100", { exact: true })).toBeVisible();
  await expect(page.getByText("0 of 10", { exact: true })).toBeVisible();
  await page.goto("/student/graduation");
  await expect(page).toHaveURL(/graduation-auditorium/);
});
