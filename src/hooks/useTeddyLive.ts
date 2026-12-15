import { useCallback, useEffect, useRef, useState } from 'react';
import { SupportedLanguage } from '../data/ninaProfile';

export type ConnectionState = 'idle' | 'connecting' | 'connected' | 'error';

export interface TranscriptEntry {
  id: string;
  role: 'user' | 'teddy';
  text: string;
}

function downsampleBuffer(
  buffer: Float32Array,
  inputSampleRate: number,
  outputSampleRate: number
): Float32Array {
  if (inputSampleRate === outputSampleRate) {
    return buffer;
  }
  const ratio = inputSampleRate / outputSampleRate;
  const newLength = Math.round(buffer.length / ratio);
  const result = new Float32Array(newLength);
  let offsetResult = 0;
  let offsetBuffer = 0;

  while (offsetResult < result.length) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < buffer.length; i++) {
      accum += buffer[i];
      count++;
    }
    result[offsetResult] = count > 0 ? accum / count : 0;
    offsetResult++;
    offsetBuffer = nextOffsetBuffer;
  }

  return result;
}

function float32ToPcm16Base64(float32Array: Float32Array): string {
  const pcm16 = new Int16Array(float32Array.length);
  for (let i = 0; i < float32Array.length; i++) {
    const clamped = Math.max(-1, Math.min(1, float32Array[i]));
    pcm16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  const bytes = new Uint8Array(pcm16.buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...sub);
  }
  return btoa(binary);
}

function base64ToFloat32Pcm(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const pcm16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(pcm16.length);
  for (let i = 0; i < pcm16.length; i++) {
    float32[i] = pcm16[i] / 32768;
  }
  return float32;
}

export function useTeddyLive() {
  const [status, setStatus] = useState<ConnectionState>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [language, setLanguage] = useState<SupportedLanguage>('auto');
  const [voice, setVoice] = useState<string>('Charon');
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isTeddySpeaking, setIsTeddySpeaking] = useState<boolean>(false);
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const outputAnalyserRef = useRef<AnalyserNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef<number>(0);

  const isMutedRef = useRef<boolean>(false);
  const inputLevelRef = useRef<number>(0);
  const pendingPromptRef = useRef<string | null>(null);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  const stopPlayback = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // Ignore already stopped sources
      }
    }
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;
    setIsTeddySpeaking(false);
  }, []);

  const cleanupAudioAndSocket = useCallback(() => {
    stopPlayback();

    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }

    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }

    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }

    if (outputCtxRef.current) {
      outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
      outputAnalyserRef.current = null;
    }

    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }

    inputLevelRef.current = 0;
  }, [stopPlayback]);

  const appendTranscript = useCallback((role: 'user' | 'teddy', chunk: string) => {
    const cleaned = chunk;
    if (!cleaned) return;

    setTranscripts((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.role === role) {
        const updated = [...prev];
        updated[updated.length - 1] = {
          ...last,
          text: `${last.text}${cleaned}`,
        };
        return updated;
      }
      return [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          role,
          text: cleaned,
        },
      ];
    });
  }, []);

  const playAudioChunk = useCallback((base64Audio: string) => {
    const ctx = outputCtxRef.current;
    const analyser = outputAnalyserRef.current;
    if (!ctx || !analyser) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const float32 = base64ToFloat32Pcm(base64Audio);
    const buffer = ctx.createBuffer(1, float32.length, 24000);
    buffer.copyToChannel(new Float32Array(float32), 0);

    const now = ctx.currentTime;
    if (nextStartTimeRef.current < now) {
      nextStartTimeRef.current = now + 0.025;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(analyser);
    source.start(nextStartTimeRef.current);
    nextStartTimeRef.current += buffer.duration;

    activeSourcesRef.current.add(source);
    setIsTeddySpeaking(true);

    source.onended = () => {
      activeSourcesRef.current.delete(source);
      if (activeSourcesRef.current.size === 0) {
        setIsTeddySpeaking(false);
      }
    };
  }, []);

  const connect = useCallback(
    async (options?: { initialPrompt?: string; overrideLanguage?: SupportedLanguage; overrideVoice?: string }) => {
      cleanupAudioAndSocket();
      setErrorMessage(null);
      setStatus('connecting');
      setIsMuted(false);
      isMutedRef.current = false;

      const activeLang = options?.overrideLanguage ?? language;
      const activeVoice = options?.overrideVoice ?? voice;
      pendingPromptRef.current = options?.initialPrompt ?? null;

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        streamRef.current = stream;

        const inputCtx = new AudioContext({ sampleRate: 16000 });
        inputCtxRef.current = inputCtx;

        const outputCtx = new AudioContext({ sampleRate: 24000 });
        outputCtxRef.current = outputCtx;

        const analyser = outputCtx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.78;
        analyser.connect(outputCtx.destination);
        outputAnalyserRef.current = analyser;

        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}/ws/live?lang=${encodeURIComponent(
          activeLang
        )}&voice=${encodeURIComponent(activeVoice)}`;
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          const source = inputCtx.createMediaStreamSource(stream);
          const processor = inputCtx.createScriptProcessor(4096, 1, 1);
          processorRef.current = processor;

          // Mute feedback loop through silent gain node
          const silentGain = inputCtx.createGain();
          silentGain.gain.value = 0;

          source.connect(processor);
          processor.connect(silentGain);
          silentGain.connect(inputCtx.destination);

          processor.onaudioprocess = (event) => {
            const rawChannel = event.inputBuffer.getChannelData(0);

            // Compute RMS for reactive visual feedback
            let sumSq = 0;
            for (let i = 0; i < rawChannel.length; i++) {
              sumSq += rawChannel[i] * rawChannel[i];
            }
            const rms = Math.sqrt(sumSq / rawChannel.length);
            inputLevelRef.current = isMutedRef.current ? 0 : Math.min(1, rms * 6);

            if (isMutedRef.current || ws.readyState !== WebSocket.OPEN) {
              return;
            }

            const downsampled = downsampleBuffer(rawChannel, inputCtx.sampleRate, 16000);
            const base64 = float32ToPcm16Base64(downsampled);
            ws.send(JSON.stringify({ type: 'audio', audio: base64 }));
          };
        };

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data) as {
              type: string;
              data?: string;
              text?: string;
              message?: string;
            };

            if (msg.type === 'ready') {
              setStatus('connected');
              if (pendingPromptRef.current && ws.readyState === WebSocket.OPEN) {
                const promptToSend = pendingPromptRef.current;
                pendingPromptRef.current = null;
                ws.send(JSON.stringify({ type: 'text', text: promptToSend }));
              }
            } else if (msg.type === 'audio' && msg.data) {
              playAudioChunk(msg.data);
            } else if (msg.type === 'interrupted') {
              stopPlayback();
            } else if (msg.type === 'inputTranscript' && msg.text) {
              appendTranscript('user', msg.text);
            } else if (msg.type === 'outputTranscript' && msg.text) {
              appendTranscript('teddy', msg.text);
            } else if (msg.type === 'error') {
              setErrorMessage(msg.message || 'Voice session error.');
              setStatus('error');
            } else if (msg.type === 'closed') {
              setStatus('idle');
            }
          } catch {
            // Ignore malformed socket frames
          }
        };

        ws.onerror = () => {
          setErrorMessage('Could not connect to Teddy’s real-time voice server.');
          setStatus('error');
        };

        ws.onclose = () => {
          setStatus((prev) => (prev === 'error' ? 'error' : 'idle'));
        };
      } catch (err) {
        cleanupAudioAndSocket();
        const message =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Microphone permission was denied. Please allow microphone access to speak with Teddy.'
            : err instanceof Error
            ? err.message
            : 'Unable to access microphone.';
        setErrorMessage(message);
        setStatus('error');
      }
    },
    [appendTranscript, cleanupAudioAndSocket, language, playAudioChunk, stopPlayback, voice]
  );

  const disconnect = useCallback(() => {
    cleanupAudioAndSocket();
    setStatus('idle');
    setErrorMessage(null);
  }, [cleanupAudioAndSocket]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const changeLanguage = useCallback(
    (nextLang: SupportedLanguage) => {
      setLanguage(nextLang);
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'setLanguage', language: nextLang }));
      }
    },
    []
  );

  const changeVoice = useCallback(
    (nextVoice: string) => {
      setVoice(nextVoice);
      if (status === 'connected') {
        connect({ overrideVoice: nextVoice });
      }
    },
    [connect, status]
  );

  const sendTextPrompt = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      appendTranscript('user', trimmed);
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && status === 'connected') {
        wsRef.current.send(JSON.stringify({ type: 'text', text: trimmed }));
      } else {
        connect({ initialPrompt: trimmed });
      }
    },
    [appendTranscript, connect, status]
  );

  const clearTranscripts = useCallback(() => {
    setTranscripts([]);
  }, []);

  useEffect(() => {
    return () => {
      cleanupAudioAndSocket();
    };
  }, [cleanupAudioAndSocket]);

  return {
    status,
    errorMessage,
    language,
    voice,
    isMuted,
    isTeddySpeaking,
    transcripts,
    inputLevelRef,
    outputAnalyserRef,
    connect,
    disconnect,
    toggleMute,
    changeLanguage,
    changeVoice,
    sendTextPrompt,
    clearTranscripts,
  };
}
