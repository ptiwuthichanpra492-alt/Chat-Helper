import { useMemo, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Square,
  Trash2,
  UserRound,
  Volume2,
  X,
  ZoomIn,
} from "lucide-react";
import {
  QUICK_REPLY_CATEGORY_LABELS,
  type QuickReplyCategory,
  type QuickReplyItem,
} from "../types";
import { useSpeechPlayback } from "../hooks/useSpeechPlayback";

interface QuickRepliesTabProps {
  items: QuickReplyItem[];
  onSaveItems: (next: QuickReplyItem[]) => void;
  onResetDefaults: () => void;
}

type TimeGreeting = "Good morning" | "Good afternoon" | "Good evening";

function getDefaultTimeGreeting(): TimeGreeting {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function personalizeText(
  text: string,
  guestName: string,
  timeGreeting: TimeGreeting,
  supportsTimeGreeting?: boolean
): string {
  let out = text;
  if (supportsTimeGreeting) {
    out = out.replace(
      /^(Good morning|Good afternoon|Good evening)(,?)/i,
      `${timeGreeting}$2`
    );
  }
  const cleanName = guestName.trim();
  if (cleanName) {
    if (/^(Hello|Hi)(,?)/i.test(out)) {
      out = out.replace(/^(Hello|Hi)(,?)/i, `$1 ${cleanName},`);
    } else if (/^(Good morning|Good afternoon|Good evening)(,?)/i.test(out)) {
      out = out.replace(
        /^(Good morning|Good afternoon|Good evening)(,?)/i,
        `$1 ${cleanName},`
      );
    }
  }
  return out;
}

export function QuickRepliesTab({
  items,
  onSaveItems,
  onResetDefaults,
}: QuickRepliesTabProps) {
  const [guestName, setGuestName] = useState("");
  const [timeGreeting, setTimeGreeting] = useState<TimeGreeting>(() =>
    getDefaultTimeGreeting()
  );
  const [filter, setFilter] = useState<QuickReplyCategory | "all">("all");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<QuickReplyItem | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [formTitle, setFormTitle] = useState("");
  const [formCategory, setFormCategory] =
    useState<QuickReplyCategory>("during_stay");
  const [formEnglish, setFormEnglish] = useState("");
  const [formThai, setFormThai] = useState("");

  const tts = useSpeechPlayback();

  const filteredItems = useMemo(() => {
    if (filter === "all") return items;
    return items.filter((item) => item.category === filter);
  }, [items, filter]);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 2000);
    } catch {
      // Fallback copy via temporary textarea
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 2000);
    }
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setFormTitle("");
    setFormCategory("during_stay");
    setFormEnglish("");
    setFormThai("");
    setIsCreating(true);
  };

  const openEditModal = (item: QuickReplyItem) => {
    setEditingItem(item);
    setFormTitle(item.title);
    setFormCategory(item.category);
    setFormEnglish(item.englishText);
    setFormThai(item.thaiMeaning);
    setIsCreating(true);
  };

  const closeModal = () => {
    setIsCreating(false);
    setEditingItem(null);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    const title = formTitle.trim();
    const englishText = formEnglish.trim();
    const thaiMeaning = formThai.trim();
    if (!title || !englishText) return;

    if (editingItem) {
      onSaveItems(
        items.map((item) =>
          item.id === editingItem.id
            ? {
                ...item,
                title,
                category: formCategory,
                englishText,
                thaiMeaning,
              }
            : item
        )
      );
    } else {
      const created: QuickReplyItem = {
        id: `qr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        category: formCategory,
        englishText,
        thaiMeaning: thaiMeaning || "ข้อความภาษาอังกฤษที่ใช้ตอบแขกประจำ",
      };
      onSaveItems([...items, created]);
    }
    closeModal();
  };

  const handleDelete = (id: string) => {
    onSaveItems(items.filter((item) => item.id !== id));
  };

  return (
    <div className="space-y-5">
      {/* Top Bar: Guest Name Personalizer + Time-of-day Greeting + Add Button */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
          <div className="md:col-span-5">
            <label
              htmlFor="qr-guest-name"
              className="block text-xs font-medium text-slate-600 mb-1.5"
            >
              ใส่ชื่อแขก (ไม่บังคับ — ระบบจะเติมชื่อให้ทุกการ์ดอัตโนมัติ)
            </label>
            <div className="relative">
              <UserRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="qr-guest-name"
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="เช่น Sarah หรือ Mr. David"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-9 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0D7A5F] focus:outline-none transition-colors"
              />
              {guestName && (
                <button
                  type="button"
                  onClick={() => setGuestName("")}
                  aria-label="ล้างชื่อแขก"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="md:col-span-4">
            <span className="block text-xs font-medium text-slate-600 mb-1.5">
              ช่วงเวลาทักทาย (สำหรับข้อความเช็กเอาต์)
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
              {(
                [
                  { value: "Good morning", label: "เช้า" },
                  { value: "Good afternoon", label: "บ่าย" },
                  { value: "Good evening", label: "เย็น" },
                ] as const
              ).map((opt) => {
                const active = timeGreeting === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setTimeGreeting(opt.value)}
                    className={`min-h-[36px] px-2 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? "bg-white text-[#09614B] shadow-sm font-semibold"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="md:col-span-3 flex md:justify-end">
            <button
              type="button"
              onClick={openCreateModal}
              className="w-full md:w-auto min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0D7A5F] hover:bg-[#09614B] text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มคำที่ใช้ประจำ</span>
            </button>
          </div>
        </div>

        {/* Category Filters */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: `ทั้งหมด (${items.length})` },
                { id: "pre_arrival", label: QUICK_REPLY_CATEGORY_LABELS.pre_arrival },
                { id: "during_stay", label: QUICK_REPLY_CATEGORY_LABELS.during_stay },
                { id: "check_out", label: QUICK_REPLY_CATEGORY_LABELS.check_out },
                { id: "general", label: QUICK_REPLY_CATEGORY_LABELS.general },
              ] as const
            ).map((cat) => {
              const active = filter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setFilter(cat.id)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onResetDefaults}
            className="min-h-[38px] px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>คืนค่าเริ่มต้น</span>
          </button>
        </div>
      </section>

      {/* Quick Reply Cards Grid */}
      {filteredItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-8 text-center">
          <p className="text-sm font-medium text-slate-700">
            ยังไม่มีข้อความในหมวดนี้
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-3 min-h-[44px] px-4 py-2 rounded-xl bg-[#0D7A5F] text-white text-sm font-medium inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>เพิ่มข้อความใหม่</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
          {filteredItems.map((item) => {
            const renderedEnglish = personalizeText(
              item.englishText,
              guestName,
              timeGreeting,
              item.supportsTimeGreeting
            );
            const mainCopyKey = `main-${item.id}`;
            const extraCopyKey = `extra-${item.id}`;
            const ttsKey = `qr-tts-${item.id}`;
            const isCopied = copiedKey === mainCopyKey;
            const isExtraCopied = copiedKey === extraCopyKey;

            return (
              <article
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200/90 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  {/* Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {QUICK_REPLY_CATEGORY_LABELS[item.category]}
                      </p>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        aria-label={`แก้ไข ${item.title}`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        aria-label={`ลบ ${item.title}`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Polished English Message Box */}
                  <div className="rounded-xl bg-slate-50/90 border border-slate-200/70 p-4">
                    <p className="font-en text-[15px] text-slate-900 leading-relaxed whitespace-pre-line break-words">
                      {renderedEnglish}
                    </p>
                  </div>

                  {/* Attached Image Card (e.g., Restaurant Recommendations Sheet) */}
                  {item.imageUrl && (
                    <div className="rounded-xl border border-slate-200 bg-white p-3 flex items-center gap-3.5">
                      <button
                        type="button"
                        onClick={() => setLightboxImage(item.imageUrl!)}
                        className="relative w-16 h-20 rounded-lg overflow-hidden border border-slate-200 shrink-0 group focus-visible:outline-2 focus-visible:outline-[#0D7A5F]"
                        aria-label="ดูรูปภาพแนะนำร้านอาหารแบบเต็มจอ"
                      >
                        <img
                          src={item.imageUrl}
                          alt="ภาพแนะนำร้านอาหาร คาเฟ่ และบาร์รอบ PaChasi Bungalows"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                          <ZoomIn className="w-4 h-4" />
                        </span>
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-slate-900">
                          ภาพรายชื่อร้านอาหารและคาเฟ่แนะนำ
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          แตะเพื่อดูเต็มจอ หรือดาวน์โหลดส่งให้แขกในแชท
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setLightboxImage(item.imageUrl!)}
                            className="text-xs font-medium text-[#09614B] hover:underline whitespace-nowrap"
                          >
                            ดูรูปเต็ม
                          </button>
                          <span className="text-slate-300" aria-hidden="true">
                            ·
                          </span>
                          <a
                            href={item.imageUrl}
                            download="pachasi-recommendations.png"
                            className="text-xs font-medium text-slate-700 hover:text-slate-900 inline-flex items-center gap-1 whitespace-nowrap"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>บันทึกรูปภาพ</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Thai Meaning & Improvement Note */}
                  <div className="space-y-1 text-xs">
                    {item.thaiMeaning && (
                      <p className="text-slate-600 leading-relaxed">
                        <span className="font-semibold text-slate-800">
                          ความหมายไทย:{" "}
                        </span>
                        {item.thaiMeaning}
                      </p>
                    )}
                    {item.improvementNote && (
                      <p className="text-[#09614B] leading-relaxed">
                        <span className="font-semibold">ปรับแก้แล้ว: </span>
                        {item.improvementNote}
                      </p>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyText(mainCopyKey, renderedEnglish)}
                    className={`min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                      isCopied
                        ? "bg-[#09614B] text-white"
                        : "bg-[#0D7A5F] hover:bg-[#09614B] text-white"
                    }`}
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>คัดลอกแล้ว!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>คัดลอกพร้อมส่ง</span>
                      </>
                    )}
                  </button>

                  {item.extraCopyLabel && item.extraCopyText && (
                    <button
                      type="button"
                      onClick={() =>
                        copyText(extraCopyKey, item.extraCopyText!)
                      }
                      className="min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                    >
                      {isExtraCopied ? (
                        <>
                          <Check className="w-4 h-4 text-[#0D7A5F]" />
                          <span className="text-[#09614B]">คัดลอกแล้ว</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-slate-500" />
                          <span>{item.extraCopyLabel}</span>
                        </>
                      )}
                    </button>
                  )}

                  {!item.englishText.trim().startsWith("http") && (
                    <button
                      type="button"
                      onClick={() => tts.speak(ttsKey, renderedEnglish, "polite")}
                      disabled={tts.loadingId === ttsKey}
                      aria-label="ฟังเสียงอ่านภาษาอังกฤษ"
                      className="min-h-[44px] min-w-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ml-auto"
                    >
                      {tts.loadingId === ttsKey ? (
                        <Loader2 className="w-4 h-4 animate-spin text-[#0D7A5F]" />
                      ) : tts.activeId === ttsKey ? (
                        <Square className="w-3.5 h-3.5 fill-current text-[#0D7A5F]" />
                      ) : (
                        <Volume2 className="w-4 h-4 text-[#0D7A5F]" />
                      )}
                      <span className="hidden sm:inline">
                        {tts.activeId === ttsKey ? "หยุดฟัง" : "ฟังเสียง"}
                      </span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Fullscreen Image Lightbox */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="ดูรูปภาพแนะนำร้านอาหาร"
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm p-4 flex items-center justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-slate-900 truncate">
                Restaurants, Cafés & Bars — PaChasi Bungalows
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={lightboxImage}
                  download="pachasi-recommendations.png"
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0D7A5F] text-white text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>บันทึกรูป</span>
                </a>
                <button
                  type="button"
                  onClick={() => setLightboxImage(null)}
                  aria-label="ปิดหน้าต่างรูปภาพ"
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="overflow-auto p-3 bg-slate-50">
              <img
                src={lightboxImage}
                alt="ภาพแนะนำร้านอาหาร คาเฟ่ และบาร์รอบ PaChasi Bungalows"
                referrerPolicy="no-referrer"
                className="w-full h-auto rounded-lg"
              />
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Quick Reply Modal */}
      {isCreating && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingItem ? "แก้ไขคำที่ใช้ประจำ" : "เพิ่มคำที่ใช้ประจำ"}
          onClick={closeModal}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm p-4 flex items-end sm:items-center justify-center"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveForm}
            className="bg-white rounded-t-3xl sm:rounded-2xl max-w-lg w-full p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                {editingItem ? "แก้ไขข้อความที่ใช้ประจำ" : "เพิ่มข้อความที่ใช้ประจำ"}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                aria-label="ปิด"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label
                htmlFor="qr-form-title"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                ชื่อหัวข้อภาษาไทย (ให้จำง่าย)
              </label>
              <input
                id="qr-form-title"
                type="text"
                required
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="เช่น แจ้งรหัส Wi-Fi ห้องพัก"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0D7A5F] focus:outline-none"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                หมวดหมู่
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {(
                  Object.keys(QUICK_REPLY_CATEGORY_LABELS) as QuickReplyCategory[]
                ).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFormCategory(cat)}
                    className={`min-h-[40px] px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                      formCategory === cat
                        ? "bg-[#ECF7F4] border-[#0D7A5F] text-[#09614B] font-semibold"
                        : "bg-white border-slate-200 text-slate-600"
                    }`}
                  >
                    {QUICK_REPLY_CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="qr-form-en"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                ข้อความภาษาอังกฤษที่จะกดคัดลอกส่งแขก
              </label>
              <textarea
                id="qr-form-en"
                rows={5}
                required
                value={formEnglish}
                onChange={(e) => setFormEnglish(e.target.value)}
                placeholder="Hello, ..."
                className="font-en w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0D7A5F] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="qr-form-th"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                ความหมายภาษาไทยสั้นๆ (ไม่บังคับ)
              </label>
              <textarea
                id="qr-form-th"
                rows={2}
                value={formThai}
                onChange={(e) => setFormThai(e.target.value)}
                placeholder="เช่น ส่งรหัส Wi-Fi ให้แขก"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0D7A5F] focus:outline-none"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={closeModal}
                className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0D7A5F] hover:bg-[#09614B] text-white text-sm font-medium"
              >
                บันทึกข้อความ
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
