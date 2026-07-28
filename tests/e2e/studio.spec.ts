import { expect, test } from "@playwright/test";

const json = JSON.stringify({
  trip: { title: "台南散步", destination: "台南" },
  dayConfigs: [
    { day: 1, title: "老城散步", date: "2026-10-01", start: "09:00" },
  ],
  itinerary: [
    {
      id: "spot-1",
      day: 1,
      order: 1,
      type: "point",
      category: "景點",
      location: "美術館",
      duration: 90,
      description: "從建築與街區開始認識城市。",
    },
  ],
});

test("桌機可由 JSON 建立並開啟 Studio", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile");
  await page.goto("/");
  await page.getByRole("button", { name: "貼上或上傳 JSON" }).click();
  await page.getByRole("button", { name: /複製 AI 整理指令/ }).click();
  await expect(page.getByText("AI 指令已複製")).toBeVisible();
  await page.getByLabel("JSON 內容").fill(json);
  await page.getByRole("button", { name: "讀取資料" }).click();
  await expect(page.getByRole("heading", { name: "旅遊書設定" })).toBeVisible();
  await page.getByRole("button", { name: "產生旅遊書" }).click();
  await expect(page.getByLabel("專案名稱")).toHaveValue("台南散步");
  await expect(page.getByRole("button", { name: "輸出" })).toBeVisible();
  await expect(page.locator("canvas").first()).toBeVisible();
  await expect(page.locator(".page-thumbnail img")).toHaveCount(3);
  await expect(page.getByText("58%")).toBeVisible();
  await page.locator(".canvas-workspace").dispatchEvent("wheel", {
    deltaY: -100,
    ctrlKey: true,
    clientX: 720,
    clientY: 420,
  });
  await expect(page.getByText("63%")).toBeVisible();
  await page.getByRole("button", { name: "輸出" }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /目前頁 PNG/ }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.png$/);
  await page.getByRole("button", { name: "關閉" }).click();
  await page.screenshot({
    path: testInfo.outputPath(`${testInfo.project.name}.png`),
    fullPage: true,
  });
});

test("兩套主題可重新產生完整模板", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop" || Boolean(process.env.CI));
  test.setTimeout(60_000);
  await page.goto("/");
  await page.getByRole("button", { name: "貼上或上傳 JSON" }).click();
  await page.getByText("JSON 欄位排列方式").click();
  await page.screenshot({
    path: testInfo.outputPath("import-dialog.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "關閉" }).click();
  await page.getByRole("button", { name: /使用範例建立/ }).click();
  await page.getByRole("button", { name: "產生旅遊書" }).click();
  await expect(page.getByLabel("專案名稱")).toHaveValue("島嶼慢旅");
  await page.screenshot({
    path: testInfo.outputPath("red-editorial.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: /景點 1/ }).click();
  await page.screenshot({
    path: testInfo.outputPath("red-editorial-detail.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: /赤線編輯誌/ }).click();
  await page.waitForTimeout(350);
  await page.screenshot({
    path: testInfo.outputPath("theme-selector.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: /影像旅誌/ }).click();
  await expect(
    page.getByRole("heading", { name: "建立另一種排版" }),
  ).toBeHidden();
  await expect(page.getByRole("button", { name: /影像旅誌/ })).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("photo-journal.png"),
    fullPage: true,
  });
});

test("手機顯示預覽與切頁操作", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile");
  await page.goto("/");
  await page.getByRole("button", { name: "貼上或上傳 JSON" }).click();
  await page.getByLabel("JSON 內容").fill(json);
  await page.getByRole("button", { name: "讀取資料" }).click();
  await page.getByRole("button", { name: "產生旅遊書" }).click();
  await expect(page.getByText(/第 1 頁/)).toBeVisible();
  await expect(page.getByRole("button", { name: "下一頁" })).toBeVisible();
  await expect(page.locator("canvas").first()).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("mobile.png"),
    fullPage: true,
  });
});
