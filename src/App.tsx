import { useEffect, useMemo, useState } from "react";
import { BookmarkCheck, Building2, MessageSquareText, Mic } from "lucide-react";
import {
  type AppTab,
  type HistoryItem,
  type PropertyProfile,
  type QuickReplyItem,
} from "./types";
import {
  DEFAULT_PACHASI_PROFILE,
  DEFAULT_QUICK_REPLIES,
} from "./data/defaultQuickReplies";
import { VoiceTranslateTab } from "./components/VoiceTranslateTab";
import { QuickRepliesTab } from "./components/QuickRepliesTab";
import { ChatHelperTab } from "./components/ChatHelperTab";
import { PropertyProfileTab } from "./components/PropertyProfileTab";

const PROPERTY_STORAGE_KEY = "thai_stay_ai_property_profile_v1";
const QUICK_REPLIES_STORAGE_KEY = "thai_stay_ai_quick_replies_v1";
const HISTORY_STORAGE_KEY = "thai_customer_ai_history_v1";

function loadPropertyProfile(): PropertyProfile {
  try {
    const raw = localStorage.getItem(PROPERTY_STORAGE_KEY);
    if (!raw) return DEFAULT_PACHASI_PROFILE;
    const parsed = JSON.parse(raw) as Partial<PropertyProfile>;
    const hasAnyValue =
      Boolean(parsed.propertyName?.trim()) ||
      Boolean(parsed.hostName?.trim()) ||
      Boolean(parsed.locationAndDirections?.trim()) ||
      Boolean(parsed.wifiInfo?.trim()) ||
      Boolean(parsed.checkInDetails?.trim()) ||
      Boolean(parsed.emergencyContact?.trim());
    if (!hasAnyValue) return DEFAULT_PACHASI_PROFILE;
    return {
      propertyName: parsed.propertyName ?? "",
      propertyType: parsed.propertyType ?? "villa",
      hostName: parsed.hostName ?? "",
      locationAndDirections: parsed.locationAndDirections ?? "",
      checkInTime: parsed.checkInTime ?? "",
      checkOutTime: parsed.checkOutTime ?? "",
      checkInDetails: parsed.checkInDetails ?? "",
      wifiInfo: parsed.wifiInfo ?? "",
      facilitiesAndBreakfast: parsed.facilitiesAndBreakfast ?? "",
      guestServices: parsed.guestServices ?? "",
      houseRules: parsed.houseRules ?? "",
      emergencyContact: parsed.emergencyContact ?? "",
      customItems: Array.isArray(parsed.customItems) ? parsed.customItems : [],
    };
  } catch {
    return DEFAULT_PACHASI_PROFILE;
  }
}

function loadQuickReplies(): QuickReplyItem[] {
  try {
    const raw = localStorage.getItem(QUICK_REPLIES_STORAGE_KEY);
    if (!raw) return DEFAULT_QUICK_REPLIES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? (parsed as QuickReplyItem[])
      : DEFAULT_QUICK_REPLIES;
  } catch {
    return DEFAULT_QUICK_REPLIES;
  }
}

function loadHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HistoryItem[]) : [];
  } catch {
    return [];
  }
}

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  mobileLabel: string;
  icon: typeof Mic;
}> = [
  {
    id: "voice",
    label: "พูดไทย แปลอังกฤษ",
    mobileLabel: "พูดแปล",
    icon: Mic,
  },
  {
    id: "quick",
    label: "คำที่ใช้ประจำ",
    mobileLabel: "คำใช้ประจำ",
    icon: BookmarkCheck,
  },
  {
    id: "chat",
    label: "ช่วยตอบแชทแขก",
    mobileLabel: "ตอบแชทแขก",
    icon: MessageSquareText,
  },
  {
    id: "property",
    label: "ข้อมูลที่พักของฉัน",
    mobileLabel: "ข้อมูลที่พัก",
    icon: Building2,
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>("quick");
  const [propertyProfile, setPropertyProfile] = useState<PropertyProfile>(() =>
    loadPropertyProfile()
  );
  const [quickReplies, setQuickReplies] = useState<QuickReplyItem[]>(() =>
    loadQuickReplies()
  );
  const [history, setHistory] = useState<HistoryItem[]>(() => loadHistory());

  useEffect(() => {
    try {
      localStorage.setItem(
        PROPERTY_STORAGE_KEY,
        JSON.stringify(propertyProfile)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [propertyProfile]);

  useEffect(() => {
    try {
      localStorage.setItem(
        QUICK_REPLIES_STORAGE_KEY,
        JSON.stringify(quickReplies)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [quickReplies]);

  useEffect(() => {
    try {
      localStorage.setItem(
        HISTORY_STORAGE_KEY,
        JSON.stringify(history.slice(0, 15))
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const hasPropertyProfile = useMemo(() => {
    const textFilled = [
      propertyProfile.propertyName,
      propertyProfile.hostName,
      propertyProfile.locationAndDirections,
      propertyProfile.checkInTime,
      propertyProfile.checkOutTime,
      propertyProfile.checkInDetails,
      propertyProfile.wifiInfo,
      propertyProfile.facilitiesAndBreakfast,
      propertyProfile.guestServices,
      propertyProfile.houseRules,
      propertyProfile.emergencyContact,
    ].some((v) => v.trim().length > 0);
    const customFilled = propertyProfile.customItems.some(
      (item) => item.label.trim().length > 0 || item.value.trim().length > 0
    );
    return textFilled || customFilled;
  }, [propertyProfile]);

  const handleAddHistory = (item: HistoryItem) => {
    setHistory((prev) => [item, ...prev].slice(0, 15));
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  const pageMeta: Record<AppTab, { title: string; subtitle: string }> = {
    voice: {
      title: "พูดไทย แปลอังกฤษ",
      subtitle:
        "พูดหรือพิมพ์ภาษาไทยเพื่อสื่อสารกับแขกผู้เข้าพัก พร้อมคำแปลย้อนกลับให้เช็กก่อนส่ง",
    },
    quick: {
      title: "คำที่ใช้ประจำ",
      subtitle:
        "ข้อความที่ใช้ส่งให้แขกบ่อยๆ ปรับภาษาให้สุภาพถูกต้องแล้ว แตะครั้งเดียวคัดลอกไปวางได้เลย",
    },
    chat: {
      title: "ช่วยตอบแชทแขก",
      subtitle:
        "วางแชทหรือรูปแคปหน้าจอจากแขก เพื่อสรุปเป็นไทยและสร้างคำตอบภาษาอังกฤษ 3 แบบ",
    },
    property: {
      title: "ข้อมูลที่พักของฉัน",
      subtitle:
        "ตั้งค่าชื่อที่พัก ชื่อผู้ดูแล เวลาเช็กอิน รหัส Wi-Fi กฎที่พัก และเพิ่มหัวข้อข้อมูลเองเพื่อให้ AI ตอบได้ตรงเป๊ะ",
    },
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#0F172A]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-12 md:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab("voice")}
            className="text-base md:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D7A5F]"
          >
            ผู้ช่วยตอบลูกค้า AI
          </button>

          {/* Zone 2: Clean single-line text navigation links (Desktop) */}
          <nav
            aria-label="เมนูหลัก"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? "text-[#09614B] border-[#0D7A5F] font-semibold"
                      : "text-slate-600 border-transparent hover:text-slate-900"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary contextual action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() =>
                setActiveTab(activeTab === "voice" ? "quick" : "voice")
              }
              className="hidden md:inline-flex min-h-[40px] px-4 py-2 rounded-xl bg-[#0D7A5F] hover:bg-[#09614B] text-white text-xs font-semibold items-center justify-center transition-colors whitespace-nowrap shrink-0"
            >
              {activeTab === "voice" ? "เปิดคำที่ใช้ประจำ" : "พูดไทย แปลอังกฤษ"}
            </button>
            <span className="md:hidden text-xs font-medium text-slate-500 truncate max-w-[140px]">
              {pageMeta[activeTab].title}
            </span>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-24 md:pb-12">
        <div className="mb-5 sm:mb-6">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight text-balance">
            {pageMeta[activeTab].title}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {pageMeta[activeTab].subtitle}
          </p>
        </div>

        {activeTab === "voice" && (
          <VoiceTranslateTab
            propertyProfile={propertyProfile}
            hasPropertyProfile={hasPropertyProfile}
            history={history}
            onAddHistory={handleAddHistory}
            onClearHistory={handleClearHistory}
            onOpenPropertyTab={() => setActiveTab("property")}
          />
        )}

        {activeTab === "quick" && (
          <QuickRepliesTab
            items={quickReplies}
            onSaveItems={setQuickReplies}
            onResetDefaults={() => setQuickReplies(DEFAULT_QUICK_REPLIES)}
          />
        )}

        {activeTab === "chat" && (
          <ChatHelperTab
            propertyProfile={propertyProfile}
            hasPropertyProfile={hasPropertyProfile}
          />
        )}

        {activeTab === "property" && (
          <PropertyProfileTab
            profile={propertyProfile}
            onSave={setPropertyProfile}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Tab Bar (4 tabs) */}
      <nav
        aria-label="เมนูด้านล่าง"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-4 h-14 max-w-lg mx-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
                  active
                    ? "text-[#0D7A5F] font-semibold"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.25 : 1.8} />
                <span className="text-[10px] leading-tight whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
