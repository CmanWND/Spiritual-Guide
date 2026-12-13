import React, { useRef, useState } from 'react';
import { BookOpen, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import type {
  DrawnTarotCard,
  MemoryItem,
  TarotCard,
  TarotReadingRecord,
  TarotSpreadType,
  UserProfile,
} from '../types/spiritual';
import {
  randomReversed,
  shuffleDeck,
  TAROT_CARD_BACK_IMAGE,
  TAROT_SPREADS,
} from '../data/tarotDeck';
import { buildAiUserContext, requestTarotInterpretation } from '../lib/aiClient';
import { getMoonStatus } from '../lib/astronomy';
import { createTarotReading, deleteTarotReading } from '../lib/firestoreService';

interface TarotViewProps {
  uid: string;
  profile: UserProfile | null;
  memories: MemoryItem[];
  savedReadings: TarotReadingRecord[];
  onReadingsChanged: () => Promise<void>;
  onSaveToJournal: (title: string, content: string) => Promise<void>;
}

export const TarotView: React.FC<TarotViewProps> = ({
  uid,
  profile,
  memories,
  savedReadings,
  onReadingsChanged,
  onSaveToJournal,
}) => {
  const [spreadType, setSpreadType] = useState<TarotSpreadType>('drei_karten');
  const [question, setQuestion] = useState('');
  const [deck, setDeck] = useState<TarotCard[]>(() => shuffleDeck());
  const [drawnCards, setDrawnCards] = useState<DrawnTarotCard[]>([]);
  const [interpretation, setInterpretation] = useState('');
  const [loadingAi, setLoadingAi] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const swipeStartX = useRef<number | null>(null);
  const activeSpread = TAROT_SPREADS.find((s) => s.id === spreadType) || TAROT_SPREADS[0];
  const requiredCount = activeSpread.positions.length;
  const isComplete = drawnCards.length >= requiredCount;

  const handleSelectSpread = (next: TarotSpreadType) => {
    setSpreadType(next);
    setDrawnCards([]);
    setInterpretation('');
    setSavedNotice(null);
    setErrorMsg(null);
    setDeck(shuffleDeck());
  };

  const handleReshuffle = () => {
    setDeck(shuffleDeck());
    setDrawnCards([]);
    setInterpretation('');
    setSavedNotice(null);
    setErrorMsg(null);
  };

  const handlePickCard = (card: TarotCard) => {
    if (isComplete) return;
    if (drawnCards.some((d) => d.card.id === card.id)) return;
    const positionLabel = activeSpread.positions[drawnCards.length];
    const reversed = randomReversed();
    setDrawnCards((prev) => [...prev, { card, position: positionLabel, reversed }]);
  };

  const handleRequestAiInterpretation = async () => {
    if (!isComplete || loadingAi) return;
    setLoadingAi(true);
    setErrorMsg(null);
    try {
      const moon = getMoonStatus();
      const userContext = buildAiUserContext(
        profile,
        memories,
        `${moon.phaseName} (${moon.illuminationPct}%)`,
      );
      const result = await requestTarotInterpretation({
        spreadTitle: activeSpread.title,
        question: question.trim(),
        cards: drawnCards.map((d) => ({
          name: d.card.name,
          position: d.position,
          reversed: d.reversed,
          keywords: d.card.keywords,
        })),
        userContext,
      });
      setInterpretation(result);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Deutung konnte nicht geladen werden.');
    } finally {
      setLoadingAi(false);
    }
  };

  const handleSaveReading = async () => {
    if (!isComplete || saving) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const fallbackSummary = drawnCards
        .map(
          (d) =>
            `${d.position}: ${d.card.name} (${d.reversed ? 'umgekehrt' : 'aufrecht'}) — ${
              d.reversed ? d.card.reversedMeaning : d.card.uprightMeaning
            }`,
        )
        .join('\n\n');

      await createTarotReading(uid, {
        spreadType: activeSpread.id,
        spreadTitle: activeSpread.title,
        question: question.trim() || 'Offene Reflexion',
        cardSummary: drawnCards.map(
          (d) => `${d.position}: ${d.card.name} (${d.reversed ? 'umgekehrt' : 'aufrecht'})`,
        ),
        interpretation: interpretation.trim() || fallbackSummary,
      });
      await onReadingsChanged();
      setSavedNotice('Legung dauerhaft gespeichert.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Speichern fehlgeschlagen.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyToJournal = async () => {
    if (!isComplete) return;
    const summaryText = drawnCards
      .map((d) => `- ${d.position}: ${d.card.name} (${d.reversed ? 'umgekehrt' : 'aufrecht'})`)
      .join('\n');
    await onSaveToJournal(
      `Tarot: ${activeSpread.title}`,
      `${question ? `Frage: ${question}\n\n` : ''}Gezogene Karten:\n${summaryText}\n\n${
        interpretation || 'Persönliche Gedanken zur Legung...'
      }`,
    );
    setSavedNotice('In dein spirituelles Tagebuch übernommen.');
  };

  const visibleDeckSlice = deck.slice(0, 14);

  return (
    <div className="space-y-8">
      {/* Header & Spread Selection */}
      <section className="rounded-xl border border-white/[0.08] bg-[#111624] p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-[#D4AF6A] font-medium">Symbolisches Orakel · 78 Karten</p>
            <h1 className="text-3xl font-display font-semibold text-[#F6EBD8]">
              Tarot & Orakel
            </h1>
            <p className="text-sm text-[#A39EB3] max-w-2xl">
              Wähle eine Legung, formuliere optional dein Anliegen und ziehe durch Antippen oder Wischen intuitiv deine Karten.
            </p>
          </div>
          <button
            type="button"
            onClick={handleReshuffle}
            className="px-3.5 py-2 text-xs font-medium bg-white/[0.06] text-[#EDE9E3] border border-white/10 rounded-lg hover:bg-white/[0.1] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Neu mischen</span>
          </button>
        </div>

        {/* Spread Segmented Tabs */}
        <div className="flex flex-wrap gap-2">
          {TAROT_SPREADS.map((sp) => (
            <button
              key={sp.id}
              type="button"
              onClick={() => handleSelectSpread(sp.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                spreadType === sp.id
                  ? 'bg-[#D4AF6A] text-[#080A12] border-[#D4AF6A]'
                  : 'bg-[#0B0E17] text-[#C8C3D4] border-white/10 hover:border-[#D4AF6A]/40'
              }`}
            >
              {sp.title}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-8 space-y-1.5">
            <label htmlFor="tarot-question" className="text-xs text-[#BEB2DC]">
              Deine Frage oder dein Fokus (optional)
            </label>
            <input
              id="tarot-question"
              type="text"
              maxLength={600}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={`z. B. „Worauf darf ich bei meiner aktuellen Entscheidung achten?“ (${activeSpread.subtitle})`}
              className="w-full rounded-lg bg-[#0B0E17] border border-white/10 px-4 py-2.5 text-sm text-[#EDE9E3] placeholder-[#7B768C] focus:outline-none focus:border-[#D4AF6A]/60"
            />
          </div>
          <div className="md:col-span-4 text-xs text-[#A39EB3] md:text-right tabular-nums">
            Gezogen: {drawnCards.length} von {requiredCount} Karten
          </div>
        </div>
      </section>

      {/* Interactive Virtual Deck (Tap or Swipe) */}
      {!isComplete && (
        <section className="rounded-xl border border-white/[0.08] bg-[#111624] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#EDE9E3]">
              Nächste Position:{' '}
              <span className="text-[#D4AF6A] font-medium">
                {activeSpread.positions[drawnCards.length]}
              </span>
            </p>
            <span className="text-xs text-[#888399]">Tippen oder wischen zum Ziehen</span>
          </div>

          <div
            onPointerDown={(e) => {
              swipeStartX.current = e.clientX;
            }}
            onPointerUp={(e) => {
              if (swipeStartX.current !== null && Math.abs(e.clientX - swipeStartX.current) > 48) {
                const available = visibleDeckSlice.filter(
                  (c) => !drawnCards.some((d) => d.card.id === c.id),
                );
                if (available.length > 0) {
                  handlePickCard(available[0]);
                }
              }
              swipeStartX.current = null;
            }}
            className="flex items-center gap-2.5 overflow-x-auto pb-3 pt-1 select-none"
          >
            {visibleDeckSlice.map((card, idx) => {
              const alreadyDrawn = drawnCards.some((d) => d.card.id === card.id);
              return (
                <button
                  key={card.id}
                  type="button"
                  disabled={alreadyDrawn}
                  onClick={() => handlePickCard(card)}
                  aria-label={`Verdeckte Tarotkarte ${idx + 1} ziehen`}
                  className={`relative w-24 h-36 sm:w-28 sm:h-40 shrink-0 rounded-lg overflow-hidden border transition-transform duration-200 ${
                    alreadyDrawn
                      ? 'opacity-20 scale-95 border-white/10 cursor-default'
                      : 'border-[#D4AF6A]/45 hover:-translate-y-2 hover:border-[#EBD29E] cursor-pointer'
                  }`}
                >
                  <img
                    src={TAROT_CARD_BACK_IMAGE}
                    alt="Verdeckte Tarotkarte"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Drawn Cards Display */}
      {drawnCards.length > 0 && (
        <section className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {drawnCards.map((item) => (
              <article
                key={item.card.id}
                className="rounded-xl border border-[#D4AF6A]/35 bg-[#111624] p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#D4AF6A] font-medium">{item.position}</span>
                    <span className="text-[#9B96AA]">
                      {item.reversed ? 'Umgekehrt' : 'Aufrecht'}
                    </span>
                  </div>

                  <div className="rounded-lg border border-[#D4AF6A]/25 bg-gradient-to-b from-[#1A2136] to-[#0B0E17] p-4 text-center space-y-2">
                    <p className="text-xs font-mono text-[#BEB2DC] tabular-nums">
                      {item.card.arcana} {item.card.romanNumeral ? `· ${item.card.romanNumeral}` : ''}
                    </p>
                    <h3
                      className={`text-xl font-display font-semibold text-[#F6EBD8] ${
                        item.reversed ? 'italic' : ''
                      }`}
                    >
                      {item.card.name}
                    </h3>
                    <p className="text-xs text-[#A39EB3]">
                      {item.card.keywords.join(' · ')}
                    </p>
                  </div>

                  <p className="text-sm text-[#D6D2E0] leading-relaxed">
                    {item.reversed ? item.card.reversedMeaning : item.card.uprightMeaning}
                  </p>
                </div>

                <p className="text-xs text-[#BEB2DC] pt-3 border-t border-white/[0.06] leading-relaxed">
                  Reflexion: {item.card.reflectionQuestion}
                </p>
              </article>
            ))}
          </div>

          {/* Actions once Spread is Complete */}
          {isComplete && (
            <div className="rounded-xl border border-white/[0.08] bg-[#111624] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void handleRequestAiInterpretation()}
                    disabled={loadingAi}
                    className="px-4 py-2.5 text-sm font-medium bg-[#D4AF6A] text-[#080A12] rounded-lg hover:bg-[#EBD29E] disabled:opacity-50 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {loadingAi ? 'Deutung wird verfasst...' : 'Ausführliche KI-Deutung anfordern'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleSaveReading()}
                    disabled={saving}
                    className="px-4 py-2.5 text-sm font-medium bg-white/[0.06] text-[#EDE9E3] border border-white/10 rounded-lg hover:bg-white/[0.1] disabled:opacity-50 transition-colors whitespace-nowrap"
                  >
                    {saving ? 'Speichert...' : 'Legung speichern'}
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleCopyToJournal()}
                    className="px-4 py-2.5 text-sm font-medium bg-white/[0.04] text-[#BEB2DC] border border-white/10 rounded-lg hover:text-[#F6EBD8] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Ins Tagebuch</span>
                  </button>
                </div>

                {savedNotice && <span className="text-xs text-[#D4AF6A]">{savedNotice}</span>}
              </div>

              {errorMsg && (
                <p className="text-xs text-rose-300 bg-rose-950/40 border border-rose-500/30 rounded-lg px-4 py-2.5">
                  {errorMsg}
                </p>
              )}

              {interpretation && (
                <div className="pt-4 border-t border-white/[0.07] space-y-2">
                  <p className="text-xs text-[#D4AF6A] font-medium">
                    Symbolische KI-Interpretation (Reflexionsimpuls)
                  </p>
                  <div className="text-sm text-[#EDE9E3] leading-relaxed whitespace-pre-wrap">
                    {interpretation}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Saved Readings History */}
      <section className="rounded-xl border border-white/[0.08] bg-[#111624] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-display font-semibold text-[#F6EBD8]">
            Gespeicherte Legungen
          </h2>
          <span className="text-xs text-[#A39EB3] tabular-nums">
            {savedReadings.length} Einträge
          </span>
        </div>

        {savedReadings.length === 0 ? (
          <p className="text-sm text-[#9B96AA]">
            Sobald du eine Legung speicherst, erscheint sie hier dauerhaft für spätere Rückblicke.
          </p>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {savedReadings.map((reading) => (
              <details key={reading.id} className="py-4 first:pt-0 last:pb-0 group">
                <summary className="cursor-pointer list-none flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-[#F6EBD8] group-hover:text-[#D4AF6A] transition-colors">
                      {reading.spreadTitle} — {reading.question}
                    </p>
                    <p className="text-xs text-[#A39EB3]">
                      {reading.cardSummary.join(' · ')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      void deleteTarotReading(uid, reading.id).then(onReadingsChanged);
                    }}
                    aria-label="Legung löschen"
                    className="p-1.5 text-[#7B768C] hover:text-rose-400 transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </summary>
                <div className="mt-3 pt-3 border-t border-white/[0.05] text-sm text-[#D6D2E0] leading-relaxed whitespace-pre-wrap">
                  {reading.interpretation}
                </div>
              </details>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
