import { expect, test } from "@playwright/test";
import { familyWithChild, serviceClient } from "./helpers";

const nick = (prefix: string) => `${prefix}${Date.now().toString().slice(-5)}`.replace(/\d/g, (d) => "abcdefghij"[Number(d)]);

async function tap(page: import("@playwright/test").Page, ...names: string[]) {
  for (const name of names) await page.getByRole("button", { name, exact: true }).click();
}

/**
 * Kid sign-in (Jay's approval, 2026-12-06): a parent turns it on with 4 secret
 * pictures, the child signs in alone with the family code, reaches only the
 * student area, and can sign out to the kids page.
 */
test("a child signs in with the family code and secret pictures", async ({ page, browser }) => {
  const name = nick("Kay");
  await familyWithChild(page, name);
  const { data: child } = await serviceClient().from("child_profiles").select("id").eq("nickname", name).single();
  await page.goto(`/parent/children/${child!.id}`);

  const card = page.locator("#kid-sign-in");
  await expect(card.getByText("Off", { exact: true })).toBeVisible();
  await card.getByRole("button", { name: "Star", exact: true }).click();
  await card.getByRole("button", { name: "Apple", exact: true }).click();
  await card.getByRole("button", { name: "Rocket", exact: true }).click();
  await card.getByRole("button", { name: "Cat", exact: true }).click();
  await card.getByRole("button", { name: "Turn on kid sign-in" }).click();
  await expect(card.getByText("Saved. Show your child their 4 pictures.")).toBeVisible();
  await expect(card.getByText("On", { exact: true })).toBeVisible();
  const familyCode = (await card.locator("strong.font-mono").innerText()).trim();
  expect(familyCode).toMatch(/^[A-Z]{4,6}-[0-9]{4}$/);

  // A different device, with nobody signed in.
  const kidContext = await browser.newContext({ extraHTTPHeaders: { "x-real-ip": `10.9.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` } });
  const kid = await kidContext.newPage();
  await kid.goto("/kids");
  await kid.getByPlaceholder("SUNNY-4821").fill(familyCode.toLowerCase());
  await kid.getByRole("button", { name: "Next" }).click();
  await expect(kid.getByText(`Hi, ${name}!`)).toBeVisible();

  // Wrong pictures first.
  await tap(kid, "Moon", "Moon", "Moon", "Moon");
  await kid.getByRole("button", { name: "Let's go!" }).click();
  await expect(kid.getByText("Those aren't your pictures. Try again!")).toBeVisible();

  await tap(kid, "Star", "Apple", "Rocket", "Cat");
  await kid.getByRole("button", { name: "Let's go!" }).click();
  await expect(kid).toHaveURL(/\/student$/);

  // The parent area stays closed to the child.
  await kid.goto("/parent");
  await expect(kid).toHaveURL(/\/student\/grown-up/);
  await kid.getByRole("button", { name: "Sign out / switch kid" }).click();
  await expect(kid).toHaveURL(/\/kids$/);
  await kidContext.close();

  // The parent sees the tries.
  await page.reload();
  await expect(card.getByText("signed in", { exact: false }).first()).toBeVisible();
  await expect(card.getByText("wrong pictures").first()).toBeVisible();
});
