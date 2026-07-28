import { describe, expect, it } from "vitest";
import { parseGuidebookJson, parseGuidebookPayload } from "@/utils/importer";
import { decodeUtf8Json } from "@/utils/utf8";
import {
  A4_HEIGHT,
  A4_WIDTH,
  STUDIO_SCHEMA_VERSION,
  type StudioProject,
} from "@/types/studio";

const itineraryItem = {
  id: "spot-1",
  day: 1,
  order: 1,
  type: "point",
  location: "文化中心",
  category: "景點",
  duration: 60,
  nextDrive: { time: 20, km: "8.5" },
};

describe("Guidebook JSON 匯入", () => {
  it("接受行程陣列並補齊預設資料", () => {
    const result = parseGuidebookPayload([itineraryItem]);
    expect(result.source.itinerary).toHaveLength(1);
    expect(result.source.itinerary[0]).toMatchObject({
      location: "文化中心",
      startTime: "09:00",
      endTime: "10:00",
    });
  });

  it.each(["items", "itinerary"])("接受 %s 包裹格式", (key) => {
    const result = parseGuidebookPayload({
      trip: { title: "九州散步" },
      [key]: [itineraryItem],
    });
    expect(result.source.trip.title).toBe("九州散步");
  });

  it("保留未知欄位並顯示繁中警告", () => {
    const result = parseGuidebookPayload([
      { ...itineraryItem, customNote: "保留內容" },
    ]);
    expect(result.source.itinerary[0].extensions.customNote).toBe("保留內容");
    expect(result.source.warnings[0]).toContain("customNote");
  });

  it("將 detail HTML 轉為安全純文字", () => {
    const result = parseGuidebookPayload([
      {
        ...itineraryItem,
        detail: "<p>港邊<br>散步</p><script>alert(1)</script>",
      },
    ]);
    expect(result.source.itinerary[0].detail).toContain("港邊");
    expect(result.source.itinerary[0].detail).not.toContain("<script>");
    expect(result.source.itinerary[0].detail).not.toContain("alert(1)");
  });

  it("接受 UTF-8 BOM", () => {
    const result = parseGuidebookJson(
      `\uFEFF${JSON.stringify([itineraryItem])}`,
    );
    expect(result.source.itinerary[0].location).toBe("文化中心");
  });

  it("接受完整 Studio Project", () => {
    const source = parseGuidebookPayload([itineraryItem]).source;
    const project: StudioProject = {
      schemaVersion: STUDIO_SCHEMA_VERSION,
      id: "project-1",
      name: "測試專案",
      locale: "zh-TW",
      themeId: "red-editorial",
      source,
      document: {
        pageSize: "A4",
        orientation: "portrait",
        pages: [
          {
            id: "page-1",
            type: "blank",
            name: "空白頁",
            width: A4_WIDTH,
            height: A4_HEIGHT,
            background: "#ffffff",
            objects: [],
          },
        ],
      },
      assets: [],
      createdAt: "2026-07-28T00:00:00.000Z",
      updatedAt: "2026-07-28T00:00:00.000Z",
    };
    const result = parseGuidebookPayload(project);
    expect(result.project?.name).toBe("測試專案");
  });

  it("拒絕無效 JSON 與非 UTF-8 位元組", () => {
    expect(() => parseGuidebookJson("{ invalid")).toThrow("JSON 格式錯誤");
    const bytes = Uint8Array.from([0xc3, 0x28]);
    expect(() => decodeUtf8Json(bytes.buffer)).toThrow("不是有效的 UTF-8");
  });

  it("拒絕替換字元", () => {
    const bytes = new TextEncoder().encode('{"name":"\uFFFD"}');
    expect(() => decodeUtf8Json(bytes.buffer)).toThrow("替換字元");
  });
});
