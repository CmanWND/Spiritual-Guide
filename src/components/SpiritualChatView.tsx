import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  RotateCcw,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import type { ChatMessage, Conversation, MemoryItem, UserProfile } from '../types/spiritual';
import { SpiritualChatError, buildAiUserContext, streamSpiritualChat } from '../lib/aiClient';
import { getMoonStatus } from '../lib/astronomy';
import {
  addChatMessage,
  createConversation,
  deleteConversation,
  incrementDailyAiUsage,
  listMessages,
  renameConversation,
  timestampToMillis,
} from '../lib/firestoreService';

interface SpiritualChatViewProps {
  uid: string;
  profile: UserProfile | null;
  memories: MemoryItem[];
  conversations: Conversation[];
  activeConversationId: string | null;
  onSelectConversation: (id: string | null) => void;
  onConversationsChanged: () => Promise<void>;
  onProfileUsageUpdated: (usage: { dailyAiRequests: number; dailyAiDate: string }) => void;
  onOpenMemorySettings: () => void;
}

type ChatErrorLayer = 'ai_generation' | 'stream_transport' | 'persistence' | 'ui_refresh';

interface ChatErrorState {
  layer: ChatErrorLayer;
  message: string;
}

interface UnsavedAssistantDraft {
  convId: string;
  tempMsgId: string;
  content: string;
  topic: string;
  nextCount: number;
  titleOverride?: string;
}

const ERROR_LAYER_LABELS: Record<ChatErrorLayer, string> = {
  ai_generation: 'Fehler bei der KI-Generierung',
  stream_transport: 'Hinweis zur Übertragung',
  persistence: 'Hinweis zur Speicherung',
  ui_refresh: 'Hinweis zur Aktualisierung',
};

const TOPICS = [
  'Allgemeine Begleitung',
  'Tarot & Symbolik',
  'Beziehungen & Herz',
  'Astrologie & Zyklen',
  'Rituale & Meditation',
  'Traumdeutung & Symbole',
  'Sinn & Klarheit',
];

const QUICK_STARTS = [
  'Welche spirituelle Perspektive hilft mir heute, innerlich ruhiger zu werden?',
  'Ich stehe vor einer schwierigen Entscheidung — welche Reflexionsfragen können mich leiten?',
  'Wie kann ich die aktuelle Mondphase für ein kleines Achtsamkeitsritual nutzen?',
  'Erkläre mir den Unterschied zwischen Sonnenzeichen, Mondzeichen und Aszendent.',
];

function buildInitialConversationTitle(rawText: string, topic: string): string {
  const cleaned = rawText
    .replace(/[?!.,;:„"“'()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return topic;
  const words = cleaned.split(' ').filter(Boolean);
  let title = '';
  for (const w of words.slice(0, 7)) {
    const candidate = title ? `${title} ${w}` : w;
    if (candidate.length > 52) break;
    title = candidate;
  }
  return title || cleaned.slice(0, 52);
}

function formatActivityDate(value: unknown, docId: string): string {
  const ms = timestampToMillis(value, docId);
  if (!ms) return 'Gerade eben';
  const date = new Date(ms);
  const now = new Date();
  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (isSameDay) {
    return `Heute, ${date.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}`;
  }
  return date.toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function readCachedSuggestions(uid: string): Record<string, string[]> {
  try {
    const raw = window.localStorage.getItem(`sc_chat_suggestions_${uid}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: Record<string, string[]> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (Array.isArray(v)) {
        const list = v.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).slice(0, 4);
        if (list.length > 0) clean[k] = list;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function writeCachedSuggestions(uid: string, map: Record<string, string[]>): void {
  try {
    const entries = Object.entries(map).slice(-40);
    window.localStorage.setItem(`sc_chat_suggestions_${uid}`, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Ignore storage quota errors
  }
}

export const SpiritualChatView: React.FC<SpiritualChatViewProps> = ({
  uid,
  profile,
  memories,
  conversations,
  activeConversationId,
  onSelectConversation,
  onConversationsChanged,
  onProfileUsageUpdated,
  onOpenMemorySettings,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState<string>(TOPICS[0]);
  const [input, setInput] = useState('');
  const [streamingReply, setStreamingReply] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorState, setErrorState] = useState<ChatErrorState | null>(null);
  const [unsavedDraft, setUnsavedDraft] = useState<UnsavedAssistantDraft | null>(null);
  const [retryingSave, setRetryingSave] = useState(false);

  const [dynamicSuggestions, setDynamicSuggestions] = useState<string[]>([]);
  const [historyExpanded, setHistoryExpanded] = useState(true);
  const [editingConvId, setEditingConvId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [savingRenameId, setSavingRenameId] = useState<string | null>(null);

  const chatTopRef = useRef<HTMLDivElement | null>(null);
  const messagesScrollRef = useRef<HTMLDivElement | null>(null);
  const sendingLockRef = useRef(false);
  const skipLoadForConvRef = useRef<string | null>(null);
  const conversationsRef = useRef(conversations);
  conversationsRef.current = conversations;
  const suggestionCacheRef = useRef<Record<string, string[]>>({});

  const moon = getMoonStatus();

  useEffect(() => {
    suggestionCacheRef.current = readCachedSuggestions(uid);
  }, [uid]);

  useEffect(() => {
    if (!activeConversationId) {
      if (!sendingLockRef.current) {
        setMessages([]);
        setDynamicSuggestions([]);
      }
      return;
    }

    if (skipLoadForConvRef.current === activeConversationId) {
      skipLoadForConvRef.current = null;
      return;
    }

    let cancelled = false;
    setLoadingMessages(true);
    setErrorState(null);
    setUnsavedDraft(null);

    const cached = suggestionCacheRef.current[activeConversationId] ?? [];
    setDynamicSuggestions(cached);

    listMessages(uid, activeConversationId)
      .then((loaded) => {
        if (!cancelled) {
          setMessages(loaded);
          const conv = conversationsRef.current.find((c) => c.id === activeConversationId);
          if (conv?.topic) setSelectedTopic(conv.topic);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorState({
            layer: 'ui_refresh',
            message:
              err instanceof Error && err.message
                ? `Das Gespräch konnte nicht aus dem Verlauf geladen werden (${err.message}).`
                : 'Das Gespräch konnte nicht aus dem Verlauf geladen werden.',
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingMessages(false);
      });

    return () => {
      cancelled = true;
    };
  }, [uid, activeConversationId]);

  useEffect(() => {
    const container = messagesScrollRef.current;
    if (!container) return;
    container.scrollTo({
      top: container.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, streamingReply]);

  const todayIso = new Date().toISOString().slice(0, 10);
  const todayUsed = profile?.dailyAiDate === todayIso ? profile.dailyAiRequests : 0;
  const freeLimit = 15;
  const isFreeLimitReached = profile?.plan === 'free' && todayUsed >= freeLimit;

  const activeConversation = conversations.find((c) => c.id === activeConversationId) ?? null;

  const updateSuggestionCache = (convId: string, nextSuggestions: string[]) => {
    suggestionCacheRef.current = {
      ...suggestionCacheRef.current,
      [convId]: nextSuggestions,
    };
    writeCachedSuggestions(uid, suggestionCacheRef.current);
  };

  const handleStartNewConversation = () => {
    if (sendingLockRef.current) return;
    onSelectConversation(null);
    setMessages([]);
    setStreamingReply('');
    setErrorState(null);
    setUnsavedDraft(null);
    setDynamicSuggestions([]);
    setEditingConvId(null);
    chatTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleOpenConversation = (convId: string) => {
    if (sendingLockRef.current) return;
    setEditingConvId(null);
    onSelectConversation(convId);
    chatTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleStartRename = (conv: Conversation) => {
    setEditingConvId(conv.id);
    setEditingTitle(conv.title);
  };

  const handleConfirmRename = async (convId: string) => {
    const trimmed = editingTitle.trim();
    if (!trimmed || savingRenameId) {
      setEditingConvId(null);
      return;
    }
    setSavingRenameId(convId);
    try {
      await renameConversation(uid, convId, trimmed);
      setEditingConvId(null);
      await onConversationsChanged();
    } catch {
      setErrorState({
        layer: 'persistence',
        message: 'Der Gesprächstitel konnte nicht aktualisiert werden. Bitte versuche es erneut.',
      });
    } finally {
      setSavingRenameId(null);
    }
  };

  const handleDeleteConversation = async (id: string) => {
    if (sendingLockRef.current) return;
    try {
      await deleteConversation(uid, id);
      const nextCache = { ...suggestionCacheRef.current };
      delete nextCache[id];
      suggestionCacheRef.current = nextCache;
      writeCachedSuggestions(uid, nextCache);

      if (activeConversationId === id) {
        onSelectConversation(null);
        setMessages([]);
        setDynamicSuggestions([]);
        setUnsavedDraft(null);
      }
      if (editingConvId === id) {
        setEditingConvId(null);
      }
      await onConversationsChanged();
    } catch {
      setErrorState({
        layer: 'persistence',
        message: 'Das Gespräch konnte nicht gelöscht werden. Bitte versuche es erneut.',
      });
    }
  };

  const handleRetrySaveAssistant = async () => {
    if (!unsavedDraft || retryingSave) return;
    setRetryingSave(true);
    try {
      const saved = await addChatMessage(
        uid,
        unsavedDraft.convId,
        'assistant',
        unsavedDraft.content,
        unsavedDraft.topic,
        unsavedDraft.nextCount,
        unsavedDraft.titleOverride,
      );
      setMessages((prev) =>
        prev.map((m) => (m.id === unsavedDraft.tempMsgId ? saved : m)),
      );
      setUnsavedDraft(null);
      setErrorState(null);
      try {
        await onConversationsChanged();
      } catch {
        // Sidebar refresh failure does not invalidate saved message
      }
    } catch {
      setErrorState({
        layer: 'persistence',
        message:
          'Die Antwort konnte weiterhin nicht in Firestore gespeichert werden. Der Text bleibt im aktuellen Chat erhalten.',
      });
    } finally {
      setRetryingSave(false);
    }
  };

  const handleSend = async (promptText?: string) => {
    const text = (promptText ?? input).trim();
    if (!text || sendingLockRef.current) return;
    if (isFreeLimitReached) {
      setErrorState({
        layer: 'ai_generation',
        message:
          'Dein heutiges Free-Kontingent von 15 KI-Impulsen ist erreicht. Morgen stehen dir wieder neue Anfragen zur Verfügung.',
      });
      return;
    }

    sendingLockRef.current = true;
    setIsSending(true);
    setErrorState(null);
    setUnsavedDraft(null);
    setStreamingReply('');
    if (!promptText) {
      setInput('');
    }

    const topicAtSend = selectedTopic;
    const historyForApi = messages.map((m) => ({ role: m.role, content: m.content }));
    let convId = activeConversationId;
    let baseCount = messages.length;
    let isNew = false;

    try {
      // 1. Ensure conversation & persist user message (Persistence layer)
      const tempUserId = `temp-u-${Date.now()}`;
      const optimisticUser: ChatMessage = {
        id: tempUserId,
        userId: uid,
        role: 'user',
        content: text,
        topic: topicAtSend,
      };
      const fallbackTitle = buildInitialConversationTitle(text, topicAtSend);

      try {
        if (!convId) {
          const created = await createConversation(uid, fallbackTitle, topicAtSend);
          convId = created.id;
          baseCount = 0;
          isNew = true;
          skipLoadForConvRef.current = convId;
          onSelectConversation(convId);
        }

        setMessages((prev) => [...prev, optimisticUser]);

        const savedUser = await addChatMessage(
          uid,
          convId,
          'user',
          text,
          topicAtSend,
          baseCount + 1,
          isNew ? fallbackTitle : undefined,
        );
        setMessages((prev) => prev.map((m) => (m.id === tempUserId ? savedUser : m)));
      } catch {
        setMessages((prev) => prev.filter((m) => m.id !== tempUserId));
        if (!promptText) {
          setInput(text);
        }
        setErrorState({
          layer: 'persistence',
          message:
            'Deine Nachricht konnte nicht gespeichert werden. Bitte prüfe deine Verbindung und versuche es erneut.',
        });
        return;
      }

      // 2. Call Gemini AI & read SSE stream (AI generation / stream transport layer)
      const userContext = buildAiUserContext(
        profile,
        memories,
        `${moon.phaseName} (${moon.illuminationPct}% im Zeichen ${moon.moonSign.name})`,
      );

      let receivedText = '';
      let nextSuggestions: string[] = [];
      let aiSuggestedTitle: string | undefined;
      let transportNotice: string | null = null;

      try {
        const result = await streamSpiritualChat({
          message: text,
          topic: topicAtSend,
          isNewConversation: isNew,
          history: historyForApi,
          userContext,
          onChunk: (accumulated) => {
            setStreamingReply(accumulated);
          },
        });
        receivedText = result.text;
        nextSuggestions = result.suggestions;
        aiSuggestedTitle = isNew ? result.suggestedTitle : undefined;
      } catch (err) {
        if (err instanceof SpiritualChatError && err.partialText?.trim()) {
          // Preserve partial or complete streamed response! Never discard received text.
          // Preserve previous valid dynamicSuggestions on error.
          receivedText = err.partialText;
          transportNotice = err.message;
        } else if (err instanceof SpiritualChatError) {
          setStreamingReply('');
          setErrorState({
            layer: err.phase,
            message: err.message,
          });
          return;
        } else {
          setStreamingReply('');
          setErrorState({
            layer: 'ai_generation',
            message:
              err instanceof Error && err.message
                ? err.message
                : 'Die Antwort konnte gerade nicht erstellt werden.',
          });
          return;
        }
      }

      const finalAssistantText =
        receivedText.trim() ||
        'Ich bin ganz bei dir — möchtest du diesen Gedanken noch etwas vertiefen?';

      // Commit the received response immediately in the visible chat UI before persistence
      const tempAssistantId = `temp-a-${Date.now()}`;
      const committedAssistant: ChatMessage = {
        id: tempAssistantId,
        userId: uid,
        role: 'assistant',
        content: finalAssistantText,
        topic: topicAtSend,
      };
      setMessages((prev) => [...prev, committedAssistant]);
      setStreamingReply('');

      // Update dynamic suggestions only when the completed response provided new valid suggestions;
      // otherwise retain the last valid suggestions.
      if (nextSuggestions.length > 0) {
        setDynamicSuggestions(nextSuggestions);
        updateSuggestionCache(convId, nextSuggestions);
      }

      if (transportNotice) {
        setErrorState({
          layer: 'stream_transport',
          message: transportNotice,
        });
      }

      // 3. Persist assistant message cleanly (Persistence layer — never alters or erases received text)
      let persistenceFailed = false;
      try {
        const savedAssistant = await addChatMessage(
          uid,
          convId,
          'assistant',
          finalAssistantText,
          topicAtSend,
          baseCount + 2,
          aiSuggestedTitle,
        );
        setMessages((prev) =>
          prev.map((m) => (m.id === tempAssistantId ? savedAssistant : m)),
        );
      } catch {
        persistenceFailed = true;
        setUnsavedDraft({
          convId,
          tempMsgId: tempAssistantId,
          content: finalAssistantText,
          topic: topicAtSend,
          nextCount: baseCount + 2,
          titleOverride: aiSuggestedTitle,
        });
        setErrorState({
          layer: 'persistence',
          message:
            'Die Antwort wurde empfangen, konnte aber noch nicht im Verlauf gespeichert werden. Du kannst sie jetzt erneut speichern.',
        });
      }

      // 4. Refresh usage counter & conversation history (UI refresh layer — isolated from AI & persistence)
      try {
        if (profile) {
          const usage = await incrementDailyAiUsage(uid, profile);
          onProfileUsageUpdated(usage);
        }
        await onConversationsChanged();
      } catch {
        if (!persistenceFailed && !transportNotice) {
          setErrorState({
            layer: 'ui_refresh',
            message:
              'Die Antwort wurde gespeichert, aber der Gesprächsverlauf konnte nicht sofort aktualisiert werden.',
          });
        }
      }
    } finally {
      sendingLockRef.current = false;
      setIsSending(false);
    }
  };

  return (
    <div ref={chatTopRef} className="space-y-6">
      {/* Main Chat Container: 1. Header -> 2. Messages -> 3. Dynamic Suggestions -> 4. Composer */}
      <section className="rounded-xl border border-white/[0.08] bg-[#111624] flex flex-col overflow-hidden">
        {/* 1. Chat Header with Title & Conversation Actions */}
        <header className="px-4 sm:px-6 py-4 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <h1 className="text-2xl font-display font-semibold text-[#F6EBD8] leading-tight">
              Spiritueller KI-Begleiter
            </h1>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#9B96AA]">
              <span className="truncate max-w-[260px] sm:max-w-[380px] text-[#BEB2DC]">
                {activeConversation ? activeConversation.title : 'Neues Gespräch'}
              </span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onOpenMemorySettings}
                className="text-[#D4AF6A] hover:text-[#EBD29E] transition-colors whitespace-nowrap"
              >
                Gedächtnis: {profile?.memoryEnabled ? 'Aktiv' : 'Pausiert'}
              </button>
              {profile?.plan === 'free' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums whitespace-nowrap">
                    {todayUsed} / {freeLimit} heute
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <label htmlFor="chat-topic" className="sr-only">
              Themenfokus wählen
            </label>
            <select
              id="chat-topic"
              value={selectedTopic}
              disabled={isSending}
              onChange={(e) => setSelectedTopic(e.target.value)}
              className="bg-[#0B0E17] border border-white/10 rounded-lg px-3 py-2 text-xs text-[#EDE9E3] focus:outline-none focus:border-[#D4AF6A]/60 disabled:opacity-50"
            >
              {TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleStartNewConversation}
              disabled={isSending}
              className="px-3.5 py-2 text-xs font-medium bg-[#D4AF6A] text-[#080A12] rounded-lg hover:bg-[#EBD29E] disabled:opacity-45 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Neues Gespräch</span>
            </button>

            {activeConversation && (
              <button
                type="button"
                onClick={() => void handleDeleteConversation(activeConversation.id)}
                disabled={isSending}
                aria-label="Aktives Gespräch löschen"
                title="Aktives Gespräch löschen"
                className="p-2 text-[#9B96AA] hover:text-rose-300 bg-[#0B0E17] border border-white/10 rounded-lg disabled:opacity-45 transition-colors shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </header>

        {/* 2. Chat Area with Current Conversation & Messages */}
        <div
          ref={messagesScrollRef}
          className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 min-h-[320px] sm:min-h-[400px] max-h-[54vh] sm:max-h-[58vh]"
        >
          {loadingMessages ? (
            <p className="text-sm text-[#9B96AA]">Gespräch wird geladen...</p>
          ) : messages.length === 0 && !streamingReply && !isSending ? (
            <div className="space-y-6 py-2 sm:py-4">
              <div className="max-w-2xl space-y-2">
                <p className="text-base text-[#EDE9E3] leading-relaxed">
                  Willkommen in deinem ruhigen Gesprächsraum. Teile, was dich gerade bewegt — ob eine Lebensfrage, ein Traumsymbol, eine Beziehungssituation oder ein Wunsch nach innerer Klarheit.
                </p>
              </div>
              <div className="space-y-2.5">
                <p className="text-xs text-[#D4AF6A] font-medium">Mögliche Einstiege</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {QUICK_STARTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={isSending}
                      onClick={() => void handleSend(q)}
                      className="text-left text-xs text-[#D6D2E0] bg-[#0B0E17] hover:bg-[#161C2E] border border-white/[0.08] hover:border-[#D4AF6A]/35 rounded-lg p-3.5 leading-relaxed transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <>
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] sm:max-w-[78%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-[#1F2740] text-[#F6EBD8] border border-[#D4AF6A]/25'
                        : 'bg-[#0B0E17] text-[#EDE9E3] border border-white/[0.07]'
                    }`}
                  >
                    <p className="text-[11px] text-[#A39EB3] mb-1">
                      {msg.role === 'user' ? 'Du' : 'Spiritueller Begleiter'}
                    </p>
                    {msg.content}
                  </div>
                </div>
              ))}

              {isSending && (
                <div className="flex justify-start">
                  <div className="max-w-[88%] sm:max-w-[78%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap bg-[#0B0E17] text-[#EDE9E3] border border-[#D4AF6A]/25">
                    <p className="text-[11px] text-[#D4AF6A] mb-1">Spiritueller Begleiter</p>
                    {streamingReply ? (
                      <>
                        {streamingReply}
                        <span className="inline-block w-1.5 h-4 ml-1 align-middle bg-[#D4AF6A] animate-pulse" />
                      </>
                    ) : (
                      <span className="text-[#9B96AA]">Sammelt Gedanken für deine Frage...</span>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Categorized Error / Notice Banner */}
        {errorState && (
          <div
            role="alert"
            className={`mx-4 sm:mx-6 mb-3 px-4 py-2.5 rounded-lg border text-xs flex flex-wrap items-center justify-between gap-3 ${
              errorState.layer === 'ai_generation'
                ? 'bg-rose-950/50 border-rose-500/30 text-rose-200'
                : 'bg-amber-950/40 border-amber-500/30 text-amber-100'
            }`}
          >
            <div className="space-y-0.5 min-w-0 flex-1">
              <p className="font-medium text-[11px] opacity-90">
                {ERROR_LAYER_LABELS[errorState.layer]}
              </p>
              <p>{errorState.message}</p>
            </div>
            {unsavedDraft && (
              <button
                type="button"
                onClick={() => void handleRetrySaveAssistant()}
                disabled={retryingSave}
                className="px-3 py-1.5 rounded-md bg-[#D4AF6A] text-[#080A12] font-medium hover:bg-[#EBD29E] disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{retryingSave ? 'Speichere...' : 'Antwort erneut speichern'}</span>
              </button>
            )}
          </div>
        )}

        {/* 3. Dynamic Contextual Suggestions */}
        {dynamicSuggestions.length > 0 && (
          <div
            aria-label="Dynamische Gesprächsvorschläge"
            className="px-4 sm:px-6 py-3 border-t border-white/[0.06] bg-[#0E121D] space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#D4AF6A]">
                Passende Impulse zum Weiterdenken
              </span>
              {isSending && (
                <span className="text-[11px] text-[#888399]">
                  Neue Vorschläge werden erstellt...
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {dynamicSuggestions.map((sug) => (
                <button
                  key={sug}
                  type="button"
                  disabled={isSending}
                  onClick={() => void handleSend(sug)}
                  className="text-left text-xs text-[#D6D2E0] hover:text-[#F6EBD8] bg-[#141A2B] hover:bg-[#1B2338] border border-white/[0.08] hover:border-[#D4AF6A]/40 rounded-lg px-3.5 py-2 transition-colors disabled:opacity-45 disabled:pointer-events-none"
                >
                  {sug}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 4. Text Composer + Send Button */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
          className="p-4 sm:px-6 border-t border-white/[0.07] bg-[#0B0E17] flex items-end gap-3"
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
            rows={2}
            maxLength={4000}
            placeholder="Schreibe deine Frage oder deinen Gedanken... (Enter zum Senden)"
            className="flex-1 bg-[#111624] border border-white/10 rounded-lg px-4 py-2.5 text-sm text-[#EDE9E3] placeholder-[#7B768C] focus:outline-none focus:border-[#D4AF6A]/60 resize-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || isSending}
            aria-label="Nachricht senden"
            className="min-h-[44px] px-4 py-2.5 bg-[#D4AF6A] text-[#080A12] rounded-lg hover:bg-[#EBD29E] disabled:opacity-40 transition-colors inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Senden</span>
          </button>
        </form>
      </section>

      {/* 5. Conversation History Section — Strictly Below Chat & Composer */}
      <section
        aria-labelledby="conversation-history-heading"
        className="rounded-xl border border-white/[0.08] bg-[#111624] p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-3">
            <h2
              id="conversation-history-heading"
              className="text-xl font-display font-semibold text-[#F6EBD8]"
            >
              Gesprächsverlauf
            </h2>
            <span className="text-xs text-[#888399] tabular-nums">
              {conversations.length} {conversations.length === 1 ? 'Unterhaltung' : 'Unterhaltungen'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleStartNewConversation}
              disabled={isSending}
              className="px-3 py-1.5 text-xs font-medium text-[#EDE9E3] bg-[#0B0E17] hover:bg-[#161C2E] border border-white/10 rounded-lg disabled:opacity-45 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5 text-[#D4AF6A]" />
              <span>Neues Gespräch</span>
            </button>
            <button
              type="button"
              onClick={() => setHistoryExpanded((prev) => !prev)}
              aria-expanded={historyExpanded}
              className="px-3 py-1.5 text-xs text-[#B8B4C4] hover:text-[#F6EBD8] bg-[#0B0E17] hover:bg-[#161C2E] border border-white/10 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <span>{historyExpanded ? 'Einklappen' : 'Anzeigen'}</span>
              {historyExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {historyExpanded && (
          <>
            {conversations.length === 0 ? (
              <p className="text-xs text-[#888399] py-3">
                Noch keine gespeicherten Gespräche. Starte oben deine erste Unterhaltung mit deinem Begleiter.
              </p>
            ) : (
              <div className="divide-y divide-white/[0.06] max-h-[260px] sm:max-h-[340px] overflow-y-auto pr-1">
                {conversations.map((conv) => {
                  const isActive = conv.id === activeConversationId;
                  const isEditing = editingConvId === conv.id;
                  const activityDate = formatActivityDate(conv.updatedAt ?? conv.createdAt, conv.id);

                  return (
                    <div
                      key={conv.id}
                      className={`py-3 px-3 rounded-lg transition-colors flex items-start sm:items-center justify-between gap-3 ${
                        isActive
                          ? 'bg-[#171F35] border border-[#D4AF6A]/40 my-1'
                          : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      {isEditing ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            void handleConfirmRename(conv.id);
                          }}
                          className="flex-1 flex items-center gap-2 min-w-0"
                        >
                          <input
                            type="text"
                            value={editingTitle}
                            onChange={(e) => setEditingTitle(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') {
                                setEditingConvId(null);
                              }
                            }}
                            maxLength={140}
                            autoFocus
                            aria-label="Gesprächstitel bearbeiten"
                            className="flex-1 min-w-0 bg-[#0B0E17] border border-[#D4AF6A]/50 rounded-md px-3 py-1.5 text-xs text-[#F6EBD8] focus:outline-none"
                          />
                          <button
                            type="submit"
                            disabled={savingRenameId === conv.id || !editingTitle.trim()}
                            aria-label="Titel speichern"
                            className="p-1.5 text-[#080A12] bg-[#D4AF6A] hover:bg-[#EBD29E] rounded-md disabled:opacity-45 shrink-0"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingConvId(null)}
                            aria-label="Umbenennen abbrechen"
                            className="p-1.5 text-[#9B96AA] hover:text-[#EDE9E3] bg-white/[0.05] rounded-md shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </form>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleOpenConversation(conv.id)}
                            disabled={isSending}
                            className="min-w-0 flex-1 text-left space-y-1 disabled:opacity-60"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`text-sm font-medium truncate ${
                                  isActive ? 'text-[#F6EBD8]' : 'text-[#E3DFE9]'
                                }`}
                              >
                                {conv.title}
                              </span>
                              {isActive && (
                                <span className="text-[11px] text-[#D4AF6A] font-medium shrink-0">
                                  · Aktiv
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#8E899E]">
                              <span>{conv.topic}</span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{activityDate}</span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">
                                {conv.messageCount} {conv.messageCount === 1 ? 'Nachricht' : 'Nachrichten'}
                              </span>
                            </div>
                            {conv.lastMessagePreview && (
                              <p className="hidden sm:block text-xs text-[#7B768C] truncate">
                                {conv.lastMessagePreview}
                              </p>
                            )}
                          </button>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleStartRename(conv)}
                              disabled={isSending}
                              aria-label={`Gespräch „${conv.title}“ umbenennen`}
                              title="Umbenennen"
                              className="p-2 text-[#8E899E] hover:text-[#EBD29E] hover:bg-white/[0.05] rounded-md transition-colors disabled:opacity-40"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteConversation(conv.id)}
                              disabled={isSending}
                              aria-label={`Gespräch „${conv.title}“ löschen`}
                              title="Löschen"
                              className="p-2 text-[#8E899E] hover:text-rose-400 hover:bg-white/[0.05] rounded-md transition-colors disabled:opacity-40"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
};
