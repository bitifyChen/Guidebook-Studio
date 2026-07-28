const replacementCharacter = "\uFFFD";

export const decodeUtf8Json = (buffer: ArrayBuffer) => {
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    throw new Error("檔案不是有效的 UTF-8 編碼，請先轉為 UTF-8 後再匯入。");
  }

  const normalized = text.replace(/^\uFEFF/, "");
  if (normalized.includes(replacementCharacter)) {
    throw new Error("檔案含有無法辨識的替換字元，請確認繁體中文編碼。");
  }
  return normalized;
};

export const readJsonFile = async (file: File) => {
  if (!file.name.toLowerCase().endsWith(".json")) {
    throw new Error("請選擇 JSON 檔案。");
  }
  if (file.size > 25 * 1024 * 1024) {
    throw new Error("JSON 檔案不可超過 25 MB。");
  }
  return decodeUtf8Json(await file.arrayBuffer());
};
