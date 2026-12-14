import { expect, test } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

test("changes and remembers the time of day with the keyboard or pointer", async ({
  page,
}) => {
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Time of day" });
  const menu = page.getByRole("menu", { name: "Time of day" });
  const option = (name: string) => menu.getByRole("menuitemradio", { name });

  await expect(trigger).toBeVisible();
  await expect(trigger).not.toHaveAttribute("data-manual", "true");
  await expect(trigger).toHaveCSS("width", "44px");
  await expect(trigger).toHaveCSS("height", "44px");
  await trigger.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(menu).toBeInViewport({ ratio: 1 });
  await expect(menu.getByRole("menuitemradio")).toHaveText([
    "Auto",
    "Morning",
    "Day",
    "Dusk",
    "Night",
  ]);
  await expect(option("Auto")).toBeFocused();
  await expect(option("Auto")).toBeChecked();
  await page.keyboard.press("ArrowUp");
  await expect(option("Night")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(option("Auto")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();

  await trigger.press("Enter");
  await page.keyboard.press("Tab");
  await expect(menu).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Show the whole garden" }),
  ).toBeFocused();

  await trigger.press("Space");
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute("data-manual", "true");
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("kudos-garden:mood")))
    .toBe("night");

  await page.reload();
  await expect(trigger).toHaveAttribute("data-manual", "true");
  await expect(page.getByRole("button", { name: "Copy invite link" })).toHaveCSS(
    "background-color",
    "rgb(255, 255, 255)",
  );
  await trigger.click();
  await expect(option("Night")).toBeChecked();
  await option("Auto").click();
  await expect(menu).toBeHidden();
  await expect(trigger).not.toHaveAttribute("data-manual", "true");
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("kudos-garden:mood")))
    .toBe("auto");
});
