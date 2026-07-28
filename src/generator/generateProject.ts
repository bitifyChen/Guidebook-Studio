import {
  A4_HEIGHT,
  A4_WIDTH,
  STUDIO_SCHEMA_VERSION,
  type FabricObjectJSON,
  type GenerationSettings,
  type ItineraryItem,
  type NormalizedGuidebookData,
  type StudioPage,
  type StudioProject,
  type ThemeId,
} from "@/types/studio";
import { createId } from "@/utils/id";
import { truncateText } from "@/utils/text";
import { computeDayTimeline } from "@/utils/timeline";
import { getThemeDefinition, type ThemeDefinition } from "@/themes/registry";
import { initializePageThumbnails } from "@/services/thumbnailer";
import {
  circleObject,
  createImageObject,
  imageFallbackObjects,
  rectObject,
  textObject,
} from "./pageObjects";

const newPage = (
  type: StudioPage["type"],
  name: string,
  background = "#ffffff",
  objects: FabricObjectJSON[] = [],
): StudioPage => ({
  id: createId("page"),
  type,
  name,
  width: A4_WIDTH,
  height: A4_HEIGHT,
  background,
  objects,
});

const formatDate = (value: string) => {
  if (!value) return "";
  const normalized = value.replaceAll("/", "-");
  const date = new Date(`${normalized}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("zh-TW", {
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  }).format(date);
};

const pageNumberObjects = (pageNumber: number, accent: string) => [
  rectObject({
    left: 48,
    top: 1074,
    width: 698,
    height: 1,
    fill: "#d7dbe2",
    selectable: false,
    evented: false,
    name: "頁尾分隔線",
  }),
  textObject(String(pageNumber).padStart(2, "0"), {
    left: 704,
    top: 1082,
    width: 42,
    fontSize: 14,
    fontWeight: 800,
    fill: accent,
    textAlign: "right",
    name: "頁碼",
  }),
];

const addCoverImage = async (
  objects: FabricObjectJSON[],
  url: string,
  frame: { left: number; top: number; width: number; height: number },
  accent: string,
  label: string,
) => {
  const image = await createImageObject(url, frame, "封面照片");
  if (image) objects.push(image);
  else objects.push(...imageFallbackObjects(label, frame, accent));
};

const buildEditorialCover = async (
  source: NormalizedGuidebookData,
  theme: ThemeDefinition,
) => {
  const { accent, ink, paper } = theme.tokens;
  const objects: FabricObjectJSON[] = [];
  await addCoverImage(
    objects,
    source.trip.cover,
    { left: 0, top: 0, width: A4_WIDTH, height: 865 },
    accent,
    source.trip.destination,
  );
  objects.push(
    rectObject({
      left: 0,
      top: 865,
      width: A4_WIDTH,
      height: 258,
      fill: paper,
      selectable: false,
      evented: false,
      name: "封面標題底色",
    }),
    textObject(source.trip.subtitle || source.trip.destination.toUpperCase(), {
      left: 42,
      top: 916,
      width: 466,
      fontSize: 48,
      fontWeight: 900,
      lineHeight: 0.95,
      name: "封面英文標題",
    }),
    textObject(source.trip.title, {
      left: 526,
      top: 920,
      width: 220,
      fontSize: 42,
      fontWeight: 900,
      textAlign: "right",
      fill: ink,
      name: "封面中文標題",
    }),
    rectObject({
      left: 42,
      top: 1030,
      width: 72,
      height: 8,
      fill: accent,
      name: "封面裝飾線",
      selectable: false,
      evented: false,
    }),
    textObject(
      [source.trip.startDate, source.trip.endDate].filter(Boolean).join(" — "),
      {
        left: 130,
        top: 1018,
        width: 460,
        fontSize: 18,
        fontWeight: 650,
        fill: "#596174",
        name: "旅程日期",
      },
    ),
  );
  return newPage("cover", "封面", paper, objects);
};

const buildPhotoCover = async (
  source: NormalizedGuidebookData,
  theme: ThemeDefinition,
) => {
  const { accent, ink } = theme.tokens;
  const objects: FabricObjectJSON[] = [
    rectObject({
      left: 0,
      top: 0,
      width: A4_WIDTH,
      height: A4_HEIGHT,
      fill: ink,
      selectable: false,
      evented: false,
      name: "封面背景",
    }),
  ];
  await addCoverImage(
    objects,
    source.trip.cover,
    { left: 54, top: 54, width: 686, height: 1015 },
    accent,
    source.trip.destination,
  );
  objects.push(
    rectObject({
      left: 54,
      top: 708,
      width: 686,
      height: 361,
      fill: "rgba(7, 13, 25, 0.76)",
      selectable: false,
      evented: false,
      name: "封面資訊底色",
    }),
    textObject(source.trip.subtitle || "TRAVEL JOURNAL", {
      left: 94,
      top: 755,
      width: 500,
      fontSize: 17,
      fontWeight: 800,
      fill: "#8eb2ff",
      name: "封面小標",
    }),
    textObject(source.trip.title, {
      left: 90,
      top: 810,
      width: 610,
      fontSize: 72,
      fontWeight: 900,
      fill: "#ffffff",
      lineHeight: 0.98,
      name: "封面標題",
    }),
    textObject(
      [source.trip.startDate, source.trip.endDate].filter(Boolean).join(" / "),
      {
        left: 94,
        top: 1000,
        width: 520,
        fontSize: 18,
        fontWeight: 650,
        fill: "#ffffff",
        name: "旅程日期",
      },
    ),
    rectObject({
      left: 658,
      top: 993,
      width: 42,
      height: 10,
      fill: accent,
      name: "封面裝飾線",
    }),
  );
  return newPage("cover", "封面", ink, objects);
};

const buildEditorialDayPages = (
  source: NormalizedGuidebookData,
  pageOffset: number,
  theme: ThemeDefinition,
) => {
  const { accent, ink, paper } = theme.tokens;
  const pages: StudioPage[] = [];
  source.dayConfigs.forEach((config) => {
    const items = source.itinerary
      .filter((item) => item.day === config.day)
      .sort((a, b) => a.order - b.order);
    const chunks = items.length
      ? Array.from({ length: Math.ceil(items.length / 10) }, (_, index) =>
          items.slice(index * 10, index * 10 + 10),
        )
      : [[]];

    chunks.forEach((chunk, chunkIndex) => {
      const objects: FabricObjectJSON[] = [
        textObject(`D${config.day}`, {
          left: 42,
          top: 38,
          width: 160,
          fontSize: 50,
          fontWeight: 900,
          name: "天數",
        }),
        textObject(formatDate(config.date) || config.title, {
          left: 42,
          top: 98,
          width: 300,
          fontSize: 30,
          fontWeight: 850,
          name: "日期",
        }),
        textObject(chunkIndex ? `${config.title} · 續` : config.title, {
          left: 448,
          top: 48,
          width: 298,
          fontSize: 18,
          fontWeight: 700,
          textAlign: "right",
          fill: "#6b7280",
          name: "每日標題",
        }),
        rectObject({
          left: 130,
          top: 180,
          width: 4,
          height: 790,
          fill: ink,
          selectable: false,
          evented: false,
          name: "時間軸",
        }),
      ];

      chunk.forEach((item, index) => {
        const y = 176 + index * 77;
        const isTravel = item.type === "transport" || item.category === "交通";
        objects.push(
          textObject(item.startTime || "----", {
            left: 34,
            top: y - 2,
            width: 76,
            fontSize: 16,
            fontWeight: 800,
            fontFamily: "Noto Sans TC Variable",
            textAlign: "right",
            fill: isTravel ? "#505766" : ink,
            name: "行程時間",
          }),
          circleObject({
            left: 120,
            top: y + 3,
            radius: 12,
            fill: isTravel ? "#343a46" : accent,
            selectable: false,
            evented: false,
            name: "時間點",
          }),
          textObject(item.location, {
            left: 166,
            top: y - 6,
            width: 560,
            fontSize: 23,
            fontWeight: 780,
            fill: isTravel ? "#4b5260" : ink,
            name: "行程地點",
          }),
          textObject(
            isTravel
              ? [item.nextDrive.km, item.description]
                  .filter(Boolean)
                  .join(" · ")
              : item.description,
            {
              left: 166,
              top: y + 27,
              width: 550,
              fontSize: 12,
              fontWeight: 500,
              fill: "#717887",
              name: "行程摘要",
            },
          ),
        );
      });
      objects.push(...pageNumberObjects(pageOffset + pages.length + 1, accent));
      pages.push(
        newPage(
          "day",
          `Day ${config.day}${chunkIndex ? `-${chunkIndex + 1}` : ""}`,
          paper,
          objects,
        ),
      );
    });
  });
  return pages;
};

const buildPhotoDayPages = async (
  source: NormalizedGuidebookData,
  pageOffset: number,
  theme: ThemeDefinition,
) => {
  const { accent, surface } = theme.tokens;
  const pages: StudioPage[] = [];
  for (const config of source.dayConfigs) {
    const items = source.itinerary
      .filter((item) => item.day === config.day)
      .sort((a, b) => a.order - b.order);
    const chunks = items.length
      ? Array.from({ length: Math.ceil(items.length / 7) }, (_, index) =>
          items.slice(index * 7, index * 7 + 7),
        )
      : [[]];

    for (const [chunkIndex, chunk] of chunks.entries()) {
      const firstImage =
        chunk.find((item) => item.cover)?.cover || source.trip.cover;
      const objects: FabricObjectJSON[] = [
        rectObject({
          left: 0,
          top: 0,
          width: A4_WIDTH,
          height: A4_HEIGHT,
          fill: surface,
          selectable: false,
          evented: false,
          name: "頁面背景",
        }),
      ];
      await addCoverImage(
        objects,
        firstImage,
        { left: 0, top: 0, width: A4_WIDTH, height: 330 },
        accent,
        config.title,
      );
      objects.push(
        rectObject({
          left: 0,
          top: 216,
          width: A4_WIDTH,
          height: 114,
          fill: "rgba(7, 13, 25, 0.72)",
          selectable: false,
          evented: false,
          name: "每日標題底色",
        }),
        textObject(`DAY ${config.day}`, {
          left: 46,
          top: 240,
          width: 180,
          fontSize: 18,
          fontWeight: 800,
          fill: "#8eb2ff",
          name: "天數",
        }),
        textObject(chunkIndex ? `${config.title} · 續` : config.title, {
          left: 46,
          top: 267,
          width: 500,
          fontSize: 38,
          fontWeight: 900,
          fill: "#ffffff",
          name: "每日標題",
        }),
        textObject(formatDate(config.date), {
          left: 590,
          top: 267,
          width: 156,
          fontSize: 16,
          fontWeight: 700,
          fill: "#ffffff",
          textAlign: "right",
          name: "日期",
        }),
      );

      chunk.forEach((item, index) => {
        const y = 374 + index * 92;
        objects.push(
          textObject(item.startTime || "----", {
            left: 48,
            top: y + 5,
            width: 74,
            fontSize: 15,
            fontWeight: 800,
            fill: accent,
            name: "行程時間",
          }),
          rectObject({
            left: 144,
            top: y,
            width: 602,
            height: 76,
            rx: 8,
            ry: 8,
            fill: "#ffffff",
            stroke: "#dfe3e9",
            strokeWidth: 1,
            name: "行程卡片",
            selectable: false,
            evented: false,
          }),
          rectObject({
            left: 144,
            top: y,
            width: 8,
            height: 76,
            fill: item.type === "transport" ? "#687183" : accent,
            name: "行程卡片標記",
            selectable: false,
            evented: false,
          }),
          textObject(item.location, {
            left: 172,
            top: y + 12,
            width: 530,
            fontSize: 20,
            fontWeight: 800,
            name: "行程地點",
          }),
          textObject(item.description, {
            left: 172,
            top: y + 42,
            width: 530,
            fontSize: 11,
            fontWeight: 500,
            fill: "#747c8b",
            name: "行程摘要",
          }),
        );
      });
      objects.push(...pageNumberObjects(pageOffset + pages.length + 1, accent));
      pages.push(
        newPage(
          "day",
          `Day ${config.day}${chunkIndex ? `-${chunkIndex + 1}` : ""}`,
          surface,
          objects,
        ),
      );
    }
  }
  return pages;
};

interface SpotSegment {
  item: ItineraryItem;
  text: string;
  continuation: boolean;
}

const splitSpotSegments = (items: ItineraryItem[], maxLength: number) => {
  const segments: SpotSegment[] = [];
  items
    .filter(
      (item) =>
        item.type === "point" &&
        Boolean(
          item.detail || item.description || item.cover || item.images.length,
        ),
    )
    .forEach((item) => {
      const source = item.detail || item.description || "尚未加入景點介紹。";
      if (source.length <= maxLength) {
        segments.push({ item, text: source, continuation: false });
        return;
      }
      for (let index = 0; index < source.length; index += maxLength) {
        segments.push({
          item,
          text: source.slice(index, index + maxLength),
          continuation: index > 0,
        });
      }
    });
  return segments;
};

const buildEditorialSpotPages = async (
  source: NormalizedGuidebookData,
  pageOffset: number,
  theme: ThemeDefinition,
) => {
  const { accent, ink, paper } = theme.tokens;
  const segments = splitSpotSegments(source.itinerary, 280);
  const pages: StudioPage[] = [];
  const chunks = Array.from(
    { length: Math.ceil(segments.length / 3) },
    (_, index) => segments.slice(index * 3, index * 3 + 3),
  );

  for (const [pageIndex, chunk] of chunks.entries()) {
    const objects: FabricObjectJSON[] = [
      textObject(source.trip.destination || source.trip.title, {
        left: 42,
        top: 36,
        width: 320,
        fontSize: 34,
        fontWeight: 900,
        name: "目的地標題",
      }),
      textObject("景點筆記", {
        left: 42,
        top: 82,
        width: 320,
        fontSize: 46,
        fontWeight: 900,
        name: "頁面標題",
      }),
      rectObject({
        left: 60,
        top: 170,
        width: 4,
        height: 830,
        fill: ink,
        selectable: false,
        evented: false,
        name: "景點時間軸",
      }),
    ];

    for (const [index, segment] of chunk.entries()) {
      const y = 170 + index * 286;
      objects.push(
        circleObject({
          left: 48,
          top: y,
          radius: 14,
          fill: accent,
          name: "景點節點",
          selectable: false,
          evented: false,
        }),
        textObject(
          `${segment.item.location}${segment.continuation ? "（續）" : ""}`,
          {
            left: 92,
            top: y - 4,
            width: 648,
            fontSize: 25,
            fontWeight: 850,
            name: "景點名稱",
          },
        ),
        textObject(segment.text, {
          left: 92,
          top: y + 42,
          width: 430,
          fontSize: 14,
          fontWeight: 470,
          lineHeight: 1.5,
          fill: "#333a47",
          name: "景點介紹",
        }),
        textObject(
          [segment.item.category, segment.item.startTime, segment.item.endTime]
            .filter(Boolean)
            .join("  /  "),
          {
            left: 92,
            top: y + 229,
            width: 420,
            fontSize: 11,
            fontWeight: 750,
            fill: "#6c7380",
            name: "景點資訊",
          },
        ),
      );

      const imageUrl = segment.continuation
        ? ""
        : segment.item.cover || segment.item.images[0] || "";
      const imageFrame = { left: 548, top: y + 40, width: 192, height: 180 };
      const image = await createImageObject(imageUrl, imageFrame, "景點照片");
      if (image) objects.push(image);
      else {
        objects.push(
          ...imageFallbackObjects(segment.item.category, imageFrame, accent),
        );
      }
    }
    objects.push(...pageNumberObjects(pageOffset + pageIndex + 1, accent));
    pages.push(newPage("spot", `景點 ${pageIndex + 1}`, paper, objects));
  }
  return pages;
};

const buildPhotoSpotPages = async (
  source: NormalizedGuidebookData,
  pageOffset: number,
  theme: ThemeDefinition,
) => {
  const { accent, paper } = theme.tokens;
  const segments = splitSpotSegments(source.itinerary, 520);
  const pages: StudioPage[] = [];
  for (const [index, segment] of segments.entries()) {
    const imageUrl = segment.continuation
      ? ""
      : segment.item.cover || segment.item.images[0] || source.trip.cover;
    const objects: FabricObjectJSON[] = [
      rectObject({
        left: 0,
        top: 0,
        width: A4_WIDTH,
        height: A4_HEIGHT,
        fill: "#ffffff",
        selectable: false,
        evented: false,
        name: "頁面背景",
      }),
    ];
    const imageFrame = { left: 42, top: 42, width: 710, height: 545 };
    const image = await createImageObject(imageUrl, imageFrame, "景點主視覺");
    if (image) objects.push(image);
    else
      objects.push(
        ...imageFallbackObjects(segment.item.location, imageFrame, accent),
      );

    objects.push(
      rectObject({
        left: 42,
        top: 617,
        width: 84,
        height: 8,
        fill: accent,
        name: "景點裝飾線",
      }),
      textObject(segment.item.category.toUpperCase(), {
        left: 146,
        top: 608,
        width: 250,
        fontSize: 14,
        fontWeight: 800,
        fill: accent,
        name: "景點分類",
      }),
      textObject(
        `${segment.item.location}${segment.continuation ? "（續）" : ""}`,
        {
          left: 42,
          top: 652,
          width: 710,
          fontSize: 50,
          fontWeight: 900,
          lineHeight: 1.02,
          name: "景點名稱",
        },
      ),
      textObject(segment.text, {
        left: 42,
        top: 754,
        width: 710,
        fontSize: 17,
        fontWeight: 470,
        lineHeight: 1.55,
        fill: "#343c49",
        name: "景點介紹",
      }),
      textObject(
        [
          segment.item.startTime,
          segment.item.endTime,
          segment.item.map ? "可開啟地圖" : "",
        ]
          .filter(Boolean)
          .join("  /  "),
        {
          left: 42,
          top: 1020,
          width: 560,
          fontSize: 13,
          fontWeight: 720,
          fill: "#707887",
          name: "景點資訊",
        },
      ),
      ...pageNumberObjects(pageOffset + index + 1, accent),
    );
    pages.push(newPage("spot", segment.item.location, paper, objects));
  }
  return pages;
};

export const createBlankPage = (
  themeId: ThemeId,
  name = "空白頁",
): StudioPage => {
  const theme = getThemeDefinition(themeId);
  const { accent, ink, paper } = theme.tokens;
  return newPage("blank", name, paper, [
    textObject(name, {
      left: 48,
      top: 48,
      width: 600,
      fontSize: 36,
      fontWeight: 850,
      fill: ink,
      name: "頁面標題",
    }),
    rectObject({
      left: 48,
      top: 105,
      width: 72,
      height: 7,
      fill: accent,
      name: "頁面裝飾線",
    }),
  ]);
};

export const applyGenerationSettings = (
  source: NormalizedGuidebookData,
  settings: GenerationSettings,
): NormalizedGuidebookData => {
  const dayConfigs = source.dayConfigs.map((config) => ({
    ...config,
    start: config.start || settings.defaultDayStart,
  }));
  return {
    ...source,
    trip: {
      title: settings.title.trim() || "我的旅遊書",
      subtitle: settings.subtitle.trim(),
      destination: settings.destination.trim(),
      startDate: settings.startDate,
      endDate: settings.endDate,
      cover: settings.cover.trim(),
    },
    dayConfigs,
    itinerary: dayConfigs.flatMap((config) =>
      computeDayTimeline(
        source.itinerary.filter((item) => item.day === config.day),
        config,
      ),
    ),
  };
};

export const generateStudioProject = async (
  source: NormalizedGuidebookData,
  themeId: ThemeId,
): Promise<StudioProject> => {
  await document.fonts.ready;
  const theme = getThemeDefinition(themeId);
  const cover =
    theme.renderer === "editorial"
      ? await buildEditorialCover(source, theme)
      : await buildPhotoCover(source, theme);
  const dayPages =
    theme.renderer === "editorial"
      ? buildEditorialDayPages(source, 1, theme)
      : await buildPhotoDayPages(source, 1, theme);
  const spotOffset = 1 + dayPages.length;
  const spotPages =
    theme.renderer === "editorial"
      ? await buildEditorialSpotPages(source, spotOffset, theme)
      : await buildPhotoSpotPages(source, spotOffset, theme);
  const pages = [cover, ...dayPages, ...spotPages];
  await initializePageThumbnails(pages);
  const now = new Date().toISOString();

  return {
    schemaVersion: STUDIO_SCHEMA_VERSION,
    id: createId("project"),
    name: source.trip.title || "我的旅遊書",
    locale: "zh-TW",
    themeId,
    source,
    document: {
      pageSize: "A4",
      orientation: "portrait",
      pages: pages.length ? pages : [createBlankPage(themeId)],
    },
    assets: [],
    createdAt: now,
    updatedAt: now,
  };
};

export const getThemeLabel = (themeId: ThemeId) =>
  getThemeDefinition(themeId).label;

export const getThemeDescription = (themeId: ThemeId) =>
  getThemeDefinition(themeId).description;

export const getPageSummary = (page: StudioPage) =>
  truncateText(page.name || "未命名頁面", 28);
