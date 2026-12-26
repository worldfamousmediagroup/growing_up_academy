import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { GAME_INFO, type GameSlug } from "../../src/lib/games/core";
import { FEELING_STORIES } from "../../src/lib/games/emotion-explorer";
import { FRIEND_STORIES } from "../../src/lib/games/friendship-builder";
import { MISSIONS, TEAM } from "../../src/lib/games/leadership-quest";
import { MANNERS_ROUNDS } from "../../src/lib/games/manners-match";
import { DAY } from "../../src/lib/games/responsibility-challenge";
import { PLACES } from "../../src/lib/games/safety-explorer";
import { familyWithChild } from "./helpers";

/**
 * My Games: each of the six games is played from start to finish, with a wrong
 * try first where there is one, and checked for accessibility and sideways
 * scrolling on iPad and phone along the way.
 */
const nick = (prefix: string) => `${prefix}${Date.now().toString().slice(-5)}`.replace(/\d/g, (d) => "abcdefghij"[Number(d)]);
const IPAD = { width: 1080, height: 810 };
const PHONE = { width: 390, height: 844 };

const game = (page: Page) => page.locator("main").filter({ visible: true });
/** Picture buttons add words like "Try another one" after a tap, so match the start of the name. */
const tap = (page: Page, label: string) => game(page).getByRole("button").filter({ hasText: label }).click();
/** Whole names only: an answer like "Finish chewing, then talk." must not pass for the Finish button. */
const next = (page: Page, name: string | RegExp) => game(page).getByRole("button", { name, exact: true }).click();
const texts = (page: Page) => game(page).innerText();

async function check(page: Page, name: string) {
  for (const [device, size] of [["phone", PHONE], ["ipad", IPAD]] as const) {
    await page.setViewportSize(size);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${name} scrolls sideways on ${device}`).toBeLessThanOrEqual(1);
    const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    const serious = result.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${name} (${device}): ${v.id} ${v.nodes[0]?.html}`)).toEqual([]);
    await page.screenshot({ path: `test-results/screens/games/${name}-${device}.png`, fullPage: true });
  }
}

async function start(page: Page, slug: GameSlug) {
  await page.goto("/student/games");
  await game(page).getByRole("link").filter({ hasText: GAME_INFO[slug].title }).click();
  await expect(page.getByRole("heading", { level: 1, name: GAME_INFO[slug].title })).toBeVisible();
  await check(page, `${slug}-0-welcome`);
  await next(page, "Start the game");
}
async function finished(page: Page, slug: GameSlug) {
  await expect(game(page).getByRole("heading", { name: "You did it!" })).toBeVisible();
  await check(page, `${slug}-9-done`);
  await next(page, "Play again");
  await expect(game(page).getByRole("region", { name: "Game", exact: true })).toBeVisible();
}

let page: Page;
test.beforeAll(async ({ browser }) => {
  page = await (await browser.newContext({ viewport: IPAD, reducedMotion: "reduce" })).newPage();
  const nickname = nick("Gamer");
  await familyWithChild(page, nickname);
  await page.goto("/parent");
  await page.getByRole("button", { name: `Open the academy for ${nickname}` }).click();
  await expect(page).toHaveURL(/\/student$/);
});
test.afterAll(() => page.context().close());

test("My Games has no coming-soon tiles left, and unknown games are not found", async () => {
  await page.goto("/student/games");
  await expect(game(page).getByRole("link")).toHaveCount(8);
  await expect(page.getByText("Coming soon")).toHaveCount(0);
  await check(page, "my-games");
  // The Money Lab is closed until Charm School is finished: its tile explains that instead of a missing page.
  await game(page).getByRole("link").filter({ hasText: "Money Lab" }).click();
  await expect(page).toHaveURL(/\/student\/place\//);
  await expect(page.getByRole("heading", { level: 1 }).filter({ visible: true })).toBeVisible();
  await page.goto("/student/games/not-a-game");
  await expect(game(page).getByRole("button", { name: "Start the game" })).toHaveCount(0);
});

test("Read this to me uses the device's voice and respects Sound off", async () => {
  const reader = await page.context().newPage();
  await reader.addInitScript(() => {
    const said: string[] = [];
    const voice = { localService: true, lang: "en-US", default: true, name: "Test" };
    Object.assign(window, { said, SpeechSynthesisUtterance: class { constructor(public text: string) {} } });
    Object.defineProperty(window, "speechSynthesis", { value: { getVoices: () => [voice], speak: (u: { text: string }) => said.push(u.text), cancel() {}, addEventListener() {}, removeEventListener() {} } });
  });
  const said = () => reader.evaluate(() => (window as unknown as { said: string[] }).said);
  await reader.goto("/student/games/safety-explorer");
  await reader.getByRole("button", { name: "Sound off" }).click();
  await reader.getByRole("button", { name: "Read this to me" }).click();
  expect(await said()).toEqual([]);
  await reader.getByRole("button", { name: "Sound is off" }).click();
  await reader.getByRole("button", { name: "Read this to me" }).click();
  expect((await said())[0]).toContain(GAME_INFO["safety-explorer"].hello);
  await reader.close();
});

test("Manners Match", async () => {
  test.setTimeout(90_000);
  await start(page, "manners-match");
  for (let r = 0; r < 3; r++) {
    const title = await game(page).getByRole("heading", { level: 2 }).innerText();
    const round = MANNERS_ROUNDS.find((x) => x.title === title)!;
    await tap(page, round.pairs[0].moment);
    await tap(page, round.pairs[1].manners);
    await expect(game(page).getByRole("status")).toContainText("Not quite");
    // The moment stays picked, so only the answer needs another tap.
    await tap(page, round.pairs[0].manners);
    await expect(game(page).getByRole("status")).toContainText("It's a match!");
    if (r === 0) await check(page, "manners-match-1-round");
    for (const p of round.pairs.slice(1)) {
      // Answers can be tapped first, too.
      await tap(page, p.manners);
      await tap(page, p.moment);
    }
    await next(page, r === 2 ? "Finish" : "Next round");
  }
  await finished(page, "manners-match");
});

test("Responsibility Challenge", async () => {
  test.setTimeout(90_000);
  await start(page, "responsibility-challenge");
  for (const [i, part] of DAY.entries()) {
    await tap(page, part.jobs.find((j) => !j.good)!.label);
    await expect(game(page).getByText("0 of 2 jobs picked")).toBeVisible();
    const jobs = part.jobs.filter((j) => j.good).slice(0, 2);
    for (const j of jobs) await tap(page, j.label);
    if (i === 0) await check(page, "responsibility-challenge-1-plan");
    await next(page, "That's my plan!");
    const now = await texts(page);
    const surprise = part.surprises.find((s) => now.includes(s.text))!;
    await tap(page, surprise.choices.find((c) => !c.good)!.label);
    await expect(game(page).getByRole("button", { name: "Back to my jobs" })).toHaveCount(0);
    await tap(page, surprise.choices.find((c) => c.good)!.label);
    if (i === 0) await check(page, "responsibility-challenge-2-surprise");
    await next(page, "Back to my jobs");
    for (const j of jobs) await next(page, `I did it: ${j.label}`);
    if (i === 0) await check(page, "responsibility-challenge-3-jobs");
    await next(page, /^(Go to|Finish my day)/);
  }
  await finished(page, "responsibility-challenge");
});

test("Friendship Builder, with every friend", async () => {
  test.setTimeout(120_000);
  await start(page, "friendship-builder");
  for (const [n, story] of FRIEND_STORIES.entries()) {
    if (n === 0) await check(page, "friendship-builder-1-friends");
    await tap(page, story.title);
    for (const [i, turn] of story.turns.entries()) {
      await tap(page, turn.replies.find((r) => !r.good)!.label);
      await expect(game(page).getByText(`${i} of 5 planks`)).toBeVisible();
      await tap(page, turn.replies.find((r) => r.good)!.label);
      await expect(game(page).getByText(`${i + 1} of 5 planks`)).toBeVisible();
      if (n === 0 && i === 1) await check(page, "friendship-builder-2-talk");
      await next(page, "Keep building");
    }
    await expect(game(page).getByText(story.ending)).toBeVisible();
    await next(page, "Finish");
    if (n < FRIEND_STORIES.length - 1) await next(page, "Play again");
  }
  await finished(page, "friendship-builder");
});

test("Safety Explorer", async () => {
  test.setTimeout(90_000);
  await start(page, "safety-explorer");
  for (const [i, place] of PLACES.entries()) {
    if (i === 3) await check(page, "safety-explorer-1-map");
    await game(page).getByRole("button", { name: place.name, exact: true }).click();
    const now = await texts(page);
    const q = place.questions.find((x) => now.includes(x.text))!;
    await tap(page, q.choices.find((c) => !c.good)!.label);
    await expect(game(page).getByRole("status")).toContainText("Look again!");
    await tap(page, q.choices.find((c) => c.good)!.label);
    if (i === 0) await check(page, "safety-explorer-2-choice");
    await next(page, "Get my stamp");
    await expect(game(page).getByText(`${i + 1} of 6 safety stamps`)).toBeVisible();
  }
  await next(page, "Finish");
  await finished(page, "safety-explorer");
});

test("Emotion Explorer", async () => {
  test.setTimeout(90_000);
  await start(page, "emotion-explorer");
  for (let i = 0; i < 5; i++) {
    const now = await texts(page);
    const s = FEELING_STORIES.find((x) => now.includes(x.story))!;
    await tap(page, s.others[0].name);
    await expect(game(page).getByRole("status")).toContainText("Look at the body clue again");
    await tap(page, s.feeling.name);
    if (i === 0) await check(page, "emotion-explorer-1-name");
    await next(page, "What next?");
    await tap(page, s.ideas.find((x) => !x.good)!.label);
    for (const idea of s.ideas.filter((x) => x.good)) await tap(page, idea.label);
    await expect(game(page).getByText(`${i + 1} of 5 flowers`)).toBeVisible();
    if (i === 1) await check(page, "emotion-explorer-2-help");
    await next(page, i === 4 ? "Finish" : "Next feeling");
  }
  await finished(page, "emotion-explorer");
});

test("Leadership Quest, every mission", async () => {
  test.setTimeout(120_000);
  await start(page, "leadership-quest");
  for (const [n, mission] of MISSIONS.entries()) {
    if (n === 0) await check(page, "leadership-quest-1-missions");
    await tap(page, mission.title);
    for (let i = 0; i < 4; i++) {
      const now = await texts(page);
      const job = mission.jobs.find((j) => now.includes(`Who should do this job: ${j.title}?`))!;
      const best = TEAM.find((t) => t.slug === job.best)!;
      const free = mission.jobs.filter((j) => j !== job && now.includes(TEAM.find((t) => t.slug === j.best)!.strength));
      if (free[0]) {
        await tap(page, TEAM.find((t) => t.slug === free[0].best)!.strength);
        await expect(game(page).getByRole("status")).toContainText("But look for");
      }
      if (n === 0 && i === 1) await check(page, "leadership-quest-2-team");
      await tap(page, best.strength);
      await expect(game(page).getByRole("status")).toContainText(job.why);
    }
    await next(page, "Start the mission");
    for (const [i, q] of mission.choices.entries()) {
      await tap(page, q.choices.find((c) => !c.good)!.label);
      await tap(page, q.choices.find((c) => c.good)!.label);
      if (n === 0 && i === 0) await check(page, "leadership-quest-3-choice");
      await next(page, "Keep climbing");
    }
    await expect(game(page).getByText(mission.ending)).toBeVisible();
    if (n === 0) await check(page, "leadership-quest-4-flag");
    await next(page, "Finish");
    if (n < MISSIONS.length - 1) await next(page, "Play again");
  }
  await finished(page, "leadership-quest");
});
