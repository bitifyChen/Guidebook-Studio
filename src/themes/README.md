# 排版主題設定

主題清單集中在 `themes.json`。每個主題需要以下資料：

- `id`：專案內保存的穩定識別碼。
- `label`、`description`：主題選擇畫面的繁體中文名稱與說明。
- `renderer`：目前可選 `editorial` 或 `photo`，決定實際頁面排版演算法。
- `tokens`：主色、文字、紙張、區塊與次要文字色。
- `preview`：主題預覽使用的圖片與構圖模式。

若新主題沿用既有排版演算法，只要在 `themes.json` 增加一筆設定即可出現在主題選擇畫面。若需要不同的頁面結構，先在 `generateProject.ts` 實作新的 renderer，再擴充 `ThemeRenderer`。

主題設定會在程式啟動時以 Zod 驗證。缺少欄位或色碼格式錯誤會直接阻止啟動，避免產生到一半才出現不完整頁面。
