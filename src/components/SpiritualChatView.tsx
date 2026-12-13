import React, { useEffect, useRef, useState } from 'react';
import { Plus, RotateCcw, Send, Trash2 } from 'lucide-react';
import type { ChatMessage, Conversation, MemoryItem, UserProfile } from '../types/spiritual';
import { SpiritualChatError, buildAiUserContext, streamSpiritualChat } from '../lib/aiClient';
import { getMoonStatus } from '../lib/astronomy';
import {
  addChatMessage,
  createConversation,
  deleteConversation,
  incrementDailyAiUsage,
  listMessages,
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
  'Sinn & Klarheit',
];

const QUICK_STARTS = [
  'Welche spirituelle Perspektive hilft mir heute, innerlich ruhiger zu werden?',
  'Ich stehe vor einer schwierigen Entscheidung — welche Reflexionsfragen können mich leiten?',
  'Wie kann ich die aktuelle Mondphase für ein kleines Achtsamkeitsritual nutzen?',
  'Erkläre mir den Unterschied zwischen Sonnenzeichen, Mondzeichen und Aszendent.',
];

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

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const sendingLockRef = useRef(false);
  const skipLoadForConvRef = useRef<string | null>(null);
  const conversationsRef = useRef(conversations);
  conversationsRef.current = conversations;

  const moon = getMoonStatus();

  useEffect(() => {
    if (!activeConversationId) {
      if (!sendingLockRef.current) {
        setMessages([]);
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
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingReply]);

  const todayIso = new Date().toISOString().slice(0, 10);
  const todayUsed = profile?.dailyAiDate === todayIso ? profile.dailyAiRequests : 0;
  const freeLimit = 15;
  const isFreeLimitReached = profile?.plan === 'free' && todayUsed >= freeLimit;

  const handleStartNewConversation = () => {
    if (sendingLockRef.current) return;
    onSelectConversation(null);
    setMessages([]);
    setStreamingReply('');
    setErrorState(null);
    setUnsavedDraft(null);
  };

  const handleDeleteConversation = async (id: string) => {
    if (sendingLockRef.current) return;
    try {
      await deleteConversation(uid, id);
      if (activeConversationId === id) {
        onSelectConversation(null);
        setMessages([]);
        setUnsavedDraft(null);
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

      try {
        if (!convId) {
          const created = await createConversation(uid, text.slice(0, 64), topicAtSend);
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
          isNew ? text.slice(0, 64) : undefined,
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
      let transportNotice: string | null = null;

      try {
        receivedText = await streamSpiritualChat({
          message: text,
          topic: topicAtSend,
          history: historyForApi,
          userContext,
          onChunk: (accumulated) => {
            setStreamingReply(accumulated);
          },
        });
      } catch (err) {
        if (err instanceof SpiritualChatError && err.partialText?.trim()) {
          // Preserve partial or complete streamed response! Never discard received text.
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
        });
        setErrorState({
          layer: 'persistence',
          message:
            'Die Antwort wurde empfangen, konnte aber noch nicht im Verlauf gespeichert werden. Du kannst sie jetzt erneut speichern.',
        });
      }

      // 4. Refresh usage counter & conversation sidebar (UI refresh layer — isolated from AI & persistence)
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
              'Die Antwort wurde gespeichert, aber die Seitenleiste konnte nicht sofort aktualisiert werden.',
          });
        }
      }
    } finally {
      sendingLockRef.current = false;
      setIsSending(false);
    }
  };

  const contextFollowUps = [
    'Welche konkrete Reflexionsfrage passt dazu?',
    'Welche Perspektive aus Tarot oder Astrologie könnte das ergänzen?',
    'Schlage mir dazu ein kurzes, ruhiges Ritual vor.',
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[680px]">
      {/* Conversation History Sidebar */}
      <aside className="lg:col-span-4 xl:col-span-3 rounded-xl border border-white/[0.08] bg-[#111624] p-4 flex flex-col justify-between gap-4">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-display font-semibold text-[#F6EBD8]">
              Gesprächsverlauf
            </h2>
            <button
              type="button"
              onClick={handleStartNewConversation}
              className="px-3 py-1.5 text-xs font-medium bg-[#D4AF6A] text-[#080A12] rounded-lg hover:bg-[#EBD29E] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Neu</span>
            </button>
          </div>

          <div className="space-y-1 max-h-[380px] overflow-y-auto pr-1">
            {conversations.length === 0 ? (
              <p className="text-xs text-[#888399] py-4">
                Noch keine gespeicherten Gespräche.
              </p>
            ) : (
              conversations.map((conv) => {
                const isActive = conv.id === activeConversationId;
                return (
                  <div
                    key={conv.id}
                    className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 transition-colors ${
                      isActive
                        ? 'bg-white/[0.08] text-[#F6EBD8]'
                        : 'text-[#B8B4C4] hover:bg-white/[0.04]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectConversation(conv.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="text-xs font-medium truncate">{conv.title}</p>
                      <p className="text-[11px] text-[#888399] truncate mt-0.5">
                        {conv.topic} · {conv.messageCount} Nachr.
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteConversation(conv.id)}
                      aria-label="Gespräch löschen"
                      className="p-1.5 text-[#7B768C] hover:text-rose-400 transition-colors shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Memory & Tier Clarity */}
        <div className="pt-4 border-t border-white/[0.07] space-y-2 text-xs text-[#A39EB3]">
          <div className="flex items-center justify-between">
            <span>Persönliches Gedächtnis</span>
            <button
              type="button"
              onClick={onOpenMemorySettings}
              className="text-[#D4AF6A] hover:text-[#EBD29E] font-medium"
            >
              {profile?.memoryEnabled ? 'Aktiv' : 'Pausiert'} · Bearbeiten
            </button>
          </div>
          {profile?.plan === 'free' && (
            <p className="text-[11px] text-[#888399] tabular-nums">
              Tageskontingent: {todayUsed} / {freeLimit} Anfragen (Free)
            </p>
          )}
        </div>
      </aside>

      {/* Main Chat Panel */}
      <section className="lg:col-span-8 xl:col-span-9 rounded-xl border border-white/[0.08] bg-[#111624] flex flex-col overflow-hidden">
        {/* Topic Header */}
        <div className="px-6 py-4 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-display font-semibold text-[#F6EBD8]">
              Spiritueller KI-Begleiter
            </h1>
            <p className="text-xs text-[#9B96AA]">
              Reflektierend, einfühlsam & traditionell fundiert · Kein Ersatz für medizinische, rechtliche oder finanzielle Beratung
            </p>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto">
            <label htmlFor="chat-topic" className="text-xs text-[#A39EB3] whitespace-nowrap">
              Fokus:
            </label>
            <select
              id="chat-topic"
              value={selectedTopic}
              onChange={(e) => setSelectedTopic(e.target.value)}
              className="bg-[#0B0E17] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-[#EDE9E3] focus:outline-none focus:border-[#D4AF6A]/60"
            >
              {TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 max-h-[480px]">
          {loadingMessages ? (
            <p className="text-sm text-[#9B96AA]">Gespräch wird geladen...</p>
          ) : messages.length === 0 && !streamingReply ? (
            <div className="space-y-6 py-4">
              <div className="max-w-xl space-y-2">
                <p className="text-base text-[#EDE9E3] leading-relaxed">
                  Willkommen in deinem ruhigen Gesprächsraum. Teile, was dich gerade bewegt — ob eine Lebensfrage, ein Symbol aus dem Alltag, eine Beziehungssituation oder ein Wunsch nach innerer Klarheit.
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-xs text-[#D4AF6A] font-medium">Schnellstartfragen</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {QUICK_STARTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void handleSend(q)}
                      className="text-left text-xs text-[#D6D2E0] bg-[#0B0E17] hover:bg-[#161C2E] border border-white/[0.08] rounded-lg p-3.5 leading-relaxed transition-colors"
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
                    className={`max-w-[85%] sm:max-w-[75%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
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
                  <div className="max-w-[85%] sm:max-w-[75%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap bg-[#0B0E17] text-[#EDE9E3] border border-[#D4AF6A]/25">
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
              <div ref={bottomRef} />
            </>
          )}
        </div>

        {/* Context-aware Suggestions */}
        {messages.length > 0 && !isSending && (
          <div className="px-6 py-2.5 border-t border-white/[0.05] flex flex-wrap items-center gap-2 bg-[#0E121D]">
            <span className="text-[11px] text-[#888399]">Vertiefen:</span>
            {contextFollowUps.map((sug) => (
              <button
                key={sug}
                type="button"
                onClick={() => void handleSend(sug)}
                className="text-xs text-[#BEB2DC] hover:text-[#F6EBD8] bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] rounded-md px-2.5 py-1 transition-colors"
              >
                {sug}
              </button>
            ))}
          </div>
        )}

        {/* Categorized Error / Notice Banner */}
        {errorState && (
          <div
            role="alert"
            className={`mx-6 mb-2 px-4 py-2.5 rounded-lg border text-xs flex flex-wrap items-center justify-between gap-3 ${
              errorState.layer === 'ai_generation'
                ? 'bg-rose-950/50 border-rose-500/30 text-rose-200'
                : 'bg-amber-950/40 border-amber-500/30 text-amber-100'
            }`}
          >
            <div className="space-y-0.5 min-w-0 flex-1">
              <p className="font-medium text-[11px] uppercase tracking-wider opacity-85">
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

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
          className="p-4 border-t border-white/[0.07] bg-[#0B0E17] flex items-end gap-3"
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
            className="px-4 py-2.5 bg-[#D4AF6A] text-[#080A12] rounded-lg hover:bg-[#EBD29E] disabled:opacity-40 transition-colors inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Senden</span>
          </button>
        </form>
      </section>
    </div>
  );
};
