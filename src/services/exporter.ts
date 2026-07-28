import JSZip from "jszip";
import { PDFDocument } from "pdf-lib";
import { StaticCanvas } from "fabric";
import {
  A4_HEIGHT,
  A4_WIDTH,
  type StudioPage,
  type StudioProject,
} from "@/types/studio";
import { sanitizeFilename } from "@/utils/text";

export type ExportDpi = 144 | 300;

const multiplierByDpi: Record<ExportDpi, number> = {
  144: 1.5,
  300: 3.125,
};

const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const dataUrlToBytes = (dataUrl: string) => {
  const base64 = dataUrl.split(",")[1] || "";
  const binary = atob(base64);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
};

export const renderPageToPng = async (page: StudioPage, dpi: ExportDpi) => {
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
      format: "png",
      multiplier: multiplierByDpi[dpi],
      enableRetinaScaling: false,
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "未知圖片錯誤";
    throw new Error(
      `「${page.name}」無法輸出，請替換無法跨網域讀取的圖片。${detail}`,
    );
  } finally {
    canvas.dispose();
  }
};

export const downloadCurrentPagePng = async (
  project: StudioProject,
  page: StudioPage,
  dpi: ExportDpi,
) => {
  const dataUrl = await renderPageToPng(page, dpi);
  downloadBlob(
    new Blob([dataUrlToBytes(dataUrl)], { type: "image/png" }),
    `${sanitizeFilename(project.name)}-${sanitizeFilename(page.name)}.png`,
  );
};

export const downloadAllPagesZip = async (
  project: StudioProject,
  dpi: ExportDpi,
  onProgress?: (value: number) => void,
) => {
  const archive = new JSZip();
  for (const [index, page] of project.document.pages.entries()) {
    const dataUrl = await renderPageToPng(page, dpi);
    archive.file(
      `${String(index + 1).padStart(2, "0")}-${sanitizeFilename(page.name)}.png`,
      dataUrl.split(",")[1],
      { base64: true },
    );
    onProgress?.(
      Math.round(((index + 1) / project.document.pages.length) * 100),
    );
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
  const blob = await archive.generateAsync({ type: "blob" });
  downloadBlob(blob, `${sanitizeFilename(project.name)}-PNG.zip`);
};

export const downloadProjectPdf = async (
  project: StudioProject,
  dpi: ExportDpi,
  onProgress?: (value: number) => void,
) => {
  const document = await PDFDocument.create();
  document.setTitle(project.name);
  document.setCreator("Guidebook Studio");
  const pageWidth = 595.276;
  const pageHeight = 841.89;

  for (const [index, page] of project.document.pages.entries()) {
    const dataUrl = await renderPageToPng(page, dpi);
    const image = await document.embedPng(dataUrlToBytes(dataUrl));
    const pdfPage = document.addPage([pageWidth, pageHeight]);
    pdfPage.drawImage(image, {
      x: 0,
      y: 0,
      width: pageWidth,
      height: pageHeight,
    });
    onProgress?.(
      Math.round(((index + 1) / project.document.pages.length) * 100),
    );
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }

  const bytes = await document.save();
  const pdfBuffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(pdfBuffer).set(bytes);
  downloadBlob(
    new Blob([pdfBuffer], { type: "application/pdf" }),
    `${sanitizeFilename(project.name)}.pdf`,
  );
};

export const downloadProjectJson = (project: StudioProject) => {
  const content = JSON.stringify(project, null, 2);
  downloadBlob(
    new Blob([content], { type: "application/json;charset=utf-8" }),
    `${sanitizeFilename(project.name)}.studio.json`,
  );
};
