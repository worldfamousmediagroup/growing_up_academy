import { expect, test, type Page } from "@playwright/test";
import { serviceClient, totp } from "./helpers";
import { STUDIO_PAUSED } from "../../src/lib/studio/constants";

/**
 * Animation Studio (Phase 2): private to the owner and producers, behind
 * two-step sign-in. The owner runs a production; a producer is kept inside
 * the Studio; nothing can be published by hand.
 */
async function staffSignIn(page: Page, role: "owner" | "producer", next = "/admin/studio") {
  const db = serviceClient();
  const email = `${role}.${Date.now()}@example.test`;
  const password = "correct-horse-battery";
  const { data: created, error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { display_name: role } });
  expect(error).toBeNull();
  await db.from("staff_roles").insert({ user_id: created.user!.id, role });
  await page.goto(`/sign-in?next=${next}`);
  await page.getByLabel("Email").first().fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/mfa/);
  await page.getByRole("button", { name: "Set up two-step sign-in" }).click();
  const secret = (await page.locator("code").textContent())!.trim();
  await page.getByLabel("6-digit code").fill(totp(secret));
  await page.getByRole("button", { name: "Verify" }).click();
  // The owner lands on the admin overview; a producer is sent on to the Studio.
  // While paused, a producer is sent to the parent area instead.
  await expect(page).toHaveURL(STUDIO_PAUSED ? /\/(admin|parent)/ : /\/admin(\/studio)?$/);
  await expect(page).not.toHaveURL(/\/admin\/mfa/);
  return created.user!.id;
}

/**
 * Jay paused the Studio on 2026-12-17. While STUDIO_PAUSED is true it is gone
 * for everyone: these checks run instead of the full Studio tests below.
 */
test.describe("while the Studio is paused", () => {
  test.skip(!STUDIO_PAUSED, "The Studio is switched on.");

  test("owner: no Studio link, and every Studio page is not found", async ({ page }) => {
    await staffSignIn(page, "owner", "/admin");
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("navigation", { name: "Admin" }).getByRole("link", { name: "Animation Studio" })).toHaveCount(0);
    for (const path of ["/admin/studio", "/admin/studio/series", "/admin/studio/costs", "/admin/studio/director"]) {
      // The admin layout streams first, so the not-found page can arrive with a 200 status: check what shows.
      await page.goto(path);
      await expect(page.getByText("This page could not be found.")).toBeVisible();
      await expect(page.getByText("Animation Studio", { exact: true })).toHaveCount(0);
    }
  });

  test("producer: sent back to the parent area", async ({ page }) => {
    await staffSignIn(page, "producer", "/admin");
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/parent/);
  });
});

test.describe("while the Studio is on", () => {
test.skip(STUDIO_PAUSED, "Jay paused the Animation Studio on 2026-12-17.");

test("owner: Studio dashboard, Season One, episode edit, limits and the AI Director switch", async ({ page }) => {
  const db = serviceClient();
  await staffSignIn(page, "owner");

  await page.goto("/admin/studio");
  await expect(page.getByRole("heading", { name: "Growing Up Academy TV" })).toBeVisible();
  await expect(page.getByText("Claude API (AI Director, scripts)")).toBeVisible();

  await page.getByRole("navigation", { name: "Animation Studio" }).getByRole("link", { name: "Series & Episodes" }).click();
  await page.getByRole("link", { name: "Growing Up Academy: The Charm Crew" }).filter({ visible: true }).click();
  await expect(page.getByRole("heading", { name: "Season 1: Season One" })).toBeVisible();
  for (const title of ["1. The Power of Sharing", "6. Where Did My Money Go?", "12. The Road to Graduation"]) {
    await expect(page.getByRole("link", { name: title })).toBeVisible();
  }

  await page.getByRole("link", { name: "1. The Power of Sharing" }).click();
  await expect(page.getByRole("heading", { name: "The Power of Sharing" })).toBeVisible();
  await expect(page.getByLabel("Educational program")).toHaveValue(/.+/);
  await expect(page.getByRole("checkbox", { name: "Cameron" })).toBeChecked();
  await expect(page.getByRole("option", { name: /Published \(Publishing Center only\)/ })).toBeDisabled();
  await page.getByLabel("Production status").selectOption("script_development");
  await page.getByLabel("Target length (seconds)").fill("270");
  await page.getByRole("button", { name: "Save episode" }).click();
  await expect(page.getByText("Episode saved.")).toBeVisible();
  const { data: pilot } = await db.from("studio_episodes").select("status, target_seconds").eq("title", "The Power of Sharing").single();
  expect(pilot).toEqual({ status: "script_development", target_seconds: 270 });

  // Without a Claude key the AI Director cannot run or charge anything.
  await page.getByRole("link", { name: "Work on it with the AI Director" }).click();
  await expect(page.getByText(/Not connected yet/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Send to the AI Director" })).toBeDisabled();

  await page.goto("/admin/studio/costs");
  await expect(page.getByLabel("Per month ($)")).toHaveValue("150.00");
  await page.getByLabel("Per month ($)").fill("175");
  await page.getByRole("button", { name: "Save limits" }).click();
  await expect(page.getByText("Spending limits saved.")).toBeVisible();
  await page.getByLabel("Provider").fill("elevenlabs");
  await page.getByLabel("Amount ($)").fill("22");
  await page.getByLabel("What for").fill("Creator plan, first month");
  await page.getByRole("button", { name: "Record cost" }).click();
  await expect(page.getByText("Cost recorded.")).toBeVisible();
  await expect(page.getByRole("cell", { name: "Creator plan, first month" })).toBeVisible();

  await page.goto("/admin/studio/assets");
  await expect(page.getByText("Growing Up Academy TV visual quality reference")).toBeVisible();

  // Restore seed state for other runs.
  await db.from("studio_budget_settings").update({ monthly_cents: 15000 }).eq("id", true);
  await db.from("studio_episodes").update({ status: "concept", target_seconds: 240 }).eq("title", "The Power of Sharing");
  await db.from("studio_cost_ledger").delete().eq("description", "Creator plan, first month");
});

test("producer: kept inside the Studio, no final approval, no limit changes", async ({ page }) => {
  await staffSignIn(page, "producer");
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/studio$/);
  await page.goto("/admin/support");
  await expect(page).toHaveURL(/\/admin\/studio$/);

  const db = serviceClient();
  const { data: pilot } = await db.from("studio_episodes").select("id").eq("title", "The Power of Sharing").single();
  await page.goto(`/admin/studio/episodes/${pilot!.id}`);
  await expect(page.getByRole("option", { name: "Final Approval (owner only)" })).toBeDisabled();

  await page.goto("/admin/studio/costs");
  await expect(page.getByText("Only the owner changes limits.")).toBeVisible();
  await expect(page.getByLabel("Per month ($)")).toBeDisabled();
});
});

test("a parent cannot open the Studio", async ({ page }) => {
  await page.goto("/admin/studio");
  if (STUDIO_PAUSED) await expect(page.getByText("This page could not be found.")).toBeVisible();
  else await expect(page).not.toHaveURL(/\/admin\/studio/);
});
