import { expect, test } from "@playwright/test";
import { serviceClient, totp } from "./helpers";

/**
 * Onboarding builder: staff copy the live questionnaire into a draft, edit a
 * question, send it for review and change the objective map. The live version
 * is never touched, and the draft is removed afterwards.
 */
test("onboarding builder: draft, edit, review and objective map", async ({ page }) => {
  const db = serviceClient();
  const email = `builder.${Date.now()}@example.test`;
  const password = "correct-horse-battery";
  const { data: created, error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { display_name: "Builder" } });
  expect(error).toBeNull();
  await db.from("staff_roles").insert([{ user_id: created.user!.id, role: "content_editor" }, { user_id: created.user!.id, role: "content_reviewer" }]);

  await page.goto("/sign-in?next=/admin");
  await page.getByLabel("Email").first().fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/mfa/);
  await page.getByRole("button", { name: "Set up two-step sign-in" }).click();
  const secret = (await page.locator("code").textContent())!.trim();
  await page.getByLabel("6-digit code").fill(totp(secret));
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page).toHaveURL(/\/admin$/);

  await page.getByRole("link", { name: "Onboarding builder" }).click();
  await expect(page.getByRole("heading", { name: "Onboarding builder" })).toBeVisible();
  const draftName = `E2E draft ${Date.now()}`;
  const copyName = page.getByRole("textbox", { name: /copied from version 1$/ });
  await copyName.fill(draftName);
  await copyName.locator("xpath=..").getByRole("button", { name: "Make a draft" }).click();
  await expect(page.getByRole("heading", { name: new RegExp(draftName) })).toBeVisible();
  const draftId = page.url().split("/admin/onboarding/")[1].split("?")[0];

  try {
    // Preview shows skill questions for an age.
    await expect(page.getByText(/standard skill questions/)).toBeVisible();

    // Weights must add up to 100.
    await page.getByRole("spinbutton", { name: "Interests" }).fill("15");
    await page.getByRole("button", { name: "Save weights" }).click();
    await expect(page.getByText("Weights must add up to 100 (they added up to 105).")).toBeVisible();

    // Edit a question: bad JSON is refused, a good edit is saved.
    await page.locator("li", { hasText: "please-thank-you" }).getByRole("link", { name: "Edit" }).click();
    await expect(page.getByRole("heading", { name: "Question: please-thank-you" })).toBeVisible();
    const options = page.getByLabel(/Answer choices/);
    const good = await options.inputValue();
    await options.fill("[{");
    await page.getByRole("button", { name: "Save question" }).click();
    await expect(page.getByText(/not valid JSON/)).toBeVisible();
    await page.getByLabel(/Answer choices/).fill(good);
    await page.getByLabel("Question for parents").fill("E2E edited wording?");
    await page.getByRole("button", { name: "Save question" }).click();
    await expect(page.getByText("Saved.", { exact: true })).toBeVisible();

    // Send for review: the draft locks; back to draft unlocks it.
    await page.goto(`/admin/onboarding/${draftId}`);
    await expect(page.locator("li[id^=\"q-\"]", { hasText: "E2E edited wording?" })).toBeVisible();
    await page.getByRole("button", { name: "Send for review" }).click();
    await expect(page.getByRole("button", { name: "Approve and publish" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Save weights" })).toHaveCount(0);
    await page.getByRole("button", { name: "Back to draft" }).click();
    await expect(page.getByRole("button", { name: "Send for review" })).toBeVisible();

    // The live version keeps its wording.
    const { data: live } = await db.from("onboarding_versions").select("id").eq("status", "published").single();
    expect(live!.id).not.toBe(draftId);
    const { count } = await db.from("assessment_questions").select("id", { count: "exact", head: true }).eq("version_id", live!.id).eq("prompt", "E2E edited wording?");
    expect(count).toBe(0);

    // Objective map: add a link and remove it again.
    await page.goto("/admin/onboarding/map?q=everyday-manners");
    const section = page.locator("#o-everyday-manners");
    await section.getByLabel("Type").selectOption("badge");
    await section.getByLabel("Content key").fill("e2e-test-badge");
    await section.getByRole("button", { name: "Add link" }).click();
    await expect(page.getByText("Link saved.")).toBeVisible();
    await expect(page.locator("#o-everyday-manners").getByText("e2e-test-badge")).toBeVisible();
    await page.getByRole("button", { name: "Remove badge e2e-test-badge from everyday-manners" }).click();
    await expect(page.getByText("Link removed.")).toBeVisible();
    await expect(page.locator("#o-everyday-manners").getByText("e2e-test-badge")).toHaveCount(0);
  } finally {
    await db.from("onboarding_versions").delete().eq("id", draftId);
    await db.from("objective_mappings").delete().eq("target_key", "e2e-test-badge");
  }
});
