// ─── EVENTS ───────────────────────────────────────────────────────────────
// Add or edit events here. The Events page and registration form read from this list.
export interface EventItem {
  id: string;
  title: string;
  titleEn: string;
  tagline: string;
  date: string;          // ISO date (HK), used to hide past events
  dateLabel: string;
  timeLabel: string;
  venue: string;
  address: string;
  price: string;
  priceNote: string;
  summary: string[];
  menuTitle: string;
  menu: string[];
  menuUrl?: string;
  guestTitle: string;
  guestBody: string;
  phone: string;
  whatsapp: string;
  image: string;
  maxSeats: number;      // max seats per registration
  thumb?: string;        // thumbnail for the Events list (defaults to image)
  gallery?: string[];    // event photos shown after the event (put files in client/public/events/<id>/)
  recap?: string;        // short recap text shown on past events
}

export const EVENTS: EventItem[] = [
  {
    id: "mollydooker-2026-12-03",
    title: "大公館 x Mollydooker 酒莊晚宴",
    titleEn: "Greater China Club x Mollydooker Winemaker Dinner",
    tagline: "只此一晚的莊主晚宴 · One Night Only",
    date: "2026-12-03",
    dateLabel: "12月3日（星期四）",
    timeLabel: "晚上 7:30",
    venue: "大公館 Greater China Club",
    address: "荔枝角長義街9號 D2 PLACE ONE 10樓A",
    price: "HK$1,288",
    priceNote: "每位 · 另收 10% 服務費",
    summary: [
      "大公館將聯同澳洲麥克拉倫谷（McLaren Vale）的頂級酒莊 Mollydooker，於 12 月 3 日（星期四）晚上 7:30 舉辦只此一晚的莊主晚宴。",
      "晚宴上可品嚐極具代表性的精品佳釀，配搭精緻菜餚。13 款菜式配以 6 款葡萄酒，每位 $1,288（另收 10% 服務費）。",
    ],
    menuTitle: "13 款菜式",
    menu: [
      "招牌黑毛豬叉燒、潤澤素燒鵝、沙薑琥珀豬手、金甲脆魚皮",
      "家鄉生拆魚茸羹",
      "原隻 6 頭湯鮑扣波蘭大鵝掌",
      "清蒸東星斑",
      "香酥安格斯雪花牛",
      "黑糖龍井茶燻雞",
      "西班牙火腿琥珀米皇浸時蔬",
      "海鮮濃湯泡飯",
      "金箔懷舊芝麻卷、清心柚子糕",
    ],
    menuUrl: "https://shorturl.at/lAfoT",
    guestTitle: "About Mollydooker Wines",
    guestBody:
      "Mollydooker 是來自澳洲南部著名產區麥克拉倫谷（McLaren Vale）的頂級明星酒莊，以極度濃郁豐厚、果香奔放、高酒精感但又極其滑順的獨特風格聞名全球。酒精濃度通常偏高（常達 15.5% – 16.5%），但因果香極度豐富濃縮、酸度與單寧平衡極佳，喝起來完全沒有刺鼻的酒精感，反而像品嚐滑順濃郁的「液態黑巧克力果醬」。無論是搭配重口味的肉類、燒烤，還是濃郁醬汁的粵菜，都能帶來非常強烈而滿足的餐酒搭配體驗。",
    phone: "2743-8055",
    whatsapp: "85253087975",
    image: "/mollydooker-hero.jpg",
    thumb: "/mollydooker-hero.jpg",
    gallery: [],
    maxSeats: 10,
  },
];
