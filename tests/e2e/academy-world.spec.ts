import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { familyWithChild, serviceClient } from "./helpers";

/** Plays mission steps in the open player until it reaches the step named `until` (or the end). */
async function playMission(page: Page, until?: string) {
  const player = page.getByTestId("mission-player");
  const answers: Record<string, string[]> = {
    greeting: ["Good evening, Ms. Grace! Thank you for having me."],
    napkin: ["On my lap."],
    order: ["May I please have the pasta? Thank you."],
    salt: ["Could you please pass the salt?"],
    reflect: ["Whoever cooked"],
  };
  for (let guard = 0; guard < 40; guard++) {
    if (await page.getByTestId("mission-finished").isVisible()) return;
    const step = await player.getAttribute("data-step");
    if (step === until) return;
    if (step === "set-table") {
      for (const [item, slot] of [["Fork", "Left of the plate"], ["Knife, blade facing the plate", "Right of the plate, next to it"], ["Spoon", "Right, on the outside"], ["Glass", "Above the knife"], ["Napkin", "Far left, beside the fork"]]) {
        await player.getByRole("button", { name: item, exact: true }).click();
        await player.getByRole("button", { name: slot, exact: true }).click();
      }
    } else if (step === "manners") {
      for (const t of ["Sit down and put my napkin on my lap", "Wait until everyone has their food", "Take small bites and chew with my mouth closed", "Say thank you to the cook"]) {
        await player.getByRole("button", { name: t }).click();
      }
    } else if (step === "wait") {
      await player.getByRole("button", { name: "Everyone has their food" }).click();
      continue;
    } else if (step && answers[step]) {
      await player.getByRole("button", { name: answers[step][0] }).click();
    }
    // The last Next waits for the save, then the player swaps for the finish screen.
    await Promise.race([player.getByRole("button", { name: "Next", exact: true }).click().catch(() => {}), page.getByTestId("mission-finished").waitFor()]);
  }
}

/**
 * Academy World, Phases One and Two. The 3D scene is tested through the fixture page
 * (WORLD_FIXTURES=on, set by playwright.config.ts) so it needs no database;
 * the real page is checked to stay hidden while the academy_world flag is off.
 * Headless Chromium draws WebGL in software, so the device check picks "low".
 */
test.describe("Academy World fixture", () => {
  // Software WebGL on CI runners draws a few frames a second, so walking takes longer than on a real device.
  test.describe.configure({ timeout: 120_000 });
  test("loads the courtyard, walks to the fountain without steering and reads its words", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/design-fixtures/world");
    const world = page.getByTestId("academy-world");
    await expect(world).toBeVisible({ timeout: 60_000 });
    await expect(world).toHaveAttribute("data-quality", "low");
    await expect(page.getByText("Draft 3D art")).toBeVisible();
    // Every world button is always there.
    for (const name of ["Home", "My Map", "Today's Adventure", "Exit World", "Settings", "Calm Corner", "My Avatar", "My Achievements"]) {
      await expect(page.getByRole(/Home|Exit|Calm|Achievements/.test(name) ? "link" : "button", { name: new RegExp(name) }).first()).toBeVisible();
    }
    await expect(page.getByRole("link", { name: /Calm Corner/ })).toHaveAttribute("href", "/student/calm?from=/student/world");

    // Movement is optional: one tap walks there.
    await page.getByRole("button", { name: "Go to The Kindness Fountain" }).click();
    const look = page.getByRole("button", { name: "Look", exact: true });
    await expect(look).toBeVisible({ timeout: 60_000 });
    await look.click();
    const dialog = page.getByRole("dialog", { name: "The Kindness Fountain" });
    await expect(dialog).toContainText("Welcome to the Kindness Fountain!");
    await dialog.getByRole("button", { name: "Next" }).click();
    await dialog.getByRole("button", { name: "Next" }).click();
    await expect(dialog).toContainText("Who would you like to wish something nice for today?");
    await dialog.getByRole("button", { name: "Done" }).click();
    await expect(dialog).toBeHidden();

    const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(axe.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);
    expect(errors).toEqual([]);
  });

  test("keyboard walks, the map opens, and comfort settings stick on this device", async ({ page }) => {
    await page.goto("/design-fixtures/world");
    await expect(page.getByTestId("academy-world")).toBeVisible({ timeout: 60_000 });
    await page.keyboard.down("KeyW");
    await page.waitForTimeout(1500);
    await page.keyboard.up("KeyW");

    await page.getByRole("button", { name: /My Map/ }).click();
    await expect(page.getByRole("dialog", { name: "My Map" })).toContainText("Welcome Plaza");
    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: /Settings/ }).click();
    const settings = page.getByRole("dialog", { name: "World settings" });
    await settings.getByLabel("Keep the camera still").check();
    await settings.getByRole("button", { name: "far" }).click();
    await settings.getByRole("button", { name: "Done" }).click();
    await page.reload();
    await expect(page.getByTestId("academy-world")).toBeVisible({ timeout: 60_000 });
    await page.getByRole("button", { name: /Settings/ }).click();
    await expect(page.getByRole("dialog", { name: "World settings" }).getByLabel("Keep the camera still")).toBeChecked();
    await expect(page.getByRole("dialog", { name: "World settings" }).getByRole("button", { name: "far" })).toHaveAttribute("aria-pressed", "true");
  });

  test("goes through the Main Academy door into the restaurant and practices with Ms. Grace", async ({ page }) => {
    test.setTimeout(180_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/design-fixtures/world");
    const world = page.getByTestId("academy-world");
    await expect(world).toBeVisible({ timeout: 60_000 });
    await page.getByRole("button", { name: "Go to The Main Academy" }).click();
    await page.getByRole("button", { name: "Look inside" }).click({ timeout: 60_000 });
    const door = page.getByRole("dialog", { name: "The Main Academy" });
    await door.getByRole("button", { name: "Next" }).click();
    await door.getByRole("button", { name: "Go inside" }).click();
    await expect(world).toHaveAttribute("data-scene", "restaurant");

    await page.getByRole("button", { name: "Go to Ms. Grace" }).click();
    await page.getByRole("button", { name: "Talk to Ms. Grace" }).click({ timeout: 60_000 });
    const player = page.getByTestId("mission-player");
    await expect(player).toHaveAttribute("data-step", "welcome");
    await expect(page.getByRole("dialog", { name: "A Seat at the Table" })).toContainText("welcome to the Charm School Restaurant");
    for (let i = 0; i < 3; i++) await player.getByRole("button", { name: "Next", exact: true }).click();

    // A different answer gets a kind explanation and another try; a hint comes after two tries.
    await player.getByRole("button", { name: /Where's the food/ }).click();
    await expect(player).toContainText("First we greet our host");
    await player.getByRole("button", { name: /say nothing/ }).click();
    await expect(player).toContainText("Hint:");
    await player.getByRole("button", { name: /Thank you for having me/ }).click();
    await player.getByRole("button", { name: "Next", exact: true }).click();
    await expect(player).toHaveAttribute("data-step", "set-table");

    const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(axe.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);

    // Take a break, then come back to the same step from Today's Adventure.
    await player.getByRole("button", { name: /Take a break/ }).click();
    await page.getByRole("button", { name: /Today's Adventure/ }).click();
    await page.getByRole("button", { name: "Start with Ms. Grace" }).click();
    await expect(page.getByTestId("mission-player")).toHaveAttribute("data-step", "set-table");
    // Set the table in 3D (the pieces appear on the table), then stop: the rest of the
    // mission is the same player, played to the end by the picture-card and real-child
    // tests. Software WebGL on CI runners makes every click here slow.
    await playMission(page, "napkin");
    await expect(page.getByTestId("mission-player")).toHaveAttribute("data-step", "napkin");
    expect(errors).toEqual([]);
  });

  test("My Map travels to every campus building; open doors lead inside, closed ones say why", async ({ page }) => {
    await page.goto("/design-fixtures/world");
    await expect(page.getByTestId("academy-world")).toBeVisible({ timeout: 60_000 });
    await page.getByRole("button", { name: /My Map/ }).click();
    const map = page.getByRole("dialog", { name: "My Map" });
    await expect(map.getByRole("button", { name: /^Go to / })).toHaveCount(17);
    await map.getByRole("button", { name: "Go to Storybook Library" }).click();
    await page.getByRole("button", { name: "Visit Storybook Library" }).click({ timeout: 30_000 });
    const door = page.getByRole("dialog", { name: "Storybook Library" });
    await expect(door.getByRole("link", { name: /Go inside/ })).toHaveAttribute("href", "/student/place/storybook-library");
    await door.getByRole("button", { name: "Not now" }).click();

    await page.getByRole("button", { name: /My Map/ }).click();
    const closed = page.getByRole("dialog", { name: "My Map" }).getByRole("listitem").filter({ hasText: "closed for now" }).first();
    const name = (await closed.getByRole("button").getAttribute("aria-label"))!.replace(/^Go to /, "");
    await closed.getByRole("button").click();
    await page.getByRole("button", { name: `Visit ${name}` }).click({ timeout: 30_000 });
    const locked = page.getByRole("dialog", { name });
    await expect(locked).toContainText("opens when you finish a Charm School course");
    await expect(locked.getByRole("link", { name: /Go inside/ })).toHaveCount(0);
    await expect(locked.getByRole("link", { name: "Go to Charm School" })).toHaveAttribute("href", "/student/place/charm-school");
  });

  test("a Charm Crew kid in the plaza says hello and shows the way to a building", async ({ page }) => {
    await page.goto("/design-fixtures/world");
    await expect(page.getByTestId("academy-world")).toBeVisible({ timeout: 60_000 });
    for (const name of ["Jordan", "Maya", "Cameron", "Sofia", "Elijah"]) {
      await expect(page.getByRole("group", { name: "Places to visit" }).getByRole("button", { name: `Go to ${name}` })).toBeVisible();
    }
    await page.getByRole("button", { name: "Go to Maya" }).click();
    await page.getByRole("button", { name: "Talk to Maya" }).click({ timeout: 60_000 });
    const maya = page.getByRole("dialog", { name: "Maya" });
    await expect(maya).toContainText("I'm Maya");
    await maya.getByRole("button", { name: "Next" }).click();
    await maya.getByRole("button", { name: "Next" }).click();
    await maya.getByRole("button", { name: "Go to Confidence Center" }).click();
    await expect(maya).toHaveCount(0);
    await page.getByRole("button", { name: "Visit Confidence Center" }).click({ timeout: 30_000 });
    await expect(page.getByRole("dialog", { name: "Confidence Center" })).toBeVisible();
  });

  test("the Avatar Studio changes the 3D look right away, with every style open", async ({ page }) => {
    await page.goto("/design-fixtures/world");
    await expect(page.getByTestId("academy-world")).toBeVisible({ timeout: 60_000 });
    await page.getByRole("button", { name: /My Avatar/ }).click();
    const studio = page.getByRole("dialog", { name: "Avatar Studio" });
    await studio.getByRole("button", { name: "Boy", exact: true }).click();
    // A boy's styles come first, and the others are there too.
    await expect(studio.getByRole("group", { name: "Hair style" }).getByRole("button").first()).toHaveText("Short");
    await studio.getByRole("button", { name: "Ponytail", exact: true }).click();
    await studio.getByRole("button", { name: "Bow", exact: true }).click();
    await studio.getByRole("button", { name: "Skin tone 6" }).click();
    await expect(studio.getByRole("button", { name: "Ponytail", exact: true })).toHaveAttribute("aria-pressed", "true");
    const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(axe.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);
    await studio.getByRole("button", { name: "Save my look" }).click();
    await expect(studio.getByRole("status")).toHaveText("Saved! Looking great.");
    await studio.getByRole("button", { name: "Close" }).click();
    await expect(studio).toHaveCount(0);
  });

  test("a device without WebGL gets Classic Learning instead", async ({ page }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      // @ts-expect-error test stub: pretend WebGL 2 is missing
      HTMLCanvasElement.prototype.getContext = function (type: string, ...rest: unknown[]) {
        return type === "webgl2" ? null : original.call(this, type as "2d", ...(rest as []));
      };
    });
    await page.goto("/design-fixtures/world");
    await expect(page.getByRole("heading", { name: "Academy World can't open on this device" })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole("link", { name: "Go to Classic Learning" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Play A Seat at the Table with picture cards" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Play The Grocery Store Challenge with picture cards" })).toHaveAttribute("href", "/design-fixtures/world?cards=grocery-store-challenge");
  });

  test("the Money Lab door leads into the Academy Market, where Cameron starts the Grocery Store Challenge", async ({ page }) => {
    test.setTimeout(180_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/design-fixtures/world");
    const world = page.getByTestId("academy-world");
    await expect(world).toBeVisible({ timeout: 60_000 });
    // Today's Adventures lists both adventures and takes the child to the market.
    await page.getByRole("button", { name: /Today's Adventure/ }).click();
    const list = page.getByRole("dialog", { name: "Today's Adventures" });
    await expect(list).toContainText("A Seat at the Table");
    await expect(list).toContainText("The Grocery Store Challenge");
    await list.getByRole("button", { name: "Take me to The Grocery Store Challenge" }).click();
    await expect(world).toHaveAttribute("data-scene", "grocery", { timeout: 60_000 });
    await page.getByRole("button", { name: "Go to Cameron" }).click();
    await page.getByRole("button", { name: "Talk to Cameron" }).click({ timeout: 60_000 });
    const player = page.getByTestId("mission-player");
    await expect(player).toHaveAttribute("data-step", "welcome");
    await expect(page.getByRole("dialog", { name: "The Grocery Store Challenge" })).toContainText("welcome to the Academy Market");
    expect(errors).toEqual([]);
  });
});

test("A Seat at the Table plays as picture cards with no 3D", async ({ page }) => {
  await page.goto("/design-fixtures/world?cards=1");
  await expect(page.getByTestId("classic-mission")).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
  await playMission(page, "set-table");
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(axe.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);
  await playMission(page);
  await expect(page.getByTestId("mission-finished")).toContainText("Try it at home");
});

test("The Grocery Store Challenge plays as picture cards: sort, shop inside the budget, count the change", async ({ page }) => {
  await page.goto("/design-fixtures/world?cards=grocery-store-challenge");
  const player = page.getByTestId("mission-player");
  await expect(page.getByTestId("classic-mission")).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
  const next = () => Promise.race([player.getByRole("button", { name: "Next", exact: true }).click().catch(() => {}), page.getByTestId("mission-finished").waitFor()]);
  for (let i = 0; i < 3; i++) await next();
  await expect(player).toHaveAttribute("data-step", "needs-wants");
  for (const [item, bin] of [["Bread", "Need for lunch"], ["Apples", "Need for lunch"], ["Cheese", "Need for lunch"], ["Water", "Need for lunch"], ["Candy", "Nice to have"], ["Toy car", "Nice to have"], ["Balloons", "Nice to have"]]) {
    await player.getByRole("button", { name: item, exact: true }).click();
    await player.getByRole("button", { name: `Put it in: ${bin}` }).click();
  }
  await next();
  await player.getByRole("button", { name: "The $1 bottle." }).click();
  await next();
  await expect(player).toHaveAttribute("data-step", "basket");
  // Too much in the basket gets a kind note and another try.
  for (const item of ["Bread", "Apples", "Cheese", "Water", "Toy car"]) await player.getByRole("button", { name: new RegExp(`^${item}`) }).click();
  await player.getByRole("button", { name: "Check my basket" }).click();
  await expect(player).toContainText("more than we have");
  await player.getByRole("button", { name: /^Toy car/ }).click();
  await player.getByRole("button", { name: "Check my basket" }).click();
  await next();
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(axe.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);
  for (const answer of ["$9", "$1", /Thank you! Have a nice day/]) {
    await player.getByRole("button", { name: answer, exact: typeof answer === "string" }).click();
    await next();
  }
  await expect(player).toHaveAttribute("data-step", "trip-order");
  for (const t of ["Make a list with the needs first", "Check how much money we have", "Find our things and compare prices", "Pay at the checkout and say thank you", "Check our change"]) {
    await player.getByRole("button", { name: t }).click();
  }
  await next();
  await player.getByRole("button", { name: /Writing the list/ }).click();
  for (let i = 0; i < 5; i++) await next();
  await expect(page.getByTestId("mission-finished")).toContainText("Smart Shopper");
});

test.describe.serial("Academy World with a real child", () => {
  test.describe.configure({ timeout: 120_000 });
  test.afterAll(async () => {
    await serviceClient().from("feature_flags").update({ enabled: false }).eq("key", "academy_world");
  });

  test("the world stays hidden for children while the academy_world flag is off", async ({ page }) => {
    await serviceClient().from("feature_flags").update({ enabled: false }).eq("key", "academy_world");
    await familyWithChild(page, "Wren");
    await page.getByRole("button", { name: "Open the academy for Wren" }).click();
    await expect(page).toHaveURL(/\/student$/);
    await expect(page.getByRole("link", { name: /Explore in 3D/ })).toHaveCount(0);
    for (const path of ["/student/world", "/student/world/cards/a-seat-at-the-table"]) {
      await page.goto(path);
      // The page streams, so the not-found shows as content rather than a 404 status.
      await expect(page.getByText("This page could not be found.")).toBeVisible();
    }
    await expect(page.getByTestId("academy-world")).toHaveCount(0);
  });

  test("with the flag on, progress is saved after every step and 3D can be turned off for one child", async ({ page }) => {
    const db = serviceClient();
    await db.from("feature_flags").update({ enabled: true }).eq("key", "academy_world");
    await familyWithChild(page, "Ivy");
    await page.getByRole("button", { name: "Open the academy for Ivy" }).click();
    await expect(page).toHaveURL(/\/student$/);
    // The dashboard offers the world once the owner turns it on.
    await expect(page.getByRole("link", { name: /Explore in 3D/ })).toHaveAttribute("href", "/student/world");
    await page.goto("/student/world/cards/a-seat-at-the-table");
    await expect(page.getByTestId("classic-mission")).toBeVisible();
    await playMission(page, "set-table");
    // Wait for the checkpoint to reach the database, then come back later: same step.
    const { data: kid } = await db.from("child_profiles").select("id").eq("nickname", "Ivy").order("created_at", { ascending: false }).limit(1).single();
    await expect.poll(async () => (await db.from("world_mission_progress").select("next_step").eq("child_id", kid!.id).maybeSingle()).data?.next_step).toBe(2);
    await page.reload();
    await expect(page.getByTestId("mission-player")).toHaveAttribute("data-step", "set-table");
    await playMission(page);
    await expect(page.getByTestId("mission-finished")).toContainText("You earned the Seat at the Table stamp!");
    await expect.poll(async () => (await db.from("world_mission_progress").select("times_completed").eq("child_id", kid!.id).single()).data?.times_completed).toBe(1);

    // The 3D campus uses the same door rules as the 2D campus: nothing but the
    // always-open buildings opens before a Charm School course is finished.
    await page.goto("/student/world");
    await expect(page.getByTestId("academy-world")).toBeVisible({ timeout: 60_000 });
    await page.getByRole("button", { name: /My Map/ }).click();
    const map = page.getByRole("dialog", { name: "My Map" });
    await expect(map.getByRole("listitem").filter({ hasText: "Money Lab" })).toContainText("closed for now");
    await expect(map.getByRole("listitem").filter({ hasText: "Storybook Library" })).not.toContainText("closed for now");

    // A grown-up turns 3D off for this child: the world rests, picture cards still work.
    const { data: c } = await db.from("child_profiles").select("household_id").eq("id", kid!.id).single();
    await db.from("world_preferences").upsert({ child_id: kid!.id, household_id: c!.household_id, enabled: false });
    await page.goto("/student/world");
    await expect(page.getByRole("heading", { name: "3D Academy World is resting today" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Play A Seat at the Table with picture cards" })).toHaveAttribute("href", "/student/world/cards/a-seat-at-the-table");
    // The Grocery Store Challenge is Premium, so a free family doesn't get a link to it.
    await expect(page.getByRole("link", { name: "Play The Grocery Store Challenge with picture cards" })).toHaveCount(0);
    await page.goto("/student");
    await expect(page.getByRole("link", { name: /Explore in 3D/ })).toHaveCount(0);

    // The Avatar Studio on My Settings saves the same avatar the grown-up sees.
    await page.goto("/student/settings");
    const studio = page.getByRole("region", { name: "Avatar Studio" });
    await studio.getByRole("button", { name: "Afro", exact: true }).click();
    await studio.getByRole("button", { name: "Headphones", exact: true }).click();
    await studio.getByRole("button", { name: "Save my look" }).click();
    await expect(studio.getByRole("status")).toHaveText("Saved! Looking great.");
    const { data: saved } = await db.from("child_profiles").select("avatar").eq("id", kid!.id).single();
    expect(saved!.avatar).toMatchObject({ hair: "afro", accessory: "headphones" });
  });
});
