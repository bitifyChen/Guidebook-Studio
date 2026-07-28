export const guidebookJsonExample = `{
  "trip": {
    "title": "沖繩島嶼慢旅",
    "destination": "沖繩",
    "startDate": "2026-09-18",
    "endDate": "2026-09-20"
  },
  "dayConfigs": [
    { "day": 1, "title": "海岸與老街", "date": "2026-09-18", "start": "08:30" }
  ],
  "itinerary": [
    {
      "id": "day1-spot1",
      "day": 1,
      "order": 1,
      "type": "point",
      "category": "景點",
      "location": "海洋博公園",
      "duration": 90,
      "nextDrive": { "time": 25, "km": "14" }
    }
  ]
}`;

export const guidebookAiPrompt = `你是一位旅遊行程資料編輯助手。請依照我接下來提供的需求與旅程內容，整理成可匯入 Guidebook Studio 的 JSON。

輸出規則：
1. 只回傳一個合法 JSON 物件，不要使用 Markdown 程式碼區塊，也不要加入解釋文字。
2. JSON 最外層必須包含 trip、dayConfigs、itinerary。
3. 所有文字使用繁體中文；日期格式為 YYYY-MM-DD，時間格式為 HH:mm。
4. dayConfigs 每一天都要有 day、title、date、start。
5. itinerary 依 day、order 排序；id 不得重複。既有項目請保留 id，新增項目可使用英文與數字組成的新 id。
6. type 只可使用 point、transport、free；duration、delay、nextDrive.time 使用分鐘數字。
7. 景點可填 cover、description、detail、images、map 與 geo；不知道的欄位請留空，不可捏造網址或座標。
8. nextDrive 表示前往下一站的交通資料，格式為 { "time": 30, "km": "18.5" }。
9. 子行程使用 parentId 指向主行程 id，否則 parentId 使用空字串。
10. 不要輸出註解、尾逗號、NaN、undefined 或 JSON 以外的格式。

格式範例：
{
  "trip": {
    "title": "島嶼慢旅",
    "subtitle": "ISLAND NOTES",
    "destination": "沖繩",
    "startDate": "2026-09-18",
    "endDate": "2026-09-20",
    "cover": ""
  },
  "dayConfigs": [
    { "day": 1, "title": "海岸與老街", "date": "2026-09-18", "start": "08:30" }
  ],
  "itinerary": [
    {
      "id": "day1-spot1",
      "day": 1,
      "order": 1,
      "type": "point",
      "category": "景點",
      "location": "海岸公園",
      "cover": "",
      "description": "沿著海岸步道散步。",
      "detail": "",
      "images": [],
      "duration": 90,
      "delay": 0,
      "parentId": "",
      "nextDrive": { "time": 25, "km": "14" },
      "map": "",
      "geo": { "lat": null, "lng": null, "mapUrl": "" }
    }
  ]
}

接下來請先根據我提供的旅程需求整理內容；資訊不足時先詢問我，確認後才輸出最終 JSON。`;
