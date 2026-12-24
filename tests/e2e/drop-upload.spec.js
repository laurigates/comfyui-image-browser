// Drag-and-drop upload (#105) with REAL drag events: CDP hands Chromium files
// from disk, so `types`, `items` and `webkitGetAsEntry()` are the engine's own.
// jsdom has none of them; tests/js/upload.test.js stands them in.
import { mkdirSync, writeFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { DIALOG, FILE_CARD, openBrowser, waitForFileCards } from "./harness.js";
import { folderSpec } from "./server.mjs";

const ROOT_FILES = folderSpec("").fileCount;

test.use({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false });

async function dragFiles(page, files, { x, y }, types) {
  const cdp = await page.context().newCDPSession(page);
  const data = { items: [], files, dragOperationsMask: 1 };
  for (const type of types) await cdp.send("Input.dispatchDragEvent", { type, x, y, data });
}

test("dropped files upload; a folder is skipped; ComfyUI never sees the drop", async ({
  page,
}, testInfo) => {
  const photo = testInfo.outputPath("photo.png");
  const folder = testInfo.outputPath("holiday");
  writeFileSync(photo, "png");
  mkdirSync(folder);

  const posts = [];
  await page.route("**/image_browser/upload", async (route) => {
    posts.push(route.request().postDataBuffer()?.toString("latin1") ?? "");
    await route.fulfill({ json: { ok: true, uploaded: ["photo.png"], errors: [] } });
  });
  await openBrowser(page);
  await waitForFileCards(page, ROOT_FILES);
  await page.evaluate(() => {
    window.__docDrops = 0;
    document.addEventListener("drop", (e) => {
      e.preventDefault();
      window.__docDrops++;
    });
    document.addEventListener("dragover", (e) => e.preventDefault());
  });

  const box = await page.locator(FILE_CARD).first().boundingBox();
  const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const hint = page.locator(".ib-drop-hint");
  await dragFiles(page, [photo, folder], at, ["dragEnter", "dragOver"]);
  await expect(hint).toBeVisible();
  await dragFiles(page, [photo, folder], at, ["drop"]);
  await expect(hint).toBeHidden();
  await expect.poll(() => posts.length).toBe(1);
  expect(posts[0]).toContain('filename="photo.png"');
  expect(posts[0]).not.toContain("holiday");
  await expect(page.locator(".cmn-toast", { hasText: "holiday" })).toBeVisible();
  expect(await page.evaluate(() => window.__docDrops)).toBe(0);

  // Beside a docked panel the canvas keeps its own drops.
  await page.locator(".ib-dock-toggle").click();
  await expect(page.locator(DIALOG)).toHaveCSS("width", "480px");
  await dragFiles(page, [photo], { x: 200, y: 400 }, ["dragEnter", "dragOver", "drop"]);
  await expect.poll(() => page.evaluate(() => window.__docDrops)).toBe(1);
  expect(posts).toHaveLength(1);
});
