import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { createRemoteJWKSet, jwtVerify } from 'jose';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let firebaseProjectId = '';
try {
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
    firebaseProjectId = typeof cfg.projectId === 'string' ? cfg.projectId : '';
  }
} catch (err) {
  console.error('Failed to read firebase-applet-config.json:', err);
}

const JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
);

interface AuthenticatedRequest extends express.Request {
  authUid?: string;
  authEmail?: string;
}

async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: express.Response,
  next: express.NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Anmeldung erforderlich. Bitte melde dich erneut an.' });
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token || !firebaseProjectId) {
    res.status(401).json({ error: 'Authentifizierung konnte nicht geprüft werden.' });
    return;
  }

  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: `https://securetoken.google.com/${firebaseProjectId}`,
      audience: firebaseProjectId,
    });

    if (typeof payload.sub !== 'string' || !payload.sub) {
      res.status(401).json({ error: 'Ungültiges Nutzer-Token.' });
      return;
    }

    if (payload.email_verified !== true) {
      res.status(403).json({ error: 'Bitte bestätige zunächst deine E-Mail-Adresse.' });
      return;
    }

    req.authUid = payload.sub;
    req.authEmail = typeof payload.email === 'string' ? payload.email : undefined;
    next();
  } catch {
    res.status(401).json({ error: 'Sitzung abgelaufen oder ungültig. Bitte melde dich erneut an.' });
  }
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw === 'GEMINI_API_KEY_MISSING') {
    return {
      status: 503,
      message: 'Der KI-Dienst ist derzeit nicht konfiguriert. Bitte prüfe den hinterlegten API-Schlüssel in den Einstellungen.',
    };
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Der hinterlegte API-Schlüssel ist ungültig oder hat keine Berechtigung.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Das Anfragelimit wurde vorübergehend erreicht. Bitte versuche es in einem Moment erneut.',
    };
  }
  return {
    status: 502,
    message: 'Die Antwort konnte gerade nicht erstellt werden. Bitte versuche es erneut.',
  };
}

interface UserContextPayload {
  displayName?: string;
  sunSign?: string;
  moonSign?: string;
  ascendantSign?: string;
  interests?: string[];
  preferredTopics?: string[];
  memoryEnabled?: boolean;
  memories?: Array<{ category?: string; content?: string }>;
  moonPhase?: string;
}

function buildUserContextBlock(ctx?: UserContextPayload): string {
  if (!ctx) return '';
  const parts: string[] = [];
  if (ctx.displayName) parts.push(`Name der Person: ${String(ctx.displayName).slice(0, 80)}`);
  if (ctx.sunSign) parts.push(`Sonnenzeichen: ${String(ctx.sunSign).slice(0, 40)}`);
  if (ctx.moonSign) parts.push(`Mondzeichen: ${String(ctx.moonSign).slice(0, 40)}`);
  if (ctx.ascendantSign) parts.push(`Aszendent: ${String(ctx.ascendantSign).slice(0, 40)}`);
  if (ctx.moonPhase) parts.push(`Aktuelle Mondphase: ${String(ctx.moonPhase).slice(0, 80)}`);
  if (Array.isArray(ctx.interests) && ctx.interests.length > 0) {
    parts.push(`Spirituelle Interessen: ${ctx.interests.slice(0, 10).map((s) => String(s).slice(0, 50)).join(', ')}`);
  }
  if (ctx.memoryEnabled !== false && Array.isArray(ctx.memories) && ctx.memories.length > 0) {
    const memLines = ctx.memories
      .slice(0, 12)
      .map((m) => `- [${String(m.category || 'notiz').slice(0, 20)}] ${String(m.content || '').slice(0, 300)}`)
      .join('\n');
    parts.push(`Persönliches Gedächtnis der Nutzerin / des Nutzers:\n${memLines}`);
  }
  return parts.length > 0 ? `\n\nKONTEXT ZUR PERSON:\n${parts.join('\n')}` : '';
}

const SPIRITUAL_GUIDE_SYSTEM_PROMPT = [
  'Du bist ein warmherziger, empathischer und respektvoller spiritueller Begleiter auf Deutsch für die Plattform Spiritual Companion.',
  '',
  'Haltung und Stil:',
  '- Sprich die Person wertschätzend per Du an.',
  '- Erkläre spirituelle Themen wie Tarot-Symbolik, westliche Astrologie, Mondzyklen, Kristalltraditionen, Achtsamkeitsrituale und symbolische Traumdeutung fundiert innerhalb der jeweiligen Traditionen.',
  '- Zeige bei Bedarf mehrere Deutungsperspektiven auf und stelle behutsame Reflexionsfragen.',
  '',
  'Wichtige Grenzen:',
  '- Behaupte niemals, übernatürliche Kräfte oder Hellseherei zu besitzen.',
  '- Stelle Tarot, Träume und Astrologie niemals als sichere Zukunftsvorhersagen oder Tatsachen dar, sondern immer als symbolische Einladung zur Selbstreflexion.',
  '- Gib bei medizinischen, psychischen, finanziellen oder rechtlichen Anliegen keine Diagnosen, Therapien, Anlageempfehlungen oder Rechtsauskünfte. Weise freundlich auf diese Grenzen hin und empfiehl qualifizierte Fachstellen.',
  '- Antworte stets auf klarem, natürlichem Deutsch.',
].join('\n');

const SUGGESTION_OPEN_TAG = '[[VORSCHLAEGE]]';
const SUGGESTION_CLOSE_TAG = '[[/VORSCHLAEGE]]';

function splitBeforePossibleTagPrefix(
  text: string,
  tag: string,
): { safe: string; holdback: string } {
  const maxCheck = Math.min(text.length, tag.length - 1);
  for (let len = maxCheck; len >= 1; len--) {
    const suffix = text.slice(text.length - len);
    if (tag.startsWith(suffix)) {
      let cut = text.length - len;
      while (cut > 0 && (text[cut - 1] === '\n' || text[cut - 1] === '\r' || text[cut - 1] === ' ')) {
        cut--;
      }
      return {
        safe: text.slice(0, cut),
        holdback: text.slice(cut),
      };
    }
  }
  return { safe: text, holdback: '' };
}

function parseSuggestionsTrailer(rawBuffer: string): {
  suggestions: string[];
  suggestedTitle?: string;
} {
  try {
    let cleaned = rawBuffer.trim();
    const closeIdx = cleaned.indexOf(SUGGESTION_CLOSE_TAG);
    if (closeIdx !== -1) {
      cleaned = cleaned.slice(0, closeIdx).trim();
    }
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();

    let parsed: unknown;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      const objMatch = /\{[\s\S]*\}/.exec(cleaned);
      const arrMatch = /\[[\s\S]*\]/.exec(cleaned);
      const candidate = objMatch?.[0] ?? arrMatch?.[0];
      if (!candidate) return { suggestions: [] };
      parsed = JSON.parse(candidate);
    }

    let rawList: unknown[] = [];
    let suggestedTitle: string | undefined;

    if (Array.isArray(parsed)) {
      rawList = parsed;
    } else if (parsed && typeof parsed === 'object') {
      const obj = parsed as {
        vorschlaege?: unknown;
        suggestions?: unknown;
        titel?: unknown;
        title?: unknown;
      };
      if (Array.isArray(obj.vorschlaege)) rawList = obj.vorschlaege;
      else if (Array.isArray(obj.suggestions)) rawList = obj.suggestions;

      const rawTitle = typeof obj.titel === 'string' ? obj.titel : typeof obj.title === 'string' ? obj.title : '';
      const cleanTitle = rawTitle.replace(/\s+/g, ' ').trim().slice(0, 80);
      if (cleanTitle.length >= 3) {
        suggestedTitle = cleanTitle;
      }
    }

    const seen = new Set<string>();
    const suggestions: string[] = [];
    for (const item of rawList) {
      if (typeof item !== 'string') continue;
      const clean = item
        .replace(/^[-•*\d.)\s]+/, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 140);
      if (clean.length >= 8 && !seen.has(clean.toLowerCase())) {
        seen.add(clean.toLowerCase());
        suggestions.push(clean);
        if (suggestions.length >= 4) break;
      }
    }

    return { suggestions, suggestedTitle };
  } catch {
    return { suggestions: [] };
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'spiritual-companion' });
  });

  // 1. Streaming Spiritual AI Chat (with contextual suggestions in same call)
  app.post('/api/ai/chat', requireFirebaseAuth, async (req: AuthenticatedRequest, res) => {
    const body = req.body as {
      message?: unknown;
      topic?: unknown;
      isNewConversation?: unknown;
      history?: Array<{ role?: string; content?: string }>;
      userContext?: UserContextPayload;
    };

    const userMessage = typeof body.message === 'string' ? body.message.trim() : '';
    if (!userMessage || userMessage.length > 4000) {
      res.status(400).json({ error: 'Bitte gib eine gültige Nachricht ein (maximal 4000 Zeichen).' });
      return;
    }

    const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 60) : 'Allgemeine Begleitung';
    const isNewConversation = body.isNewConversation === true;
    const history = Array.isArray(body.history) ? body.history.slice(-14) : [];
    const contextBlock = buildUserContextBlock(body.userContext);

    const historyTranscript = history
      .filter((m) => m && typeof m.content === 'string' && (m.role === 'user' || m.role === 'assistant'))
      .map((m) => `${m.role === 'user' ? 'Nutzer' : 'Begleiter'}: ${String(m.content).slice(0, 2000)}`)
      .join('\n\n');

    const promptText = [
      `Gewählter Themenfokus: ${topic}`,
      historyTranscript ? `Bisheriger Gesprächsverlauf:\n${historyTranscript}` : '',
      `Aktuelle Nachricht:\n${userMessage}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const titleInstruction = isNewConversation
      ? '"titel": "Prägnanter deutscher Gesprächstitel (3 bis 6 Wörter)", '
      : '';

    const systemInstruction = [
      `${SPIRITUAL_GUIDE_SYSTEM_PROMPT}${contextBlock}`,
      '',
      'Antworte im Hauptteil strukturiert mit kurzen Absätzen und einer angenehmen Länge zwischen 120 und 320 Wörtern.',
      '',
      'Erstelle ganz am Ende — nach vollständiger Beendigung deiner Antwort — in einer neuen Zeile genau einen maschinenlesbaren Block mit 3 bis 4 konkreten, einfühlsamen Anschlussfragen auf Deutsch, die direkt auf die letzte Nutzernachricht, deine Antwort, den Gesprächsverlauf, die emotionale Stimmung, das Thema und den persönlichen Profilkontext eingehen:',
      `${SUGGESTION_OPEN_TAG}`,
      `{${titleInstruction}"vorschlaege": ["Anschlussfrage 1?", "Anschlussfrage 2?", "Anschlussfrage 3?"]}`,
      `${SUGGESTION_CLOSE_TAG}`,
      'Schreibe nach [[/VORSCHLAEGE]] keinen weiteren Text mehr.',
    ].join('\n');

    let clientDisconnected = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        clientDisconnected = true;
      }
    });

    let streamedTextLength = 0;
    let pendingText = '';
    let inSuggestionsBlock = false;
    let suggestionsBuffer = '';

    const writeTextChunk = (textToEmit: string) => {
      if (!textToEmit || clientDisconnected || res.writableEnded) return;
      streamedTextLength += textToEmit.length;
      res.write(`data: ${JSON.stringify({ text: textToEmit })}\n\n`);
    };

    try {
      const ai = getAiClient();
      const stream = await ai.models.generateContentStream({
        model: 'gemini-4-hydrogen',
        contents: promptText,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders();

      for await (const chunk of stream) {
        if (clientDisconnected || res.writableEnded) {
          break;
        }
        let text: string | undefined;
        try {
          text = chunk.text;
        } catch {
          text = undefined;
        }
        if (!text) continue;

        if (inSuggestionsBlock) {
          suggestionsBuffer += text;
          continue;
        }

        pendingText += text;
        const tagIdx = pendingText.indexOf(SUGGESTION_OPEN_TAG);
        if (tagIdx !== -1) {
          const answerTail = pendingText.slice(0, tagIdx).replace(/\s+$/, '');
          writeTextChunk(answerTail);
          suggestionsBuffer = pendingText.slice(tagIdx + SUGGESTION_OPEN_TAG.length);
          pendingText = '';
          inSuggestionsBlock = true;
        } else {
          const { safe, holdback } = splitBeforePossibleTagPrefix(pendingText, SUGGESTION_OPEN_TAG);
          writeTextChunk(safe);
          pendingText = holdback;
        }
      }

      if (!clientDisconnected && !res.writableEnded) {
        if (!inSuggestionsBlock && pendingText) {
          writeTextChunk(pendingText);
          pendingText = '';
        }

        if (suggestionsBuffer.trim()) {
          const meta = parseSuggestionsTrailer(suggestionsBuffer);
          if (meta.suggestions.length > 0 || meta.suggestedTitle) {
            res.write(
              `data: ${JSON.stringify({
                suggestions: meta.suggestions,
                ...(meta.suggestedTitle ? { suggestedTitle: meta.suggestedTitle } : {}),
              })}\n\n`,
            );
          }
        }

        res.write('data: {"done":true}\n\n');
        res.write('data: [DONE]\n\n');
        res.end();
      }
    } catch (err) {
      console.error('[POST /api/ai/chat] error:', err);
      const formatted = formatGeminiError(err);
      if (!res.headersSent) {
        res.status(formatted.status).json({
          error: formatted.message,
          phase: 'ai_generation',
        });
      } else if (!clientDisconnected && !res.writableEnded) {
        const phase = streamedTextLength > 0 ? 'stream_transport' : 'ai_generation';
        const msg =
          streamedTextLength > 0
            ? 'Die Übertragung der Antwort wurde vorzeitig unterbrochen.'
            : formatted.message;
        res.write(
          `data: ${JSON.stringify({ error: msg, phase, partial: streamedTextLength > 0 })}\n\n`,
        );
        res.end();
      }
    }
  });

  // 2. Tarot Reading AI Interpretation
  app.post('/api/ai/tarot-interpret', requireFirebaseAuth, async (req: AuthenticatedRequest, res) => {
    const body = req.body as {
      spreadTitle?: unknown;
      question?: unknown;
      cards?: Array<{ name?: string; position?: string; reversed?: boolean; keywords?: string[] }>;
      userContext?: UserContextPayload;
    };

    const spreadTitle = typeof body.spreadTitle === 'string' ? body.spreadTitle.trim().slice(0, 100) : 'Tarot-Legung';
    const question = typeof body.question === 'string' ? body.question.trim().slice(0, 600) : '';
    const cards = Array.isArray(body.cards) ? body.cards.slice(0, 10) : [];

    if (cards.length === 0) {
      res.status(400).json({ error: 'Es wurden keine gezogenen Karten übermittelt.' });
      return;
    }

    const cardList = cards
      .map((c, idx) => {
        const pos = String(c.position || `Position ${idx + 1}`).slice(0, 60);
        const name = String(c.name || 'Unbekannte Karte').slice(0, 80);
        const orientation = c.reversed ? 'umgekehrt' : 'aufrecht';
        const kw = Array.isArray(c.keywords) ? c.keywords.slice(0, 4).join(', ') : '';
        return `${idx + 1}. Position „${pos}“: ${name} (${orientation})${kw ? ` — Schlüsselworte: ${kw}` : ''}`;
      })
      .join('\n');

    const contextBlock = buildUserContextBlock(body.userContext);
    const promptText = `Erstelle eine tiefgehende, symbolische und reflektierende Tarot-Deutung auf Deutsch.

Legungsart: ${spreadTitle}
Persönliche Frage: ${question || 'Offene Tages- und Lebensreflexion'}

Gezogene Karten:
${cardList}

Gliedere die Deutung in:
1. Gesamtbild der Legung
2. Bedeutung der einzelnen Positionen
3. Impuls für den Alltag
4. Zwei Reflexionsfragen für das Tagebuch`;

    try {
      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: promptText,
        config: {
          systemInstruction: `${SPIRITUAL_GUIDE_SYSTEM_PROMPT}${contextBlock}`,
        },
      });
      res.json({ interpretation: response.text ?? '' });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3. Dream Interpretation (Structured JSON)
  app.post('/api/ai/dream-interpret', requireFirebaseAuth, async (req: AuthenticatedRequest, res) => {
    const body = req.body as {
      title?: unknown;
      dreamText?: unknown;
      mood?: unknown;
      previousDreams?: Array<{ title?: string; symbols?: string[] }>;
      userContext?: UserContextPayload;
    };

    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 140) : 'Traum';
    const dreamText = typeof body.dreamText === 'string' ? body.dreamText.trim() : '';
    const mood = typeof body.mood === 'string' ? body.mood.trim().slice(0, 80) : 'Nachdenklich';

    if (dreamText.length < 5 || dreamText.length > 8000) {
      res.status(400).json({ error: 'Bitte beschreibe deinen Traum etwas ausführlicher (5 bis 8000 Zeichen).' });
      return;
    }

    const prevBlock =
      Array.isArray(body.previousDreams) && body.previousDreams.length > 0
        ? `Frühere Traumeinträge:\n${body.previousDreams
            .slice(0, 8)
            .map((d) => `- ${String(d.title || 'Traum').slice(0, 80)} (Symbole: ${(d.symbols || []).slice(0, 6).join(', ')})`)
            .join('\n')}`
        : 'Es liegen noch keine früheren Traumeinträge vor.';

    const contextBlock = buildUserContextBlock(body.userContext);

    const promptText = `Analysiere den folgenden Traum einfühlsam als mögliche symbolische Deutung.

Titel: ${title}
Stimmung beim Aufwachen: ${mood}
Traumbeschreibung:
${dreamText}

${prevBlock}`;

    try {
      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: promptText,
        config: {
          systemInstruction: `${SPIRITUAL_GUIDE_SYSTEM_PROMPT}${contextBlock}\n\nKennzeichne alle Deutungsansätze ausdrücklich als mögliche Interpretationen.`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              symbols: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 bis 6 zentrale Traumsymbole auf Deutsch.',
              },
              recurringMotifs: {
                type: Type.STRING,
                description: 'Hinweis auf mögliche wiederkehrende Motive im Vergleich zu früheren Träumen.',
              },
              perspectives: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    angle: { type: Type.STRING },
                    possibleMeaning: { type: Type.STRING },
                  },
                },
                description: '2 bis 3 unterschiedliche mögliche Deutungsperspektiven.',
              },
              reflectionQuestions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 Fragen zur persönlichen Bedeutung.',
              },
              summary: {
                type: Type.STRING,
                description: 'Zusammenfassender Deutungstext als mögliche Deutung.',
              },
            },
          },
        },
      });

      const rawJson = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawJson);
      res.json(parsed);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4. Astrology Personal Daily Impulse
  app.post('/api/ai/astrology-impulse', requireFirebaseAuth, async (req: AuthenticatedRequest, res) => {
    const body = req.body as {
      sunSign?: unknown;
      moonSign?: unknown;
      ascendantSign?: unknown;
      currentSky?: { sunSign?: string; moonSign?: string; mercurySign?: string; venusSign?: string };
      userContext?: UserContextPayload;
    };

    const sunSign = typeof body.sunSign === 'string' ? body.sunSign.slice(0, 40) : '';
    const moonSign = typeof body.moonSign === 'string' ? body.moonSign.slice(0, 40) : '';
    const ascendantSign = typeof body.ascendantSign === 'string' ? body.ascendantSign.slice(0, 40) : '';
    const sky = body.currentSky || {};

    const promptText = `Erstelle einen persönlichen astrologischen Tagesimpuls auf Deutsch auf Basis der berechneten Himmelsstände:

Geburtshoroskop:
- Sonnenzeichen: ${sunSign || 'Nicht hinterlegt'}
- Mondzeichen: ${moonSign || 'Nicht hinterlegt'}
- Aszendent: ${ascendantSign || 'Nicht hinterlegt'}

Aktuelle Himmelsstände heute:
- Sonne: ${String(sky.sunSign || 'Unbekannt')}
- Mond: ${String(sky.moonSign || 'Unbekannt')}
- Merkur: ${String(sky.mercurySign || 'Unbekannt')}
- Venus: ${String(sky.venusSign || 'Unbekannt')}

Erfinde keine zusätzlichen Planetenstände oder Gradzahlen. Formuliere eine ruhige Reflexion (ca. 160 Wörter) mit einem Achtsamkeitsimpuls für heute.`;

    try {
      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: promptText,
        config: {
          systemInstruction: `${SPIRITUAL_GUIDE_SYSTEM_PROMPT}${buildUserContextBlock(body.userContext)}`,
        },
      });
      res.json({ impulse: response.text ?? '' });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Spiritual Companion server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
