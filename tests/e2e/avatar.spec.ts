import { expect, test } from "@playwright/test";
import { familyWithChild, serviceClient } from "./helpers";

const nick = (prefix: string) => `${prefix}${Date.now().toString().slice(-5)}`.replace(/\d/g, (d) => "abcdefghij"[Number(d)]);

/** The avatar builder offers boy or girl styles, and the choice is saved. */
test("a parent picks boy styles for a child's avatar", async ({ page }) => {
  const first = nick("Kai");
  await familyWithChild(page, first);
  const db = serviceClient();
  const { data: child } = await db.from("child_profiles").select("id").eq("nickname", first).single();
  await page.goto(`/parent/children/${child!.id}`);

  const look = page.getByRole("group", { name: "Boy or girl" });
  const hair = page.getByRole("group", { name: "Hair", exact: true });
  await look.getByText("Girl", { exact: true }).click();
  await expect(hair.getByText("Ponytail")).toBeVisible();
  await expect(hair.getByText("Fade")).toHaveCount(0);

  await look.getByText("Boy", { exact: true }).click();
  for (const style of ["Fade", "Waves", "Locs", "Cornrows", "Buzz cut"]) await expect(hair.getByText(style, { exact: true })).toBeVisible();
  await expect(hair.getByText("Ponytail")).toHaveCount(0);
  await expect(page.getByRole("group", { name: "Accessory" }).getByText("Bow")).toHaveCount(0);
  await hair.getByText("Waves", { exact: true }).click();

  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText(/saved/i).first()).toBeVisible();

  const { data } = await db.from("child_profiles").select("avatar").eq("id", child!.id).single();
  expect(data!.avatar).toMatchObject({ look: "boy", hair: "waves" });
});
