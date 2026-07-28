export const toPlainText = (value: unknown) => {
  const source = value === null || value === undefined ? "" : String(value);
  if (!source.includes("<")) return source.trim();

  if (typeof DOMParser !== "undefined") {
    const document = new DOMParser().parseFromString(source, "text/html");
    document
      .querySelectorAll("script, style, template, noscript")
      .forEach((node) => node.remove());
    document.querySelectorAll("br").forEach((node) => node.replaceWith("\n"));
    document
      .querySelectorAll("p, div, li")
      .forEach((node) => node.append("\n"));
    return (document.body.textContent || "").replace(/\n{3,}/g, "\n\n").trim();
  }
  return source
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

export const truncateText = (value: string, length: number) =>
  value.length > length ? `${value.slice(0, Math.max(1, length - 1))}…` : value;

export const sanitizeFilename = (value: string) =>
  (value || "旅遊書")
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/\s+/g, "-")
    .slice(0, 80);
