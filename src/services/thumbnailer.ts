import { StaticCanvas } from "fabric";
import { A4_HEIGHT, A4_WIDTH, type StudioPage } from "@/types/studio";

export const renderPageThumbnail = async (page: StudioPage) => {
  const element = document.createElement("canvas");
  const canvas = new StaticCanvas(element, {
    width: A4_WIDTH,
    height: A4_HEIGHT,
    backgroundColor: page.background,
    enableRetinaScaling: false,
    renderOnAddRemove: false,
  });
  try {
    await canvas.loadFromJSON({
      version: "7.4.0",
      objects: page.objects,
      background: page.background,
    });
    canvas.requestRenderAll();
    return canvas.toDataURL({
      format: "jpeg",
      quality: 0.72,
      multiplier: 0.16,
    });
  } catch {
    return undefined;
  } finally {
    canvas.dispose();
  }
};

export const initializePageThumbnails = async (pages: StudioPage[]) => {
  for (const page of pages) {
    page.thumbnail = await renderPageThumbnail(page);
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => resolve()),
    );
  }
};
