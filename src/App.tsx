import { useEffect, useState } from 'react';
import { ArrowUpRight, Download, FileText, Mail, Phone, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { TeddyConsole } from './components/TeddyConsole';
import {
  NINA_PROFILE,
  SupportedLanguage,
  TEDDY_LANGUAGES,
} from './data/ninaProfile';
import { useTeddyLive } from './hooks/useTeddyLive';

const SMOOTH_EASE = [0.16, 1, 0.3, 1] as const;

export default function App() {
  const teddy = useTeddyLive();
  const [cvModalOpen, setCvModalOpen] = useState(false);

  useEffect(() => {
    if (!cvModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCvModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cvModalOpen]);

  const handleLanguageSelect = (langCode: SupportedLanguage) => {
    teddy.changeLanguage(langCode);
  };

  const handleStartWithGreeting = () => {
    const langMeta =
      TEDDY_LANGUAGES.find((l) => l.code === teddy.language) ?? TEDDY_LANGUAGES[0];
    teddy.connect({ initialPrompt: langMeta.greetingPrompt });
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1A1816]">
      {/* Top Bar Contract: Brand Wordmark — 4 Nav Links — 1 Primary Action */}
      <header className="sticky top-0 z-30 bg-[#FAF7F2]/90 backdrop-blur-md border-b border-[#E5DDD0]">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-editorial text-2xl font-semibold tracking-tight text-[#1A1816] whitespace-nowrap shrink-0"
          >
            Nina Serafim
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5F5A52]"
          >
            <a
              href="#teddy"
              className="hover:text-[#1A1816] transition-colors whitespace-nowrap shrink-0"
            >
              Teddy Voice
            </a>
            <a
              href="#experience"
              className="hover:text-[#1A1816] transition-colors whitespace-nowrap shrink-0"
            >
              Experience
            </a>
            <a
              href="#education"
              className="hover:text-[#1A1816] transition-colors whitespace-nowrap shrink-0"
            >
              Education
            </a>
            <a
              href="#contact"
              className="hover:text-[#1A1816] transition-colors whitespace-nowrap shrink-0"
            >
              Contact
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setCvModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1E3A34] text-[#FAF7F2] text-xs font-medium hover:bg-[#162C27] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>View CV</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="max-w-[1200px] mx-auto px-6">
        {/* Hero Split Section */}
        <section id="teddy" className="pt-12 pb-14 lg:pt-16 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Typographic Narrative */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: SMOOTH_EASE }}
              className="lg:col-span-6 flex flex-col justify-between py-2"
            >
              <div>
                <p className="text-xs font-medium tracking-wide text-[#5F5A52]">
                  {NINA_PROFILE.title} · {NINA_PROFILE.location}
                </p>

                <h1
                  className="font-editorial mt-4 text-[#1A1816] font-medium tracking-tight leading-[1.06]"
                  style={{
                    fontSize: 'clamp(2.5rem, 4.3vw, 4rem)',
                    textWrap: 'balance',
                  }}
                >
                  Meet Teddy, the multilingual voice concierge for Nina Serafim.
                </h1>

                <p className="mt-5 text-[15px] leading-[1.7] text-[#4A453E] max-w-[54ch]">
                  Have a natural, real-time voice conversation with Teddy about Nina’s CAC 40
                  business engineering portfolio at Experteam, her Grande École master at ESCE
                  La Défense, and her international experience.
                </p>

                {/* Interactive Language Switcher */}
                <div className="mt-8">
                  <p className="text-xs font-medium text-[#5F5A52] mb-2.5">
                    Select Teddy’s Conversation Language
                  </p>
                  <div className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-[#F3EDE3] border border-[#E5DDD0]">
                    {TEDDY_LANGUAGES.map((lang) => {
                      const active = teddy.language === lang.code;
                      return (
                        <button
                          key={lang.code}
                          type="button"
                          onClick={() => handleLanguageSelect(lang.code)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-[#1E3A34] text-[#FAF7F2] shadow-xs'
                              : 'text-[#5F5A52] hover:text-[#1A1816]'
                          }`}
                        >
                          {lang.nativeLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-10 pt-6 border-t border-[#E5DDD0] flex flex-wrap items-center gap-4">
                {teddy.status !== 'connected' ? (
                  <button
                    type="button"
                    onClick={handleStartWithGreeting}
                    disabled={teddy.status === 'connecting'}
                    className="px-5 py-2.5 rounded-lg bg-[#1A1816] text-[#FAF7F2] text-sm font-medium hover:bg-[#322E2A] disabled:opacity-60 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {teddy.status === 'connecting' ? 'Connecting…' : 'Introduce Nina Aloud'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={teddy.disconnect}
                    className="px-5 py-2.5 rounded-lg border border-[#D8CFC0] bg-[#F3EDE3] text-[#1A1816] text-sm font-medium hover:bg-[#EAE2D3] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    End Live Session
                  </button>
                )}

                <a
                  href="#experience"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E3A34] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  <span>Explore Executive Dossier</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              </div>
            </motion.div>

            {/* Right Interactive Voice Console */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08, ease: SMOOTH_EASE }}
              className="lg:col-span-6"
            >
              <TeddyConsole
                status={teddy.status}
                errorMessage={teddy.errorMessage}
                language={teddy.language}
                voice={teddy.voice}
                isMuted={teddy.isMuted}
                isTeddySpeaking={teddy.isTeddySpeaking}
                transcripts={teddy.transcripts}
                inputLevelRef={teddy.inputLevelRef}
                outputAnalyserRef={teddy.outputAnalyserRef}
                onConnect={handleStartWithGreeting}
                onDisconnect={teddy.disconnect}
                onToggleMute={teddy.toggleMute}
                onChangeVoice={teddy.changeVoice}
                onSendText={teddy.sendTextPrompt}
                onClearTranscripts={teddy.clearTranscripts}
              />
            </motion.div>
          </div>

          {/* Full-Width Key Metrics Strip Below Hero Split */}
          <div className="mt-14 pt-8 border-t border-b border-[#E5DDD0] py-8 grid grid-cols-2 lg:grid-cols-4 gap-8">
            {NINA_PROFILE.keyMetrics.map((metric) => (
              <div key={metric.label}>
                <p className="font-editorial text-4xl font-medium text-[#1A1816] tabular-nums">
                  {metric.value}
                </p>
                <p className="mt-1.5 text-xs text-[#5F5A52]">{metric.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Professional Experience Section */}
        <section id="experience" className="py-16 border-b border-[#E5DDD0]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-4">
              <p className="text-xs font-medium text-[#5F5A52]">01. Career Track</p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#1A1816] mt-2">
                Professional Experience
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#5F5A52] max-w-[34ch]">
                B2B key-account development, executive client pitching, and commercial pipeline
                execution across enterprise and luxury sectors.
              </p>
            </div>

            <div className="lg:col-span-8 divide-y divide-[#E5DDD0]">
              {NINA_PROFILE.experience.map((item, idx) => (
                <article
                  key={`${item.company}-${item.period}`}
                  className={idx === 0 ? 'pb-8' : 'py-8'}
                >
                  <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
                    <h3 className="text-lg font-semibold text-[#1A1816]">{item.role}</h3>
                    <span className="text-xs font-mono-tabular text-[#5F5A52] whitespace-nowrap">
                      {item.period}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[#1E3A34] mt-1">
                    {item.company} · {item.location}
                  </p>
                  <ul className="mt-3.5 space-y-2 text-sm leading-relaxed text-[#4A453E]">
                    {item.highlights.map((bullet) => (
                      <li key={bullet} className="flex items-start gap-2.5">
                        <span className="mt-2 w-1 h-1 rounded-full bg-[#8A8378] shrink-0" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Education, Skills & Languages Section */}
        <section id="education" className="py-16 border-b border-[#E5DDD0]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-4">
              <p className="text-xs font-medium text-[#5F5A52]">02. Credentials</p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#1A1816] mt-2">
                Education & Expertise
              </h2>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-10">
              {/* Academic Background */}
              <div>
                <h3 className="text-sm font-semibold text-[#1A1816] pb-3 border-b border-[#E5DDD0]">
                  Academic Track
                </h3>
                <div className="mt-5 space-y-6">
                  {NINA_PROFILE.education.map((edu) => (
                    <div key={edu.institution}>
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="text-sm font-semibold text-[#1A1816]">{edu.degree}</p>
                        <span className="text-xs font-mono-tabular text-[#5F5A52] shrink-0">
                          {edu.period}
                        </span>
                      </div>
                      <p className="text-xs text-[#1E3A34] font-medium mt-0.5">
                        {edu.institution} · {edu.location}
                      </p>
                      <p className="text-xs text-[#5F5A52] mt-1">{edu.program}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Skills, Certifications & Languages */}
              <div className="space-y-8">
                <div>
                  <h3 className="text-sm font-semibold text-[#1A1816] pb-3 border-b border-[#E5DDD0]">
                    Core Competencies & Tools
                  </h3>
                  <ul className="mt-4 grid grid-cols-1 gap-2 text-sm text-[#4A453E]">
                    {NINA_PROFILE.skills.map((skill) => (
                      <li key={skill}>{skill}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-[#1A1816] pb-3 border-b border-[#E5DDD0]">
                    Nina’s Spoken Languages
                  </h3>
                  <div className="mt-4 space-y-2">
                    {NINA_PROFILE.ninaLanguages.map((lang) => (
                      <div
                        key={lang.language}
                        className="flex items-center justify-between text-sm"
                      >
                        <span className="text-[#1A1816] font-medium">{lang.language}</span>
                        <span className="text-xs text-[#5F5A52]">{lang.level}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Contact & Direct CV Download Section */}
        <section id="contact" className="py-16">
          <div className="rounded-2xl bg-[#F3EDE3]/70 border border-[#E5DDD0] p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div>
              <p className="text-xs font-medium text-[#5F5A52]">03. Direct Inquiries</p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#1A1816] mt-2">
                Connect with Nina Serafim
              </h2>
              <p className="mt-3 text-sm text-[#4A453E] max-w-[48ch] leading-relaxed">
                Available for B2B business engineering initiatives, enterprise account partnerships,
                and international commercial opportunities.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#1A1816]">
                <a
                  href={`mailto:${NINA_PROFILE.email}`}
                  className="inline-flex items-center gap-2 hover:text-[#1E3A34] transition-colors"
                >
                  <Mail className="w-4 h-4 text-[#5F5A52]" />
                  <span>{NINA_PROFILE.email}</span>
                </a>
                <a
                  href="tel:+33783102181"
                  className="inline-flex items-center gap-2 font-mono-tabular hover:text-[#1E3A34] transition-colors"
                >
                  <Phone className="w-4 h-4 text-[#5F5A52]" />
                  <span>{NINA_PROFILE.phone}</span>
                </a>
                <a
                  href={NINA_PROFILE.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-[#1E3A34] transition-colors"
                >
                  <span>{NINA_PROFILE.linkedinLabel}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setCvModalOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-[#D8CFC0] bg-[#FAF7F2] text-sm font-medium text-[#1A1816] hover:bg-[#EAE2D3] transition-colors cursor-pointer whitespace-nowrap"
              >
                <FileText className="w-4 h-4" />
                <span>Preview CV</span>
              </button>
              <a
                href={NINA_PROFILE.cvUrl}
                download="CV_Nina_SERAFIM.pdf"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#1E3A34] text-sm font-medium text-[#FAF7F2] hover:bg-[#162C27] transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>Download PDF</span>
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E5DDD0] py-8">
        <div className="max-w-[1200px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5F5A52]">
          <span>Nina Serafim · Business Engineering Portfolio</span>
          <span>Teddy Voice Concierge · ES · FR · EN · PT · ZH</span>
        </div>
      </footer>

      {/* CV Document Lightbox Modal */}
      <AnimatePresence>
        {cvModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-[#1A1816]/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
            onClick={() => setCvModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 8 }}
              transition={{ duration: 0.2, ease: SMOOTH_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl h-[86vh] bg-[#FAF7F2] border border-[#E5DDD0] rounded-2xl flex flex-col overflow-hidden shadow-xl"
            >
              <div className="px-6 py-4 border-b border-[#E5DDD0] flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#1A1816]">
                    Curriculum Vitae — Nina Serafim
                  </p>
                  <p className="text-xs text-[#5F5A52]">
                    Ingénieure d’affaires · ESCE International Business School
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={NINA_PROFILE.cvUrl}
                    download="CV_Nina_SERAFIM.pdf"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1E3A34] text-[#FAF7F2] text-xs font-medium hover:bg-[#162C27] transition-colors whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setCvModalOpen(false)}
                    aria-label="Close CV preview"
                    className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E5DDD0] text-[#1A1816] hover:bg-[#F3EDE3] transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="flex-1 bg-[#EAE4D8]">
                <iframe
                  src={NINA_PROFILE.cvUrl}
                  title="Nina Serafim CV"
                  className="w-full h-full border-0"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
