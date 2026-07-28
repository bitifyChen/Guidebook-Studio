export const A4_WIDTH = 794;
export const A4_HEIGHT = 1123;
export const STUDIO_SCHEMA_VERSION = "1.0" as const;

export type ThemeId = "red-editorial" | "photo-journal";
export type PageType = "cover" | "day" | "spot" | "blank" | "image";

export interface TripMeta {
  title: string;
  subtitle: string;
  destination: string;
  startDate: string;
  endDate: string;
  cover: string;
}

export interface DayConfig {
  day: number;
  title: string;
  date: string;
  start: string;
}

export interface GeoPoint {
  lat: number | null;
  lng: number | null;
  mapUrl: string;
}

export interface ItineraryItem {
  id: string;
  day: number;
  order: number;
  type: "point" | "transport" | "free";
  category: string;
  location: string;
  cover: string;
  description: string;
  detail: string;
  images: string[];
  duration: number;
  delay: number;
  parentId: string;
  nextDrive: { time: number; km: string };
  map: string;
  geo: GeoPoint;
  startTime: string;
  endTime: string;
  extensions: Record<string, unknown>;
}

export interface NormalizedGuidebookData {
  trip: TripMeta;
  dayConfigs: DayConfig[];
  itinerary: ItineraryItem[];
  warnings: string[];
  rawSource: unknown;
}

export interface StudioAsset {
  id: string;
  name: string;
  kind: "image";
  source: "remote" | "local";
  url: string;
  mimeType: string;
}

export type FabricObjectJSON = Record<string, unknown>;

export interface EditorSelection {
  id: string;
  name: string;
  type: string;
  objectType: string;
  left: number;
  top: number;
  width: number;
  height: number;
  scaleX: number;
  scaleY: number;
  angle: number;
  fill: string;
  stroke: string;
  opacity: number;
  visible: boolean;
  locked: boolean;
  text: string;
  fontSize: number;
  fontWeight: string | number;
  textAlign: string;
}

export interface StudioPage {
  id: string;
  type: PageType;
  name: string;
  width: typeof A4_WIDTH;
  height: typeof A4_HEIGHT;
  background: string;
  objects: FabricObjectJSON[];
  thumbnail?: string;
}

export interface StudioProject {
  schemaVersion: typeof STUDIO_SCHEMA_VERSION;
  id: string;
  name: string;
  locale: "zh-TW";
  themeId: ThemeId;
  source: NormalizedGuidebookData;
  document: {
    pageSize: "A4";
    orientation: "portrait";
    pages: StudioPage[];
  };
  assets: StudioAsset[];
  createdAt: string;
  updatedAt: string;
}

export interface ImportResult {
  source: NormalizedGuidebookData;
  project?: StudioProject;
}

export interface GenerationSettings {
  title: string;
  subtitle: string;
  destination: string;
  startDate: string;
  endDate: string;
  cover: string;
  defaultDayStart: string;
  themeId: ThemeId;
}
