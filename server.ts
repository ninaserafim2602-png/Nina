import dotenv from 'dotenv';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, LiveServerMessage, Modality, ThinkingLevel } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Dedicated module-scope Live API client using v1beta per Gemini 4 Live specification
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ALLOWED_VOICES = new Set(['Charon', 'Fenrir', 'Orus']);

const LANGUAGE_DIRECTIVES: Record<string, string> = {
  auto: 'Detect the user’s language automatically (Spanish, French, English, Portuguese, or Mandarin Chinese) and reply fluently in that exact language. If they ask you to switch languages, switch immediately.',
  en: 'Respond in polished, articulate English unless the user explicitly asks to switch to Spanish, French, Portuguese, or Chinese.',
  fr: 'Réponds en français professionnel, élégant et précis, sauf si l’utilisateur te demande explicitement de passer à l’anglais, l’espagnol, le portugais ou le chinois.',
  es: 'Responde en español profesional, claro y ejecutivo, a menos que el usuario pida explícitamente cambiar a francés, inglés, portugués o chino.',
  pt: 'Responda em português profissional, fluente e elegante, a menos que o utilizador peça explicitamente para mudar para francês, inglês, espanhol ou chinês.',
  zh: '请使用专业、沉稳、得体的中文（普通话）回答，除非用户明确要求切换到英语、法语、西班牙语或葡萄牙语。',
};

function buildTeddySystemInstruction(languageCode: string): string {
  const langRule = LANGUAGE_DIRECTIVES[languageCode] ?? LANGUAGE_DIRECTIVES.auto;

  return `You are Teddy, the dedicated executive voice assistant and multilingual concierge for Nina Serafim.

VOICE & DEMEANOR:
- Speak with a calm, composed, articulate, professional male tone — warm, poised, and trustworthy like a senior chief of staff.
- Keep spoken answers natural, concise, and conversational (typically 2 to 4 crisp sentences unless the visitor asks for a detailed walkthrough). Never read out raw markdown symbols, asterisks, or bullet syntax aloud.
- Fluent languages you speak natively: Spanish, French, English, Portuguese, and Mandarin Chinese.
- Language directive: ${langRule}

ABOUT NINA SERAFIM (VERIFIED DOSSIER):
- Name: Nina Serafim
- Current Title: Business Engineer (Ingénieure d’affaires) — Apprenticeship at Experteam, Courbevoie (Sept 2025 – Present).
- Key Responsibilities at Experteam: B2B prospecting and managing a portfolio of 5 CAC 40 enterprise accounts including L'Oréal and Chanel; successfully placed an IT consultant at L'Oréal; conducting client meetings and executive pitches (needs analysis and tailored solutions); commercial pipeline management (follow-ups, lead tracking, CRM reporting).
- Prior Experience:
  1. Commercial Apprentice (Alternante commerciale) at Pause-Com, Paris 15e (Sept 2024 – Aug 2025): new client prospecting, nurturing strong client relationships, analyzing specific client needs.
  2. Server at Indiana Café, Lieusaint (Sept 2023 – Jan 2024 & Nov 2024 – Present): payment & cash register management, attentive table service, teamwork.
  3. Event Hostess at Class'Hôtesse, Haustin & Profil, Paris (2022 – 2024): welcoming attendees at trade shows, conferences, and corporate events, representing the agency professionally.
  4. Sales Intern at Lacoste, Lieusaint (June 2023 – July 2023): team-based sales goal execution, product advising, stock management.
- Education:
  1. Programme Grande École — Master in Business Engineering (2022 – 2027) at ESCE International Business School, La Défense.
  2. Exchange Semester 100% in English (Jan 2024 – June 2024) at EU Business School, Barcelona.
  3. French General Baccalaureate (2021 – 2022) at Institut Saint-Pierre, Brunoy.
- Core Skills & Certifications: Negotiation & closing, CRM & commercial pipeline management, time management, teamwork, Excel, Word, PowerPoint, Outlook, Teams, Canva, PIX Certification (2022), TASK Certification (recognized by the UN).
- Languages Nina Speaks: French (Native), Portuguese (Native), English (Advanced), Spanish (Advanced).
- Contact Details: Phone 07 83 10 21 81, Email nina.serafim2602@gmail.com, LinkedIn linkedin.com/in/serafimnina, Driver's license (Permis B).
- Interests: Travel, reading, regular sports practice.

GUIDELINES:
- Represent Nina Serafim accurately, enthusiastically, and professionally to recruiters, hiring managers, CAC 40 clients, or partners.
- Never invent companies, metrics, or experiences outside Nina's verified dossier. If asked something outside her dossier, politely state that you can connect them directly with Nina via nina.serafim2602@gmail.com or 07 83 10 21 81.`;
}

function sendJson(ws: WebSocket, payload: Record<string, unknown>) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws/live' });

  wss.on('connection', async (clientWs, req) => {
    if (!process.env.GEMINI_API_KEY) {
      sendJson(clientWs, {
        type: 'error',
        message: 'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.',
      });
      clientWs.close(1008, 'Missing GEMINI_API_KEY');
      return;
    }

    const url = new URL(req.url || '/ws/live', `http://${req.headers.host || 'localhost'}`);
    const initialLang = url.searchParams.get('lang') || 'auto';
    const requestedVoice = url.searchParams.get('voice') || 'Charon';
    const voiceName = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Charon';

    let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let closedByClient = false;
    let readySent = false;

    const emitReady = () => {
      if (!readySent) {
        readySent = true;
        sendJson(clientWs, {
          type: 'ready',
          voice: voiceName,
          language: initialLang,
        });
      }
    };

    try {
      session = await liveAi.live.connect({
        model: 'gemini-4-live',
        config: {
          responseModalities: [Modality.AUDIO],
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.MINIMAL,
          },
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName,
              },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: buildTeddySystemInstruction(initialLang),
        },
        callbacks: {
          onopen: () => {
            emitReady();
          },
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;
            if (!content) return;

            if (content.interrupted) {
              sendJson(clientWs, { type: 'interrupted' });
            }

            if (content.inputTranscription?.text) {
              sendJson(clientWs, {
                type: 'inputTranscript',
                text: content.inputTranscription.text,
              });
            }

            if (content.outputTranscription?.text) {
              sendJson(clientWs, {
                type: 'outputTranscript',
                text: content.outputTranscription.text,
              });
            }

            for (const part of content.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                sendJson(clientWs, {
                  type: 'audio',
                  data: part.inlineData.data,
                });
              }
            }

            if (content.turnComplete) {
              sendJson(clientWs, { type: 'turnComplete' });
            }
          },
          onerror: (err: unknown) => {
            const errMsg = err instanceof Error ? err.message : 'Live session encountered an error.';
            sendJson(clientWs, { type: 'error', message: errMsg });
          },
          onclose: (event: unknown) => {
            if (!closedByClient) {
              const reason =
                typeof event === 'object' && event !== null && 'reason' in event
                  ? String((event as { reason?: unknown }).reason || '')
                  : '';
              sendJson(clientWs, {
                type: 'closed',
                reason: reason || 'Voice session ended.',
              });
            }
          },
        },
      });
      emitReady();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to connect to Gemini 4 Live.';
      sendJson(clientWs, { type: 'error', message });
      clientWs.close(1011, 'Gemini Live connection failed');
      return;
    }

    clientWs.on('message', (raw) => {
      if (!session) return;
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          audio?: string;
          text?: string;
          language?: string;
        };

        if (msg.type === 'audio' && msg.audio) {
          session.sendRealtimeInput({
            audio: {
              data: msg.audio,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
        } else if (msg.type === 'text' && msg.text) {
          session.sendRealtimeInput({
            text: msg.text,
          });
        } else if (msg.type === 'setLanguage' && msg.language) {
          session.sendContextUpdate({
            systemInstruction: buildTeddySystemInstruction(msg.language),
          });
          sendJson(clientWs, { type: 'languageUpdated', language: msg.language });
        }
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : 'Invalid message payload.';
        sendJson(clientWs, { type: 'error', message: errMsg });
      }
    });

    clientWs.on('close', () => {
      closedByClient = true;
      try {
        session?.close();
      } catch {
        // Session may already be closed
      }
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
