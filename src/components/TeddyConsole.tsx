import { FormEvent, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, PhoneOff, Send, Trash2, Volume2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ConnectionState, TranscriptEntry } from '../hooks/useTeddyLive';
import { TEDDY_LANGUAGES, TEDDY_VOICE_TONES, SupportedLanguage } from '../data/ninaProfile';
import { VoiceOrb } from './VoiceOrb';

interface TeddyConsoleProps {
  status: ConnectionState;
  errorMessage: string | null;
  language: SupportedLanguage;
  voice: string;
  isMuted: boolean;
  isTeddySpeaking: boolean;
  transcripts: TranscriptEntry[];
  inputLevelRef: React.MutableRefObject<number>;
  outputAnalyserRef: React.MutableRefObject<AnalyserNode | null>;
  onConnect: () => void;
  onDisconnect: () => void;
  onToggleMute: () => void;
  onChangeVoice: (voice: string) => void;
  onSendText: (text: string) => void;
  onClearTranscripts: () => void;
}

const QUICK_PROMPTS: Record<SupportedLanguage, { label: string; prompt: string }[]> = {
  auto: [
    { label: 'CAC 40 Portfolio', prompt: 'Tell me about Nina’s CAC 40 portfolio and L’Oréal placement at Experteam.' },
    { label: 'Parcours ESCE (FR)', prompt: 'Parle-moi en français de la formation de Nina à l’ESCE et à Barcelone.' },
    { label: 'Perfil Comercial (ES)', prompt: 'Resume en español la experiencia comercial de Nina y sus competencias.' },
    { label: '简体中文介绍 (ZH)', prompt: '请用中文介绍 Nina Serafim 的商务工程经验与语言能力。' },
  ],
  en: [
    { label: 'CAC 40 Portfolio', prompt: 'Summarize Nina’s CAC 40 account management at Experteam.' },
    { label: 'L’Oréal Placement', prompt: 'What did Nina achieve with L’Oréal and Chanel?' },
    { label: 'Education & Exchange', prompt: 'Tell me about Nina’s Master at ESCE and her exchange in Barcelona.' },
  ],
  fr: [
    { label: 'Portefeuille CAC 40', prompt: 'Présente l’expérience de Nina chez Experteam avec L’Oréal et Chanel.' },
    { label: 'Formation ESCE', prompt: 'Décris le parcours académique de Nina entre l’ESCE et Barcelone.' },
    { label: 'Compétences clés', prompt: 'Quelles sont les compétences commerciales et certifications de Nina ?' },
  ],
  es: [
    { label: 'Cuentas CAC 40', prompt: 'Explica la experiencia de Nina gestionando cinco cuentas del CAC 40 en Experteam.' },
    { label: 'Formación Internacional', prompt: 'Cuéntame sobre su máster en ESCE y su intercambio en Barcelona.' },
    { label: 'Habilidades Clave', prompt: '¿Cuáles son las principales competencias y certificaciones de Nina?' },
  ],
  pt: [
    { label: 'Contas CAC 40', prompt: 'Fale sobre a experiência da Nina na Experteam com contas do CAC 40 como L’Oréal e Chanel.' },
    { label: 'Formação Académica', prompt: 'Descreva o mestrado na ESCE e o intercâmbio em Barcelona.' },
    { label: 'Competências', prompt: 'Quais são as principais competências comerciais e certificações da Nina?' },
  ],
  zh: [
    { label: 'CAC 40 客户管理', prompt: '请介绍一下 Nina 在 Experteam 管理 L’Oréal 和 Chanel 等大客户的工作经验。' },
    { label: '教育背景', prompt: '请介绍她在 ESCE 高等商学院和巴塞罗那交换项目的经历。' },
    { label: '核心能力', prompt: 'Nina 拥有哪些商业谈判技能与专业证书？' },
  ],
};

export function TeddyConsole({
  status,
  errorMessage,
  language,
  voice,
  isMuted,
  isTeddySpeaking,
  transcripts,
  inputLevelRef,
  outputAnalyserRef,
  onConnect,
  onDisconnect,
  onToggleMute,
  onChangeVoice,
  onSendText,
  onClearTranscripts,
}: TeddyConsoleProps) {
  const [draft, setDraft] = useState('');
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [transcripts]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onSendText(draft);
    setDraft('');
  };

  const activeLangMeta = TEDDY_LANGUAGES.find((l) => l.code === language) ?? TEDDY_LANGUAGES[0];
  const prompts = QUICK_PROMPTS[language] ?? QUICK_PROMPTS.auto;

  const statusLabel =
    status === 'connecting'
      ? 'Connecting to Teddy…'
      : status === 'connected'
      ? isTeddySpeaking
        ? 'Teddy is speaking'
        : isMuted
        ? 'Microphone muted'
        : 'Listening'
      : status === 'error'
      ? 'Connection issue'
      : 'Ready to converse';

  return (
    <div className="flex flex-col justify-between h-full bg-[#F3EDE3]/70 border border-[#E5DDD0] rounded-2xl p-6 sm:p-8 transition-colors duration-200">
      {/* Top Header Strip */}
      <div className="flex items-center justify-between gap-4 pb-5 border-b border-[#E5DDD0]">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#5F5A52]">
            Teddy · {activeLangMeta.nativeLabel}
          </p>
          <p className="text-sm font-medium text-[#1A1816] mt-0.5">{statusLabel}</p>
        </div>

        {/* Voice Tone Segmented Control */}
        <div className="flex items-center gap-1 p-1 bg-[#FAF7F2] border border-[#E5DDD0] rounded-lg">
          {TEDDY_VOICE_TONES.map((tone) => {
            const active = voice === tone.id;
            return (
              <button
                key={tone.id}
                type="button"
                onClick={() => onChangeVoice(tone.id)}
                title={tone.timbre}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#1E3A34] text-[#FAF7F2]'
                    : 'text-[#5F5A52] hover:text-[#1A1816]'
                }`}
              >
                {tone.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Center Voice Orb & Primary Controls */}
      <div className="flex flex-col items-center justify-center py-6">
        <VoiceOrb
          status={status}
          isTeddySpeaking={isTeddySpeaking}
          isMuted={isMuted}
          inputLevelRef={inputLevelRef}
          outputAnalyserRef={outputAnalyserRef}
        />

        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          {status !== 'connected' ? (
            <button
              type="button"
              onClick={onConnect}
              disabled={status === 'connecting'}
              className="inline-flex items-center gap-2.5 px-6 py-3 rounded-lg bg-[#1E3A34] text-[#FAF7F2] text-sm font-medium hover:bg-[#162C27] disabled:opacity-60 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A34]"
            >
              <Mic className="w-4 h-4" />
              <span>{status === 'connecting' ? 'Connecting…' : 'Start Voice Conversation'}</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onToggleMute}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  isMuted
                    ? 'bg-[#FAF7F2] border-[#1A1816]/30 text-[#1A1816]'
                    : 'bg-[#1E3A34] border-[#1E3A34] text-[#FAF7F2]'
                }`}
              >
                {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                <span>{isMuted ? 'Unmute Mic' : 'Mic Active'}</span>
              </button>

              <button
                type="button"
                onClick={onDisconnect}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border border-[#D8CFC0] bg-[#FAF7F2] text-[#1A1816] hover:bg-[#EAE2D3] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PhoneOff className="w-4 h-4" />
                <span>End Session</span>
              </button>
            </>
          )}
        </div>

        <AnimatePresence mode="wait">
          {errorMessage && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="mt-4 w-full rounded-lg border border-[#9E3F33]/30 bg-[#9E3F33]/8 px-4 py-2.5 text-xs text-[#7A2A20] text-center"
            >
              {errorMessage}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Live Transcript & Quick Prompts */}
      <div className="flex flex-col gap-3 pt-4 border-t border-[#E5DDD0]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-[#5F5A52]">
            <Volume2 className="w-3.5 h-3.5" />
            <span>Live Conversation Transcript</span>
          </div>
          {transcripts.length > 0 && (
            <button
              type="button"
              onClick={onClearTranscripts}
              className="inline-flex items-center gap-1 text-xs text-[#5F5A52] hover:text-[#1A1816] transition-colors cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <div className="h-36 overflow-y-auto cream-scroll rounded-xl bg-[#FAF7F2]/90 border border-[#E5DDD0] p-3.5 space-y-2.5">
          {transcripts.length === 0 ? (
            <p className="text-xs leading-relaxed text-[#8A8378]">
              Speak naturally in English, French, Spanish, Portuguese, or Mandarin Chinese, or select a topic below to begin.
            </p>
          ) : (
            transcripts.map((entry) => (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16 }}
                className="text-xs leading-relaxed"
              >
                <span className="font-semibold text-[#1A1816] mr-1.5">
                  {entry.role === 'teddy' ? 'Teddy:' : 'You:'}
                </span>
                <span className="text-[#4A453E]">{entry.text}</span>
              </motion.div>
            ))
          )}
          <div ref={transcriptEndRef} />
        </div>

        {/* Starter Topic Prompts */}
        <div className="flex flex-wrap gap-1.5">
          {prompts.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onSendText(item.prompt)}
              className="px-2.5 py-1.5 rounded-md text-xs font-medium bg-[#FAF7F2] border border-[#E5DDD0] text-[#4A453E] hover:border-[#1E3A34]/40 hover:text-[#1A1816] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Optional Text Prompt Input */}
        <form onSubmit={handleSubmit} className="flex items-center gap-2 pt-1">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Ask Teddy anything about Nina…"
            className="flex-1 min-w-0 rounded-lg bg-[#FAF7F2] border border-[#E5DDD0] px-3.5 py-2 text-xs text-[#1A1816] placeholder:text-[#8A8378] focus:outline-none focus:border-[#1E3A34] transition-colors"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            aria-label="Send message to Teddy"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#1E3A34] text-[#FAF7F2] hover:bg-[#162C27] disabled:opacity-40 transition-colors cursor-pointer shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
