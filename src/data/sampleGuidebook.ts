export const sampleGuidebook = {
  trip: {
    title: "島嶼慢旅",
    subtitle: "ISLAND NOTES",
    destination: "沖繩",
    startDate: "2026-09-18",
    endDate: "2026-09-20",
    cover:
      "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1800&q=88",
  },
  dayConfigs: [
    { day: 1, title: "海岸與老街", date: "2026-09-18", start: "08:30" },
    { day: 2, title: "市場與島嶼", date: "2026-09-19", start: "09:00" },
    { day: 3, title: "城市散步", date: "2026-09-20", start: "09:30" },
  ],
  itinerary: [
    {
      id: "sample-1",
      day: 1,
      order: 1,
      type: "transport",
      category: "交通",
      location: "抵達機場・領取租車",
      duration: 70,
      description: "確認行李與車況後出發。",
      nextDrive: { time: 45, km: "32" },
    },
    {
      id: "sample-2",
      day: 1,
      order: 2,
      type: "point",
      category: "景點",
      location: "海岸公園",
      cover:
        "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1600&q=88",
      duration: 90,
      description: "沿著海岸步道散步，觀察潮汐與珊瑚礁。",
      detail:
        "抵達後先從高處眺望海岸，再沿著步道往沙灘前進。午後光線適合拍攝海面與礁岩，請預留喝水與休息時間。",
      nextDrive: { time: 25, km: "14" },
      map: "https://maps.google.com/",
    },
    {
      id: "sample-3",
      day: 1,
      order: 3,
      type: "point",
      category: "餐飲",
      location: "百年古家午餐",
      cover:
        "https://images.unsplash.com/photo-1515003197210-e0cd71810b5f?auto=format&fit=crop&w=1600&q=88",
      duration: 80,
      description: "品嚐島嶼料理與季節蔬菜。",
      detail:
        "老屋空間保留傳統木構與庭院，餐點以當地豬肉、蔬菜和家常小菜為主。熱門時段建議事先預約。",
      nextDrive: { time: 20, km: "9" },
    },
    {
      id: "sample-4",
      day: 2,
      order: 1,
      type: "point",
      category: "購物",
      location: "港邊早市",
      cover:
        "https://images.unsplash.com/photo-1554797589-7241bb691973?auto=format&fit=crop&w=1600&q=88",
      duration: 100,
      description: "早餐、海產與在地雜貨。",
      detail:
        "早市聚集魚貨、熟食與當地零食，建議先繞一圈再決定採買。部分攤位只收現金，記得準備零錢與購物袋。",
      nextDrive: { time: 35, km: "18" },
    },
    {
      id: "sample-5",
      day: 2,
      order: 2,
      type: "point",
      category: "活動",
      location: "離島渡輪",
      duration: 180,
      description: "搭船前往小島，保留候船緩衝。",
      detail:
        "出發前再次確認風浪與班次。島上以步行為主，請攜帶防曬用品、飲水與輕便雨具。",
      nextDrive: { time: 15, km: "4" },
    },
    {
      id: "sample-6",
      day: 3,
      order: 1,
      type: "point",
      category: "景點",
      location: "城市建築散步",
      cover:
        "https://images.unsplash.com/photo-1542051841857-5f90071e7989?auto=format&fit=crop&w=1600&q=88",
      duration: 120,
      description: "從市場一路走到河岸街區。",
      detail:
        "以街道尺度觀察不同年代的店屋、招牌與公共空間。途中安排咖啡休息，也可依天氣縮短步行距離。",
      nextDrive: { time: 30, km: "12" },
    },
  ],
};
