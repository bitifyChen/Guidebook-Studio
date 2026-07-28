import { describe, expect, it } from "vitest";
import { computeDayTimeline } from "@/utils/timeline";
import type { ItineraryItem } from "@/types/studio";

const item = (changes: Partial<ItineraryItem>): ItineraryItem => ({
  id: "item",
  day: 1,
  order: 1,
  type: "point",
  category: "景點",
  location: "景點",
  cover: "",
  description: "",
  detail: "",
  images: [],
  duration: 60,
  delay: 0,
  parentId: "",
  nextDrive: { time: 0, km: "" },
  map: "",
  geo: { lat: null, lng: null, mapUrl: "" },
  startTime: "",
  endTime: "",
  extensions: {},
  ...changes,
});

describe("每日時間計算", () => {
  it("依停留、延遲與車程計算下一站", () => {
    const result = computeDayTimeline(
      [
        item({
          id: "a",
          order: 1,
          duration: 60,
          delay: 10,
          nextDrive: { time: 20, km: "8" },
        }),
        item({ id: "b", order: 2, duration: 30 }),
      ],
      { day: 1, title: "Day 1", date: "2026-09-01", start: "08:30" },
    );
    expect(result[0]).toMatchObject({ startTime: "08:30", endTime: "09:40" });
    expect(result[1]).toMatchObject({ startTime: "10:00", endTime: "10:30" });
  });

  it("父行程的車程只在最後一個子行程後套用", () => {
    const result = computeDayTimeline(
      [
        item({
          id: "parent",
          order: 1,
          duration: 0,
          nextDrive: { time: 25, km: "10" },
        }),
        item({ id: "child-a", parentId: "parent", order: 2, duration: 30 }),
        item({ id: "child-b", parentId: "parent", order: 3, duration: 20 }),
        item({ id: "next", order: 4, duration: 10 }),
      ],
      { day: 1, title: "Day 1", date: "", start: "09:00" },
    );
    expect(result.map((entry) => entry.startTime)).toEqual([
      "09:00",
      "09:00",
      "09:30",
      "10:15",
    ]);
  });
});
