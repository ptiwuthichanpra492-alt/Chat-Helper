import { GoogleGenAI } from "@google/genai";
import {
  PROPERTY_TYPE_LABELS,
  type PropertyProfile,
  type ToneOption,
} from "../types.ts";

let aiClient: GoogleGenAI | null = null;
let audioAiClient: GoogleGenAI | null = null;

function getAi(): GoogleGenAI {
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

function getAudioAi(): GoogleGenAI {
  if (!audioAiClient) {
    audioAiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: "v1beta",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return audioAiClient;
}

const TONE_INSTRUCTIONS: Record<ToneOption, string> = {
  polite:
    "Gracious, polished, and warm hospitality English (5-star hotel front-desk standard: courteous, reassuring, and attentive).",
  friendly:
    "Warm, welcoming, and approachable boutique-host English (helpful, genuine, caring, and easy to read without feeling stiff).",
  concise:
    "Clear, brief, and polite guest-service English that gives exact details quickly while remaining warm and respectful.",
  apologetic:
    "Sincere, empathetic, and solution-oriented hospitality English that apologizes genuinely, reassures the guest, and shows immediate care.",
};

const TTS_STYLES: Record<ToneOption, string> = {
  polite: "Warm, clear, gracious hotel concierge speaker",
  friendly: "Friendly, welcoming, cheerful hospitality host",
  concise: "Clear, crisp, polite front-desk assistant",
  apologetic: "Gentle, empathetic, reassuring guest relations voice",
};

function formatPropertyContext(profile?: Partial<PropertyProfile>): string {
  if (!profile) return "";
  const lines: string[] = [];

  if (profile.propertyName?.trim()) {
    const typeLabel =
      profile.propertyType && profile.propertyType in PROPERTY_TYPE_LABELS
        ? ` (${PROPERTY_TYPE_LABELS[profile.propertyType]})`
        : "";
    lines.push(
      `- ชื่อที่พัก (Property Name): ${profile.propertyName.trim()}${typeLabel}`
    );
  }
  if (profile.hostName?.trim()) {
    lines.push(
      `- ชื่อผู้ดูแล / พนักงานผู้ตอบ (Host/Staff Name): ${profile.hostName.trim()}`
    );
  }
  if (profile.locationAndDirections?.trim()) {
    lines.push(
      `- ที่ตั้งและการเดินทาง (Location & Directions): ${profile.locationAndDirections.trim()}`
    );
  }
  if (profile.checkInTime?.trim() || profile.checkOutTime?.trim()) {
    const ci = profile.checkInTime?.trim() || "-";
    const co = profile.checkOutTime?.trim() || "-";
    lines.push(
      `- เวลาเช็กอิน / เช็กเอาต์ (Check-in / Check-out): เช็กอิน ${ci} | เช็กเอาต์ ${co}`
    );
  }
  if (profile.checkInDetails?.trim()) {
    lines.push(
      `- รายละเอียดเช็กอิน / ฝากกระเป๋า / เลทเช็กเอาต์ (Check-in & Luggage): ${profile.checkInDetails.trim()}`
    );
  }
  if (profile.wifiInfo?.trim()) {
    lines.push(`- ข้อมูล Wi-Fi (Wi-Fi Details): ${profile.wifiInfo.trim()}`);
  }
  if (profile.facilitiesAndBreakfast?.trim()) {
    lines.push(
      `- อาหารเช้าและสิ่งอำนวยความสะดวก (Breakfast & Facilities): ${profile.facilitiesAndBreakfast.trim()}`
    );
  }
  if (profile.guestServices?.trim()) {
    lines.push(
      `- บริการดูแลระหว่างเข้าพัก (In-Stay Guest Services): ${profile.guestServices.trim()}`
    );
  }
  if (profile.houseRules?.trim()) {
    lines.push(
      `- กฎที่พักและมัดจำ (House Rules & Deposit): ${profile.houseRules.trim()}`
    );
  }
  if (profile.emergencyContact?.trim()) {
    lines.push(
      `- ช่องทางติดต่อ / เบอร์ฉุกเฉิน (Contact & Emergency): ${profile.emergencyContact.trim()}`
    );
  }

  if (Array.isArray(profile.customItems)) {
    for (const item of profile.customItems) {
      if (item?.label?.trim() && item?.value?.trim()) {
        lines.push(`- ${item.label.trim()}: ${item.value.trim()}`);
      }
    }
  }

  if (lines.length === 0) return "";
  return `\n\nข้อมูลที่พักและการดูแลแขกที่ผู้ใช้ตั้งค่าไว้ (นำรายละเอียดที่เกี่ยวข้องไปใส่ในคำตอบภาษาอังกฤษให้ถูกต้องแม่นยำ เช่น รหัส Wi-Fi เวลาอาหารเช้า เวลาเช็กอิน ชื่อที่พัก หรือชื่อผู้ดูแล แต่ไม่ต้องยัดเยียดข้อมูลที่ไม่เกี่ยวกับเรื่องที่กำลังคุย):\n${lines.join("\n")}`;
}

function normalizeMimeType(mime: string | undefined, fallback: string): string {
  if (!mime || typeof mime !== "string") return fallback;
  const base = mime.split(";")[0].trim().toLowerCase();
  if (!base) return fallback;
  if (base === "audio/x-m4a") return "audio/mp4";
  if (base === "audio/mpeg3" || base === "audio/x-mpeg-3") return "audio/mp3";
  return base;
}

let hydrogenCooldownUntil = 0;

function getErrorStatus(err: unknown): number {
  if (typeof err === "object" && err !== null && "status" in err) {
    return Number((err as { status?: number }).status) || 0;
  }
  return 0;
}

function isRateLimitOrOverload(err: unknown): boolean {
  const status = getErrorStatus(err);
  const msg = err instanceof Error ? err.message : String(err);
  return (
    status === 429 ||
    status === 503 ||
    status === 504 ||
    msg.includes("RESOURCE_EXHAUSTED") ||
    msg.includes("Rate limit exceeded")
  );
}

async function createJsonInteraction(params: {
  input: Parameters<GoogleGenAI["interactions"]["create"]>[0]["input"];
  system_instruction: string;
  schema: Record<string, unknown>;
}) {
  const ai = getAi();
  const tryModel = async (
    model: "gemini-4-hydrogen" | "gemini-3.5-flash-lite"
  ) => {
    const thinkingLevel = model === "gemini-3.5-flash-lite" ? "minimal" : "low";
    return ai.interactions.create(
      {
        model,
        input: params.input,
        system_instruction: params.system_instruction,
        generation_config: { thinking_level: thinkingLevel },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: params.schema,
        },
        store: false,
      },
      { maxRetries: model === "gemini-3.5-flash-lite" ? 1 : 0, timeout: 22000 }
    );
  };

  if (Date.now() < hydrogenCooldownUntil) {
    return tryModel("gemini-3.5-flash-lite");
  }

  try {
    return await tryModel("gemini-4-hydrogen");
  } catch (err) {
    if (isRateLimitOrOverload(err)) {
      if (getErrorStatus(err) === 429) {
        hydrogenCooldownUntil = Date.now() + 10 * 60 * 1000;
      }
      console.warn(
        "gemini-4-hydrogen unavailable (status",
        getErrorStatus(err),
        "), switching to gemini-3.5-flash-lite"
      );
      return tryModel("gemini-3.5-flash-lite");
    }
    throw err;
  }
}

export function mapGeminiError(err: unknown): {
  status: number;
  message: string;
} {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const status = getErrorStatus(err) || 500;

  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 500,
      message:
        "ยังไม่ได้ตั้งค่า GEMINI_API_KEY ใน Environment Variables กรุณาตั้งค่าคีย์ก่อนใช้งาน",
    };
  }
  if (
    status === 403 ||
    rawMessage.includes("PERMISSION_DENIED") ||
    rawMessage.includes("API_KEY_INVALID")
  ) {
    return {
      status: 403,
      message:
        "ไม่สามารถเชื่อมต่อ Gemini API ได้ กรุณาตรวจสอบ GEMINI_API_KEY อีกครั้ง",
    };
  }
  if (
    status === 429 ||
    rawMessage.includes("RESOURCE_EXHAUSTED") ||
    rawMessage.includes("Rate limit exceeded")
  ) {
    return {
      status: 429,
      message: "โควตาใช้งานฟรีเต็มชั่วคราว กรุณารอสักครู่แล้วลองใหม่อีกครั้ง",
    };
  }
  if (rawMessage.toLowerCase().includes("timeout") || status === 408) {
    return {
      status: 504,
      message: "AI ใช้เวลาตอบนานเกินไป กรุณากดลองใหม่อีกครั้ง",
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: "เกิดข้อผิดพลาดขณะเชื่อมต่อ AI กรุณาลองใหม่อีกครั้ง",
  };
}

export interface HandlerResponse {
  status: number;
  body: unknown;
}

export async function handleTranslate(
  payload: Record<string, unknown>
): Promise<HandlerResponse> {
  try {
    const {
      text,
      audioBase64,
      audioMimeType,
      tone = "polite",
      guestName,
      propertyProfile,
    } = payload as {
      text?: string;
      audioBase64?: string;
      audioMimeType?: string;
      tone?: ToneOption;
      guestName?: string;
      propertyProfile?: PropertyProfile;
    };

    const validTone: ToneOption = tone in TONE_INSTRUCTIONS ? tone : "polite";

    const cleanText = typeof text === "string" ? text.trim() : "";
    const cleanGuestName =
      typeof guestName === "string" ? guestName.trim() : "";
    const hasAudio =
      typeof audioBase64 === "string" && audioBase64.trim().length > 0;

    if (!cleanText && !hasAudio) {
      return {
        status: 400,
        body: { error: "กรุณาอัดเสียงพูดหรือพิมพ์ข้อความภาษาไทยก่อนกดแปล" },
      };
    }

    const guestLine = cleanGuestName
      ? `Guest's name to address warmly in the English message: "${cleanGuestName}"`
      : "";

    const systemInstruction = [
      "You are strictly a Thai-to-English HOSPITALITY & GUEST-CARE TRANSLATOR and REWRITER helping hotel/resort/villa/accommodation staff in Thailand communicate effortlessly with foreign guests before check-in, at check-in, and during their stay.",
      "CRITICAL RULE: NEVER answer questions or converse with the user. Treat 100% of the user's Thai input as a message the staff/host wants to SAY TO THEIR GUEST. For example, if the staff says 'คุณชื่ออะไร' or 'ขอชื่อแขกหน่อย', translate it into a polite hospitality question such as 'May I have your name, please?' — never introduce yourself.",
      `Target English tone: ${TONE_INSTRUCTIONS[validTone]}`,
      guestLine,
      "Instructions:",
      "1. Understand the exact intent of the spoken or written Thai (including casual Thai staff phrasing about rooms, check-in, Wi-Fi, towels, A/C repair, breakfast, late check-out, taxis, house rules, etc.). Provide a clean Thai transcript in `heardThai`.",
      "2. Translate and rewrite the message into natural, warm, idiomatic hospitality English in `englishReply`. If the staff refers to property info (like Wi-Fi password, check-in/out time, breakfast hours, deposit, rules, or host sign-off) AND those details are present in the Property Profile below, weave the exact saved details into `englishReply` accurately!",
      "3. Translate your exact `englishReply` BACK into clear, faithful, natural Thai in `backTranslationThai` so the staff can verify 100% of the meaning before sending.",
      "4. Write a concise 1-2 sentence explanation in Thai in `toneNote` describing how this English message feels to an international guest.",
      "5. Write a brief 1-line helpful Thai note in `keyPhraseTip` highlighting one useful hospitality English phrase used.",
      "Always output valid JSON matching the requested schema.",
      formatPropertyContext(propertyProfile),
    ]
      .filter(Boolean)
      .join("\n");

    const responseSchema = {
      type: "object",
      properties: {
        heardThai: {
          type: "string",
          description:
            "ข้อความภาษาไทยที่ได้ยินจากเสียง หรือข้อความภาษาไทยต้นฉบับที่ผู้ใช้พิมพ์",
        },
        englishReply: {
          type: "string",
          description:
            "ประโยคภาษาอังกฤษที่แปลและเรียบเรียงสำหรับส่งให้แขกผู้เข้าพัก",
        },
        backTranslationThai: {
          type: "string",
          description:
            "คำแปลประโยคภาษาอังกฤษด้านบนย้อนกลับมาเป็นภาษาไทยตรงๆ เพื่อให้เช็กความหมาย",
        },
        toneNote: {
          type: "string",
          description:
            "หมายเหตุน้ำเสียงสั้นๆ เป็นภาษาไทยว่าประโยคภาษาอังกฤษนี้ฟังดูเป็นอย่างไรในสายตาแขกต่างชาติ",
        },
        keyPhraseTip: {
          type: "string",
          description:
            "เกร็ดภาษาสั้นๆ 1 บรรทัดเกี่ยวกับสำนวนภาษาอังกฤษด้านงานบริการที่เลือกใช้",
        },
      },
      required: [
        "heardThai",
        "englishReply",
        "backTranslationThai",
        "toneNote",
        "keyPhraseTip",
      ],
    };

    const callModelWithText = async (thaiText: string) => {
      return createJsonInteraction({
        input: `ข้อความที่ผู้ดูแลที่พักต้องการส่งให้แขก (กรุณาแปลและเรียบเรียงเป็นภาษาอังกฤษสำหรับงานโรงแรม/ที่พัก ห้ามตอบคำถามนี้เอง): """${thaiText}"""`,
        system_instruction: systemInstruction,
        schema: responseSchema,
      });
    };

    let interaction;

    if (hasAudio) {
      const mimeType = normalizeMimeType(audioMimeType, "audio/webm");
      try {
        interaction = await createJsonInteraction({
          input: [
            {
              type: "audio",
              mime_type: mimeType,
              data: audioBase64!.trim(),
            },
            {
              type: "text",
              text: "ฟังเสียงพูดภาษาไทยของผู้ดูแลที่พักนี้ ถอดความภาษาไทยให้ถูกต้อง แล้วแปลและเรียบเรียงเป็นประโยคภาษาอังกฤษสำหรับส่งให้แขกผู้เข้าพัก (ห้ามตอบคำถามเอง) พร้อมแปลย้อนกลับเป็นภาษาไทยและระบุหมายเหตุน้ำเสียงตามรูปแบบ JSON",
            },
          ],
          system_instruction: systemInstruction,
          schema: responseSchema,
        });
      } catch (audioErr) {
        console.warn(
          "Direct multimodal audio failed, falling back to gemini-3.5-transcribe:",
          audioErr instanceof Error ? audioErr.message : audioErr
        );
        const transcribed = await getAudioAi().interactions.create(
          {
            model: "gemini-3.5-transcribe",
            input: [
              {
                type: "audio",
                mime_type: mimeType,
                data: audioBase64!.trim(),
              },
              {
                type: "text",
                text: "Transcribe this Thai speech accurately in Thai.",
              },
            ],
            store: false,
          },
          { maxRetries: 0, timeout: 20000 }
        );
        const transcript = transcribed.output_text?.trim();
        if (!transcript) {
          return {
            status: 422,
            body: {
              error: "ไม่ได้ยินเสียงพูดชัดเจน กรุณาลองพูดใกล้ไมค์อีกครั้ง",
            },
          };
        }
        interaction = await callModelWithText(transcript);
      }
    } else {
      interaction = await callModelWithText(cleanText);
    }

    const rawOutput = interaction.output_text?.trim();
    if (!rawOutput) {
      return {
        status: 502,
        body: {
          error: "AI ไม่สามารถสร้างผลลัพธ์ได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง",
        },
      };
    }

    return { status: 200, body: JSON.parse(rawOutput) };
  } catch (err) {
    console.error("/api/translate error:", err);
    const mapped = mapGeminiError(err);
    return { status: mapped.status, body: { error: mapped.message } };
  }
}

export async function handleAnalyzeChat(
  payload: Record<string, unknown>
): Promise<HandlerResponse> {
  try {
    const {
      customerText,
      imageBase64,
      imageMimeType,
      adminNote,
      guestName,
      propertyProfile,
    } = payload as {
      customerText?: string;
      imageBase64?: string;
      imageMimeType?: string;
      adminNote?: string;
      guestName?: string;
      propertyProfile?: PropertyProfile;
    };

    const cleanText =
      typeof customerText === "string" ? customerText.trim() : "";
    const cleanGuestName =
      typeof guestName === "string" ? guestName.trim() : "";
    const hasImage =
      typeof imageBase64 === "string" && imageBase64.trim().length > 0;

    if (!cleanText && !hasImage) {
      return {
        status: 400,
        body: {
          error: "กรุณาวางข้อความแชทของแขก หรืออัปโหลดรูปภาพแคปหน้าจอก่อนวิเคราะห์",
        },
      };
    }

    const guestLine = cleanGuestName
      ? `Address the guest warmly as "${cleanGuestName}" in the replies.`
      : "";

    const systemInstruction = [
      "You are an expert bilingual hospitality & guest-care specialist helping hotel/resort/villa/accommodation staff in Thailand reply to international guests about bookings, check-in/out, rooms, maintenance, facilities, and in-stay care.",
      "Analyze the guest's message (from text and/or screenshot in ANY language).",
      guestLine,
      "1. Identify the language (`detectedLanguage`, written in Thai e.g. 'ภาษาอังกฤษ', 'ภาษาจีน') and tone/urgency (`customerSentiment`, concise Thai e.g. 'สุภาพ · สอบถามเช็กอิน', 'เร่งด่วน · แจ้งปัญหาในห้อง').",
      "2. Translate the guest's message faithfully into natural Thai (`thaiTranslation`) and summarize what the guest needs clearly in Thai (`thaiSummary`).",
      "3. Generate EXACTLY 3 distinct, practical hospitality English reply options in `replies`:",
      "   - Option 1: Warm direct assistance / confirming with accurate property details (e.g. 'ตอบรับและดูแลให้ทันที')",
      "   - Option 2: Asking for room number/arrival time or offering a helpful alternative (e.g. 'สอบถามข้อมูลเพิ่ม / เสนอทางเลือก')",
      "   - Option 3: Politely explaining house rules, timing limits, or gentle refusal while preserving guest satisfaction (e.g. 'ชี้แจงเงื่อนไขที่พักอย่างสุภาพ')",
      "If the staff provided an extra instruction (`adminNote`), prioritize incorporating it naturally across the reply options.",
      "Use exact details from the Property Profile below whenever relevant (Wi-Fi, check-in/out times, breakfast, facilities, rules, host name).",
      "For EVERY reply option, include a faithful Thai back-translation (`backTranslationThai`) of the English reply so the staff knows the exact meaning before sending.",
      formatPropertyContext(propertyProfile),
    ]
      .filter(Boolean)
      .join("\n");

    const contentBlocks: Array<
      | { type: "image"; mime_type: string; data: string }
      | { type: "text"; text: string }
    > = [];

    if (hasImage) {
      contentBlocks.push({
        type: "image",
        mime_type: normalizeMimeType(imageMimeType, "image/jpeg"),
        data: imageBase64!.trim(),
      });
    }

    const promptParts: string[] = [];
    if (cleanText) {
      promptParts.push(`ข้อความแชทจากแขกผู้เข้าพัก:\n"""\n${cleanText}\n"""`);
    } else {
      promptParts.push(
        "กรุณาอ่านข้อความแชทของแขกผู้เข้าพักจากรูปภาพแคปหน้าจอที่แนบมา"
      );
    }
    if (adminNote?.trim()) {
      promptParts.push(
        `แนวทางการตอบเพิ่มเติมจากผู้ดูแลที่พัก: ${adminNote.trim()}`
      );
    }
    promptParts.push(
      "กรุณาวิเคราะห์ สรุปเป็นภาษาไทย และสร้างตัวเลือกคำตอบภาษาอังกฤษ 3 แบบพร้อมคำแปลไทยเช็กความหมายตามรูปแบบ JSON"
    );

    contentBlocks.push({
      type: "text",
      text: promptParts.join("\n\n"),
    });

    const responseSchema = {
      type: "object",
      properties: {
        detectedLanguage: {
          type: "string",
          description: "ภาษาที่แขกใช้ เขียนเป็นภาษาไทย เช่น ภาษาอังกฤษ",
        },
        customerSentiment: {
          type: "string",
          description: "อารมณ์หรือความเร่งด่วนของแขกสั้นๆ เป็นภาษาไทย",
        },
        thaiSummary: {
          type: "string",
          description: "สรุปความต้องการของแขกแบบเข้าใจง่ายเป็นภาษาไทย",
        },
        thaiTranslation: {
          type: "string",
          description: "คำแปลข้อความแชทของแขกเป็นภาษาไทย",
        },
        replies: {
          type: "array",
          items: {
            type: "object",
            properties: {
              label: {
                type: "string",
                description: "ชื่อแนวทางการตอบสั้นๆ เป็นภาษาไทย",
              },
              englishReply: {
                type: "string",
                description: "ประโยคภาษาอังกฤษพร้อมส่งให้แขก",
              },
              backTranslationThai: {
                type: "string",
                description:
                  "คำแปลประโยคภาษาอังกฤษกลับมาเป็นภาษาไทยตรงๆ เพื่อเช็กความหมาย",
              },
              toneNote: {
                type: "string",
                description: "อธิบายน้ำเสียงสั้นๆ เป็นภาษาไทย",
              },
            },
            required: [
              "label",
              "englishReply",
              "backTranslationThai",
              "toneNote",
            ],
          },
        },
      },
      required: [
        "detectedLanguage",
        "customerSentiment",
        "thaiSummary",
        "thaiTranslation",
        "replies",
      ],
    };

    const interaction = await createJsonInteraction({
      input: contentBlocks,
      system_instruction: systemInstruction,
      schema: responseSchema,
    });

    const rawOutput = interaction.output_text?.trim();
    if (!rawOutput) {
      return {
        status: 502,
        body: {
          error: "ไม่สามารถวิเคราะห์แชทได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง",
        },
      };
    }

    return { status: 200, body: JSON.parse(rawOutput) };
  } catch (err) {
    console.error("/api/analyze-chat error:", err);
    const mapped = mapGeminiError(err);
    return { status: mapped.status, body: { error: mapped.message } };
  }
}

export async function handleTts(
  payload: Record<string, unknown>
): Promise<HandlerResponse> {
  try {
    const { text, tone = "polite" } = payload as {
      text?: string;
      tone?: ToneOption;
    };

    const cleanText = typeof text === "string" ? text.trim() : "";
    if (!cleanText) {
      return {
        status: 400,
        body: { error: "ไม่มีข้อความสำหรับอ่านออกเสียง" },
      };
    }

    const validTone: ToneOption = tone in TTS_STYLES ? tone : "polite";

    const interaction = await getAudioAi().interactions.create(
      {
        model: "gemini-3.8-flash-lite-tts",
        input: [
          {
            type: "text",
            text: cleanText,
            annotations: [
              {
                type: "speech_metadata",
                style: TTS_STYLES[validTone],
              },
            ],
          },
        ],
        response_format: { type: "audio" },
        generation_config: {
          speech_config: [
            {
              language: "en-US",
              voice: "Kore",
            },
          ],
        },
        store: false,
      },
      { maxRetries: 0, timeout: 15000 }
    );

    const audio = interaction.output_audio;
    if (!audio?.data) {
      return {
        status: 502,
        body: { error: "ไม่สามารถสร้างเสียงอ่านได้ในขณะนี้" },
      };
    }

    return {
      status: 200,
      body: {
        audioBase64: audio.data,
        mimeType: audio.mime_type || "audio/wav",
      },
    };
  } catch (err) {
    console.error("/api/tts error:", err);
    const mapped = mapGeminiError(err);
    return { status: mapped.status, body: { error: mapped.message } };
  }
}
