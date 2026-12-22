import { useState } from "react";
import {
  Check,
  Clock,
  Copy,
  Loader2,
  Mic,
  Pencil,
  RotateCcw,
  Send,
  Square,
  Trash2,
  UserRound,
  Volume2,
  X,
} from "lucide-react";
import {
  TONE_LABELS,
  type HistoryItem,
  type PropertyProfile,
  type ToneOption,
  type TranslationResult,
} from "../types";
import { useSpeechPlayback } from "../hooks/useSpeechPlayback";
import { useVoiceRecorder } from "../hooks/useVoiceRecorder";

interface VoiceTranslateTabProps {
  propertyProfile: PropertyProfile;
  hasPropertyProfile: boolean;
  history: HistoryItem[];
  onAddHistory: (item: HistoryItem) => void;
  onClearHistory: () => void;
  onOpenPropertyTab: () => void;
}

const QUICK_PHRASES = [
  "แจ้งแขกว่าห้องพร้อมเช็กอินแล้วครับ ถ้ามาถึงก่อนเวลาฝากกระเป๋าไว้ที่เคาน์เตอร์ได้เลย",
  "ส่งรหัส Wi-Fi กับเวลาอาหารเช้าให้แขกหน่อย แล้วบอกว่าถ้าต้องการผ้าเช็ดตัวเพิ่มทักมาได้ตลอด",
  "ขออภัยเรื่องแอร์ไม่เย็นด้วยครับ เดี๋ยวให้ช่างรีบขึ้นไปตรวจดูให้ภายใน 15 นาทีนะครับ",
  "เช็กเอาต์ได้ถึงเวลาที่กำหนดครับ ถ้าต้องการออกช้ากว่านั้นเดี๋ยวเช็กห้องว่างกับค่าบริการเพิ่มให้",
];

function formatTimer(seconds: number): string {
  const m = String(Math.floor(seconds / 60)).padStart(2, "0");
  const s = String(seconds % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function formatTimeShort(ts: number): string {
  try {
    return new Intl.DateTimeFormat("th-TH", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(ts));
  } catch {
    return "";
  }
}

export function VoiceTranslateTab({
  propertyProfile,
  hasPropertyProfile,
  history,
  onAddHistory,
  onClearHistory,
  onOpenPropertyTab,
}: VoiceTranslateTabProps) {
  const [tone, setTone] = useState<ToneOption>("polite");
  const [guestName, setGuestName] = useState("");
  const [thaiInput, setThaiInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<TranslationResult | null>(null);
  const [resultTone, setResultTone] = useState<ToneOption>("polite");
  const [copied, setCopied] = useState(false);

  const tts = useSpeechPlayback();

  const submitTranslation = async (payload: {
    text?: string;
    audioBase64?: string;
    audioMimeType?: string;
    overrideTone?: ToneOption;
  }) => {
    const activeTone = payload.overrideTone ?? tone;
    setErrorMsg(null);
    setIsLoading(true);
    tts.stop();

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 30000);

    try {
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          text: payload.text,
          audioBase64: payload.audioBase64,
          audioMimeType: payload.audioMimeType,
          tone: activeTone,
          guestName: guestName.trim() || undefined,
          propertyProfile: hasPropertyProfile ? propertyProfile : undefined,
        }),
      });

      const data = (await response.json()) as TranslationResult & {
        error?: string;
      };

      if (!response.ok) {
        setErrorMsg(data.error || "เกิดข้อผิดพลาดในการแปล กรุณาลองใหม่อีกครั้ง");
        return;
      }

      setResult(data);
      setResultTone(activeTone);
      if (data.heardThai && !payload.text) {
        setThaiInput(data.heardThai);
      }

      onAddHistory({
        ...data,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        tone: activeTone,
        guestName: guestName.trim() || undefined,
        createdAt: Date.now(),
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setErrorMsg("ใช้เวลาประมวลผลนานเกินไป กรุณากดลองใหม่อีกครั้ง");
      } else {
        setErrorMsg("เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่");
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoading(false);
    }
  };

  const recorder = useVoiceRecorder({
    onRecordingComplete: ({ base64, mimeType }) => {
      submitTranslation({ audioBase64: base64, audioMimeType: mimeType });
    },
  });

  const handleTextSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = thaiInput.trim();
    if (!trimmed || isLoading) return;
    submitTranslation({ text: trimmed });
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrorMsg("ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาลากคลุมข้อความเพื่อคัดลอก");
    }
  };

  const handleToneChange = (nextTone: ToneOption) => {
    setTone(nextTone);
    if (result && result.heardThai && nextTone !== resultTone && !isLoading) {
      submitTranslation({ text: result.heardThai, overrideTone: nextTone });
    }
  };

  const handleSelectHistory = (item: HistoryItem) => {
    tts.stop();
    setResult({
      heardThai: item.heardThai,
      englishReply: item.englishReply,
      backTranslationThai: item.backTranslationThai,
      toneNote: item.toneNote,
      keyPhraseTip: item.keyPhraseTip,
    });
    setResultTone(item.tone);
    setTone(item.tone);
    setThaiInput(item.heardThai);
    if (item.guestName) {
      setGuestName(item.guestName);
    }
    setErrorMsg(null);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Tone, Voice Studio & Guest Text Composer */}
      <div className="lg:col-span-5 space-y-5">
        {/* Tone Selector */}
        <section aria-label="เลือกโทนภาษา">
          <div className="flex items-baseline justify-between mb-2">
            <h2 className="text-sm font-semibold text-slate-900">
              โทนภาษาที่ต้องการ
            </h2>
            <span className="text-xs text-slate-500">
              {TONE_LABELS[tone].shortDesc}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-1.5 p-1 bg-slate-200/70 rounded-xl">
            {(Object.keys(TONE_LABELS) as ToneOption[]).map((key) => {
              const active = tone === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleToneChange(key)}
                  disabled={isLoading || recorder.isRecording}
                  className={`min-h-[44px] px-3 py-2 text-sm font-medium rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D7A5F] ${
                    active
                      ? "bg-white text-[#09614B] shadow-sm font-semibold"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {TONE_LABELS[key].label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Primary Voice & Text Card */}
        <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6">
          {/* Voice Recorder Focal Anchor */}
          <div className="flex flex-col items-center text-center pb-5 border-b border-slate-100">
            <button
              type="button"
              onClick={
                recorder.isRecording
                  ? recorder.stopRecording
                  : recorder.startRecording
              }
              disabled={isLoading}
              aria-label={
                recorder.isRecording
                  ? "หยุดอัดเสียงและส่งแปล"
                  : "กดเพื่อเริ่มพูดภาษาไทย"
              }
              className={`relative w-24 h-24 rounded-full flex items-center justify-center transition-transform duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0D7A5F] ${
                recorder.isRecording
                  ? "bg-[#DC2626] text-white shadow-lg shadow-red-600/25"
                  : isLoading
                  ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                  : "bg-[#0D7A5F] hover:bg-[#09614B] text-white shadow-lg shadow-[#0D7A5F]/25"
              }`}
            >
              {isLoading ? (
                <Loader2 className="w-9 h-9 animate-spin" />
              ) : recorder.isRecording ? (
                <Square className="w-8 h-8 fill-current" />
              ) : (
                <Mic className="w-9 h-9" />
              )}
            </button>

            {recorder.isRecording ? (
              <div className="mt-4 w-full flex flex-col items-center">
                <div
                  className="flex items-end justify-center gap-1.5 h-8 mb-2"
                  aria-hidden="true"
                >
                  {recorder.levels.map((lvl, idx) => (
                    <span
                      key={idx}
                      className="w-1.5 rounded-full bg-[#DC2626] transition-transform duration-75"
                      style={{
                        height: "28px",
                        transform: `scaleY(${lvl})`,
                      }}
                    />
                  ))}
                </div>
                <p className="text-sm font-semibold text-slate-900">
                  กำลังฟังเสียงพูดภาษาไทย{" "}
                  <span className="font-mono tabular-nums text-[#DC2626] ml-1">
                    {formatTimer(recorder.elapsedSec)}
                  </span>
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={recorder.stopRecording}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0D7A5F] text-white text-sm font-medium hover:bg-[#09614B] transition-colors whitespace-nowrap shrink-0"
                  >
                    เสร็จแล้ว แปลเลย
                  </button>
                  <button
                    type="button"
                    onClick={recorder.cancelRecording}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm font-medium hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
                  >
                    ยกเลิก
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4">
                <p className="text-base font-semibold text-slate-900">
                  {isLoading
                    ? "กำลังเรียบเรียงข้อความสำหรับแขก..."
                    : "แตะปุ่มไมค์เพื่อพูดภาษาไทย"}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  พูดเรื่องเช็กอิน ห้องพัก Wi-Fi หรือการดูแลแขกได้เลย AI จะเรียบเรียงอย่างสุภาพพร้อมแปลกลับให้เช็ก
                </p>
              </div>
            )}

            {recorder.micError && (
              <div
                role="alert"
                className="mt-4 w-full rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-left text-xs text-amber-900 flex items-start justify-between gap-2"
              >
                <span>{recorder.micError}</span>
                <button
                  type="button"
                  onClick={recorder.clearMicError}
                  aria-label="ปิดข้อความแจ้งเตือน"
                  className="text-amber-700 hover:text-amber-950 p-0.5 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Optional Guest Name + Thai Text Composer */}
          <form onSubmit={handleTextSubmit} className="pt-4 space-y-3">
            <div>
              <label
                htmlFor="guest-name-input"
                className="block text-xs font-medium text-slate-600 mb-1.5"
              >
                ชื่อแขกที่กำลังคุยด้วย (ไม่บังคับ)
              </label>
              <div className="relative">
                <UserRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="guest-name-input"
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  disabled={isLoading || recorder.isRecording}
                  placeholder="เช่น Mr. John หรือ Sarah (เพื่อให้ AI เรียกชื่อแขก)"
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0D7A5F] focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="thai-composer"
                className="block text-xs font-medium text-slate-600 mb-1.5"
              >
                หรือพิมพ์ข้อความภาษาไทยที่อยากบอกแขก
              </label>
              <textarea
                id="thai-composer"
                rows={3}
                value={thaiInput}
                onChange={(e) => setThaiInput(e.target.value)}
                disabled={isLoading || recorder.isRecording}
                placeholder="เช่น บอกแขกห้อง 204 ว่าเอาผ้าเช็ดตัวกับน้ำดื่มไปแขวนไว้หน้าห้องให้แล้วนะครับ"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0D7A5F] focus:outline-none transition-colors resize-none"
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              {thaiInput.trim() ? (
                <button
                  type="button"
                  onClick={() => setThaiInput("")}
                  disabled={isLoading}
                  className="min-h-[44px] px-3 py-2 text-xs font-medium text-slate-500 hover:text-slate-800 whitespace-nowrap shrink-0"
                >
                  ล้างข้อความ
                </button>
              ) : (
                <span className="text-xs text-slate-400 truncate max-w-[190px]">
                  {hasPropertyProfile ? (
                    <>ใช้ข้อมูล: {propertyProfile.propertyName || "ที่พักของคุณ"}</>
                  ) : (
                    <button
                      type="button"
                      onClick={onOpenPropertyTab}
                      className="text-[#0D7A5F] hover:underline font-medium"
                    >
                      + ตั้งค่าชื่อที่พัก / Wi-Fi / เวลาเช็กอิน
                    </button>
                  )}
                </span>
              )}

              <button
                type="submit"
                disabled={!thaiInput.trim() || isLoading || recorder.isRecording}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>แปลและเช็กความหมาย</span>
              </button>
            </div>
          </form>

          {/* Quick Hospitality Example Prompts */}
          <div className="mt-5 pt-4 border-t border-slate-100">
            <p className="text-xs font-medium text-slate-500 mb-2">
              ลองแตะประโยคที่ใช้บ่อยสำหรับดูแลแขก
            </p>
            <div className="space-y-1.5">
              {QUICK_PHRASES.map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  disabled={isLoading || recorder.isRecording}
                  onClick={() => {
                    setThaiInput(phrase);
                    submitTranslation({ text: phrase });
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-xs text-slate-700 bg-slate-50 hover:bg-[#ECF7F4] hover:text-[#09614B] transition-colors leading-relaxed"
                >
                  “{phrase}”
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Recent History */}
        {history.length > 0 && (
          <section className="bg-white rounded-2xl border border-slate-200/90 p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-400" />
                <span>ประวัติที่แปลล่าสุด</span>
              </h3>
              <button
                type="button"
                onClick={onClearHistory}
                className="text-xs text-slate-500 hover:text-red-600 flex items-center gap-1 min-h-[36px] px-2 whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>ล้างประวัติ</span>
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {history.slice(0, 6).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectHistory(item)}
                  className="w-full text-left py-3 first:pt-1 last:pb-1 hover:bg-slate-50/80 -mx-2 px-2 rounded-lg transition-colors"
                >
                  <p className="text-sm text-slate-900 font-medium line-clamp-1">
                    {item.heardThai}
                  </p>
                  <p className="font-en text-xs text-slate-600 line-clamp-1 mt-0.5">
                    {item.englishReply}
                  </p>
                  <p className="text-xs text-slate-400 mt-1 tabular-nums">
                    {TONE_LABELS[item.tone].label}
                    {item.guestName ? ` · ${item.guestName}` : ""} ·{" "}
                    {formatTimeShort(item.createdAt)}
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Right Column: 3-Card Structured Verification Results */}
      <div className="lg:col-span-7 space-y-4">
        {errorMsg && (
          <div
            role="alert"
            className="rounded-2xl bg-red-50 border border-red-200 p-4 text-sm text-red-900 flex items-start justify-between gap-3"
          >
            <div>
              <p className="font-semibold">ไม่สามารถประมวลผลได้</p>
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

        {isLoading ? (
          <div className="space-y-4" aria-live="polite" aria-busy="true">
            {[1, 2, 3].map((step) => (
              <div
                key={step}
                className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6"
              >
                <div className="h-3.5 w-36 bg-slate-200 rounded animate-pulse mb-4" />
                <div className="h-5 w-11/12 bg-slate-100 rounded animate-pulse mb-2.5" />
                <div className="h-5 w-8/12 bg-slate-100 rounded animate-pulse" />
              </div>
            ))}
          </div>
        ) : result ? (
          <div className="space-y-4">
            {/* Card 1: What the app heard (Thai) */}
            <article className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3 mb-2">
                <h3 className="text-xs font-semibold text-slate-500">
                  1. สิ่งที่แอปได้ยิน (ไทย)
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setThaiInput(result.heardThai);
                    document.getElementById("thai-composer")?.focus();
                  }}
                  className="text-xs font-medium text-slate-500 hover:text-[#0D7A5F] flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>แก้ไขคำพูด</span>
                </button>
              </div>
              <p className="text-base text-slate-800 leading-relaxed">
                “{result.heardThai}”
              </p>
            </article>

            {/* Card 2: Polished English Reply */}
            <article className="bg-white rounded-2xl border border-[#0D7A5F]/35 p-5 sm:p-6 shadow-sm shadow-[#0D7A5F]/5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 className="text-xs font-semibold text-[#09614B]">
                  2. ประโยคภาษาอังกฤษพร้อมส่งให้แขก
                </h3>
                <span className="text-xs text-slate-500">
                  โทน{TONE_LABELS[resultTone].label} · English
                </span>
              </div>

              <p className="font-en text-xl sm:text-[22px] font-semibold text-slate-900 leading-relaxed tracking-[-0.01em]">
                {result.englishReply}
              </p>

              <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleCopy(result.englishReply)}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0D7A5F] hover:bg-[#09614B] text-white text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>คัดลอกแล้ว</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>คัดลอกภาษาอังกฤษ</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    tts.speak("main-reply", result.englishReply, resultTone)
                  }
                  disabled={tts.loadingId === "main-reply"}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  {tts.loadingId === "main-reply" ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#0D7A5F]" />
                  ) : tts.activeId === "main-reply" ? (
                    <Square className="w-4 h-4 fill-current text-[#0D7A5F]" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-[#0D7A5F]" />
                  )}
                  <span>
                    {tts.activeId === "main-reply"
                      ? "หยุดเสียงอ่าน"
                      : "ฟังเสียงอ่าน"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    submitTranslation({
                      text: result.heardThai,
                      overrideTone: resultTone,
                    })
                  }
                  className="min-h-[44px] px-3.5 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 text-sm font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ml-auto"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>เรียบเรียงใหม่</span>
                </button>
              </div>
            </article>

            {/* Card 3: Honest Thai Back-Translation & Tone Verification */}
            <article className="bg-[#F2F7F5] rounded-2xl border border-[#0D7A5F]/15 p-5 sm:p-6">
              <h3 className="text-xs font-semibold text-[#09614B] mb-2">
                3. แปลกลับมาเป็นไทยเพื่อเช็กความหมายก่อนส่ง
              </h3>
              <p className="text-base font-medium text-slate-900 leading-relaxed">
                “{result.backTranslationThai}”
              </p>

              <div className="mt-4 pt-4 border-t border-[#0D7A5F]/12 space-y-2 text-sm text-slate-700">
                <p className="leading-relaxed">
                  <span className="font-semibold text-slate-900">
                    หมายเหตุน้ำเสียง:{" "}
                  </span>
                  {result.toneNote}
                </p>
                {result.keyPhraseTip && (
                  <p className="text-xs text-slate-600 leading-relaxed">
                    <span className="font-semibold text-slate-800">
                      เกร็ดภาษา:{" "}
                    </span>
                    {result.keyPhraseTip}
                  </p>
                )}
              </div>
            </article>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-slate-900 text-balance">
              สื่อสารกับแขกต่างชาติได้สุภาพและมั่นใจทุกขั้นตอนการเข้าพัก
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              แค่พูดหรือพิมพ์ภาษาไทยเรื่องเช็กอิน ห้องพัก Wi-Fi หรือการแก้ไขปัญหาเฉพาะหน้า แอปจะช่วยเรียบเรียงเป็นภาษาอังกฤษแบบงานบริการมืออาชีพ พร้อมแปลย้อนกลับมาให้เช็กก่อนส่ง
            </p>

            <ol className="mt-6 space-y-4">
              <li className="flex items-start gap-3.5">
                <span className="w-7 h-7 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                  1
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    สิ่งที่แอปได้ยิน (ไทย)
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    ตรวจสอบคำที่พูดออกมาก่อน หรือแตะแก้ไขเพิ่มเติมได้ทันที
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3.5">
                <span className="w-7 h-7 rounded-full bg-[#ECF7F4] text-[#09614B] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                  2
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    ประโยคภาษาอังกฤษพร้อมส่ง + เสียงอ่านหน้าเคาน์เตอร์
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    ดึงข้อมูลที่พัก (เช่น รหัส Wi-Fi เวลาอาหารเช้า ชื่อผู้ดูแล) มาใส่ให้อัตโนมัติ พร้อมปุ่มกดฟังเสียงอ่านเมื่อคุยกับแขกตัวจริง
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3.5">
                <span className="w-7 h-7 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                  3
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    แปลกลับมาเป็นไทยเพื่อเช็กความหมาย
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    รู้ทันทีว่าประโยคภาษาอังกฤษแปลว่าอะไรและฟังดูสุภาพแค่ไหนก่อนกดส่งให้แขก
                  </p>
                </div>
              </li>
            </ol>
          </div>
        )}
      </div>
    </div>
  );
}
