import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  BookOpen,
  Calendar,
  Compass,
  Gem,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  Sparkles,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import type {
  AppSection,
  Conversation,
  DreamEntryRecord,
  JournalEntryRecord,
  MemoryItem,
  RitualLogRecord,
  TarotReadingRecord,
  UserProfile,
} from './types/spiritual';
import { auth, googleProvider } from './lib/firebase';
import {
  createJournalEntry,
  ensureUserProfile,
  listConversations,
  listDreamEntries,
  listJournalEntries,
  listMemoryItems,
  listRitualLogs,
  listTarotReadings,
} from './lib/firestoreService';
import { getMoonStatus } from './lib/astronomy';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MoonPhaseSvg } from './components/MoonPhaseSvg';
import { DashboardView } from './components/DashboardView';
import { SpiritualChatView } from './components/SpiritualChatView';
import { TarotView } from './components/TarotView';
import { AstrologyView } from './components/AstrologyView';
import { DreamView } from './components/DreamView';
import { CrystalsView } from './components/CrystalsView';
import { MoonCalendarView } from './components/MoonCalendarView';
import { RitualsView } from './components/RitualsView';
import { JournalView } from './components/JournalView';
import { ProfilePricingView } from './components/ProfilePricingView';

const NAV_ITEMS: Array<{ id: AppSection; label: string; icon: React.ReactNode }> = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'begleiter', label: 'KI-Begleiter', icon: <MessageCircle className="w-4 h-4" /> },
  { id: 'tarot', label: 'Tarot & Orakel', icon: <Sparkles className="w-4 h-4" /> },
  { id: 'astrologie', label: 'Astrologie', icon: <Compass className="w-4 h-4" /> },
  { id: 'traeume', label: 'Traumdeutung', icon: <Moon className="w-4 h-4" /> },
  { id: 'kristalle', label: 'Kristallwelt', icon: <Gem className="w-4 h-4" /> },
  { id: 'mondkalender', label: 'Mondkalender', icon: <Calendar className="w-4 h-4" /> },
  { id: 'rituale', label: 'Rituale', icon: <Sun className="w-4 h-4" /> },
  { id: 'tagebuch', label: 'Tagebuch', icon: <BookOpen className="w-4 h-4" /> },
  { id: 'profil', label: 'Mein Profil', icon: <UserIcon className="w-4 h-4" /> },
];

const HERO_BACKDROP = '/src/assets/images/hero_cosmos_sanctuary_1797160901871.jpg';

function SpiritualCompanionShell() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [section, setSection] = useState<AppSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [tarotReadings, setTarotReadings] = useState<TarotReadingRecord[]>([]);
  const [dreamEntries, setDreamEntries] = useState<DreamEntryRecord[]>([]);
  const [journalEntries, setJournalEntries] = useState<JournalEntryRecord[]>([]);
  const [ritualLogs, setRitualLogs] = useState<RitualLogRecord[]>([]);
  const [loadingUserData, setLoadingUserData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loadAllUserData = useCallback(async (firebaseUser: User) => {
    setLoadingUserData(true);
    setDataError(null);
    try {
      const prof = await ensureUserProfile(firebaseUser);
      setProfile(prof);

      const [memList, convList, tarotList, dreamList, journalList, ritualList] = await Promise.all([
        listMemoryItems(firebaseUser.uid),
        listConversations(firebaseUser.uid),
        listTarotReadings(firebaseUser.uid),
        listDreamEntries(firebaseUser.uid),
        listJournalEntries(firebaseUser.uid),
        listRitualLogs(firebaseUser.uid),
      ]);

      setMemories(memList);
      setConversations(convList);
      setTarotReadings(tarotList);
      setDreamEntries(dreamList);
      setJournalEntries(journalList);
      setRitualLogs(ritualList);
    } catch (err) {
      setDataError(
        err instanceof Error
          ? 'Deine persönlichen Daten konnten nicht vollständig geladen werden.'
          : 'Unbekannter Ladefehler.',
      );
    } finally {
      setLoadingUserData(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setProfile(null);
      setMemories([]);
      setConversations([]);
      setTarotReadings([]);
      setDreamEntries([]);
      setJournalEntries([]);
      setRitualLogs([]);
      setActiveConversationId(null);
      return;
    }
    void loadAllUserData(user);
  }, [authReady, user, loadAllUserData]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Das Anmeldefenster wurde geschlossen. Bitte versuche es erneut.');
      } else if (msg.includes('popup-blocked')) {
        setAuthError('Bitte erlaube Pop-ups für diese Seite, um dich mit Google anzumelden.');
      } else {
        setAuthError('Die Anmeldung konnte nicht abgeschlossen werden. Bitte versuche es erneut.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setSection('dashboard');
    setMobileMenuOpen(false);
  };

  const navigateTo = (next: AppSection) => {
    setSection(next);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const moon = getMoonStatus();

  // Auth loading state
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#080A12] flex items-center justify-center p-6">
        <div className="text-center space-y-4">
          <MoonPhaseSvg phaseAngle={moon.phaseAngle} size={56} className="mx-auto" />
          <p className="text-sm text-[#BEB2DC]">Verbinde mit deinem persönlichen Raum...</p>
        </div>
      </div>
    );
  }

  // Signed-out Sanctuary Onboarding
  if (!user) {
    return (
      <div className="min-h-screen bg-[#080A12] text-[#EDE9E3] flex flex-col justify-between">
        <header className="border-b border-white/[0.08] px-6 py-4 flex items-center justify-between gap-8 max-w-6xl w-full mx-auto">
          <span className="font-display text-xl font-semibold text-[#F6EBD8] whitespace-nowrap shrink-0">
            Spiritual Companion
          </span>
          <span className="hidden sm:inline text-xs text-[#A39EB3] whitespace-nowrap">
            {moon.phaseName} · {moon.illuminationPct}% beleuchtet
          </span>
          <button
            type="button"
            onClick={() => void handleSignIn()}
            disabled={signingIn}
            className="px-4 py-2 text-xs font-medium bg-[#D4AF6A] text-[#080A12] rounded-lg hover:bg-[#EBD29E] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            {signingIn ? 'Anmeldung...' : 'Mit Google anmelden'}
          </button>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs text-[#D4AF6A] font-medium">
              Achtsame KI-Begleitung · Tarot · Astronomische Astrologie
            </p>
            <h1 className="text-4xl sm:text-5xl font-display font-semibold text-[#F6EBD8] leading-tight">
              Ein ruhiger digitaler Raum für deine innere Orientierung.
            </h1>
            <p className="text-base text-[#C8C3D4] leading-relaxed max-w-xl">
              Spiritual Companion verbindet einfühlsame KI-Gespräche mit interaktiven Tarotlegungen, präzisen Mond- und Horoskopberechnungen, Traumdeutung, Kristallwissen und deinem privaten Tagebuch.
            </p>

            {authError && (
              <p className="text-xs text-rose-300 bg-rose-950/40 border border-rose-500/30 rounded-lg px-4 py-2.5">
                {authError}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => void handleSignIn()}
                disabled={signingIn}
                className="px-6 py-3 text-sm font-medium bg-[#D4AF6A] text-[#080A12] rounded-lg hover:bg-[#EBD29E] disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                {signingIn ? 'Verbindung wird hergestellt...' : 'Persönlichen Raum öffnen'}
              </button>
              <span className="text-xs text-[#888399]">
                Kostenloser Free-Tarif · Strikte Datentrennung pro Konto
              </span>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/[0.08] text-xs">
              <div>
                <p className="text-[#F6EBD8] font-medium">78-Karten-Tarot</p>
                <p className="text-[#9B96AA] mt-1">Interaktives Ziehen & KI-Reflexion</p>
              </div>
              <div>
                <p className="text-[#F6EBD8] font-medium">Echte Ephemeriden</p>
                <p className="text-[#9B96AA] mt-1">Mondphasen, Aszendent & Transite</p>
              </div>
              <div>
                <p className="text-[#F6EBD8] font-medium">Kontrolliertes Gedächtnis</p>
                <p className="text-[#9B96AA] mt-1">Jederzeit einsehbar & löschbar</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-xl overflow-hidden border border-white/10 bg-[#111624] aspect-[4/3]">
              <img
                src={HERO_BACKDROP}
                alt="Observatorium bei Nacht mit Mond und Sternbildern"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-85"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080A12] via-[#080A12]/20 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-[#D4AF6A]">Aktueller Himmel</p>
                  <p className="text-lg font-display font-semibold text-[#F6EBD8]">
                    {moon.phaseName} im Zeichen {moon.moonSign.name}
                  </p>
                </div>
                <MoonPhaseSvg phaseAngle={moon.phaseAngle} size={46} />
              </div>
            </div>
          </div>
        </main>

        <footer className="border-t border-white/[0.07] px-6 py-4 text-xs text-[#7B768C] text-center">
          Spiritual Companion · Symbolische Reflexionsplattform · Kein Ersatz für medizinische, psychotherapeutische, rechtliche oder finanzielle Beratung
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080A12] text-[#EDE9E3] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-white/[0.08] bg-[#0B0E17] min-h-screen sticky top-0 h-screen justify-between p-5">
        <div className="space-y-6">
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className="text-left block w-full"
          >
            <span className="font-display text-2xl font-semibold text-[#F6EBD8] tracking-tight whitespace-nowrap">
              Spiritual Companion
            </span>
          </button>

          <nav aria-label="Hauptnavigation" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#161C2E] text-[#EBD29E] font-medium border border-[#D4AF6A]/25'
                      : 'text-[#B8B4C4] hover:text-[#F6EBD8] hover:bg-white/[0.04]'
                  }`}
                >
                  <span className={active ? 'text-[#D4AF6A]' : 'text-[#888399]'}>{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-white/[0.08] space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <p className="text-[#F6EBD8] font-medium truncate">
                {profile?.displayName || user.displayName || 'Mein Konto'}
              </p>
              <p className="text-[#888399] truncate">
                {profile?.plan === 'free' ? 'Free-Tarif' : profile?.plan}
              </p>
            </div>
            <MoonPhaseSvg phaseAngle={moon.phaseAngle} size={30} className="shrink-0" />
          </div>

          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#A39EB3] hover:text-[#F6EBD8] rounded-lg bg-white/[0.03] hover:bg-white/[0.07] transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Abmelden</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar (Compact, single-row, <= 56px) */}
      <header className="lg:hidden sticky top-0 z-40 h-14 px-4 border-b border-white/[0.08] bg-[#0B0E17]/95 backdrop-blur-md flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigateTo('dashboard')}
          className="font-display text-lg font-semibold text-[#F6EBD8] whitespace-nowrap truncate"
        >
          Spiritual Companion
        </button>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label={mobileMenuOpen ? 'Navigation schließen' : 'Navigation öffnen'}
          className="p-2 text-[#EDE9E3] rounded-lg bg-white/[0.06]"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 top-14 z-30 bg-[#080A12]/95 backdrop-blur-md p-5 overflow-y-auto space-y-6">
          <nav aria-label="Mobile Navigation" className="grid grid-cols-1 gap-1.5">
            {NAV_ITEMS.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition-colors ${
                    active
                      ? 'bg-[#161C2E] text-[#EBD29E] font-medium border border-[#D4AF6A]/30'
                      : 'text-[#C8C3D4] hover:bg-white/[0.05]'
                  }`}
                >
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between">
            <span className="text-xs text-[#A39EB3]">
              {profile?.displayName || user.email}
            </span>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="px-3 py-2 text-xs text-[#EDE9E3] bg-white/[0.06] rounded-lg inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Abmelden</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 px-4 sm:px-8 py-6 sm:py-8 max-w-6xl w-full mx-auto">
        {dataError && (
          <div className="mb-6 rounded-lg bg-rose-950/40 border border-rose-500/30 px-4 py-3 text-xs text-rose-200 flex items-center justify-between gap-3">
            <span>{dataError}</span>
            <button
              type="button"
              onClick={() => void loadAllUserData(user)}
              className="underline whitespace-nowrap"
            >
              Erneut laden
            </button>
          </div>
        )}

        {loadingUserData && !profile ? (
          <div className="py-20 text-center space-y-3">
            <MoonPhaseSvg phaseAngle={moon.phaseAngle} size={48} className="mx-auto" />
            <p className="text-sm text-[#A39EB3]">Lade deinen persönlichen Bereich...</p>
          </div>
        ) : (
          <>
            {section === 'dashboard' && (
              <DashboardView
                profile={profile}
                conversations={conversations}
                tarotReadings={tarotReadings}
                dreamEntries={dreamEntries}
                journalEntries={journalEntries}
                ritualLogs={ritualLogs}
                onNavigate={navigateTo}
                onSelectConversation={(id) => setActiveConversationId(id)}
                onQuickJournalPrompt={async (title, content) => {
                  await createJournalEntry(user.uid, {
                    category: 'gedanken',
                    title,
                    content,
                    mood: 'Reflektiert',
                    tags: ['Tagesimpuls'],
                  });
                  const updated = await listJournalEntries(user.uid);
                  setJournalEntries(updated);
                }}
              />
            )}

            {section === 'begleiter' && (
              <SpiritualChatView
                uid={user.uid}
                profile={profile}
                memories={memories}
                conversations={conversations}
                activeConversationId={activeConversationId}
                onSelectConversation={(id) => setActiveConversationId(id)}
                onConversationsChanged={async () => {
                  const list = await listConversations(user.uid);
                  setConversations(list);
                }}
                onProfileUsageUpdated={(usage) => {
                  setProfile((prev) =>
                    prev
                      ? {
                          ...prev,
                          dailyAiRequests: usage.dailyAiRequests,
                          dailyAiDate: usage.dailyAiDate,
                        }
                      : prev,
                  );
                }}
                onOpenMemorySettings={() => navigateTo('profil')}
              />
            )}

            {section === 'tarot' && (
              <TarotView
                uid={user.uid}
                profile={profile}
                memories={memories}
                savedReadings={tarotReadings}
                onReadingsChanged={async () => {
                  const list = await listTarotReadings(user.uid);
                  setTarotReadings(list);
                }}
                onSaveToJournal={async (title, content) => {
                  await createJournalEntry(user.uid, {
                    category: 'tarot',
                    title,
                    content,
                    mood: 'Reflektiert',
                    tags: ['Tarot'],
                  });
                  const updated = await listJournalEntries(user.uid);
                  setJournalEntries(updated);
                }}
              />
            )}

            {section === 'astrologie' && (
              <AstrologyView
                uid={user.uid}
                profile={profile}
                memories={memories}
                onProfileUpdated={async () => {
                  const updated = await ensureUserProfile(user);
                  setProfile(updated);
                }}
              />
            )}

            {section === 'traeume' && (
              <DreamView
                uid={user.uid}
                profile={profile}
                memories={memories}
                dreamEntries={dreamEntries}
                onDreamsChanged={async () => {
                  const list = await listDreamEntries(user.uid);
                  setDreamEntries(list);
                }}
              />
            )}

            {section === 'kristalle' && <CrystalsView />}

            {section === 'mondkalender' && <MoonCalendarView />}

            {section === 'rituale' && (
              <RitualsView
                uid={user.uid}
                ritualLogs={ritualLogs}
                onRitualLogsChanged={async () => {
                  const list = await listRitualLogs(user.uid);
                  setRitualLogs(list);
                }}
              />
            )}

            {section === 'tagebuch' && (
              <JournalView
                uid={user.uid}
                entries={journalEntries}
                onEntriesChanged={async () => {
                  const list = await listJournalEntries(user.uid);
                  setJournalEntries(list);
                }}
              />
            )}

            {section === 'profil' && (
              <ProfilePricingView
                uid={user.uid}
                profile={profile}
                memories={memories}
                counts={{
                  conversations: conversations.length,
                  tarot: tarotReadings.length,
                  dreams: dreamEntries.length,
                  journal: journalEntries.length,
                  rituals: ritualLogs.length,
                }}
                onProfileChanged={async () => {
                  const updated = await ensureUserProfile(user);
                  setProfile(updated);
                }}
                onMemoriesChanged={async () => {
                  const list = await listMemoryItems(user.uid);
                  setMemories(list);
                }}
                onAccountDeleted={handleSignOut}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SpiritualCompanionShell />
    </ErrorBoundary>
  );
}
