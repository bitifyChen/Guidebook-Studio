import { z } from "zod";
import {
  A4_HEIGHT,
  A4_WIDTH,
  STUDIO_SCHEMA_VERSION,
  type DayConfig,
  type ImportResult,
  type ItineraryItem,
  type NormalizedGuidebookData,
  type StudioProject,
} from "@/types/studio";
import { createId } from "@/utils/id";
import { toPlainText } from "@/utils/text";
import { computeDayTimeline } from "@/utils/timeline";

const flexibleString = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .transform((value) =>
    value === null || value === undefined ? "" : String(value).trim(),
  );

const optionalNumber = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .transform((value) => {
    if (value === "" || value === null || value === undefined) return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  });

const itemSchema = z
  .object({
    id: flexibleString.optional(),
    day: optionalNumber.optional(),
    order: optionalNumber.optional(),
    type: flexibleString.optional(),
    category: flexibleString.optional(),
    location: flexibleString.optional(),
    cover: flexibleString.optional(),
    description: flexibleString.optional(),
    detail: z.unknown().optional(),
    images: z.array(flexibleString).optional(),
    duration: optionalNumber.optional(),
    delay: optionalNumber.optional(),
    parentId: flexibleString.optional(),
    nextDrive: z
      .object({
        time: optionalNumber.optional(),
        km: flexibleString.optional(),
      })
      .passthrough()
      .optional(),
    map: flexibleString.optional(),
    geo: z
      .object({
        lat: optionalNumber.optional(),
        lng: optionalNumber.optional(),
        mapUrl: flexibleString.optional(),
      })
      .passthrough()
      .optional(),
    startTime: flexibleString.optional(),
    endTime: flexibleString.optional(),
  })
  .passthrough();

const dayConfigSchema = z
  .object({
    day: optionalNumber.optional(),
    title: flexibleString.optional(),
    date: flexibleString.optional(),
    start: flexibleString.optional(),
  })
  .passthrough();

const tripSchema = z
  .object({
    title: flexibleString.optional(),
    name: flexibleString.optional(),
    subtitle: flexibleString.optional(),
    destination: flexibleString.optional(),
    startDate: flexibleString.optional(),
    endDate: flexibleString.optional(),
    cover: flexibleString.optional(),
    coverImage: flexibleString.optional(),
  })
  .passthrough();

const knownItemKeys: Set<string> = new Set(itemSchema.keyof().options);
const knownDayConfigKeys: Set<string> = new Set(
  dayConfigSchema.keyof().options,
);
const knownTripKeys: Set<string> = new Set(tripSchema.keyof().options);

const normalizeType = (value: string): ItineraryItem["type"] =>
  value === "transport" || value === "free" ? value : "point";

const normalizeItem = (
  raw: z.infer<typeof itemSchema>,
  index: number,
): ItineraryItem => {
  const extensions = Object.fromEntries(
    Object.entries(raw).filter(([key]) => !knownItemKeys.has(key)),
  );
  const mapUrl = raw.geo?.mapUrl || raw.map || "";

  return {
    id: raw.id || createId("spot"),
    day: Math.max(1, Math.round(raw.day || 1)),
    order: Math.max(1, Math.round(raw.order || index + 1)),
    type: normalizeType(raw.type || "point"),
    category: raw.category || (raw.type === "transport" ? "交通" : "景點"),
    location: raw.location || `未命名地點 ${index + 1}`,
    cover: raw.cover || raw.images?.[0] || "",
    description: toPlainText(raw.description),
    detail: toPlainText(raw.detail),
    images: (raw.images || []).filter(Boolean),
    duration: Math.max(0, raw.duration || 0),
    delay: raw.delay || 0,
    parentId: raw.parentId || "",
    nextDrive: {
      time: Math.max(0, raw.nextDrive?.time || 0),
      km: raw.nextDrive?.km || "",
    },
    map: mapUrl,
    geo: {
      lat: raw.geo?.lat ?? null,
      lng: raw.geo?.lng ?? null,
      mapUrl,
    },
    startTime: raw.startTime || "",
    endTime: raw.endTime || "",
    extensions,
  };
};

const getPayloadItems = (payload: unknown) => {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") {
    throw new Error("JSON 必須是行程陣列或包含 itinerary / items 的物件。");
  }
  const source = payload as Record<string, unknown>;
  if (Array.isArray(source.itinerary)) return source.itinerary;
  if (Array.isArray(source.items)) return source.items;
  throw new Error("找不到 itinerary 或 items 行程陣列。");
};

const normalizeSource = (payload: unknown): NormalizedGuidebookData => {
  const wrapper =
    payload && !Array.isArray(payload) && typeof payload === "object"
      ? (payload as Record<string, unknown>)
      : {};
  const rawItems = getPayloadItems(payload);
  const parsedItems = z.array(itemSchema).parse(rawItems);
  const itinerary = parsedItems.map(normalizeItem);
  const maxDay = Math.max(1, ...itinerary.map((item) => item.day));
  const rawConfigs = Array.isArray(wrapper.dayConfigs)
    ? wrapper.dayConfigs
    : [];
  const parsedConfigs = z.array(dayConfigSchema).parse(rawConfigs);
  const trip = tripSchema.parse(wrapper.trip || {});
  const warnings: string[] = [];

  const dayConfigs: DayConfig[] = Array.from({ length: maxDay }, (_, index) => {
    const day = index + 1;
    const source = parsedConfigs.find((config) => Number(config.day) === day) ||
      parsedConfigs[index] || { day };
    return {
      day,
      title: source.title || `Day ${day}`,
      date: source.date || "",
      start: /^\d{1,2}:\d{2}$/.test(source.start || "")
        ? source.start!
        : "09:00",
    };
  });

  parsedItems.forEach((item, index) => {
    const unknown = Object.keys(item).filter((key) => !knownItemKeys.has(key));
    if (unknown.length) {
      warnings.push(
        `第 ${index + 1} 筆保留但未渲染欄位：${unknown.join("、")}`,
      );
    }
  });
  parsedConfigs.forEach((config, index) => {
    const unknown = Object.keys(config).filter(
      (key) => !knownDayConfigKeys.has(key),
    );
    if (unknown.length) {
      warnings.push(
        `第 ${index + 1} 天保留但未渲染欄位：${unknown.join("、")}`,
      );
    }
  });
  const unknownTripKeys = Object.keys(trip).filter(
    (key) => !knownTripKeys.has(key),
  );
  if (unknownTripKeys.length) {
    warnings.push(`旅程保留但未渲染欄位：${unknownTripKeys.join("、")}`);
  }
  if (!trip.title && !trip.name) warnings.push("尚未設定旅遊書名稱。");
  if (!trip.startDate || !trip.endDate) warnings.push("尚未設定完整旅程日期。");

  const timedItems = dayConfigs.flatMap((config) =>
    computeDayTimeline(
      itinerary.filter((item) => item.day === config.day),
      config,
    ),
  );

  return {
    trip: {
      title: trip.title || trip.name || "我的旅遊書",
      subtitle: trip.subtitle || "",
      destination: trip.destination || trip.title || trip.name || "",
      startDate: trip.startDate || "",
      endDate: trip.endDate || "",
      cover:
        trip.cover ||
        trip.coverImage ||
        itinerary.find((item) => item.cover)?.cover ||
        "",
    },
    dayConfigs,
    itinerary: timedItems,
    warnings,
    rawSource: payload,
  };
};

const isStudioProject = (payload: unknown): payload is StudioProject => {
  if (!payload || typeof payload !== "object") return false;
  const value = payload as Partial<StudioProject>;
  return (
    value.schemaVersion === STUDIO_SCHEMA_VERSION &&
    value.locale === "zh-TW" &&
    Array.isArray(value.document?.pages) &&
    value.document.pages.every(
      (page) =>
        page.width === A4_WIDTH &&
        page.height === A4_HEIGHT &&
        Array.isArray(page.objects),
    )
  );
};

export const parseGuidebookPayload = (payload: unknown): ImportResult => {
  if (isStudioProject(payload)) {
    return { source: payload.source, project: payload };
  }
  try {
    return { source: normalizeSource(payload) };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const issue = error.issues[0];
      const path = issue?.path.length ? issue.path.join(".") : "資料內容";
      throw new Error(`行程欄位格式不正確：${path}。`);
    }
    throw error;
  }
};

export const parseGuidebookJson = (text: string): ImportResult => {
  if (!text.trim()) throw new Error("請貼上 JSON 內容。");
  let payload: unknown;
  try {
    payload = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch (error) {
    const detail = error instanceof Error ? error.message : "未知格式錯誤";
    throw new Error(`JSON 格式錯誤：${detail}`);
  }
  return parseGuidebookPayload(payload);
};
