import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { test, expect } from "@playwright/test";
import { openGamePage } from "../helpers/game-page.js";

const BASE_URL = process.env.FOUNDRY_URL ?? "http://foundryvtt:30000";

// Driven by template.json so new types are covered automatically.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const template = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "../../../template.json"), "utf8"),
);
const DOCUMENT_TYPES = ["Actor", "Item"].flatMap((documentName) =>
  template[documentName].types.map((type) => ({ documentName, type })),
);

// Foundry silently drops edits to a misspelled type key or field name; the sheet still renders.
test.describe("Schema bindings", () => {
  let page;

  test.beforeEach(async ({ browser }) => {
    page = await openGamePage(browser, { baseURL: BASE_URL });
  });

  test.afterEach(async () => {
    await page?.context().close();
  });

  for (const { documentName, type } of DOCUMENT_TYPES) {
    test(`${documentName} "${type}" has a registered data model`, async () => {
      const registered = await page.evaluate(
        ({ documentName, type }) => typeof CONFIG[documentName].dataModels[type] === "function",
        { documentName, type },
      );
      expect(registered).toBe(true);
    });

    test(`${documentName} "${type}" sheet only binds fields in its schema`, async () => {
      const result = await page.evaluate(
        async ({ documentName, type }) => {
          const collection = documentName === "Actor" ? game.actors : game.items;
          const doc = collection.find((d) => d.type === type);
          if (!doc) return { missingDocument: true };

          doc.sheet.render(true);
          const deadline = Date.now() + 10_000;
          while (!doc.sheet.form && Date.now() < deadline) {
            await new Promise((r) => setTimeout(r, 50));
          }
          const root = doc.sheet.form;
          if (!root) return { renderTimeout: true };
          const paths = new Set();
          for (const el of root.querySelectorAll('[name^="system."], [data-edit^="system."]')) {
            paths.add(el.getAttribute("name") ?? el.dataset.edit);
          }
          await doc.sheet.close();

          const model = CONFIG[documentName].dataModels[type];
          const unbound = [...paths].filter(
            (p) => !model?.schema.getField(p.slice("system.".length)),
          );
          return { paths: [...paths], unbound };
        },
        { documentName, type },
      );

      expect(result.missingDocument, `no ${documentName} of type "${type}" in the world`).toBe(
        undefined,
      );
      expect(result.renderTimeout, "sheet did not render").toBe(undefined);
      expect(result.paths.length, "sheet has no system bindings to check").toBeGreaterThan(0);
      expect(result.unbound, "sheet fields not in the data model schema").toEqual([]);
    });
  }
});
