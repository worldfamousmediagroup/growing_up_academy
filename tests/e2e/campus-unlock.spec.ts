import { expect, test } from "@playwright/test";
import { familyWithChild, serviceClient, answerLessonQuiz } from "./helpers";

const nick = (prefix: string) => `${prefix}${Date.now().toString().slice(-5)}`.replace(/\d/g, (d) => "abcdefghij"[Number(d)]);

/**
 * "Finish Charm School first" (Jay, 2026-12-04): a new child can enter Charm
 * School, the Welcome Hall, the Library and the Every Ability Center. Every
 * other building says which course to finish, and opens once it is done.
 * The Premium plan still applies on top.
 */
test("other buildings open after the child finishes a Charm School course", async ({ page }) => {
  const nickname = nick("Ollie");
  await familyWithChild(page, nickname);
  await page.getByRole("button", { name: `Open the academy for ${nickname}` }).click();
  await expect(page).toHaveURL(/\/student$/);

  // The list of places (on My Learning) names the course to finish.
  await page.getByRole("link", { name: /^(My Learning|Learn)$/ }).first().click();
  await expect(page).toHaveURL(/\/student\/learning$/);
  const places = page.getByRole("region", { name: "Places on campus" });
  await expect(places.getByRole("link", { name: /Charm School\s*Open!/ })).toBeVisible();
  await expect(places.getByRole("link", { name: /Storybook Library\s*Open!/ })).toBeVisible();
  await expect(places.getByRole("link", { name: /Every Ability Center\s*Open!/ })).toBeVisible();
  await expect(places.getByRole("link", { name: /Trophy Room\s*🔒 Finish “First Impressions” first/ })).toBeVisible();

  // A closed building explains why, with both reasons for a free family.
  await page.goto("/student/place/money-lab");
  await expect(page.getByText("This building opens when you finish the “First Impressions” course in Charm School. You can do it! It also needs the Premium plan, so ask your grown-up about it too.")).toBeVisible();
  await expect(page.getByText("You have finished 0 of 3 lessons so far.")).toBeVisible();
  await page.goto("/student/place/trophy-room");
  await expect(page.getByText("This building opens when you finish the “First Impressions” course in Charm School. You can do it!")).toBeVisible();
  await expect(page.getByText(/Premium/)).toHaveCount(0);

  // A lesson in another building is closed too.
  const db = serviceClient();
  const { data: other } = await db.from("lessons").select("id, courses!inner(slug)").eq("courses.slug", "money-basics").limit(1).single();
  await page.goto(`/student/lesson/${other!.id}`);
  await expect(page.getByText("This lesson opens when you finish the “First Impressions” course in Charm School. You can do it!")).toBeVisible();

  // Finish the Charm School course, one lesson at a time.
  await page.goto("/student/place/trophy-room");
  await page.getByRole("link", { name: "Go to Charm School" }).click();
  await expect(page).toHaveURL(/\/student\/place\/charm-school$/);
  for (const title of ["Hello and Welcome", "The Magic Words", "Introducing Yourself"]) {
    // Next keeps the previous page hidden in the page after moving on, so only look at what is visible.
    await page.getByRole("link", { name: new RegExp(title) }).filter({ visible: true }).first().click();
    await answerLessonQuiz(page);
    await page.getByRole("button", { name: "I finished this lesson" }).filter({ visible: true }).click();
    await expect(page.getByText("You finished this lesson and its quiz.").filter({ visible: true })).toBeVisible();
    await page.goto("/student/place/charm-school");
  }

  // Now the Trophy Room opens, and the Money Lab only waits for Premium.
  await page.goto("/student/place/trophy-room");
  await expect(page.getByRole("link", { name: "Open my trophy room" })).toBeVisible();
  await page.goto("/student/place/money-lab");
  await expect(page.getByText("This building opens with the Premium plan. Ask your grown-up about it.")).toBeVisible();
  await expect(page.getByText(/Charm School course/)).toHaveCount(0);
});
