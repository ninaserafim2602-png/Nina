export type SupportedLanguage = 'auto' | 'en' | 'fr' | 'es' | 'pt' | 'zh';

export interface LanguageOption {
  code: SupportedLanguage;
  label: string;
  nativeLabel: string;
  greetingPrompt: string;
}

export const TEDDY_LANGUAGES: LanguageOption[] = [
  {
    code: 'auto',
    label: 'Auto-Detect',
    nativeLabel: 'Multilingual',
    greetingPrompt: 'Introduce yourself briefly as Teddy, Nina Serafim’s executive voice assistant, and offer to speak in English, French, Spanish, Portuguese, or Chinese.',
  },
  {
    code: 'en',
    label: 'English',
    nativeLabel: 'English',
    greetingPrompt: 'Greet me in English as Teddy, Nina Serafim’s executive voice concierge, and summarize her CAC 40 business engineering experience.',
  },
  {
    code: 'fr',
    label: 'French',
    nativeLabel: 'Français',
    greetingPrompt: 'Présente-toi brièvement en français en tant que Teddy, l’assistant vocal de Nina Serafim, et résume son parcours chez Experteam et à l’ESCE.',
  },
  {
    code: 'es',
    label: 'Spanish',
    nativeLabel: 'Español',
    greetingPrompt: 'Preséntate brevemente en español como Teddy, el asistente ejecutivo de voz de Nina Serafim, y comenta su experiencia comercial y formación.',
  },
  {
    code: 'pt',
    label: 'Portuguese',
    nativeLabel: 'Português',
    greetingPrompt: 'Apresente-se brevemente em português como Teddy, assistente executivo de voz da Nina Serafim, destacando a sua experiência com contas do CAC 40.',
  },
  {
    code: 'zh',
    label: 'Chinese',
    nativeLabel: '中文',
    greetingPrompt: '请用专业沉稳的中文简要自我介绍：你是 Nina Serafim 的语音助手 Teddy，并概括她的商务工程背景与核心经验。',
  },
];

export interface VoiceToneOption {
  id: string;
  label: string;
  timbre: string;
}

export const TEDDY_VOICE_TONES: VoiceToneOption[] = [
  { id: 'Charon', label: 'Charon', timbre: 'Deep Executive Baritone' },
  { id: 'Fenrir', label: 'Fenrir', timbre: 'Warm Measured Advisor' },
  { id: 'Orus', label: 'Orus', timbre: 'Crisp Diplomatic Lead' },
];

export interface ExperienceItem {
  role: string;
  company: string;
  location: string;
  period: string;
  highlights: string[];
}

export interface EducationItem {
  degree: string;
  program: string;
  institution: string;
  location: string;
  period: string;
}

export const NINA_PROFILE = {
  fullName: 'Nina Serafim',
  title: 'Business Engineer · Ingénieure d’Affaires',
  subtitle: 'Master in Business Engineering · ESCE La Défense · CAC 40 Account Management',
  location: 'Paris & La Défense, France',
  phone: '07 83 10 21 81',
  email: 'nina.serafim2602@gmail.com',
  linkedin: 'https://www.linkedin.com/in/serafimnina',
  linkedinLabel: 'linkedin.com/in/serafimnina',
  license: 'Driver’s License (Permis B)',
  cvUrl: '/assets/aistudio/CV_Nina_SERAFIM_FR_816bf8f4.pdf',
  keyMetrics: [
    { value: '5', label: 'CAC 40 Accounts Managed' },
    { value: '4', label: 'Languages Spoken by Nina' },
    { value: '5', label: 'Languages Spoken by Teddy' },
    { value: '2027', label: 'Master Grande École Class' },
  ],
  experience: [
    {
      role: 'Business Engineer (Apprenticeship)',
      company: 'Experteam',
      location: 'Courbevoie',
      period: 'Sept 2025 — Present',
      highlights: [
        'B2B prospecting and management of a portfolio of 5 CAC 40 accounts, including L’Oréal and Chanel.',
        'Successful placement of an IT consultant at L’Oréal.',
        'Client meetings and executive pitches: needs qualification and tailored technical-commercial proposals.',
        'Full commercial pipeline governance: follow-ups, lead tracking, and CRM reporting.',
      ],
    },
    {
      role: 'Commercial Apprentice',
      company: 'Pause-Com',
      location: 'Paris 15e',
      period: 'Sept 2024 — Aug 2025',
      highlights: [
        'Outbound prospecting for new accounts and building long-term client relationships.',
        'Discovery and analysis of client-specific operational requirements.',
      ],
    },
    {
      role: 'Server & Guest Service',
      company: 'Indiana Café',
      location: 'Lieusaint',
      period: 'Sept 2023 — Jan 2024 · Nov 2024 — Present',
      highlights: [
        'Cash register and payment operations in a high-volume hospitality environment.',
        'Consistent table service and coordinated team execution.',
      ],
    },
    {
      role: 'Corporate Event Hostess',
      company: 'Class’Hôtesse, Haustin & Profil',
      location: 'Paris',
      period: '2022 — 2024',
      highlights: [
        'Executive guest reception at trade shows, conferences, and corporate events.',
        'Professional brand representation and high-touch public engagement.',
      ],
    },
    {
      role: 'Sales Intern',
      company: 'Lacoste',
      location: 'Lieusaint',
      period: 'June 2023 — July 2023',
      highlights: [
        'Collaborative floor execution to hit retail revenue targets.',
        'Client product advising and boutique inventory management.',
      ],
    },
  ] as ExperienceItem[],
  education: [
    {
      degree: 'Master in Business Engineering',
      program: 'Programme Grande École',
      institution: 'ESCE International Business School',
      location: 'La Défense',
      period: '2022 — 2027',
    },
    {
      degree: 'International Exchange Semester (100% in English)',
      program: 'Global Business Curriculum',
      institution: 'EU Business School',
      location: 'Barcelona',
      period: 'Jan 2024 — June 2024',
    },
    {
      degree: 'French General Baccalaureate',
      program: 'Secondary Honours',
      institution: 'Institut Saint-Pierre',
      location: 'Brunoy',
      period: '2021 — 2022',
    },
  ] as EducationItem[],
  skills: [
    'B2B Prospecting & Closing',
    'CRM & Pipeline Governance',
    'CAC 40 Key Account Pitching',
    'Excel, Word, PowerPoint, Outlook',
    'Microsoft Teams & Canva',
    'PIX Certification (2022)',
    'TASK Certification (UN-Recognized)',
    'Time Management & Teamwork',
  ],
  ninaLanguages: [
    { language: 'French', level: 'Native' },
    { language: 'Portuguese', level: 'Native' },
    { language: 'English', level: 'Advanced' },
    { language: 'Spanish', level: 'Advanced' },
  ],
  interests: ['International Travel', 'Reading', 'Regular Sports Practice'],
};
