import { expect, test } from "@playwright/test";
import { serviceClient, totp } from "./helpers";

/**
 * Staff must complete two-step sign-in. A content editor can edit a lesson
 * (each save keeps a version) but cannot publish; a parent cannot open admin.
 */
test("content editor: MFA, lesson edit with version, no publishing", async ({ page }) => {
  const db = serviceClient();
  const email = `editor.${Date.now()}@example.test`;
  const password = "correct-horse-battery";
  const { data: created, error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { display_name: "Editor" } });
  expect(error).toBeNull();
  await db.from("staff_roles").insert({ user_id: created.user!.id, role: "content_editor" });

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
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();

  // A live lesson cannot be changed by an editor without unpublishing it first.
  const { data: lesson } = await db.from("lessons").select("id").eq("slug", "the-magic-words").single();
  await db.from("lessons").update({ status: "published" }).eq("id", lesson!.id);
  await page.goto("/admin/programs/charm-school");
  await page.getByRole("link", { name: "The Magic Words" }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Live lessons are changed by a reviewer")).toBeVisible();

  // Editing a draft keeps a version of the previous text.
  await db.from("lessons").update({ status: "draft" }).eq("id", lesson!.id);
  await page.reload();
  const note = `e2e edit ${Date.now()}`;
  await page.getByLabel("Change note").fill(note);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Saved.", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText(note)).toBeVisible();

  // An editor may not publish (reviewers publish).
  await page.getByRole("combobox", { name: /^Status/ }).selectOption("published");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("A reviewer publishes content")).toBeVisible();
  await db.from("lessons").update({ status: "published" }).eq("id", lesson!.id);

  // Every Ability: an editor writes a simplified version (as a draft) and cannot record a review.
  await page.getByLabel("simplified lesson text").fill("Say please.\n\nSay thank you.");
  await page.getByRole("button", { name: "Save simplified version" }).click();
  await expect(page.getByText("Version saved.")).toBeVisible();
  await expect(page.getByText("Only content reviewers can record sign-offs.")).toBeVisible();
  const { data: variant } = await db.from("lesson_variants").select("status").eq("lesson_id", lesson!.id).eq("level", "simplified").single();
  expect(variant!.status).toBe("draft");
  await db.from("lesson_variants").delete().eq("lesson_id", lesson!.id);

  // Owner-only pages send an editor back to the overview.
  await page.goto("/admin/plans");
  await expect(page).toHaveURL(/\/admin$/);
});

test("a parent cannot open the admin center", async ({ page }) => {
  const email = `parent.admin.${Date.now()}@example.test`;
  await page.goto("/get-started");
  await page.getByLabel("Your name").fill("Plain Parent");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("correct-horse-battery");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create parent account" }).click();
  await expect(page).toHaveURL(/\/parent\/consent/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/parent$/);
  await page.goto("/admin/mfa");
  await expect(page).toHaveURL(/\/parent$/);
});
