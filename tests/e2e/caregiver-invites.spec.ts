import { expect, test } from "@playwright/test";
import { familyWithChild, serviceClient } from "./helpers";

/**
 * A parent invites a grandparent by link. The grandparent creates an account
 * with the invited email, accepts, sees only the shared parts and approves a
 * challenge. The parent then removes them and access ends.
 */
test("caregiver invite: share a link, accept, approve a challenge, remove", async ({ page, browser }) => {
  const db = serviceClient();
  const nickname = `Nia${Array.from({ length: 5 }, () => "abcdefghijklmnopqrstuvwxyz"[Math.floor(Math.random() * 26)]).join("")}`;
  await familyWithChild(page, nickname);
  const { data: child } = await db.from("child_profiles").select("id, household_id").eq("nickname", nickname).single();
  const { data: achievement } = await db.from("achievements").select("id, title").limit(1).single();
  await db.from("achievement_submissions").insert({ household_id: child!.household_id, child_id: child!.id, achievement_id: achievement!.id, status: "ready_for_review", child_reflection: "I said thank you to the bus driver." });

  // The parent creates the invite and gets a link to share.
  await page.getByRole("link", { name: "Family access" }).first().click();
  await expect(page.getByRole("heading", { name: "Family access" })).toBeVisible();
  const grandma = `grandma.${Date.now()}@example.test`;
  await page.getByLabel("Their email").fill(grandma);
  await page.getByLabel("Who are they?").selectOption("grandparent");
  await expect(page.getByRole("checkbox", { name: "See progress" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "See the learning plan" })).not.toBeChecked();
  await page.getByRole("button", { name: "Create invite link" }).click();
  await expect(page.getByText(`Invite ready for ${grandma}.`)).toBeVisible();
  const link = await page.getByLabel("Invite link").inputValue();
  expect(link).toMatch(/\/invite\/[a-f0-9]{48}$/);
  await expect(page.getByRole("link", { name: "Open in my email app" })).toHaveAttribute("href", /^mailto:/);

  // Grandma opens the link on her own device and creates an account.
  const other = await browser.newContext();
  const gp = await other.newPage();
  await gp.setExtraHTTPHeaders({ "x-real-ip": `10.1.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` });
  await gp.goto(new URL(link).pathname);
  await expect(gp.getByText(/Reading Parent invited you, as a grandparent/)).toBeVisible();
  await expect(gp.getByText(nickname)).toHaveCount(0);
  await gp.getByRole("link", { name: "Create a free account" }).click();
  await gp.getByLabel("Your name").fill("Grandma");
  await gp.getByLabel("Email").fill(grandma);
  await gp.getByLabel("Password").fill("correct-horse-battery");
  await gp.getByRole("checkbox", { name: /invited by a parent/ }).check();
  await gp.getByRole("button", { name: "Create parent account" }).click();
  await expect(gp).toHaveURL(/\/invite\//);
  await gp.getByRole("button", { name: "Accept invite" }).click();
  await expect(gp).toHaveURL(/\/parent\/helping\?joined=1/);
  await expect(gp.getByText("1 challenge waiting for approval")).toBeVisible();

  // She sees progress and the waiting challenge, but not the plan, and approves it.
  await gp.getByRole("link", { name: nickname }).click();
  await expect(gp.getByRole("heading", { name: "Progress" })).toBeVisible();
  await expect(gp.getByRole("heading", { name: "Learning plan" })).toHaveCount(0);
  await expect(gp.getByText("I said thank you to the bus driver.")).toBeVisible();
  await gp.getByRole("button", { name: "Approve" }).click();
  await expect(gp.getByText("Thank you! Your review was saved.")).toBeVisible();
  const { data: sub } = await db.from("achievement_submissions").select("status").eq("child_id", child!.id).single();
  expect(sub!.status).toBe("approved");

  // The link works only once.
  await gp.goto(new URL(link).pathname);
  await expect(gp.getByText(/already accepted/)).toBeVisible();

  // The parent sees the helper and removes them.
  await page.goto("/parent/family-access");
  await page.getByRole("button", { name: `Remove ${grandma}` }).click();
  await expect(page.getByText("Removed. They can no longer see your children.")).toBeVisible();
  await gp.goto(`/parent/helping/${child!.id}`);
  await expect(gp.getByRole("heading", { name: "Progress" })).toHaveCount(0);
  await other.close();
});
