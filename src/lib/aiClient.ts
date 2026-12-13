import { auth } from './firebase';
import type { MemoryItem, UserProfile } from '../types/spiritual';

export interface AiUserContext {
  displayName?: string;
  sunSign?: string;
  moonSign?: string;
  ascendantSign?: string;
  interests?: string[];
  preferredTopics?: string[];
  memoryEnabled?: boolean;
  memories?: Array<{ category: string; content: string }>;
  moonPhase?: string;
}

export function buildAiUserContext(
  profile: UserProfile | null,
  memories: MemoryItem[],
  moonPhaseLabel: string,
): AiUserContext {
  if (!profile) {
    return { moonPhase: moonPhaseLabel };
  }
  return {
    displayName: profile.displayName,
    sunSign: profile.sunSign,
    moonSign: profile.moonSign,
    ascendantSign: profile.ascendantSign,
    interests: profile.interests,
    preferredTopics: profile.preferredTopics,
    memoryEnabled: profile.memoryEnabled,
    memories: profile.memoryEnabled
      ? memories.filter((m) => m.active).map((m) => ({ category: m.category, content: m.content }))
      : [],
    moonPhase: moonPhaseLabel,
  };
}

export type ChatErrorPhase = 'ai_generation' | 'stream_transport';

export class SpiritualChatError extends Error {
  phase: ChatErrorPhase;
  partialText?: string;

  constructor(message: string, phase: ChatErrorPhase, partialText?: string) {
    super(message);
    this.name = 'SpiritualChatError';
    this.phase = phase;
    this.partialText = partialText;
  }
}

async function getAuthHeaders(forceRefresh = false): Promise<HeadersInit> {
  const user = auth.currentUser;
  if (!user) {
    throw new SpiritualChatError(
      'Bitte melde dich an, um den spirituellen KI-Begleiter zu nutzen.',
      'ai_generation',
    );
  }
  const token = await user.getIdToken(forceRefresh);
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

async function fetchWithAuthRetry(url: string, body: unknown): Promise<Response> {
  const payload = JSON.stringify(body);
  let headers = await getAuthHeaders(false);
  let response = await fetch(url, {
    method: 'POST',
    headers,
    body: payload,
  });

  if (response.status === 401 && auth.currentUser) {
    headers = await getAuthHeaders(true);
    response = await fetch(url, {
      method: 'POST',
      headers,
      body: payload,
    });
  }

  return response;
}

export interface SpiritualChatResult {
  text: string;
  suggestions: string[];
  suggestedTitle?: string;
}

export async function streamSpiritualChat(params: {
  message: string;
  topic: string;
  isNewConversation?: boolean;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  userContext: AiUserContext;
  onChunk: (chunkText: string) => void;
}): Promise<SpiritualChatResult> {
  const response = await fetchWithAuthRetry('/api/ai/chat', {
    message: params.message,
    topic: params.topic,
    isNewConversation: params.isNewConversation === true,
    history: params.history,
    userContext: params.userContext,
  });

  if (!response.ok) {
    const errBody = (await response.json().catch(() => ({}))) as {
      error?: string;
      phase?: ChatErrorPhase;
    };
    throw new SpiritualChatError(
      errBody.error || 'Die Anfrage an den KI-Begleiter ist fehlgeschlagen.',
      errBody.phase === 'stream_transport' ? 'stream_transport' : 'ai_generation',
    );
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new SpiritualChatError(
      'Der Antwort-Stream konnte nicht geöffnet werden.',
      'stream_transport',
    );
  }

  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let fullText = '';
  let receivedDone = false;
  let suggestions: string[] = [];
  let suggestedTitle: string | undefined;

  const processLine = (rawLine: string): boolean => {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith(':') || !trimmed.startsWith('data:')) {
      return false;
    }

    const payload = trimmed.slice(5).trim();
    if (!payload) return false;

    if (payload === '[DONE]') {
      receivedDone = true;
      return true;
    }

    let parsed: {
      text?: string;
      error?: string;
      done?: boolean;
      phase?: ChatErrorPhase;
      suggestions?: unknown;
      suggestedTitle?: unknown;
    };
    try {
      parsed = JSON.parse(payload) as {
        text?: string;
        error?: string;
        done?: boolean;
        phase?: ChatErrorPhase;
        suggestions?: unknown;
        suggestedTitle?: unknown;
      };
    } catch {
      // Ignore malformed/incomplete non-JSON comment lines without discarding streamed output
      return false;
    }

    if (parsed.error) {
      const hasReceivedText = fullText.trim().length > 0;
      throw new SpiritualChatError(
        parsed.error,
        hasReceivedText || parsed.phase === 'stream_transport'
          ? 'stream_transport'
          : 'ai_generation',
        hasReceivedText ? fullText : undefined,
      );
    }

    if (Array.isArray(parsed.suggestions)) {
      const cleaned = parsed.suggestions
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim())
        .slice(0, 4);
      if (cleaned.length > 0) {
        suggestions = cleaned;
      }
    }

    if (typeof parsed.suggestedTitle === 'string' && parsed.suggestedTitle.trim().length >= 3) {
      suggestedTitle = parsed.suggestedTitle.trim().slice(0, 120);
    }

    if (parsed.done) {
      receivedDone = true;
      return true;
    }

    if (typeof parsed.text === 'string' && parsed.text.length > 0) {
      fullText += parsed.text;
      params.onChunk(fullText);
    }

    return false;
  };

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (value) {
        buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
      }

      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        if (processLine(line)) {
          return { text: fullText, suggestions, suggestedTitle };
        }
      }

      if (done) {
        buffer += decoder.decode().replace(/\r\n/g, '\n');
        if (buffer.trim()) {
          for (const tailLine of buffer.split('\n')) {
            if (processLine(tailLine)) {
              return { text: fullText, suggestions, suggestedTitle };
            }
          }
        }
        break;
      }
    }
  } catch (err) {
    if (err instanceof SpiritualChatError) {
      throw err;
    }
    const hasReceivedText = fullText.trim().length > 0;
    throw new SpiritualChatError(
      hasReceivedText
        ? 'Die Verbindung wurde während der Übertragung unterbrochen. Der bereits empfangene Teil der Antwort wurde gesichert.'
        : 'Die Verbindung zum Antwort-Stream wurde unterbrochen.',
      'stream_transport',
      hasReceivedText ? fullText : undefined,
    );
  }

  if (fullText.trim().length > 0) {
    return { text: fullText, suggestions, suggestedTitle };
  }

  if (!receivedDone) {
    throw new SpiritualChatError(
      'Der Antwort-Stream wurde geschlossen, bevor Text empfangen werden konnte.',
      'stream_transport',
    );
  }

  return { text: fullText, suggestions, suggestedTitle };
}

export async function requestTarotInterpretation(params: {
  spreadTitle: string;
  question: string;
  cards: Array<{ name: string; position: string; reversed: boolean; keywords: string[] }>;
  userContext: AiUserContext;
}): Promise<string> {
  const response = await fetchWithAuthRetry('/api/ai/tarot-interpret', params);
  const data = (await response.json().catch(() => ({}))) as { interpretation?: string; error?: string };
  if (!response.ok) {
    throw new Error(data.error || 'Die Tarot-Deutung konnte nicht erstellt werden.');
  }
  return data.interpretation || '';
}

export interface DreamAiResult {
  symbols: string[];
  recurringMotifs: string;
  perspectives: Array<{ angle: string; possibleMeaning: string }>;
  reflectionQuestions: string[];
  summary: string;
}

export async function requestDreamInterpretation(params: {
  title: string;
  dreamText: string;
  mood: string;
  previousDreams: Array<{ title: string; symbols: string[] }>;
  userContext: AiUserContext;
}): Promise<DreamAiResult> {
  const response = await fetchWithAuthRetry('/api/ai/dream-interpret', params);
  const data = (await response.json().catch(() => ({}))) as DreamAiResult & { error?: string };
  if (!response.ok) {
    throw new Error(data.error || 'Die Traumdeutung konnte nicht erstellt werden.');
  }
  return data;
}

export async function requestAstrologyImpulse(params: {
  sunSign?: string;
  moonSign?: string;
  ascendantSign?: string;
  currentSky: { sunSign: string; moonSign: string; mercurySign: string; venusSign: string };
  userContext: AiUserContext;
}): Promise<string> {
  const response = await fetchWithAuthRetry('/api/ai/astrology-impulse', params);
  const data = (await response.json().catch(() => ({}))) as { impulse?: string; error?: string };
  if (!response.ok) {
    throw new Error(data.error || 'Der astrologische Tagesimpuls konnte nicht geladen werden.');
  }
  return data.impulse || '';
}
