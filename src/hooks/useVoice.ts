import { useCallback, useEffect, useRef, useState } from 'react';
import { getSpeechLocale } from '../i18n/translations';
import type { LanguageCode } from '../shared/types';
import {
  downsampleTo16kHz,
  encodeMono16BitWav,
  uint8ToBase64,
} from '../utils/wavEncoder';

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [subIndex: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function useVoice({
  language,
  slowSpeech = true,
  onTranscript,
}: {
  language: LanguageCode;
  slowSpeech?: boolean;
  onTranscript?: (text: string) => void;
}) {
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [voiceModeNote, setVoiceModeNote] = useState<string | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [activeAudioId, setActiveAudioId] = useState<string | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(true);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const pcmChunksRef = useRef<Float32Array[]>([]);
  const inputSampleRateRef = useRef<number>(48000);
  const latestLiveTranscriptRef = useRef<string>('');
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const speechAbortRef = useRef(false);
  const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ttsCacheRef = useRef<Map<string, string>>(new Map());
  const onTranscriptRef = useRef(onTranscript);
  const onFinalTranscriptRef = useRef<((text: string) => void) | null>(null);
  onTranscriptRef.current = onTranscript;

  const stopSpeaking = useCallback(() => {
    speechAbortRef.current = true;
    if (fallbackTimerRef.current) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
      audioElRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlayingAudio(false);
    setActiveAudioId(null);
  }, []);

  const cleanupMicCapture = useCallback(() => {
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopSpeaking();
      recognitionRef.current?.stop();
      cleanupMicCapture();
    };
  }, [cleanupMicCapture, stopSpeaking]);

  const flushWavAndTranscribe = useCallback(async () => {
    const chunks = pcmChunksRef.current;
    pcmChunksRef.current = [];

    const liveText = latestLiveTranscriptRef.current.trim();
    latestLiveTranscriptRef.current = '';

    if (chunks.length === 0) {
      if (liveText && onFinalTranscriptRef.current) {
        const finalCb = onFinalTranscriptRef.current;
        onFinalTranscriptRef.current = null;
        finalCb(liveText);
      }
      return;
    }

    const totalLen = chunks.reduce((sum, c) => sum + c.length, 0);
    if (totalLen < inputSampleRateRef.current * 0.35) {
      if (liveText && onFinalTranscriptRef.current) {
        const finalCb = onFinalTranscriptRef.current;
        onFinalTranscriptRef.current = null;
        finalCb(liveText);
      }
      return;
    }

    const merged = new Float32Array(totalLen);
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.length;
    }

    let energy = 0;
    for (let i = 0; i < merged.length; i++) {
      energy += merged[i] * merged[i];
    }
    const rms = Math.sqrt(energy / merged.length);
    if (rms < 0.003 && !liveText) {
      setVoiceModeNote(
        language === 'hi'
          ? 'आवाज़ स्पष्ट नहीं मिली। कृपया माइक के पास बोलें या नीचे दिया कोई सवाल दबाएं।'
          : 'No clear speech heard. Please speak near the mic or tap a starter question.'
      );
      return;
    }

    const downsampled = downsampleTo16kHz(merged, inputSampleRateRef.current);
    const wavBytes = encodeMono16BitWav(downsampled, 16000);
    const wavBase64 = uint8ToBase64(wavBytes);
    const audioDataUrl = `data:audio/wav;base64,${wavBase64}`;

    setIsTranscribing(true);
    let finalTranscript = liveText;
    if (typeof navigator === 'undefined' || navigator.onLine) {
      try {
        const res = await fetch('/api/ai/transcribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ audioDataUrl, language }),
        });
        const json = await res.json();
        if (res.ok && json.transcript) {
          finalTranscript = String(json.transcript).trim();
          onTranscriptRef.current?.(finalTranscript);
        }
      } catch {
        // Keep live SpeechRecognition text if offline or unavailable
      }
    }
    setIsTranscribing(false);

    if (finalTranscript && onFinalTranscriptRef.current) {
      const finalCb = onFinalTranscriptRef.current;
      onFinalTranscriptRef.current = null;
      finalCb(finalTranscript);
    }
  }, [language]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    cleanupMicCapture();
    setIsListening(false);
    flushWavAndTranscribe();
  }, [cleanupMicCapture, flushWavAndTranscribe]);

  const startListening = useCallback(
    async (options?: {
      onUpdate?: (text: string) => void;
      onFinal?: (text: string) => void;
    }) => {
      if (options?.onUpdate) {
        onTranscriptRef.current = options.onUpdate;
      }
      onFinalTranscriptRef.current = options?.onFinal ?? null;
      latestLiveTranscriptRef.current = '';
      setVoiceModeNote(null);
      stopSpeaking();

      let startedAnyCapture = false;

      // 1. Capture 16kHz mono WAV for Gemini 3.5 Transcribe
      if (navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          streamRef.current = stream;
          const AudioContextCtor =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          const ctx = new AudioContextCtor();
          audioCtxRef.current = ctx;
          inputSampleRateRef.current = ctx.sampleRate;
          pcmChunksRef.current = [];

          const source = ctx.createMediaStreamSource(stream);
          const processor = ctx.createScriptProcessor(4096, 1, 1);
          const silentGain = ctx.createGain();
          silentGain.gain.value = 0;
          processor.onaudioprocess = (ev) => {
            const channel = ev.inputBuffer.getChannelData(0);
            pcmChunksRef.current.push(new Float32Array(channel));
          };
          source.connect(processor);
          processor.connect(silentGain);
          silentGain.connect(ctx.destination);
          processorRef.current = processor;
          startedAnyCapture = true;
        } catch {
          // Will rely on SpeechRecognition or show friendly hint
        }
      }

      // 2. Browser SpeechRecognition for live streaming preview & automatic pause detection
      const win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionLike;
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      };
      const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

      if (SpeechRec) {
        try {
          const rec = new SpeechRec();
          rec.lang = getSpeechLocale(language);
          rec.interimResults = true;
          rec.continuous = false;

          rec.onresult = (event) => {
            let collected = '';
            for (let i = 0; i < event.results.length; i++) {
              collected += event.results[i][0].transcript;
            }
            const clean = collected.trim();
            if (clean) {
              latestLiveTranscriptRef.current = clean;
              onTranscriptRef.current?.(clean);
            }
          };

          rec.onerror = (ev) => {
            if (!startedAnyCapture) {
              setIsListening(false);
              setVoiceModeNote(
                ev.error === 'not-allowed'
                  ? language === 'hi'
                    ? 'माइक्रोफोन चालू करने की अनुमति दें, या नीचे दिए सवाल दबाएं।'
                    : 'Please allow microphone access, or tap a sample question below.'
                  : language === 'hi'
                  ? 'आवाज़ स्पष्ट नहीं मिली। कृपया दोबारा बोलें।'
                  : 'Could not hear clearly. Please try again.'
              );
            }
          };

          rec.onend = () => {
            cleanupMicCapture();
            setIsListening(false);
            flushWavAndTranscribe();
          };

          recognitionRef.current = rec;
          rec.start();
          startedAnyCapture = true;
        } catch {
          // ignore if SpeechRecognition fails while WAV capture is running
        }
      }

      if (startedAnyCapture) {
        setIsListening(true);
      } else {
        setIsListening(false);
        setVoiceModeNote(
          language === 'hi'
            ? 'इस डिवाइस में माइक उपलब्ध नहीं है। आप नीचे दिए सवाल दबाकर या लिखकर पूछ सकते हैं।'
            : 'Microphone is unavailable on this device. Tap a sample question or type below.'
        );
      }
    },
    [cleanupMicCapture, flushWavAndTranscribe, language, stopSpeaking]
  );

  const speakWithBrowserFallback = useCallback(
    (text: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setIsPlayingAudio(false);
        setActiveAudioId(null);
        return;
      }

      speechAbortRef.current = false;
      const sentences = text
        .replace(/\s+/g, ' ')
        .trim()
        .split(/(?<=[।.?!])\s+/)
        .filter(Boolean);
      const chunks = sentences.length > 0 ? sentences : [text];

      let idx = 0;
      setIsPlayingAudio(true);

      const speakNext = () => {
        if (speechAbortRef.current || idx >= chunks.length) {
          setIsPlayingAudio(false);
          setActiveAudioId(null);
          return;
        }

        const chunk = chunks[idx];
        const utter = new SpeechSynthesisUtterance(chunk);
        utter.lang = getSpeechLocale(language);
        utter.rate = slowSpeech ? 0.88 : 1.0;

        let settled = false;
        const finishChunk = () => {
          if (settled) return;
          settled = true;
          if (fallbackTimerRef.current) {
            clearTimeout(fallbackTimerRef.current);
            fallbackTimerRef.current = null;
          }
          idx += 1;
          speakNext();
        };

        utter.onend = finishChunk;
        utter.onerror = () => {
          if (settled) return;
          settled = true;
          setIsPlayingAudio(false);
          setActiveAudioId(null);
        };

        // Safety guard for browsers/headless environments where speechSynthesis never fires onend
        const maxWaitMs = Math.min(18000, Math.max(3500, chunk.length * 95));
        fallbackTimerRef.current = setTimeout(finishChunk, maxWaitMs);

        window.speechSynthesis.speak(utter);
      };

      speakNext();
    },
    [language, slowSpeech]
  );

  const speakText = useCallback(
    async (text: string, audioId = 'default') => {
      const clean = text.replace(/\s+/g, ' ').trim();
      if (!clean) return;
      if (isPlayingAudio && activeAudioId === audioId) {
        stopSpeaking();
        return;
      }

      stopSpeaking();
      speechAbortRef.current = false;
      setActiveAudioId(audioId);

      // Skip Gemini TTS call when offline or for short UI prompts — speak immediately via browser speech
      if (
        (typeof navigator !== 'undefined' && !navigator.onLine) ||
        (clean.length <= 150 && !audioId.startsWith('analysis-') && !audioId.startsWith('exp-resp-'))
      ) {
        speakWithBrowserFallback(clean);
        return;
      }

      const cacheKey = `${language}:${slowSpeech ? 'slow' : 'norm'}:${clean}`;
      const playWavBase64 = (b64: string) => {
        const audio = new Audio(`data:audio/wav;base64,${b64}`);
        audioElRef.current = audio;
        setIsPlayingAudio(true);
        audio.onended = () => {
          setIsPlayingAudio(false);
          setActiveAudioId(null);
        };
        audio.onerror = () => {
          speakWithBrowserFallback(clean);
        };
        audio.play().catch(() => {
          speakWithBrowserFallback(clean);
        });
      };

      const cached = ttsCacheRef.current.get(cacheKey);
      if (cached) {
        playWavBase64(cached);
        return;
      }

      setIsGeneratingAudio(true);
      try {
        const res = await fetch('/api/ai/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: clean, language, slow: slowSpeech }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.audioBase64 && !speechAbortRef.current) {
            ttsCacheRef.current.set(cacheKey, data.audioBase64);
            setIsGeneratingAudio(false);
            playWavBase64(data.audioBase64);
            return;
          }
        }
      } catch {
        // Fall back to chunked browser synthesis silently
      }
      setIsGeneratingAudio(false);
      if (!speechAbortRef.current) {
        speakWithBrowserFallback(clean);
      }
    },
    [activeAudioId, isPlayingAudio, language, slowSpeech, speakWithBrowserFallback, stopSpeaking]
  );

  return {
    isListening,
    isTranscribing,
    voiceModeNote,
    isPlayingAudio,
    isGeneratingAudio,
    activeAudioId,
    autoSpeak,
    setAutoSpeak,
    startListening,
    stopListening,
    speakText,
    stopSpeaking,
  };
}
