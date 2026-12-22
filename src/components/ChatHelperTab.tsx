import { useRef, useState } from "react";
import {
  Check,
  Copy,
  ImagePlus,
  Loader2,
  MessageSquareText,
  Send,
  Square,
  UserRound,
  Volume2,
  X,
} from "lucide-react";
import type { ChatAnalysisResult, PropertyProfile } from "../types";
import { useSpeechPlayback } from "../hooks/useSpeechPlayback";

interface ChatHelperTabProps {
  propertyProfile: PropertyProfile;
  hasPropertyProfile: boolean;
}

const SAMPLE_GUEST_CHATS = [
  {
    title: "แขกขอเช็กอินก่อนเวลา / ฝากกระเป๋า",
    text: "Hi! Our flight lands at 10 AM. Is it possible to do an early check-in, or can we leave our luggage at the property until the room is ready?",
  },
  {
    title: "แขกแจ้งแอร์ไม่เย็น + ขอผ้าเช็ดตัวเพิ่ม",
    text: "Excuse me, we just got back to room 304 and noticed the air conditioner isn't cooling well. Also, could we get two extra bath towels please?",
  },
  {
    title: "แขกถามรหัส Wi-Fi เวลาอาหารเช้า และรถไปสนามบิน",
    text: "Hello! Could you please remind me of the Wi-Fi password and breakfast hours tomorrow? Also, can you help arrange a taxi to the airport at 11 AM?",
  },
];

function compressImageToDataUrl(file: File): Promise<{
  previewUrl: string;
  base64: string;
  mimeType: string;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("ไม่สามารถอ่านไฟล์รูปภาพได้"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("ไฟล์นี้ไม่ใช่รูปภาพที่รองรับ"));
      img.onload = () => {
        const maxSide = 1440;
        let width = img.width;
        let height = img.height;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("ไม่สามารถประมวลผลรูปภาพได้"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.84);
        const commaIndex = dataUrl.indexOf(",");
        resolve({
          previewUrl: dataUrl,
          base64: commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : dataUrl,
          mimeType: "image/jpeg",
        });
      };
      img.src = typeof reader.result === "string" ? reader.result : "";
    };
    reader.readAsDataURL(file);
  });
}

export function ChatHelperTab({
  propertyProfile,
  hasPropertyProfile,
}: ChatHelperTabProps) {
  const [customerText, setCustomerText] = useState("");
  const [guestName, setGuestName] = useState("");
  const [adminNote, setAdminNote] = useState("");
  const [uploadedImage, setUploadedImage] = useState<{
    previewUrl: string;
    base64: string;
    mimeType: string;
    name: string;
  } | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<ChatAnalysisResult | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const tts = useSpeechPlayback();

  const handleImageFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErrorMsg("กรุณาเลือกไฟล์รูปภาพ (PNG, JPG หรือ WebP)");
      return;
    }
    setErrorMsg(null);
    try {
      const processed = await compressImageToDataUrl(file);
      setUploadedImage({
        ...processed,
        name: file.name,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "อัปโหลดรูปภาพไม่สำเร็จ"
      );
    }
  };

  const handleAnalyze = async (e?: React.FormEvent, overrideText?: string) => {
    e?.preventDefault();
    const textToSend = (overrideText ?? customerText).trim();
    if (!textToSend && !uploadedImage) {
      setErrorMsg("กรุณาวางข้อความแชทของแขก หรืออัปโหลดรูปแคปหน้าจอก่อน");
      return;
    }

    setErrorMsg(null);
    setIsAnalyzing(true);
    tts.stop();

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 30000);

    try {
      const response = await fetch("/api/analyze-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          customerText: textToSend || undefined,
          imageBase64: uploadedImage?.base64,
          imageMimeType: uploadedImage?.mimeType,
          guestName: guestName.trim() || undefined,
          adminNote: adminNote.trim() || undefined,
          propertyProfile: hasPropertyProfile ? propertyProfile : undefined,
        }),
      });

      const data = (await response.json()) as ChatAnalysisResult & {
        error?: string;
      };

      if (!response.ok) {
        setErrorMsg(data.error || "ไม่สามารถวิเคราะห์แชทได้ กรุณาลองใหม่");
        return;
      }

      setAnalysis(data);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setErrorMsg("ใช้เวลาวิเคราะห์นานเกินไป กรุณากดลองใหม่อีกครั้ง");
      } else {
        setErrorMsg("เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsAnalyzing(false);
    }
  };

  const handleCopy = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(idx);
      window.setTimeout(() => setCopiedIndex(null), 2000);
    } catch {
      setErrorMsg("คัดลอกไม่สำเร็จ กรุณาลากคลุมข้อความเพื่อคัดลอก");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Guest Chat Input + Screenshot Upload */}
      <div className="lg:col-span-5 space-y-5">
        <form
          onSubmit={handleAnalyze}
          className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 space-y-4"
        >
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              วางแชทหรือแนบรูปแชทจากแขกผู้เข้าพัก
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              รองรับข้อความจาก Booking, Agoda, Airbnb, WhatsApp หรือ LINE ทุกภาษา แอปจะสรุปเป็นไทยและช่วยร่างคำตอบ 3 แบบตามข้อมูลที่พักของคุณ
            </p>
          </div>

          <div>
            <label
              htmlFor="customer-chat-input"
              className="block text-xs font-medium text-slate-600 mb-1.5"
            >
              ข้อความแชทของแขก
            </label>
            <textarea
              id="customer-chat-input"
              rows={4}
              value={customerText}
              onChange={(e) => setCustomerText(e.target.value)}
              disabled={isAnalyzing}
              placeholder="ก๊อปปี้ข้อความจากแขกมาวางที่นี่ได้เลย..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0D7A5F] focus:outline-none transition-colors resize-none"
            />
          </div>

          {/* Screenshot Upload Area */}
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                handleImageFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />

            {uploadedImage ? (
              <div className="relative rounded-xl border border-slate-200 bg-slate-50 p-2.5 flex items-center gap-3">
                <img
                  src={uploadedImage.previewUrl}
                  alt="ตัวอย่างรูปแคปหน้าจอแชทแขก"
                  className="w-16 h-16 rounded-lg object-cover border border-slate-200 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-900 truncate">
                    {uploadedImage.name}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    พร้อมให้ AI อ่านข้อความจากรูปนี้
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setUploadedImage(null)}
                  disabled={isAnalyzing}
                  aria-label="ลบรูปภาพที่แนบ"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-slate-800 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isAnalyzing}
                className="w-full min-h-[52px] rounded-xl border border-dashed border-slate-300 bg-slate-50/60 hover:bg-[#ECF7F4]/60 hover:border-[#0D7A5F]/50 px-4 py-3 text-sm text-slate-700 font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <ImagePlus className="w-4 h-4 text-[#0D7A5F]" />
                <span>อัปโหลดรูปแคปหน้าจอแชทแขก</span>
              </button>
            )}
          </div>

          {/* Optional Guest Name & Admin Guidance */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="chat-guest-name"
                className="block text-xs font-medium text-slate-600 mb-1.5"
              >
                ชื่อแขก (ไม่บังคับ)
              </label>
              <div className="relative">
                <UserRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="chat-guest-name"
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  disabled={isAnalyzing}
                  placeholder="เช่น Mr. David"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0D7A5F] focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-direction-input"
                className="block text-xs font-medium text-slate-600 mb-1.5"
              >
                เงื่อนไขเพิ่มเติม (ไม่บังคับ)
              </label>
              <input
                id="admin-direction-input"
                type="text"
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                disabled={isAnalyzing}
                placeholder="เช่น เข้าห้องได้ตอนเที่ยงพอดี"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0D7A5F] focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div className="pt-1 flex items-center justify-between gap-2">
            {customerText || uploadedImage || adminNote || guestName ? (
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => {
                  setCustomerText("");
                  setGuestName("");
                  setAdminNote("");
                  setUploadedImage(null);
                  setErrorMsg(null);
                }}
                className="min-h-[44px] px-3 py-2 text-xs font-medium text-slate-500 hover:text-slate-800 whitespace-nowrap shrink-0"
              >
                ล้างข้อมูล
              </button>
            ) : (
              <span className="text-xs text-slate-400 truncate max-w-[180px]">
                {hasPropertyProfile
                  ? `อ้างอิง: ${propertyProfile.propertyName || "ข้อมูลที่พัก"}`
                  : "พร้อมวิเคราะห์แชทแขก"}
              </span>
            )}

            <button
              type="submit"
              disabled={(!customerText.trim() && !uploadedImage) || isAnalyzing}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0D7A5F] hover:bg-[#09614B] disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              {isAnalyzing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>วิเคราะห์และคิดคำตอบ</span>
            </button>
          </div>

          {/* Sample Guest Chats */}
          <div className="pt-4 border-t border-slate-100">
            <p className="text-xs font-medium text-slate-500 mb-2">
              ลองทดสอบด้วยตัวอย่างแชทจากแขก
            </p>
            <div className="space-y-1.5">
              {SAMPLE_GUEST_CHATS.map((sample) => (
                <button
                  key={sample.title}
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => {
                    setCustomerText(sample.text);
                    setUploadedImage(null);
                    handleAnalyze(undefined, sample.text);
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl bg-slate-50 hover:bg-[#ECF7F4] transition-colors"
                >
                  <p className="text-xs font-semibold text-slate-800">
                    {sample.title}
                  </p>
                  <p className="font-en text-xs text-slate-500 line-clamp-1 mt-0.5">
                    {sample.text}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </form>
      </div>

      {/* Right Column: Guest Summary + 3 Reply Options */}
      <div className="lg:col-span-7 space-y-4">
        {errorMsg && (
          <div
            role="alert"
            className="rounded-2xl bg-red-50 border border-red-200 p-4 text-sm text-red-900 flex items-start justify-between gap-3"
          >
            <div>
              <p className="font-semibold">ไม่สามารถวิเคราะห์แชทได้</p>
              <p className="text-red-800 mt-0.5">{errorMsg}</p>
            </div>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              aria-label="ปิดข้อผิดพลาด"
              className="text-red-600 hover:text-red-900 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {isAnalyzing ? (
          <div className="space-y-4" aria-live="polite" aria-busy="true">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6"
              >
                <div className="h-3.5 w-40 bg-slate-200 rounded animate-pulse mb-4" />
                <div className="h-4 w-full bg-slate-100 rounded animate-pulse mb-2" />
                <div className="h-4 w-9/12 bg-slate-100 rounded animate-pulse" />
              </div>
            ))}
          </div>
        ) : analysis ? (
          <div className="space-y-4">
            {/* Guest Summary Card */}
            <section className="bg-[#F2F7F5] rounded-2xl border border-[#0D7A5F]/20 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <h3 className="text-xs font-semibold text-[#09614B]">
                  สรุปสิ่งที่แขกต้องการ
                </h3>
                <span className="text-xs text-slate-600">
                  {analysis.detectedLanguage} · {analysis.customerSentiment}
                </span>
              </div>
              <p className="text-base font-semibold text-slate-900 leading-relaxed">
                {analysis.thaiSummary}
              </p>
              <div className="mt-3 pt-3 border-t border-[#0D7A5F]/12">
                <p className="text-xs font-medium text-slate-500 mb-1">
                  คำแปลข้อความแขกเป็นไทย
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">
                  “{analysis.thaiTranslation}”
                </p>
              </div>
            </section>

            {/* 3 Reply Option Cards */}
            <div className="space-y-3.5">
              <h3 className="text-sm font-semibold text-slate-900 px-1">
                ตัวเลือกคำตอบภาษาอังกฤษ ({analysis.replies.length} แบบ)
              </h3>
              {analysis.replies.map((reply, idx) => {
                const ttsId = `chat-reply-${idx}`;
                const isCopied = copiedIndex === idx;
                return (
                  <article
                    key={`${reply.label}-${idx}`}
                    className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2.5">
                      <h4 className="text-sm font-semibold text-slate-900">
                        {idx + 1}. {reply.label}
                      </h4>
                      <span className="text-xs text-slate-500">
                        {reply.toneNote}
                      </span>
                    </div>

                    <p className="font-en text-lg font-medium text-slate-900 leading-relaxed">
                      {reply.englishReply}
                    </p>

                    <div className="mt-3.5 pt-3.5 border-t border-slate-100">
                      <p className="text-xs font-medium text-slate-500 mb-1">
                        แปลกลับมาเป็นไทยเพื่อเช็กความหมาย
                      </p>
                      <p className="text-sm text-slate-700 leading-relaxed">
                        “{reply.backTranslationThai}”
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopy(reply.englishReply, idx)}
                        className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>คัดลอกแล้ว</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-4 h-4" />
                            <span>คัดลอกคำตอบนี้</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          tts.speak(ttsId, reply.englishReply, "polite")
                        }
                        disabled={tts.loadingId === ttsId}
                        className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                      >
                        {tts.loadingId === ttsId ? (
                          <Loader2 className="w-4 h-4 animate-spin text-[#0D7A5F]" />
                        ) : tts.activeId === ttsId ? (
                          <Square className="w-4 h-4 fill-current text-[#0D7A5F]" />
                        ) : (
                          <Volume2 className="w-4 h-4 text-[#0D7A5F]" />
                        )}
                        <span>
                          {tts.activeId === ttsId ? "หยุดฟัง" : "ฟังเสียงอ่าน"}
                        </span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8">
            <div className="w-11 h-11 rounded-2xl bg-[#ECF7F4] text-[#0D7A5F] flex items-center justify-center mb-4">
              <MessageSquareText className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-semibold text-slate-900 text-balance">
              เข้าใจแชทแขกต่างชาติได้ไว และตอบกลับด้วยข้อมูลที่พักจริง
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              วางข้อความหรือรูปแคปหน้าจอจากแขกเรื่องการจอง เช็กอินก่อนเวลา ปัญหาในห้องพัก หรือขอคำแนะนำ ระบบจะสรุปเป็นไทยและสร้างคำตอบภาษาอังกฤษให้เลือก 3 แนวทางพร้อมคำแปลเช็กความหมาย
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
