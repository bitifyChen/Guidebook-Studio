import { describe, expect, it } from "vitest";
import {
  getThemeDefinition,
  hasThemeDefinition,
  themeDefinitions,
} from "@/themes/registry";

describe("JSON 主題註冊", () => {
  it("載入所有主題定義與必要色票", () => {
    expect(themeDefinitions.map((theme) => theme.id)).toEqual([
      "red-editorial",
      "photo-journal",
    ]);
    themeDefinitions.forEach((theme) => {
      expect(theme.label).toBeTruthy();
      expect(theme.tokens.accent).toMatch(/^#[0-9a-f]{6}$/i);
      expect(["editorial", "photo"]).toContain(theme.renderer);
    });
  });

  it("未知主題安全回退至預設主題", () => {
    expect(hasThemeDefinition("red-editorial")).toBe(true);
    expect(getThemeDefinition("missing-theme").id).toBe("red-editorial");
  });
});
