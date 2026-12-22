import { useCallback, useEffect, useRef, useState } from "react";
import type { ToneOption } from "../types";

export function useSpeechPlayback() {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const cacheRef = useRef<Map<string, string>>(new Map());

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setActiveId(null);
    setLoadingId(null);
  }, []);

  useEffect(() => {
    return () => {
      stop();
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
      cacheRef.current.forEach((url) => URL.revokeObjectURL(url));
      cacheRef.current.clear();
    };
  }, [stop]);

  const speak = useCallback(
    async (id: string, text: string, tone: ToneOption = "polite") => {
      if (activeId === id || loadingId === id) {
        stop();
        return;
      }

      stop();
      const cacheKey = `${tone}::${text}`;
      const cachedUrl = cacheRef.current.get(cacheKey);

      const playAudioUrl = (url: string) => {
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => {
          setActiveId(null);
          audioRef.current = null;
        };
        audio.onerror = () => {
          setActiveId(null);
          audioRef.current = null;
        };
        setActiveId(id);
        audio.play().catch(() => {
          setActiveId(null);
        });
      };

      if (cachedUrl) {
        playAudioUrl(cachedUrl);
        return;
      }

      setLoadingId(id);
      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, tone }),
        });

        if (!res.ok) {
          throw new Error("TTS request failed");
        }

        const data = (await res.json()) as {
          audioBase64?: string;
          mimeType?: string;
        };
        if (!data.audioBase64) {
          throw new Error("No audio returned");
        }

        const binary = atob(data.audioBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: data.mimeType || "audio/wav" });
        const url = URL.createObjectURL(blob);
        cacheRef.current.set(cacheKey, url);
        setLoadingId(null);
        playAudioUrl(url);
      } catch {
        setLoadingId(null);
        // Fallback to browser Web Speech API so the button always works
        if (typeof window !== "undefined" && "speechSynthesis" in window) {
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.lang = "en-US";
          utterance.rate = 0.96;
          utterance.onend = () => setActiveId(null);
          utterance.onerror = () => setActiveId(null);
          setActiveId(id);
          window.speechSynthesis.speak(utterance);
        }
      }
    },
    [activeId, loadingId, stop]
  );

  return {
    activeId,
    loadingId,
    speak,
    stop,
  };
}
