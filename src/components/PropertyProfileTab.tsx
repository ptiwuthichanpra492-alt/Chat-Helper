import { useState } from "react";
import {
  Building2,
  Check,
  Info,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from "lucide-react";
import {
  EMPTY_PROPERTY_PROFILE,
  PROPERTY_TYPE_LABELS,
  type CustomInfoItem,
  type PropertyProfile,
  type PropertyType,
} from "../types";

interface PropertyProfileTabProps {
  profile: PropertyProfile;
  onSave: (next: PropertyProfile) => void;
}

const SAMPLE_PROPERTY: PropertyProfile = {
  propertyName: "PaChasi Bungalows",
  propertyType: "villa",
  hostName: "Apple (Team Assistant)",
  locationAndDirections:
    "PaChasi Bungalows, Koh Samui — Google Maps: https://maps.app.goo.gl/MiQx75FSFLLZmy9c8",
  checkInTime: "14:00 น.",
  checkOutTime: "12:00 น.",
  checkInDetails:
    "Apple ช่วยดูแลการเช็กอินให้แขกโดยตรง สามารถช่วยจองแท็กซี่รับ-ส่งได้ ตอนเช็กเอาต์แขกสามารถวางกุญแจไว้บนโต๊ะในห้องได้เลย",
  wifiInfo: "ชื่อ Wi-Fi: PaChasi_Guest | รหัสผ่าน: (กรอกรหัสจริงของที่พักที่นี่)",
  facilitiesAndBreakfast:
    "บังกะโลใกล้ชายหาด มีร้านอาหารและคาเฟ่แนะนำในระยะเดินถึงหลายร้าน (ดูได้จากเมนูคำที่ใช้ประจำ)",
  guestServices:
    "บริการช่วยจองแท็กซี่รับ-ส่ง แนะนำร้านอาหาร คาเฟ่ และบาร์รอบเกาะสมุย",
  houseRules:
    "งดสูบบุหรี่ในห้องพัก และงดเสียงดังช่วงดึกเพื่อความสงบของแขกห้องอื่น",
  emergencyContact: "WhatsApp: +66 84 210 1881 (Apple)",
  customItems: [
    {
      id: "pachasi-website",
      label: "เว็บไซต์ที่พัก",
      value: "samui-bungalows.com",
    },
    {
      id: "pachasi-maps",
      label: "ลิงก์ Google Maps",
      value: "https://maps.app.goo.gl/MiQx75FSFLLZmy9c8",
    },
  ],
};

const QUICK_CUSTOM_TEMPLATES = [
  "รหัสประตู / ตู้กุญแจ",
  "ที่จอดรถ",
  "บริการซักรีด",
  "ร้านอาหารแนะนำใกล้ที่พัก",
  "วิธีใช้เครื่องทำน้ำอุ่น / แอร์",
];

export function PropertyProfileTab({
  profile,
  onSave,
}: PropertyProfileTabProps) {
  const [draft, setDraft] = useState<PropertyProfile>(profile);
  const [savedNotice, setSavedNotice] = useState(false);

  const updateField = <K extends keyof PropertyProfile>(
    field: K,
    value: PropertyProfile[K]
  ) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
    if (savedNotice) setSavedNotice(false);
  };

  const addCustomItem = (presetLabel = "") => {
    const nextItem: CustomInfoItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: presetLabel,
      value: "",
    };
    updateField("customItems", [...draft.customItems, nextItem]);
  };

  const updateCustomItem = (
    id: string,
    key: "label" | "value",
    val: string
  ) => {
    updateField(
      "customItems",
      draft.customItems.map((item) =>
        item.id === id ? { ...item, [key]: val } : item
      )
    );
  };

  const removeCustomItem = (id: string) => {
    updateField(
      "customItems",
      draft.customItems.filter((item) => item.id !== id)
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: PropertyProfile = {
      ...draft,
      customItems: draft.customItems.filter(
        (item) => item.label.trim() || item.value.trim()
      ),
    };
    setDraft(cleaned);
    onSave(cleaned);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleLoadSample = () => {
    setDraft(SAMPLE_PROPERTY);
    onSave(SAMPLE_PROPERTY);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleReset = () => {
    setDraft(EMPTY_PROPERTY_PROFILE);
    onSave(EMPTY_PROPERTY_PROFILE);
    setSavedNotice(false);
  };

  const filledCount = [
    draft.propertyName,
    draft.hostName,
    draft.locationAndDirections,
    draft.checkInTime || draft.checkOutTime,
    draft.checkInDetails,
    draft.wifiInfo,
    draft.facilitiesAndBreakfast,
    draft.guestServices,
    draft.houseRules,
    draft.emergencyContact,
  ].filter((v) => v.trim().length > 0).length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Main Form */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 space-y-7"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              ตั้งค่าข้อมูลที่พักและการดูแลแขก
            </h2>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              กรอกเฉพาะข้อมูลที่ใช้งานจริง AI จะดึงชื่อที่พัก ชื่อผู้ดูแล รหัส Wi-Fi เวลาเช็กอิน และกฎต่างๆ ไปช่วยตอบแขกให้อัตโนมัติ
            </p>
          </div>
          <button
            type="button"
            onClick={handleLoadSample}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            โหลดตัวอย่างข้อมูลที่พัก
          </button>
        </div>

        {/* Section 1: Basic Property & Staff Identity */}
        <section className="space-y-4">
          <h3 className="text-sm font-semibold text-[#09614B]">
            1. ข้อมูลพื้นฐานที่พักและผู้ตอบแชท
          </h3>

          <div>
            <label
              htmlFor="property-name"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              ชื่อที่พัก (ภาษาไทย / ภาษาอังกฤษ)
            </label>
            <input
              id="property-name"
              type="text"
              value={draft.propertyName}
              onChange={(e) => updateField("propertyName", e.target.value)}
              placeholder="เช่น Baan Suan Riverside (บ้านสวนริมน้ำ)"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0D7A5F] focus:outline-none transition-colors"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-800 mb-1.5">
              ประเภทที่พัก
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-slate-100 rounded-xl">
              {(Object.keys(PROPERTY_TYPE_LABELS) as PropertyType[]).map(
                (typeKey) => {
                  const active = draft.propertyType === typeKey;
                  return (
                    <button
                      key={typeKey}
                      type="button"
                      onClick={() => updateField("propertyType", typeKey)}
                      className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? "bg-white text-[#09614B] shadow-sm font-semibold"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {PROPERTY_TYPE_LABELS[typeKey]}
                    </button>
                  );
                }
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="host-name"
                className="block text-sm font-medium text-slate-800 mb-1.5"
              >
                ชื่อผู้ดูแล / ชื่อลงท้ายเวลาตอบแขก
              </label>
              <input
                id="host-name"
                type="text"
                value={draft.hostName}
                onChange={(e) => updateField("hostName", e.target.value)}
                placeholder="เช่น May (Front Desk) หรือ K.Mint, Host"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0D7A5F] focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="emergency-contact"
                className="block text-sm font-medium text-slate-800 mb-1.5"
              >
                เบอร์ติดต่อ / ช่องทางติดต่อด่วน
              </label>
              <input
                id="emergency-contact"
                type="text"
                value={draft.emergencyContact}
                onChange={(e) =>
                  updateField("emergencyContact", e.target.value)
                }
                placeholder="เช่น โทร +66 81-234-5678 / LINE @yourstay"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0D7A5F] focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="location-directions"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              ที่ตั้ง จุดสังเกต และการเดินทางมาที่พัก
            </label>
            <textarea
              id="location-directions"
              rows={2}
              value={draft.locationAndDirections}
              onChange={(e) =>
                updateField("locationAndDirections", e.target.value)
              }
              placeholder="เช่น ห่างจาก BTS อโศก 300 เมตร ใกล้เซเว่นปากซอย หรือจุดสังเกตสำหรับบอกแท็กซี่"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0D7A5F] focus:outline-none transition-colors resize-none"
            />
          </div>
        </section>

        {/* Section 2: Check-in / Check-out */}
        <section className="space-y-4 pt-6 border-t border-slate-100">
          <h3 className="text-sm font-semibold text-[#09614B]">
            2. เวลาเช็กอิน-เช็กเอาต์ และการรับกุญแจ
          </h3>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="checkin-time"
                className="block text-sm font-medium text-slate-800 mb-1.5"
              >
                เวลาเช็กอิน
              </label>
              <input
                id="checkin-time"
                type="text"
                value={draft.checkInTime}
                onChange={(e) => updateField("checkInTime", e.target.value)}
                placeholder="เช่น 14:00 น."
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0D7A5F] focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="checkout-time"
                className="block text-sm font-medium text-slate-800 mb-1.5"
              >
                เวลาเช็กเอาต์
              </label>
              <input
                id="checkout-time"
                type="text"
                value={draft.checkOutTime}
                onChange={(e) => updateField("checkOutTime", e.target.value)}
                placeholder="เช่น 12:00 น."
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0D7A5F] focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="checkin-details"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              ขั้นตอนเช็กอิน การฝากกระเป๋า และเงื่อนไขเลทเช็กเอาต์
            </label>
            <textarea
              id="checkin-details"
              rows={3}
              value={draft.checkInDetails}
              onChange={(e) => updateField("checkInDetails", e.target.value)}
              placeholder="เช่น รับกุญแจที่ล็อบบี้ / Self check-in กล่องกุญแจ, ฝากกระเป๋าฟรี, เลทเช็กเอาต์ 300 บาท/ชม."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0D7A5F] focus:outline-none transition-colors resize-none"
            />
          </div>
        </section>

        {/* Section 3: In-Room Info, Facilities & Guest Care */}
        <section className="space-y-4 pt-6 border-t border-slate-100">
          <h3 className="text-sm font-semibold text-[#09614B]">
            3. ข้อมูลในห้องพักและบริการดูแลระหว่างเข้าพัก
          </h3>

          <div>
            <label
              htmlFor="wifi-info"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              ชื่อ Wi-Fi และรหัสผ่าน
            </label>
            <input
              id="wifi-info"
              type="text"
              value={draft.wifiInfo}
              onChange={(e) => updateField("wifiInfo", e.target.value)}
              placeholder="เช่น ชื่อ Wi-Fi: Hotel_Guest | รหัส: welcome2026"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0D7A5F] focus:outline-none transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="facilities-breakfast"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              อาหารเช้า สิ่งอำนวยความสะดวก และของใช้ในห้อง
            </label>
            <textarea
              id="facilities-breakfast"
              rows={3}
              value={draft.facilitiesAndBreakfast}
              onChange={(e) =>
                updateField("facilitiesAndBreakfast", e.target.value)
              }
              placeholder="เช่น อาหารเช้า 07:00–10:00 น., สระว่ายน้ำเปิด 08:00–20:00 น., มีผ้าเช็ดตัว ไดร์เป่าผม น้ำดื่มฟรี"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0D7A5F] focus:outline-none transition-colors resize-none"
            />
          </div>

          <div>
            <label
              htmlFor="guest-services"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              บริการเสริมระหว่างเข้าพัก (ทำความสะอาด / รถรับส่ง / เช่ารถ)
            </label>
            <textarea
              id="guest-services"
              rows={3}
              value={draft.guestServices}
              onChange={(e) => updateField("guestServices", e.target.value)}
              placeholder="เช่น แม่บ้านทำความสะอาด 10:00–15:00 น., ขอผ้าเช็ดตัวเพิ่มฟรี, รถรับส่งสนามบิน 900 บาท"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0D7A5F] focus:outline-none transition-colors resize-none"
            />
          </div>

          <div>
            <label
              htmlFor="house-rules"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              กฎของที่พักและค่ามัดจำ
            </label>
            <textarea
              id="house-rules"
              rows={3}
              value={draft.houseRules}
              onChange={(e) => updateField("houseRules", e.target.value)}
              placeholder="เช่น ห้ามสูบบุหรี่ในห้อง (ปรับ 2,000 บาท), งดเสียงดังหลัง 22:00 น., ค่ามัดจำกุญแจ 500 บาท"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0D7A5F] focus:outline-none transition-colors resize-none"
            />
          </div>
        </section>

        {/* Section 4: Custom Extra Info Items */}
        <section className="space-y-4 pt-6 border-t border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#09614B]">
                4. เพิ่มหัวข้อข้อมูลอื่นๆ ของที่พักเอง
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                ใส่ข้อมูลเฉพาะของที่พักคุณเพิ่มเติมได้ไม่จำกัด เช่น รหัสประตู ที่จอดรถ หรือร้านอร่อยใกล้เคียง
              </p>
            </div>
            <button
              type="button"
              onClick={() => addCustomItem("")}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#ECF7F4] hover:bg-[#d8efe8] text-[#09614B] text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มหัวข้อข้อมูล</span>
            </button>
          </div>

          {/* Quick-add topic buttons */}
          <div className="flex flex-wrap gap-1.5">
            {QUICK_CUSTOM_TEMPLATES.map((tpl) => (
              <button
                key={tpl}
                type="button"
                onClick={() => addCustomItem(tpl)}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-[#ECF7F4] hover:border-[#0D7A5F]/40 text-xs text-slate-700 transition-colors whitespace-nowrap shrink-0"
              >
                + {tpl}
              </button>
            ))}
          </div>

          {draft.customItems.length > 0 && (
            <div className="space-y-3 pt-1">
              {draft.customItems.map((item, idx) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-2.5"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) =>
                        updateCustomItem(item.id, "label", e.target.value)
                      }
                      placeholder={`ชื่อหัวข้อที่ ${idx + 1} (เช่น รหัสประตูตึก)`}
                      className="flex-1 min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#0D7A5F] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeCustomItem(item.id)}
                      aria-label="ลบหัวข้อนี้"
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={item.value}
                    onChange={(e) =>
                      updateCustomItem(item.id, "value", e.target.value)
                    }
                    placeholder="รายละเอียดที่จะให้ AI นำไปใช้ตอบแขก..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#0D7A5F] focus:outline-none resize-none"
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Save Footer */}
        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-medium text-slate-500 hover:text-red-600 hover:bg-red-50 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            <span>ล้างข้อมูลทั้งหมด</span>
          </button>

          <div className="flex items-center gap-3">
            {savedNotice && (
              <span className="text-sm font-medium text-[#09614B] flex items-center gap-1.5">
                <Check className="w-4 h-4" />
                <span>บันทึกไว้ในเครื่องแล้ว</span>
              </span>
            )}
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0D7A5F] hover:bg-[#09614B] text-white text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Save className="w-4 h-4" />
              <span>บันทึกข้อมูลที่พัก</span>
            </button>
          </div>
        </div>
      </form>

      {/* Right Sidebar: Live Profile Summary & Tips */}
      <aside className="lg:col-span-4 space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5">
          <div className="w-10 h-10 rounded-xl bg-[#ECF7F4] text-[#0D7A5F] flex items-center justify-center mb-3">
            <Building2 className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-semibold text-slate-900">
            ข้อมูลที่พร้อมส่งให้ AI
          </h3>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            กรอกแล้ว {filledCount}/10 หัวข้อหลัก · {draft.customItems.length} หัวข้อเพิ่มเติม
          </p>
          <p className="text-xs text-slate-600 mt-3 leading-relaxed">
            เวลาคุณพูดสั้นๆ ว่า “ส่งรหัส Wi-Fi กับเวลาอาหารเช้าให้แขกหน่อย” หรือแขกทักมาถามเรื่องเช็กอินก่อนเวลา AI จะดึงข้อมูลจริงจากหน้านี้ไปเรียบเรียงเป็นภาษาอังกฤษให้ครบถ้วนโดยไม่ต้องพิมพ์ซ้ำ
          </p>
        </div>

        <div className="bg-[#F2F7F5] rounded-2xl border border-[#0D7A5F]/15 p-5">
          <div className="flex items-center gap-2 text-[#09614B] mb-2">
            <Info className="w-4 h-4 shrink-0" />
            <h3 className="text-sm font-semibold">ข้อแนะนำด้านความเป็นส่วนตัว</h3>
          </div>
          <p className="text-xs text-slate-700 leading-relaxed">
            ข้อมูลที่พักทั้งหมดเก็บไว้ในอุปกรณ์ของคุณ (localStorage) ไม่ต้องสมัครสมาชิก หลีกเลี่ยงการกรอกหรือส่งข้อมูลลับส่วนตัวของแขก เช่น เลขพาสปอร์ต บัตรเครดิต หรือรหัสผ่านบัญชีธนาคารลงในแชทครับ
          </p>
        </div>
      </aside>
    </div>
  );
}
