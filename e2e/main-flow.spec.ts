import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

async function openAsNewGuest(page: Page, url: string) {
  const [signup] = await Promise.all([
    page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === "/auth/v1/signup" &&
        response.request().method() === "POST",
      { timeout: 15_000 },
    ),
    page.goto(url),
  ]);

  if (!signup.ok()) {
    throw new Error(
      `Anonymous Supabase sign-in failed (HTTP ${signup.status()}): ${await signup.text()}`,
    );
  }
}

test("a guest starts a garden, invites a teammate, and receives kudos", async ({
  page: guestA,
  browser,
  context,
}) => {
  const workspaceName = `e2e-${Date.now()}-${randomUUID().slice(0, 8)}`;
  const nameA = "Alex";
  const nameB = "Blair";
  const addedName = "Casey";
  const note = "Thanks for helping me get started!";
  const slugPath = new RegExp(`/${workspaceName}(?:-[a-z0-9]+)?$`);

  await test.step("Guest A opens the home page and signs in", async () => {
    await openAsNewGuest(guestA, "/");
    await expect(guestA.getByLabel("Workspace name")).toBeVisible();
  });

  await test.step("Guest A creates a workspace and lands in the garden", async () => {
    await guestA.getByLabel("Your name").fill(nameA);
    await guestA.getByLabel("Workspace name").fill(workspaceName);
    await guestA.getByRole("button", { name: "Create the garden" }).click();
    await expect(guestA).toHaveURL(slugPath);
    await expect(
      guestA.getByRole("heading", { name: workspaceName }),
    ).toBeVisible();
    await expect(
      guestA.getByRole("button", { name: `${nameA} 0 flowers` }),
    ).toBeVisible();
  });

  const inviteLink =
    await test.step("Guest A copies the invite link", async () => {
      const origin = new URL(guestA.url()).origin;
      await context.grantPermissions(["clipboard-read", "clipboard-write"], {
        origin,
      });
      await guestA.getByRole("button", { name: "Copy invite link" }).click();
      await expect(
        guestA.getByRole("button", { name: "Link copied" }),
      ).toBeVisible();
      const link = await guestA.evaluate(() => navigator.clipboard.readText());
      const invite = new URL(link);
      expect(invite.origin).toBe(origin);
      expect(invite.pathname).toMatch(/^\/join\/[^/]+$/);
      return link;
    });

  // Match the viewport of Guest A while keeping Guest B's cookies isolated.
  const guestBContext = await browser.newContext({
    viewport: guestA.viewportSize(),
  });
  try {
    const guestB = await guestBContext.newPage();
    await test.step("Guest B joins through the invite in a new browser context", async () => {
      await openAsNewGuest(guestB, inviteLink);
      await guestB.getByLabel("Your name").fill(nameB);
      await guestB.getByRole("button", { name: "Join the garden" }).click();
      await expect(guestB).toHaveURL(guestA.url());
      await expect(
        guestB.getByRole("heading", { name: workspaceName }),
      ).toBeVisible();
      await expect(
        guestB.getByRole("button", { name: `${nameB} 0 flowers` }),
      ).toBeVisible();
    });

    await test.step("Guest B can thank Guest A but cannot select themself", async () => {
      await guestB.getByRole("button", { name: "Thank someone" }).click();
      const form = guestB.getByRole("dialog", { name: "Thank someone" });
      await form.getByRole("button", { name: "Recipient" }).click();
      const alex = guestB.getByRole("option", { name: nameA, exact: true });
      await expect(alex).toBeVisible();
      await expect(
        guestB.getByRole("option", { name: nameB, exact: true }),
      ).toHaveCount(0);
      await alex.click();
      await form.getByRole("radio", { name: "Kudos", exact: true }).check();
      await form.getByLabel("Note (optional)").fill(note);
      await form.getByRole("button", { name: "Send flower" }).click();
      await expect(form).toBeHidden();
      await expect(guestB.getByRole("status")).toHaveText("Flower sent!");
    });
  } finally {
    await guestBContext.close();
  }

  await test.step("Guest A sees Guest B's flower and note in the Plot panel", async () => {
    // Reload to fetch the kudos sent from the other browser context.
    await guestA.reload();
    await guestA
      .getByRole("button", { name: `${nameA} 1 flower`, exact: true })
      .click();
    const plot = guestA.getByRole("region", { name: `${nameA}'s plot` });
    const flower = plot
      .getByRole("list", { name: "Received flowers" })
      .getByRole("listitem");
    await expect(flower.getByRole("img", { name: /flower$/i })).toBeVisible();
    await expect(flower).toContainText(nameB);
    await expect(flower).toContainText(note);
    await guestA
      .getByRole("dialog", { name: nameA })
      .getByRole("button", { name: "Close" })
      .click();
  });

  await test.step("Guest A adds a person and their plot appears", async () => {
    await guestA.getByRole("button", { name: "People", exact: true }).click();
    await guestA
      .getByRole("dialog", { name: "People" })
      .getByRole("button", { name: "Add person" })
      .click();
    const addPerson = guestA.getByRole("dialog", { name: "Add person" });
    await addPerson.getByLabel("Name", { exact: true }).fill(addedName);
    await addPerson.getByRole("button", { name: "Add person" }).click();
    await expect(
      guestA
        .getByRole("list", { name: "Garden plots" })
        .getByRole("button", { name: `${addedName} 0 flowers` }),
    ).toBeVisible();
  });
});
