import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

/** Gives the name a viewer is asked for, failing loudly if guest sign-in is off. */
async function giveName(page: Page, name: string) {
  // Public forms require at least 1.5 seconds between opening and submitting.
  await page.getByLabel("Your name").pressSequentially(name, { delay: 140 });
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

async function openPeople(page: Page) {
  await page.getByRole("button", { name: "People", exact: true }).click();
  return page.getByRole("dialog", { name: "People" });
}

test("a visitor sees the garden at once, gives a name and thanks someone", async ({
  page,
  browser,
  context,
}) => {
  test.setTimeout(150_000);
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
    await expect(
      page.getByRole("application", { name: /^The garden\./ }),
    ).toBeVisible();
    await expect(page).toHaveURL("/");
  });

  await test.step("Thanking asks for a name once, then opens the panel", async () => {
    await page.getByRole("button", { name: "Thank someone" }).click();
    await giveName(page, me);
    const form = page.getByRole("dialog", { name: "Thank someone" });
    await expect(form.getByRole("combobox")).toBeVisible();
    await form.getByRole("button", { name: "Close" }).click();
    await expect(
      page.getByRole("button", { name: "Go to your plot" }),
    ).toBeVisible();
  });

  await test.step("A person is added and gets a plot", async () => {
    const people = await openPeople(page);
    await people.getByRole("button", { name: "Add people" }).click();
    const addPerson = page.getByRole("dialog", { name: "Add people" });
    await addPerson.getByLabel("Who", { exact: true }).fill(teammate);
    await addPerson.getByRole("button", { name: "Add", exact: true }).click();
    await expect(addPerson).toBeHidden();
    const updatedPeople = await openPeople(page);
    await expect(
      updatedPeople.getByRole("button", { name: `${teammate} 0 flowers` }),
    ).toBeVisible();
    await updatedPeople.getByRole("button", { name: "Close" }).click();
  });

  await test.step("The member thanks them, and cannot pick themself", async () => {
    await page.getByRole("button", { name: "Thank someone" }).click();
    const form = page.getByRole("dialog", { name: "Thank someone" });
    const recipient = form.getByRole("combobox", {
      name: "Who are you thanking?",
    });
    await recipient.fill(me);
    await expect(
      form.getByRole("option", { name: me, exact: true }),
    ).toHaveCount(0);
    await recipient.fill(teammate);
    await form.getByRole("option", { name: teammate, exact: true }).click();
    await form.getByRole("radio", { name: "Kudos", exact: true }).check();
    await form.getByLabel("What for? (optional)").pressSequentially(note, { delay: 50 });
    await form.getByRole("button", { name: "Plant a thank-you" }).click();
    await expect(form).toBeHidden();
    await expect(page.getByText(/^Planted a flower for Casey\./)).toBeVisible();
  });

  await test.step("The flower and note are in their plot", async () => {
    const people = await openPeople(page);
    await people
      .getByRole("button", { name: `${teammate} 1 flower`, exact: true })
      .click();
    const plot = page.getByRole("dialog", { name: teammate });
    const flower = plot
      .getByRole("list", { name: "Received flowers" })
      .getByRole("listitem");
    await expect(flower.getByRole("img", { name: /flower$/i })).toBeVisible();
    await expect(flower).toContainText(me);
    await expect(flower).toContainText(note);
    await plot.getByRole("button", { name: "Close" }).click();
  });

  const inviteLink =
    await test.step("The invite link can be copied", async () => {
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
    reducedMotion: "reduce",
  });
  try {
    await test.step("A second guest joins through the invite link", async () => {
      const guest = await inviteeContext.newPage();
      await guest.goto(inviteLink);
      await guest.getByLabel("Your name").pressSequentially(invitee, { delay: 140 });
      await guest.getByRole("button", { name: "Join the garden" }).click();
      await expect(guest).toHaveURL(page.url());
      const people = await openPeople(guest);
      await expect(
        people.getByRole("button", { name: `${invitee} (you) 0 flowers` }),
      ).toBeVisible();
    });
  } finally {
    await inviteeContext.close();
  }
});
