import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

/** Gives the name a viewer is asked for, failing loudly if guest sign-in is off. */
async function giveName(page: Page, name: string) {
  await page.getByLabel("Your name").fill(name);
  const [signup] = await Promise.all([
    page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === "/auth/v1/signup" &&
        response.request().method() === "POST",
      { timeout: 15_000 },
    ),
    page.getByRole("button", { name: "Continue" }).click(),
  ]);

  if (!signup.ok()) {
    throw new Error(
      `Anonymous Supabase sign-in failed (HTTP ${signup.status()}): ${await signup.text()}`,
    );
  }
}

test("a visitor sees the garden at once, gives a name and thanks someone", async ({
  page,
  browser,
  context,
}) => {
  // The garden is shared by every run, so names must be unique.
  const id = randomUUID().slice(0, 8);
  const me = `Alex ${id}`;
  const teammate = `Casey ${id}`;
  const invitee = `Blair ${id}`;
  const note = "Thanks for helping me get started!";

  await test.step("The garden is visible without signing in", async () => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Kudos Garden" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Thank someone" }),
    ).toBeVisible();
    await expect(page).toHaveURL("/");
  });

  await test.step("Thanking asks for a name once, then opens the panel", async () => {
    await page.getByRole("button", { name: "Thank someone" }).click();
    await giveName(page, me);
    const form = page.getByRole("dialog", { name: "Thank someone" });
    await expect(form).toBeVisible();
    await form.getByRole("button", { name: "Cancel" }).click();
    await expect(
      page.getByRole("button", { name: `${me} 0 flowers` }),
    ).toBeVisible();
  });

  await test.step("A person is added and gets a plot", async () => {
    await page.getByRole("button", { name: "People", exact: true }).click();
    await page
      .getByRole("dialog", { name: "People" })
      .getByRole("button", { name: "Add person" })
      .click();
    const addPerson = page.getByRole("dialog", { name: "Add person" });
    await addPerson.getByLabel("Name", { exact: true }).fill(teammate);
    await addPerson.getByRole("button", { name: "Add person" }).click();
    await expect(
      page.getByRole("button", { name: `${teammate} 0 flowers` }),
    ).toBeVisible();
  });

  await test.step("The member thanks them, and cannot pick themself", async () => {
    await page.getByRole("button", { name: "Thank someone" }).click();
    const form = page.getByRole("dialog", { name: "Thank someone" });
    await form.getByRole("button", { name: "Recipient" }).click();
    await expect(
      page.getByRole("option", { name: me, exact: true }),
    ).toHaveCount(0);
    await page.getByRole("option", { name: teammate, exact: true }).click();
    await form.getByRole("radio", { name: "Kudos", exact: true }).check();
    await form.getByLabel("Note (optional)").fill(note);
    await form.getByRole("button", { name: "Send flower" }).click();
    await expect(form).toBeHidden();
    await expect(page.getByText("Flower sent!")).toBeVisible();
  });

  await test.step("The flower and note are in their plot", async () => {
    await page
      .getByRole("button", { name: `${teammate} 1 flower`, exact: true })
      .click();
    const flower = page
      .getByRole("region", { name: `${teammate}'s plot` })
      .getByRole("list", { name: "Received flowers" })
      .getByRole("listitem");
    await expect(flower.getByRole("img", { name: /flower$/i })).toBeVisible();
    await expect(flower).toContainText(me);
    await expect(flower).toContainText(note);
    await page
      .getByRole("dialog", { name: teammate })
      .getByRole("button", { name: "Close" })
      .click();
  });

  const inviteLink = await test.step("The invite link can be copied", async () => {
    const origin = new URL(page.url()).origin;
    await context.grantPermissions(["clipboard-read", "clipboard-write"], {
      origin,
    });
    await page.getByRole("button", { name: "Copy invite link" }).click();
    await expect(
      page.getByRole("button", { name: "Link copied" }),
    ).toBeVisible();
    const link = await page.evaluate(() => navigator.clipboard.readText());
    expect(new URL(link).origin).toBe(origin);
    expect(new URL(link).pathname).toMatch(/^\/join\/[^/]+$/);
    return link;
  });

  // A separate context keeps the invitee's cookies isolated.
  const inviteeContext = await browser.newContext({
    viewport: page.viewportSize(),
  });
  try {
    await test.step("A second guest joins through the invite link", async () => {
      const guest = await inviteeContext.newPage();
      await guest.goto(inviteLink);
      await guest.getByLabel("Your name").fill(invitee);
      await guest.getByRole("button", { name: "Join the garden" }).click();
      await expect(guest).toHaveURL(page.url());
      await expect(
        guest.getByRole("button", { name: `${invitee} 0 flowers` }),
      ).toBeVisible();
    });
  } finally {
    await inviteeContext.close();
  }
});
