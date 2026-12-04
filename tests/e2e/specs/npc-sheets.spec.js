import { test, expect } from "@playwright/test";
import { selectors } from "../helpers/selectors.js";
import { ACTOR_NAMES } from "../setup/bootstrap.js";
import { openGamePage, renderActorSheet } from "../helpers/game-page.js";

const BASE_URL = process.env.FOUNDRY_URL ?? "http://foundryvtt:30000";

test.describe("NPC Sheets", () => {
  let page;

  // A fresh joined page per test keeps the shared-page re-render races out.
  test.beforeEach(async ({ browser }) => {
    page = await openGamePage(browser, { baseURL: BASE_URL });
  });

  test.afterEach(async () => {
    await page?.context().close();
  });

  async function openActorSheet(actorName) {
    await renderActorSheet(page, actorName);
  }

  // -------------------------------------------------------------------------
  // Nobody
  // -------------------------------------------------------------------------

  test.describe("Nobody sheet", () => {
    test.beforeEach(async () => openActorSheet(ACTOR_NAMES.nobody));

    test("opens and displays the actor name", async () => {
      const sheet = page.locator(selectors.actorSheet.nobody).first();
      await expect(sheet).toBeVisible({ timeout: 10_000 });
      const nameInput = sheet.locator(selectors.actorSheet.nameInput);
      await expect(nameInput).toHaveValue(ACTOR_NAMES.nobody);
    });

    test("has Looks, Quirks and Plans editor sections", async () => {
      const sheet = page.locator(selectors.actorSheet.nobody).first();
      await expect(sheet).toBeVisible({ timeout: 10_000 });
      await expect(sheet.locator('label[for="system.looks"]')).toBeVisible();
      await expect(sheet.locator('label[for="system.quirks"]')).toBeVisible();
      await expect(sheet.locator('label[for="system.plans"]')).toBeVisible();
    });

    test("name field is editable", async () => {
      const sheet = page.locator(selectors.actorSheet.nobody).first();
      await expect(sheet).toBeVisible({ timeout: 10_000 });
      const nameInput = sheet.locator(selectors.actorSheet.nameInput);
      await nameInput.fill("E2E-Nobody-Renamed");
      await nameInput.press("Tab");
      await expect(nameInput).toHaveValue("E2E-Nobody-Renamed");
      // Restore
      await nameInput.fill(ACTOR_NAMES.nobody);
      await nameInput.press("Tab");
    });
  });

  // -------------------------------------------------------------------------
  // Somebody
  // -------------------------------------------------------------------------

  test.describe("Somebody sheet", () => {
    test.beforeEach(async () => openActorSheet(ACTOR_NAMES.somebody));

    test("opens and displays the actor name", async () => {
      const sheet = page.locator(selectors.actorSheet.somebody).first();
      await expect(sheet).toBeVisible({ timeout: 10_000 });
      const nameInput = sheet.locator(selectors.actorSheet.nameInput);
      await expect(nameInput).toHaveValue(ACTOR_NAMES.somebody);
    });

    test("has Quote, Looks, Quirks, Plans, Basics and Gear sections", async () => {
      const sheet = page.locator(selectors.actorSheet.somebody).first();
      await expect(sheet).toBeVisible({ timeout: 10_000 });
      await expect(sheet.locator('label[for="system.plans"]').first()).toBeVisible();
      await expect(sheet.locator('label[for="system.looks"]')).toBeVisible();
      await expect(sheet.locator('label[for="system.quirks"]')).toBeVisible();
      await expect(sheet.locator('label[for="system.basics"]')).toBeVisible();
      await expect(sheet.locator('label[for="system.gear"]')).toBeVisible();
    });
  });

  // -------------------------------------------------------------------------
  // Accomplice
  // -------------------------------------------------------------------------

  test.describe("Accomplice sheet", () => {
    test.beforeEach(async () => openActorSheet(ACTOR_NAMES.accomplice));

    test("opens and displays the actor name", async () => {
      const sheet = page.locator(selectors.actorSheet.accomplice).first();
      await expect(sheet).toBeVisible({ timeout: 10_000 });
      const nameInput = sheet.locator(selectors.actorSheet.nameInput);
      await expect(nameInput).toHaveValue(ACTOR_NAMES.accomplice);
    });

    test("has health and moxie fields", async () => {
      const sheet = page.locator(selectors.actorSheet.accomplice).first();
      await expect(sheet).toBeVisible({ timeout: 10_000 });
      await expect(sheet.locator('input[name="system.health.value"]')).toBeVisible();
      await expect(sheet.locator('input[name="system.moxie.value"]')).toBeVisible();
    });

    test("has Mutant Power editor section", async () => {
      const sheet = page.locator(selectors.actorSheet.accomplice).first();
      await expect(sheet).toBeVisible({ timeout: 10_000 });
      await expect(sheet.locator('label[for="system.mutantPower"]')).toBeVisible();
    });

    test("uses the Accomplice data model", async () => {
      const usesModel = await page.evaluate((name) => {
        const actor = game.actors.find((a) => a.name === name);
        return actor.system instanceof CONFIG.Actor.dataModels.accomplice;
      }, ACTOR_NAMES.accomplice);
      expect(usesModel).toBe(true);
    });

    test("migrates legacy mutantPowers data to mutantPower", async () => {
      const migrated = await page.evaluate(() =>
        CONFIG.Actor.dataModels.accomplice.migrateData({ mutantPowers: "<p>Legacy</p>" }),
      );
      expect(migrated.mutantPower).toBe("<p>Legacy</p>");
    });

    test("persists the Mutant Power field", async () => {
      const value = "<p>E2E-Teleportation</p>";
      const saved = await page.evaluate(
        async ({ name, value }) => {
          const actor = game.actors.find((a) => a.name === name);
          await actor.update({ "system.mutantPower": value });
          return actor.system.mutantPower;
        },
        { name: ACTOR_NAMES.accomplice, value },
      );
      expect(saved).toBe(value);
      const sheet = page.locator(selectors.actorSheet.accomplice).first();
      await expect(
        sheet
          .locator('[data-edit="system.mutantPower"], prose-mirror[name="system.mutantPower"]')
          .first(),
      ).toContainText("E2E-Teleportation");
    });
  });
});
