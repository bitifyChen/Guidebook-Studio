# Guidebook Studio

Guidebook Studio 是一套純前端旅遊書編輯器。貼上或上傳 Guidebook 行程 JSON 後，可自動產生 A4 直式旅遊書，並在瀏覽器內調整頁面、文字、圖片與圖層。

## 功能

- 接受行程陣列、`items`、`itinerary` 與完整 Studio Project JSON。
- 內建「赤線編輯誌」與「影像旅誌」兩套排版主題。
- 支援頁面與圖層管理、文字、圖片、矩形、線條、QR Code、復原與重做。
- 專案自動保存於瀏覽器 IndexedDB，不需要登入或後端。
- 輸出目前頁 PNG、全部頁面 PNG ZIP、A4 PDF 與可攜式 Studio JSON。
- 介面、日期、錯誤訊息與輸出內容使用繁體中文。

## 本機開發

```bash
npm install
npm run dev
```

驗證：

```bash
npm test
npm run typecheck
npm run test:e2e
npm run build
```

## GitHub Pages

`main` 分支每次 push 會由 `.github/workflows/deploy.yml` 自動測試、建置並部署。首次使用時，請到 GitHub Repository 的 **Settings → Pages → Build and deployment**，將 Source 設為 **GitHub Actions**。

正式路徑使用 `/Guidebook-Studio/` 作為 Vite base。參考用的 `OKINAWA_compressed.pdf` 已列入 `.gitignore`，不會進入部署內容。

## 排版主題

主題名稱、說明、色彩與預覽集中在 `src/themes/themes.json`。沿用既有排版演算法時，可直接增加 JSON 設定；需要全新頁面結構時，再新增對應 renderer。完整欄位說明請見 `src/themes/README.md`。

編輯器支援 `Ctrl/Command + 滾輪` 或觸控板縮放，`Ctrl/Command + 0` 回到預設比例；按住空白鍵拖曳可平移畫布。

## 資料說明

本機圖片會以 Data URL 寫入專案並保存在 IndexedDB。網路圖片若未允許 CORS，瀏覽器可能可以預覽但無法安全輸出；此時請改用本機圖片。Guidebook Studio 不會透過不可信任的 CORS Proxy 下載圖片。
