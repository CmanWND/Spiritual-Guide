import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Compass,
  Gem,
  MessageCircle,
  Moon,
  Sparkles,
  Sun,
} from 'lucide-react';
import type {
  AppSection,
  Conversation,
  DreamEntryRecord,
  JournalEntryRecord,
  RitualLogRecord,
  TarotReadingRecord,
  UserProfile,
} from '../types/spiritual';
import { getMoonStatus, getUpcomingLunarEvents } from '../lib/astronomy';
import { getDeterministicDailyCard, TAROT_CARD_BACK_IMAGE } from '../data/tarotDeck';
import { getDailyGuidanceSeed } from '../data/rituals';
import { MoonPhaseSvg } from './MoonPhaseSvg';

interface DashboardViewProps {
  profile: UserProfile | null;
  conversations: Conversation[];
  tarotReadings: TarotReadingRecord[];
  dreamEntries: DreamEntryRecord[];
  journalEntries: JournalEntryRecord[];
  ritualLogs: RitualLogRecord[];
  onNavigate: (section: AppSection) => void;
  onSelectConversation: (conversationId: string) => void;
  onQuickJournalPrompt: (title: string, promptContent: string) => Promise<void>;
}

const HERO_IMAGE = '/src/assets/images/hero_cosmos_sanctuary_1797160901871.jpg';

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  conversations,
  tarotReadings,
  dreamEntries,
  journalEntries,
  ritualLogs,
  onNavigate,
  onSelectConversation,
  onQuickJournalPrompt,
}) => {
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const moon = getMoonStatus(now);
  const upcomingEvents = getUpcomingLunarEvents(now, 4);
  const dailyGuidance = getDailyGuidanceSeed(now);
  const dailyCardInfo = getDeterministicDailyCard(profile?.uid || 'sanctuary', todayStr);

  const [dailyCardFlipped, setDailyCardFlipped] = useState(false);
  const [reflectionNote, setReflectionNote] = useState('');
  const [savingReflection, setSavingReflection] = useState(false);
  const [reflectionSaved, setReflectionSaved] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const hour = now.getHours();
  const greeting =
    hour < 11 ? 'Guten Morgen' : hour < 17 ? 'Guten Tag' : hour < 22 ? 'Guten Abend' : 'Stille Nacht';
  const firstName = profile?.displayName?.split(' ')[0] || 'Reisende';

  const dateFormatted = now.toLocaleDateString('de-DE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const handleSaveQuickReflection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reflectionNote.trim() || savingReflection) return;
    setSavingReflection(true);
    try {
      await onQuickJournalPrompt(
        `Tagesreflexion (${now.toLocaleDateString('de-DE')})`,
        `Frage: ${dailyGuidance.question}\n\nMeine Gedanken:\n${reflectionNote.trim()}`,
      );
      setReflectionNote('');
      setReflectionSaved(true);
      setTimeout(() => setReflectionSaved(false), 3500);
    } finally {
      setSavingReflection(false);
    }
  };

  const quickActions: Array<{ id: AppSection; label: string; desc: string; icon: React.ReactNode }> = [
    { id: 'begleiter', label: 'KI-Begleiter', desc: 'Persönliches Gespräch', icon: <MessageCircle className="w-4 h-4 text-[#D4AF6A]" /> },
    { id: 'tarot', label: 'Tarot & Orakel', desc: 'Karten ziehen & deuten', icon: <Sparkles className="w-4 h-4 text-[#D4AF6A]" /> },
    { id: 'astrologie', label: 'Astrologie', desc: 'Horoskop & Transite', icon: <Compass className="w-4 h-4 text-[#BEB2DC]" /> },
    { id: 'traeume', label: 'Traumdeutung', desc: 'Symbole entschlüsseln', icon: <Moon className="w-4 h-4 text-[#BEB2DC]" /> },
    { id: 'kristalle', label: 'Kristallwelt', desc: 'Mineralien & Tradition', icon: <Gem className="w-4 h-4 text-[#D4AF6A]" /> },
    { id: 'mondkalender', label: 'Mondkalender', desc: 'Zyklen & Vollmond', icon: <Calendar className="w-4 h-4 text-[#BEB2DC]" /> },
    { id: 'rituale', label: 'Rituale', desc: 'Intention & Stille', icon: <Sun className="w-4 h-4 text-[#D4AF6A]" /> },
    { id: 'tagebuch', label: 'Tagebuch', desc: 'Private Reflexionen', icon: <BookOpen className="w-4 h-4 text-[#BEB2DC]" /> },
  ];

  const totalReflections =
    tarotReadings.length + dreamEntries.length + journalEntries.length + ritualLogs.length;

  return (
    <div className="space-y-8">
      {/* Hero Sanctuary Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#111624] min-h-[280px] flex flex-col justify-between p-6 sm:p-8">
          {!heroImgFailed && (
            <img
              src={HERO_IMAGE}
              alt="Ruhiges Sternenobservatorium bei Nacht"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover opacity-35"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#080A12] via-[#0B0E17]/75 to-[#0B0E17]/40" />

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 text-xs text-[#BEB2DC]">
            <span>{dateFormatted}</span>
            {profile?.sunSign && (
              <span>
                {profile.sunSign}
                {profile.moonSign ? ` · Mond in ${profile.moonSign}` : ''}
              </span>
            )}
          </div>

          <div className="relative z-10 space-y-4 mt-8">
            <h1 className="text-3xl sm:text-4xl font-display font-semibold text-[#F6EBD8] leading-tight">
              {greeting}, {firstName}.
            </h1>
            <p className="text-sm sm:text-base text-[#DDD6EE] max-w-2xl leading-relaxed">
              {dailyGuidance.message}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('begleiter')}
                className="px-4 py-2.5 text-sm font-medium bg-[#D4AF6A] text-[#080A12] rounded-lg hover:bg-[#EBD29E] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <span>Mit Begleiter sprechen</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('tarot')}
                className="px-4 py-2.5 text-sm font-medium bg-white/[0.06] text-[#EDE9E3] border border-white/10 rounded-lg hover:bg-white/[0.1] transition-colors whitespace-nowrap shrink-0"
              >
                Tarot-Legung öffnen
              </button>
            </div>
          </div>
        </div>

        {/* Live Astronomical Moon Status */}
        <div className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#111624] p-6 sm:p-8 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs text-[#D4AF6A] font-medium">Aktuelle Mondphase</p>
              <h2 className="text-2xl font-display font-semibold text-[#F6EBD8]">
                {moon.phaseName}
              </h2>
              <p className="text-xs text-[#A39EB3] tabular-nums">
                {moon.illuminationPct}% beleuchtet · Mondalter {moon.lunarAgeDays} Tage · Im Zeichen {moon.moonSign.name}
              </p>
            </div>
            <MoonPhaseSvg phaseAngle={moon.phaseAngle} size={64} className="shrink-0" />
          </div>

          <p className="text-sm text-[#D6D2E0] leading-relaxed my-5">
            {moon.impulse}
          </p>

          <div className="pt-4 border-t border-white/[0.07] flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => onNavigate('mondkalender')}
              className="text-xs font-medium text-[#D4AF6A] hover:text-[#EBD29E] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>Zum Mondkalender</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('rituale')}
              className="text-xs font-medium text-[#BEB2DC] hover:text-[#EDE9E3] transition-colors whitespace-nowrap"
            >
              Passendes Ritual ansehen
            </button>
          </div>
        </div>
      </section>

      {/* Progress KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-white/[0.08] bg-[#111624] p-5">
          <p className="text-xs text-[#A39EB3]">Gespräche</p>
          <p className="mt-1 text-2xl font-semibold text-[#F6EBD8] tabular-nums">
            {conversations.length}
          </p>
          <p className="mt-1 text-xs text-[#888399]">Mit deinem KI-Begleiter</p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#111624] p-5">
          <p className="text-xs text-[#A39EB3]">Tarot-Legungen</p>
          <p className="mt-1 text-2xl font-semibold text-[#F6EBD8] tabular-nums">
            {tarotReadings.length}
          </p>
          <p className="mt-1 text-xs text-[#888399]">Gespeicherte Deutungen</p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#111624] p-5">
          <p className="text-xs text-[#A39EB3]">Träume & Tagebuch</p>
          <p className="mt-1 text-2xl font-semibold text-[#F6EBD8] tabular-nums">
            {dreamEntries.length + journalEntries.length}
          </p>
          <p className="mt-1 text-xs text-[#888399]">Private Einträge</p>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#111624] p-5">
          <p className="text-xs text-[#A39EB3]">Praxis & Rituale</p>
          <p className="mt-1 text-2xl font-semibold text-[#F6EBD8] tabular-nums">
            {totalReflections}
          </p>
          <p className="mt-1 text-xs text-[#888399]">Gesammelte Impulse gesamt</p>
        </div>
      </section>

      {/* Daily Tarot Card + Daily Reflection */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Personal Daily Tarot Card */}
        <div className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#111624] p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-xs text-[#D4AF6A] font-medium">Persönliche Tageskarte</p>
              <h2 className="text-xl font-display font-semibold text-[#F6EBD8]">
                {dailyCardFlipped ? dailyCardInfo.card.name : 'Bereit zum Aufdecken'}
              </h2>
            </div>
            {dailyCardFlipped && (
              <span className="text-xs text-[#BEB2DC]">
                {dailyCardInfo.card.arcana} · {dailyCardInfo.reversed ? 'Umgekehrt' : 'Aufrecht'}
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6 my-2">
            <button
              type="button"
              onClick={() => setDailyCardFlipped((prev) => !prev)}
              aria-label={dailyCardFlipped ? 'Tageskarte verdecken' : 'Tageskarte aufdecken'}
              className="perspective-1000 w-36 h-52 shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF6A] rounded-lg"
            >
              <div
                className={`relative w-full h-full transition-transform duration-500 preserve-3d ${
                  dailyCardFlipped ? 'rotate-y-180' : ''
                }`}
              >
                {/* Front (Card Back Pattern) */}
                <div className="absolute inset-0 backface-hidden rounded-lg overflow-hidden border border-[#D4AF6A]/40 bg-[#161C2E]">
                  <img
                    src={TAROT_CARD_BACK_IMAGE}
                    alt="Rückseite der Tarot-Tageskarte"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                {/* Revealed Face */}
                <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-lg border border-[#D4AF6A]/60 bg-gradient-to-b from-[#1A2136] to-[#0E1320] p-3 flex flex-col justify-between text-center">
                  <span className="text-[11px] text-[#D4AF6A] font-mono tabular-nums">
                    {dailyCardInfo.card.romanNumeral || dailyCardInfo.card.number}
                  </span>
                  <div className={`space-y-1 ${dailyCardInfo.reversed ? 'rotate-180' : ''}`}>
                    <p className="text-sm font-display font-semibold text-[#F6EBD8] leading-tight">
                      {dailyCardInfo.card.name}
                    </p>
                    <p className="text-[11px] text-[#BEB2DC]">{dailyCardInfo.card.element}</p>
                  </div>
                  <span className="text-[10px] text-[#A39EB3]">
                    {dailyCardInfo.reversed ? 'Umgekehrt' : 'Aufrecht'}
                  </span>
                </div>
              </div>
            </button>

            <div className="flex-1 space-y-3 text-sm">
              {!dailyCardFlipped ? (
                <>
                  <p className="text-[#C8C3D4] leading-relaxed">
                    Tippe auf die Karte, um deinen heutigen symbolischen Impuls aufzudecken.
                  </p>
                  <button
                    type="button"
                    onClick={() => setDailyCardFlipped(true)}
                    className="px-4 py-2 text-xs font-medium bg-[#D4AF6A]/15 text-[#EBD29E] border border-[#D4AF6A]/35 rounded-lg hover:bg-[#D4AF6A]/25 transition-colors whitespace-nowrap"
                  >
                    Tageskarte aufdecken
                  </button>
                </>
              ) : (
                <>
                  <p className="text-xs text-[#BEB2DC]">
                    {dailyCardInfo.card.keywords.join(' · ')}
                  </p>
                  <p className="text-[#EDE9E3] leading-relaxed">
                    {dailyCardInfo.reversed
                      ? dailyCardInfo.card.reversedMeaning
                      : dailyCardInfo.card.uprightMeaning}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('tarot')}
                    className="text-xs font-medium text-[#D4AF6A] hover:text-[#EBD29E] inline-flex items-center gap-1"
                  >
                    <span>Weitere Legung starten</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Daily Reflection Question -> Direct Journal Save */}
        <div className="lg:col-span-7 rounded-xl border border-white/[0.08] bg-[#111624] p-6 flex flex-col justify-between">
          <div className="space-y-2">
            <p className="text-xs text-[#D4AF6A] font-medium">Tägliche Reflexionsfrage</p>
            <h2 className="text-xl sm:text-2xl font-display font-semibold text-[#F6EBD8] leading-snug">
              „{dailyGuidance.question}“
            </h2>
          </div>

          <form onSubmit={handleSaveQuickReflection} className="mt-5 space-y-3">
            <textarea
              value={reflectionNote}
              onChange={(e) => setReflectionNote(e.target.value)}
              rows={3}
              maxLength={2000}
              placeholder="Schreibe hier einen kurzen Gedanken für dein spirituelles Tagebuch..."
              className="w-full rounded-lg bg-[#0B0E17] border border-white/10 px-4 py-3 text-sm text-[#EDE9E3] placeholder-[#7B768C] focus:outline-none focus:border-[#D4AF6A]/60"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#888399]">
                {reflectionSaved
                  ? 'Im spirituellen Tagebuch gespeichert.'
                  : 'Wird privat in deinem Tagebuch gespeichert.'}
              </span>
              <button
                type="submit"
                disabled={!reflectionNote.trim() || savingReflection}
                className="px-4 py-2 text-xs font-medium bg-[#D4AF6A] text-[#080A12] rounded-lg hover:bg-[#EBD29E] disabled:opacity-45 transition-colors whitespace-nowrap"
              >
                {savingReflection ? 'Speichert...' : 'Im Tagebuch speichern'}
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Quick Access Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-display font-semibold text-[#F6EBD8]">
            Alle Bereiche im Überblick
          </h2>
          <span className="text-xs text-[#A39EB3]">Direktzugriff</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {quickActions.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className="text-left rounded-xl border border-white/[0.08] bg-[#111624] hover:bg-[#161C2E] hover:border-[#D4AF6A]/35 p-4 transition-colors space-y-2"
            >
              <div className="flex items-center justify-between">
                {item.icon}
                <ArrowRight className="w-3.5 h-3.5 text-[#7B768C]" />
              </div>
              <div>
                <p className="text-sm font-medium text-[#EDE9E3]">{item.label}</p>
                <p className="text-xs text-[#9B96AA] mt-0.5">{item.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Recent Conversations & Upcoming Lunar Events */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-xl border border-white/[0.08] bg-[#111624] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-display font-semibold text-[#F6EBD8]">
              Letzte Gespräche mit dem Begleiter
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('begleiter')}
              className="text-xs font-medium text-[#D4AF6A] hover:text-[#EBD29E] whitespace-nowrap"
            >
              Alle öffnen
            </button>
          </div>

          {conversations.length === 0 ? (
            <div className="py-6 space-y-3">
              <p className="text-sm text-[#A39EB3]">
                Du hast noch kein Gespräch begonnen. Stelle dem spirituellen Begleiter eine erste Frage zu deiner aktuellen Situation, zu Tarot oder zu Achtsamkeit.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('begleiter')}
                className="px-4 py-2 text-xs font-medium bg-white/[0.06] text-[#EDE9E3] border border-white/10 rounded-lg hover:bg-white/[0.1] transition-colors"
              >
                Erstes Gespräch beginnen
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-white/[0.06]">
              {conversations.slice(0, 4).map((conv) => (
                <li key={conv.id} className="py-3 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectConversation(conv.id);
                      onNavigate('begleiter');
                    }}
                    className="w-full text-left group flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#EDE9E3] group-hover:text-[#EBD29E] truncate transition-colors">
                        {conv.title}
                      </p>
                      <p className="text-xs text-[#9B96AA] mt-0.5 truncate">
                        {conv.topic} · {conv.messageCount} Nachrichten
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#7B768C] group-hover:text-[#D4AF6A] shrink-0 mt-1" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="lg:col-span-6 rounded-xl border border-white/[0.08] bg-[#111624] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-display font-semibold text-[#F6EBD8]">
              Anstehende Mond- & Jahresereignisse
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('mondkalender')}
              className="text-xs font-medium text-[#D4AF6A] hover:text-[#EBD29E] whitespace-nowrap"
            >
              Kalender
            </button>
          </div>

          <ul className="divide-y divide-white/[0.06]">
            {upcomingEvents.map((ev) => (
              <li key={ev.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-[#EDE9E3]">{ev.title}</p>
                  <p className="text-xs text-[#9B96AA] leading-relaxed">{ev.description}</p>
                </div>
                <span className="text-xs font-mono tabular-nums text-[#D4AF6A] shrink-0">
                  {ev.date.toLocaleDateString('de-DE', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                  })}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
};
