import { expect, test } from "@playwright/test";
import { familyWithChild, serviceClient, answerLessonQuiz } from "./helpers";

/**
 * Phase Three: a parent with an approved plan takes the monthly check-in,
 * changes a goal, sees old and new goals side by side, builds a new draft plan
 * to review (the approved plan stays), and opens the weekly report.
 */
test("monthly check-in, plan update to review, and weekly report", async ({ page }) => {
  const db = serviceClient();
  const nickname = `Kai${Array.from({ length: 5 }, () => "abcdefghijklmnopqrstuvwxyz"[Math.floor(Math.random() * 26)]).join("")}`;
  await familyWithChild(page, nickname);
  const { data: child } = await db.from("child_profiles").select("id, household_id").eq("nickname", nickname).single();
  const { data: version } = await db.from("onboarding_versions").select("id").eq("status", "published").single();
  // A plan approved 31 days ago, built from goals "improve manners" and "dining etiquette".
  const approvedAt = new Date(Date.now() - 31 * 86400000).toISOString();
  const { data: session } = await db.from("onboarding_sessions").insert({ household_id: child!.household_id, child_id: child!.id, version_id: version!.id, status: "completed", current_step: "done", completed_at: approvedAt }).select("id").single();
  await db.from("assessment_responses").insert({ session_id: session!.id, household_id: child!.household_id, child_id: child!.id, question_key: "goals", value: ["improve-manners", "dining-etiquette"] });
  const { data: plan } = await db.from("learning_plans").insert({ household_id: child!.household_id, child_id: child!.id, session_id: session!.id, version_id: version!.id, status: "approved", approved_at: approvedAt }).select("id").single();
  const { data: lesson } = await db.from("lessons").select("id, title").eq("slug", "the-magic-words").single();
  await db.from("lesson_progress").insert({ child_id: child!.id, lesson_id: lesson!.id, household_id: child!.household_id, status: "completed", completed_at: new Date().toISOString() });

  // The Growth Journey tab says the check-in is due.
  await page.goto(`/parent/children/${child!.id}/journey`);
  await expect(page.getByText(/Time for a two-minute check-in/)).toBeVisible();

  // Weekly report: this week's lesson and a conversation starter.
  await page.getByRole("link", { name: "See this week's report" }).click();
  await expect(page.getByText(`Finished the lesson ${lesson!.title}`)).toBeVisible();
  await expect(page.getByText(new RegExp(`What was your favorite part of ${lesson!.title}`))).toBeVisible();
  await page.getByRole("link", { name: "← Earlier week" }).click();
  await expect(page.getByText(/A quiet week/)).toBeVisible();

  // The check-in.
  await page.goto(`/parent/children/${child!.id}/journey/check-in`);
  await expect(page.getByRole("heading", { name: `Monthly check-in for ${nickname}` })).toBeVisible();
  await page.getByRole("group", { name: "Improve manners" }).getByLabel("Goal reached!").check();
  await page.getByRole("group", { name: "Learn proper dining etiquette" }).getByLabel("Some progress").check();
  await page.getByLabel("Too hard").check();
  await page.getByRole("group", { name: "Goals for the next month" }).getByLabel("Improve manners").uncheck();
  await page.getByRole("group", { name: "Goals for the next month" }).getByLabel("Encourage sharing").check();
  await page.getByLabel("A win to celebrate (optional)").fill("Said please at the bakery all by herself.");
  await page.getByRole("button", { name: "Save check-in" }).click();

  await expect(page.getByRole("heading", { name: "Check-in saved" })).toBeVisible();
  await expect(page.getByText("Said please at the bakery all by herself.")).toBeVisible();
  await expect(page.getByText("(set aside)")).toBeVisible();
  await expect(page.getByText("New", { exact: true })).toBeVisible();
  await expect(page.getByText("Your goals for the next month changed.")).toBeVisible();
  await expect(page.getByLabel("Make activities easier from now on")).toBeChecked();

  // Building a new plan makes a draft to review; the approved plan stays.
  await page.getByRole("button", { name: "Build a new plan to review" }).click();
  await expect(page).toHaveURL(/\/plan\?from=check-in/);
  await expect(page.getByText("Here is a new plan built from your check-in.")).toBeVisible();
  const { data: plans } = await db.from("learning_plans").select("id, status").eq("child_id", child!.id);
  expect(plans!.find((p) => p.id === plan!.id)!.status).toBe("approved");
  expect(plans!.some((p) => p.status === "draft")).toBe(true);
  const { data: kid } = await db.from("child_profiles").select("difficulty").eq("id", child!.id).single();
  expect(kid!.difficulty).toBe("easier");
});

test("lesson feelings become a suggestion the parent can turn into a plan to review", async ({ page, browser }) => {
  const db = serviceClient();
  const nickname = `Ari${Array.from({ length: 5 }, () => "abcdefghijklmnopqrstuvwxyz"[Math.floor(Math.random() * 26)]).join("")}`;
  const { email, password } = await familyWithChild(page, nickname);
  const { data: child } = await db.from("child_profiles").select("id, household_id").eq("nickname", nickname).single();
  const { data: version } = await db.from("onboarding_versions").select("id").eq("status", "published").single();
  const approvedAt = new Date(Date.now() - 3 * 86400000).toISOString();
  const { data: session } = await db.from("onboarding_sessions").insert({ household_id: child!.household_id, child_id: child!.id, version_id: version!.id, status: "completed", current_step: "done", completed_at: approvedAt }).select("id").single();
  await db.from("assessment_responses").insert({ session_id: session!.id, household_id: child!.household_id, child_id: child!.id, question_key: "goals", value: ["improve-manners"] });
  const { data: plan } = await db.from("learning_plans").insert({ household_id: child!.household_id, child_id: child!.id, session_id: session!.id, version_id: version!.id, status: "approved", approved_at: approvedAt }).select("id").single();
  const { data: lessons } = await db.from("lessons").select("id, title").in("slug", ["hello-and-welcome", "the-magic-words"]);

  // The child finishes two lessons and says both felt too hard.
  await page.getByRole("button", { name: `Open the academy for ${nickname}` }).click();
  await expect(page).toHaveURL(/\/student/);
  for (const lesson of lessons!) {
    await page.goto(`/student/lesson/${lesson.id}`);
    await answerLessonQuiz(page);
    await page.getByRole("button", { name: "I finished this lesson" }).click();
    await expect(page.getByText("How did it feel?")).toBeVisible();
    await page.getByRole("button", { name: /Too hard/ }).click();
    await expect(page.getByText("Thanks for telling us!")).toBeVisible();
  }

  // The parent, on another device, sees the suggestion with its reason.
  const other = await browser.newContext();
  const parent = await other.newPage();
  await parent.goto("/sign-in");
  await parent.getByLabel("Email").first().fill(email);
  await parent.getByLabel("Password", { exact: true }).fill(password);
  await parent.getByRole("button", { name: "Sign in" }).click();
  await expect(parent).toHaveURL(/\/parent/);
  await parent.goto(`/parent/children/${child!.id}/journey`);
  await expect(parent.getByRole("heading", { name: "Suggested changes" })).toBeVisible();
  await expect(parent.getByText(`${nickname} said 2 of the last 2 lessons felt too hard.`)).toBeVisible();
  await expect(parent.getByText(/: Too hard/).first()).toBeVisible();
  await parent.getByRole("button", { name: "Build a new plan to review" }).first().click();
  await expect(parent).toHaveURL(/\/plan\?from=activity/);
  await expect(parent.getByText(/based on .* recent activity/)).toBeVisible();
  const { data: plans } = await db.from("learning_plans").select("id, status").eq("child_id", child!.id);
  expect(plans!.find((p) => p.id === plan!.id)!.status).toBe("approved");
  expect(plans!.some((p) => p.status === "draft")).toBe(true);
  const { data: kid } = await db.from("child_profiles").select("difficulty").eq("id", child!.id).single();
  expect(kid!.difficulty).toBe("easier");
  await other.close();
});
