import { useCallback, useEffect, useRef, useState } from "react";

export interface RecordedAudio {
  base64: string;
  mimeType: string;
  durationSec: number;
}

interface UseVoiceRecorderOptions {
  onRecordingComplete: (audio: RecordedAudio) => void;
}

function pickSupportedMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return "";
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIndex = result.indexOf(",");
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.onerror = () => reject(new Error("ไม่สามารถอ่านไฟล์เสียงได้"));
    reader.readAsDataURL(blob);
  });
}

export function useVoiceRecorder({ onRecordingComplete }: UseVoiceRecorderOptions) {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [levels, setLevels] = useState<number[]>([0.15, 0.2, 0.18, 0.22, 0.16, 0.2, 0.15]);
  const [micError, setMicError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const cancelledRef = useRef<boolean>(false);
  const callbackRef = useRef(onRecordingComplete);

  useEffect(() => {
    callbackRef.current = onRecordingComplete;
  }, [onRecordingComplete]);

  const cleanupResources = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    mediaRecorderRef.current = null;
    setLevels([0.15, 0.2, 0.18, 0.22, 0.16, 0.2, 0.15]);
  }, []);

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      cleanupResources();
    };
  }, [cleanupResources]);

  const startRecording = useCallback(async () => {
    setMicError(null);
    cancelledRef.current = false;

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setMicError("เบราว์เซอร์นี้ไม่รองรับการอัดเสียง กรุณาพิมพ์ข้อความภาษาไทยแทน");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const preferredMime = pickSupportedMimeType();
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const durationSec = Math.max(
          1,
          Math.round((Date.now() - startTimeRef.current) / 1000)
        );
        const mimeType = recorder.mimeType || preferredMime || "audio/webm";
        const recordedChunks = [...chunksRef.current];
        chunksRef.current = [];
        cleanupResources();
        setIsRecording(false);
        setElapsedSec(0);

        if (cancelledRef.current || recordedChunks.length === 0) {
          return;
        }

        const blob = new Blob(recordedChunks, { type: mimeType });
        if (blob.size < 400) {
          setMicError("เสียงสั้นเกินไป กรุณากดปุ่มไมค์ค้างหรือพูดให้ชัดเจนขึ้น");
          return;
        }

        try {
          const base64 = await blobToBase64(blob);
          callbackRef.current({ base64, mimeType, durationSec });
        } catch {
          setMicError("ไม่สามารถประมวลผลไฟล์เสียงได้ กรุณาลองใหม่อีกครั้ง");
        }
      };

      // Live audio level meter
      try {
        const AudioContextCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (AudioContextCtor) {
          const ctx = new AudioContextCtor();
          audioCtxRef.current = ctx;
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          source.connect(analyser);
          const dataArray = new Uint8Array(analyser.frequencyBinCount);

          const updateLevels = () => {
            analyser.getByteFrequencyData(dataArray);
            const buckets = 7;
            const step = Math.max(1, Math.floor(dataArray.length / buckets));
            const next: number[] = [];
            for (let i = 0; i < buckets; i++) {
              const val = dataArray[i * step] ?? 0;
              next.push(Math.max(0.14, Math.min(1, val / 180)));
            }
            setLevels(next);
            rafRef.current = requestAnimationFrame(updateLevels);
          };
          rafRef.current = requestAnimationFrame(updateLevels);
        }
      } catch {
        // Ignore visualizer failure; recording still works
      }

      startTimeRef.current = Date.now();
      setElapsedSec(0);
      setIsRecording(true);
      recorder.start(250);

      timerRef.current = window.setInterval(() => {
        const sec = Math.floor((Date.now() - startTimeRef.current) / 1000);
        setElapsedSec(sec);
        if (sec >= 60 && mediaRecorderRef.current?.state === "recording") {
          mediaRecorderRef.current.stop();
        }
      }, 250);
    } catch (err) {
      cleanupResources();
      setIsRecording(false);
      const name = err instanceof DOMException ? err.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setMicError(
          "ยังไม่ได้อนุญาตใช้ไมโครโฟน กรุณากดอนุญาตสิทธิ์ไมค์ที่แถบเบราว์เซอร์ หรือพิมพ์ข้อความแทน"
        );
      } else if (name === "NotFoundError") {
        setMicError("ไม่พบไมโครโฟนในอุปกรณ์นี้ สามารถพิมพ์ข้อความภาษาไทยแทนได้เลย");
      } else {
        setMicError("เปิดไมโครโฟนไม่สำเร็จ กรุณาลองใหม่หรือพิมพ์ข้อความภาษาไทยแทน");
      }
    }
  }, [cleanupResources]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.stop();
    }
  }, []);

  const cancelRecording = useCallback(() => {
    cancelledRef.current = true;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.stop();
    } else {
      cleanupResources();
      setIsRecording(false);
      setElapsedSec(0);
    }
  }, [cleanupResources]);

  return {
    isRecording,
    elapsedSec,
    levels,
    micError,
    clearMicError: () => setMicError(null),
    startRecording,
    stopRecording,
    cancelRecording,
  };
}
