export type ToneOption = "polite" | "friendly" | "concise" | "apologetic";

export type AppTab = "voice" | "quick" | "chat" | "property";

export type PropertyType = "hotel" | "villa" | "hostel" | "condo";

export type QuickReplyCategory = "pre_arrival" | "during_stay" | "check_out" | "general";

export interface QuickReplyItem {
  id: string;
  title: string;
  category: QuickReplyCategory;
  englishText: string;
  thaiMeaning: string;
  improvementNote?: string;
  imageUrl?: string;
  extraCopyLabel?: string;
  extraCopyText?: string;
  supportsTimeGreeting?: boolean;
}

export interface CustomInfoItem {
  id: string;
  label: string;
  value: string;
}

export interface PropertyProfile {
  propertyName: string;
  propertyType: PropertyType;
  hostName: string;
  locationAndDirections: string;
  checkInTime: string;
  checkOutTime: string;
  checkInDetails: string;
  wifiInfo: string;
  facilitiesAndBreakfast: string;
  guestServices: string;
  houseRules: string;
  emergencyContact: string;
  customItems: CustomInfoItem[];
}

export interface TranslationResult {
  heardThai: string;
  englishReply: string;
  backTranslationThai: string;
  toneNote: string;
  keyPhraseTip: string;
}

export interface HistoryItem extends TranslationResult {
  id: string;
  tone: ToneOption;
  guestName?: string;
  createdAt: number;
}

export interface ChatReplyOption {
  label: string;
  englishReply: string;
  backTranslationThai: string;
  toneNote: string;
}

export interface ChatAnalysisResult {
  detectedLanguage: string;
  customerSentiment: string;
  thaiSummary: string;
  thaiTranslation: string;
  replies: ChatReplyOption[];
}

export const TONE_LABELS: Record<
  ToneOption,
  { label: string; shortDesc: string }
> = {
  polite: {
    label: "สุภาพทางการ",
    shortDesc: "แบบโรงแรม มืออาชีพ น่าประทับใจ",
  },
  friendly: {
    label: "เป็นกันเองอบอุ่น",
    shortDesc: "เหมือนเจ้าบ้านดูแล คุยง่าย เป็นมิตร",
  },
  concise: {
    label: "กระชับชัดเจน",
    shortDesc: "สั้น อ่านไว ได้ข้อมูลครบถ้วน",
  },
  apologetic: {
    label: "ขออภัย / แก้ปัญหา",
    shortDesc: "นุ่มนวล ใส่ใจ และพร้อมดูแลทันที",
  },
};

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  hotel: "โรงแรม / รีสอร์ต",
  villa: "พูลวิลล่า / บังกะโล",
  hostel: "โฮสเทล / เกสต์เฮาส์",
  condo: "คอนโด / ห้องพักรายวัน",
};

export const QUICK_REPLY_CATEGORY_LABELS: Record<QuickReplyCategory, string> = {
  pre_arrival: "ก่อนเข้าพัก",
  during_stay: "ระหว่างเข้าพัก",
  check_out: "เช็กเอาต์",
  general: "ทั่วไป",
};

export const EMPTY_PROPERTY_PROFILE: PropertyProfile = {
  propertyName: "",
  propertyType: "villa",
  hostName: "",
  locationAndDirections: "",
  checkInTime: "",
  checkOutTime: "",
  checkInDetails: "",
  wifiInfo: "",
  facilitiesAndBreakfast: "",
  guestServices: "",
  houseRules: "",
  emergencyContact: "",
  customItems: [],
};
