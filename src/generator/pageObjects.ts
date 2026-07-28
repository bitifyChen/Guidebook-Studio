import { FabricImage, Rect } from "fabric";
import type { FabricObjectJSON } from "@/types/studio";
import { createId } from "@/utils/id";

const objectDefaults = {
  version: "7.4.0",
  originX: "left",
  originY: "top",
  scaleX: 1,
  scaleY: 1,
  angle: 0,
  flipX: false,
  flipY: false,
  opacity: 1,
  visible: true,
  selectable: true,
  evented: true,
};

export const textObject = (
  text: string,
  options: Record<string, unknown> = {},
): FabricObjectJSON => ({
  ...objectDefaults,
  id: createId("object"),
  type: "Textbox",
  text,
  left: 0,
  top: 0,
  width: 300,
  fill: "#111827",
  stroke: null,
  strokeWidth: 0,
  fontFamily: "Noto Sans TC Variable",
  fontWeight: 500,
  fontSize: 24,
  fontStyle: "normal",
  textAlign: "left",
  lineHeight: 1.25,
  charSpacing: 0,
  splitByGrapheme: true,
  editable: true,
  name: "文字",
  objectType: "text",
  ...options,
});

export const rectObject = (
  options: Record<string, unknown> = {},
): FabricObjectJSON => ({
  ...objectDefaults,
  id: createId("object"),
  type: "Rect",
  left: 0,
  top: 0,
  width: 100,
  height: 100,
  rx: 0,
  ry: 0,
  fill: "#111827",
  stroke: null,
  strokeWidth: 0,
  name: "矩形",
  objectType: "shape",
  ...options,
});

export const circleObject = (
  options: Record<string, unknown> = {},
): FabricObjectJSON => ({
  ...objectDefaults,
  id: createId("object"),
  type: "Circle",
  left: 0,
  top: 0,
  radius: 8,
  fill: "#ef2f2d",
  stroke: null,
  strokeWidth: 0,
  name: "圓形",
  objectType: "shape",
  ...options,
});

export const createImageObject = async (
  url: string,
  frame: { left: number; top: number; width: number; height: number },
  name = "照片",
): Promise<FabricObjectJSON | null> => {
  if (!url || typeof document === "undefined") return null;
  try {
    const image = await FabricImage.fromURL(url, { crossOrigin: "anonymous" });
    const sourceWidth = image.width || frame.width;
    const sourceHeight = image.height || frame.height;
    const scale = Math.max(
      frame.width / sourceWidth,
      frame.height / sourceHeight,
    );
    const renderedWidth = sourceWidth * scale;
    const renderedHeight = sourceHeight * scale;

    image.set({
      id: createId("object"),
      originX: "left",
      originY: "top",
      left: frame.left - (renderedWidth - frame.width) / 2,
      top: frame.top - (renderedHeight - frame.height) / 2,
      scaleX: scale,
      scaleY: scale,
      name,
      objectType: "image",
      assetUrl: url,
      clipPath: new Rect({
        left: frame.left + frame.width / 2,
        top: frame.top + frame.height / 2,
        width: frame.width,
        height: frame.height,
        originX: "center",
        originY: "center",
        absolutePositioned: true,
      }),
    });
    return image.toObject() as unknown as FabricObjectJSON;
  } catch {
    return null;
  }
};

export const imageFallbackObjects = (
  label: string,
  frame: { left: number; top: number; width: number; height: number },
  accent: string,
) => [
  rectObject({
    ...frame,
    fill: "#e8ebf0",
    name: "圖片預留區",
    selectable: false,
    evented: false,
  }),
  rectObject({
    left: frame.left,
    top: frame.top,
    width: 12,
    height: frame.height,
    fill: accent,
    name: "圖片裝飾",
    selectable: false,
    evented: false,
  }),
  textObject(label || "尚未加入圖片", {
    left: frame.left + 34,
    top: frame.top + frame.height / 2 - 18,
    width: frame.width - 60,
    fontSize: 22,
    fontWeight: 700,
    fill: "#677083",
    name: "圖片說明",
  }),
];
