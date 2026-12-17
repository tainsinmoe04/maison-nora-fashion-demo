import type { Category } from "@/types/product";

export type HeroOverlayStyle = "light-fade" | "dark-fade" | "none";

export const brandConfig = {
  storeId: "maison-nora-demo",
  storeName: "MAISON NORA",
  orderPrefix: "MNR",
  storagePrefix: "maison-nora",
  accountName: "Maison Nora Atelier",
  taglineEN: "Tailored silhouettes, supple leather, and quiet wardrobe essentials.",
  taglineMM: "ရိုးရှင်းသပ်ရပ်ပြီး အဆင့်အတန်းမြင့်သော ခေတ်မီဖက်ရှင်နှင့် သားရေအသုံးအဆောင်များ။",
  descriptionEN:
    "Minimalist luxury outerwear, tailored dresses, Italian leather bags, and footwear curated for effortless everyday elegance across Yangon and Mandalay.",
  descriptionMM:
    "ခေတ်မီသပ်ရပ်သော အပေါ်ထပ်ကုတ်အင်္ကျီများ၊ ဂါဝန်များ၊ သားရေအိတ်နှင့် ဖိနပ်များကို ရန်ကုန်၊ မန္တလေးနှင့် မြို့နယ်အနှံ့ စိတ်ချစွာ ပို့ဆောင်ပေးနေပါသည်။",
  aboutTitleEN: "Considered tailoring built to outlast seasons.",
  aboutTitleMM: "ရာသီမရွေး ခံ့ညားလှပစေမည့် ရိုးရှင်းခေတ်မီ ဖက်ရှင်လက်ရာများ",
  aboutSubtitleMM:
    "အရည်အသွေးမြင့် အထည်သားနှင့် သားရေလက်ရာများကို တစ်နေရာတည်းတွင် စိတ်ချလက်ချ ရွေးချယ်ဝယ်ယူနိုင်ပါသည်။",
  heroTitleEN: "Style, pared to quiet form.",
  heroTitleMM: "ရိုးရှင်းခံ့ညားသော ခေတ်မီဖက်ရှင်",
  heroButtonEN: "Shop the edit",
  heroButtonMM: "ကော်လက်ရှင် ကြည့်ရန်",
  heroImageUrl: "/images/fashion/fashion-hero.jpg",
  heroMobileImageUrl: "/images/fashion/fashion-hero-mobile.jpg",
  heroOverlayStyle: "dark-fade" as HeroOverlayStyle,
  theme: {
    brand: "#2C221E",
    brandHover: "#40322C",
    brandSoft: "#F3EFEA",
    surface: "#F7F5F2",
    ink: "#111111",
    muted: "#737373",
    line: "#E5E5E5",
  },
  niche: {
    unitLabel: { en: "Size / Spec", mm: "ဆိုဒ် / အရွယ်အစား" },
    spec1Label: { en: "Silhouette & Details", mm: "ဒီဇိုင်းနှင့် အသေးစိတ်" },
    spec2Label: { en: "Fabric & Care", mm: "အထည်သားနှင့် ထိန်းသိမ်းနည်း" },
  },
  categories: [
    { value: "all", en: "All", mm: "အားလုံး" },
    { value: "outerwear", en: "Outerwear", mm: "အပေါ်ထပ်" },
    { value: "dresses", en: "Dresses", mm: "ဂါဝန်များ" },
    { value: "tops", en: "Tops & Knitwear", mm: "အင်္ကျီနှင့် ဆွယ်တာ" },
    { value: "bags", en: "Bags", mm: "အိတ်များ" },
    { value: "footwear", en: "Footwear", mm: "ဖိနပ်များ" },
    { value: "accessories", en: "Accessories", mm: "အသုံးအဆောင်" },
  ] as Category[],
  tags: [
    "Outerwear Edit / အပေါ်ထပ်ကော်လက်ရှင်",
    "Tailored / သပ်ရပ်စွာချုပ်လုပ်",
    "Supple Leather / သားရေအစစ်",
    "Wool & Knit / သိုးမွေးနှင့် ချည်ထိုး",
    "Minimalist / ရိုးရှင်းသပ်ရပ်",
    "Everyday / နေ့စဉ်သုံး",
    "Statement / ထင်ရှားသောဒီဇိုင်း",
    "Bestseller / ရောင်းအားအကောင်းဆုံး",
  ],
  currency: "MMK",
  contact: {
    phone: "+95 9 000 000 000",
    address: "Yangon & Mandalay Delivery",
    messengerUrl: "https://m.me/",
    viber: "https://viber.com/",
    telegram: "https://t.me/",
    facebook: "https://facebook.com/",
  },
  footer: {
    copyrightOwner: "MAISON NORA",
    startYear: 2025,
  },
} as const;
