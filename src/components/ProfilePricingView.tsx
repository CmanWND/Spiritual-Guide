import React, { useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import type {
  MemoryCategory,
  MemoryItem,
  UserProfile,
} from '../types/spiritual';
import {
  createMemoryItem,
  deleteAllUserData,
  deleteMemoryItem,
  toggleMemoryItemActive,
  updateUserProfileFields,
} from '../lib/firestoreService';

interface ProfilePricingViewProps {
  uid: string;
  profile: UserProfile | null;
  memories: MemoryItem[];
  counts: {
    conversations: number;
    tarot: number;
    dreams: number;
    journal: number;
    rituals: number;
  };
  onProfileChanged: () => Promise<void>;
  onMemoriesChanged: () => Promise<void>;
  onAccountDeleted: () => Promise<void>;
}

const INTEREST_OPTIONS = [
  'Tarot',
  'Astrologie',
  'Mondphasen',
  'Traumdeutung',
  'Kristalle',
  'Rituale',
  'Achtsamkeit',
  'Rauhnächte',
];

const MEMORY_CATEGORIES: Array<{ id: MemoryCategory; label: string }> = [
  { id: 'fokus', label: 'Aktueller Fokus' },
  { id: 'praxis', label: 'Spirituelle Praxis' },
  { id: 'thema', label: 'Wiederkehrendes Thema' },
  { id: 'notiz', label: 'Persönliche Notiz' },
];

export const ProfilePricingView: React.FC<ProfilePricingViewProps> = ({
  uid,
  profile,
  memories,
  counts,
  onProfileChanged,
  onMemoriesChanged,
  onAccountDeleted,
}) => {
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [interests, setInterests] = useState<string[]>(profile?.interests || []);
  const [preferredTopicsRaw, setPreferredTopicsRaw] = useState(
    (profile?.preferredTopics || []).join(', '),
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);

  const [memoryCategory, setMemoryCategory] = useState<MemoryCategory>('fokus');
  const [memoryText, setMemoryText] = useState('');
  const [addingMemory, setAddingMemory] = useState(false);

  const [confirmDeleteStep, setConfirmDeleteStep] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);
  const [selectedPlanPreview, setSelectedPlanPreview] = useState<string | null>(null);

  const toggleInterest = (interest: string) => {
    setInterests((prev) =>
      prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest].slice(0, 12),
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingProfile) return;
    setSavingProfile(true);
    setProfileSavedMsg(null);
    try {
      const preferredTopics = preferredTopicsRaw
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 12);
      await updateUserProfileFields(uid, {
        displayName: displayName.trim() || profile?.displayName || 'Reisende',
        interests,
        preferredTopics,
      });
      await onProfileChanged();
      setProfileSavedMsg('Profil und Präferenzen gespeichert.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleToggleMemoryEnabled = async () => {
    if (!profile) return;
    await updateUserProfileFields(uid, { memoryEnabled: !profile.memoryEnabled });
    await onProfileChanged();
  };

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memoryText.trim() || addingMemory) return;
    setAddingMemory(true);
    try {
      await createMemoryItem(uid, memoryCategory, memoryText.trim());
      setMemoryText('');
      await onMemoriesChanged();
    } finally {
      setAddingMemory(false);
    }
  };

  const handleDeleteAllData = async () => {
    if (deletingAll) return;
    setDeletingAll(true);
    try {
      await deleteAllUserData(uid);
      await onAccountDeleted();
    } finally {
      setDeletingAll(false);
    }
  };

  const plans = [
    {
      id: 'free',
      name: 'Free',
      audience: 'Für den ruhigen Einstieg',
      price: '0 €',
      cadence: 'Dauerhaft kostenlos',
      features: [
        '15 KI-Begleiter-Impulse pro Tag',
        'Tageskarte & klassische Tarotlegungen',
        'Tägliche spirituelle Botschaft & Reflexion',
        'Mondkalender & Kristalllexikon',
        'Privates spirituelles Tagebuch',
      ],
    },
    {
      id: 'premium',
      name: 'Premium',
      audience: 'Für vertiefte tägliche Begleitung',
      price: '12 €',
      cadence: 'pro Monat (Stripe in Vorbereitung)',
      features: [
        'Unbegrenzte Gespräche mit dem KI-Begleiter',
        'Alle Tarotlegungen & ausführliche KI-Deutungen',
        'Erweitertes persönliches KI-Gedächtnis',
        'Erweiterte Traumdeutung mit Motiv-Abgleich',
        'Individuelle Rituale & erweiterte Astrologie',
      ],
    },
    {
      id: 'premium_plus',
      name: 'Premium Plus',
      audience: 'Für intensive Jahres- & Tiefenanalysen',
      price: '24 €',
      cadence: 'pro Monat (Stripe in Vorbereitung)',
      features: [
        'Alle Funktionen von Premium inklusive',
        'Umfangreiche persönliche Jahres- & Zyklusberichte',
        'Geführte mehrwöchige spirituelle Programme',
        'Spezielle Rauhnächte- & Sonnenwenden-Begleitung',
        'Priorisierte Weiterentwicklung neuer Module',
      ],
    },
  ];

  return (
    <div className="space-y-8">
      {/* Profile & Preferences */}
      <section className="rounded-xl border border-white/[0.08] bg-[#111624] p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-[#D4AF6A] font-medium">
              Konto & Persönliche Einstellungen
            </p>
            <h1 className="text-3xl font-display font-semibold text-[#F6EBD8]">
              Mein Profil
            </h1>
            <p className="text-xs text-[#9B96AA]">
              Angemeldet als {profile?.email || '—'} · Aktiver Tarif: {profile?.plan === 'free' ? 'Free' : profile?.plan}
            </p>
          </div>

          {profile?.sunSign && (
            <div className="text-xs text-[#BEB2DC] text-right">
              <p>Sonne: {profile.sunSign}</p>
              {profile.moonSign && <p>Mond: {profile.moonSign}</p>}
              {profile.ascendantSign && <p>Aszendent: {profile.ascendantSign}</p>}
            </div>
          )}
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-5 pt-4 border-t border-white/[0.07]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="prof-name" className="text-xs text-[#BEB2DC]">
                Anzeigename (wie der Begleiter dich anspricht)
              </label>
              <input
                id="prof-name"
                type="text"
                maxLength={100}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-lg bg-[#0B0E17] border border-white/10 px-4 py-2.5 text-sm text-[#EDE9E3] focus:outline-none focus:border-[#D4AF6A]/60"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="prof-topics" className="text-xs text-[#BEB2DC]">
                Bevorzugte Gesprächsthemen (kommagetrennt)
              </label>
              <input
                id="prof-topics"
                type="text"
                value={preferredTopicsRaw}
                onChange={(e) => setPreferredTopicsRaw(e.target.value)}
                placeholder="z. B. Innere Ruhe, Berufung, Beziehungen"
                className="w-full rounded-lg bg-[#0B0E17] border border-white/10 px-4 py-2.5 text-sm text-[#EDE9E3] focus:outline-none focus:border-[#D4AF6A]/60"
              />
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs text-[#BEB2DC]">Spirituelle Interessen</p>
            <div className="flex flex-wrap gap-2">
              {INTEREST_OPTIONS.map((item) => {
                const active = interests.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleInterest(item)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                      active
                        ? 'bg-[#D4AF6A] text-[#080A12] border-[#D4AF6A]'
                        : 'bg-[#0B0E17] text-[#C8C3D4] border-white/10 hover:border-[#D4AF6A]/40'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {profileSavedMsg ? (
              <span className="text-xs text-[#D4AF6A]">{profileSavedMsg}</span>
            ) : (
              <span className="text-xs text-[#888399]">
                Änderungen fließen direkt in deinen Begleiter ein
              </span>
            )}
            <button
              type="submit"
              disabled={savingProfile}
              className="px-4 py-2.5 text-sm font-medium bg-[#D4AF6A] text-[#080A12] rounded-lg hover:bg-[#EBD29E] disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {savingProfile ? 'Speichert...' : 'Profil speichern'}
            </button>
          </div>
        </form>
      </section>

      {/* Controllable Personal AI Memory */}
      <section className="rounded-xl border border-white/[0.08] bg-[#111624] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-2xl font-display font-semibold text-[#F6EBD8]">
              Kontrollierbares KI-Gedächtnis
            </h2>
            <p className="text-xs text-[#A39EB3] max-w-2xl">
              Bestimme transparent, welche persönlichen Impulse, Schwerpunkte oder Lebenssituationen dein KI-Begleiter im Blick behalten darf.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleToggleMemoryEnabled()}
            className={`px-4 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
              profile?.memoryEnabled
                ? 'bg-[#D4AF6A]/15 text-[#EBD29E] border-[#D4AF6A]/40'
                : 'bg-[#0B0E17] text-[#A39EB3] border-white/10'
            }`}
          >
            {profile?.memoryEnabled ? 'Gedächtnis: Aktiv' : 'Gedächtnis: Pausiert'}
          </button>
        </div>

        <form onSubmit={handleAddMemory} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-3">
            <select
              value={memoryCategory}
              onChange={(e) => setMemoryCategory(e.target.value as MemoryCategory)}
              aria-label="Kategorie der Erinnerung"
              className="w-full rounded-lg bg-[#0B0E17] border border-white/10 px-3 py-2.5 text-xs text-[#EDE9E3] focus:outline-none focus:border-[#D4AF6A]/60"
            >
              {MEMORY_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-7">
            <input
              type="text"
              maxLength={500}
              value={memoryText}
              onChange={(e) => setMemoryText(e.target.value)}
              placeholder="z. B. Ich praktiziere gerne ruhige Morgenmeditationen vor der Arbeit."
              className="w-full rounded-lg bg-[#0B0E17] border border-white/10 px-4 py-2.5 text-sm text-[#EDE9E3] placeholder-[#7B768C] focus:outline-none focus:border-[#D4AF6A]/60"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={!memoryText.trim() || addingMemory}
              className="w-full px-4 py-2.5 text-xs font-medium bg-white/[0.08] text-[#F6EBD8] border border-white/10 rounded-lg hover:bg-white/[0.14] disabled:opacity-45 inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Merken</span>
            </button>
          </div>
        </form>

        {memories.length === 0 ? (
          <p className="text-sm text-[#9B96AA]">
            Noch keine eigenen Gedächtnispunkte hinterlegt.
          </p>
        ) : (
          <ul className="divide-y divide-white/[0.06]">
            {memories.map((m) => (
              <li key={m.id} className="py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs text-[#D4AF6A]">
                    {MEMORY_CATEGORIES.find((c) => c.id === m.category)?.label || m.category} ·{' '}
                    {m.active ? 'Wird berücksichtigt' : 'Pausiert'}
                  </p>
                  <p className={`text-sm mt-0.5 ${m.active ? 'text-[#EDE9E3]' : 'text-[#7B768C]'}`}>
                    {m.content}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void toggleMemoryItemActive(uid, m.id, !m.active).then(onMemoriesChanged)}
                    className="px-2.5 py-1 text-xs rounded-md bg-[#0B0E17] border border-white/10 text-[#C8C3D4] hover:border-[#D4AF6A]/40"
                  >
                    {m.active ? 'Pausieren' : 'Aktivieren'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteMemoryItem(uid, m.id).then(onMemoriesChanged)}
                    aria-label="Erinnerung löschen"
                    className="p-1.5 text-[#7B768C] hover:text-rose-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Freemium & Premium Plans */}
      <section className="rounded-xl border border-white/[0.08] bg-[#111624] p-6 space-y-6">
        <div className="space-y-1">
          <p className="text-xs text-[#D4AF6A] font-medium">Mitgliedschaftsmodelle</p>
          <h2 className="text-2xl font-display font-semibold text-[#F6EBD8]">
            Freemium & Premium-Pläne
          </h2>
          <p className="text-xs text-[#A39EB3]">
            Transparente Übersicht der geplanten Tarife. Die Zahlungsabwicklung über Stripe wird in der nächsten Ausbaustufe angebunden — aktuell stehen alle Kernfunktionen direkt im Free-Tarif bereit.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {plans.map((p) => {
            const isCurrent = profile?.plan === p.id;
            return (
              <div
                key={p.id}
                className={`rounded-xl border p-6 flex flex-col justify-between space-y-6 ${
                  p.id === 'premium'
                    ? 'border-[#D4AF6A]/55 bg-[#161C2E]'
                    : 'border-white/[0.08] bg-[#0B0E17]'
                }`}
              >
                <div className="space-y-4">
                  <div>
                    <p className="text-xs text-[#BEB2DC]">{p.audience}</p>
                    <h3 className="text-2xl font-display font-semibold text-[#F6EBD8] mt-1">
                      {p.name}
                    </h3>
                  </div>

                  <div>
                    <span className="text-3xl font-semibold text-[#F6EBD8] tabular-nums">
                      {p.price}
                    </span>
                    <span className="text-xs text-[#9B96AA] ml-2">{p.cadence}</span>
                  </div>

                  <ul className="space-y-2.5 text-xs text-[#D6D2E0] pt-2 border-t border-white/[0.07]">
                    {p.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-[#D4AF6A] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {isCurrent ? (
                  <div className="text-center py-2.5 text-xs font-medium text-[#D4AF6A] border border-[#D4AF6A]/35 rounded-lg">
                    Aktiver Tarif
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedPlanPreview(
                        `Der Tarif „${p.name}“ (${p.price}) wird mit der kommenden Stripe-Integration freigeschaltet. Es wird aktuell keine Zahlung ausgeführt.`,
                      )
                    }
                    className="w-full py-2.5 text-xs font-medium bg-white/[0.06] text-[#EDE9E3] border border-white/10 rounded-lg hover:border-[#D4AF6A]/50 transition-colors"
                  >
                    Tarifdetails vormerken
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {selectedPlanPreview && (
          <p className="text-xs text-[#EBD29E] bg-[#161C2E] border border-[#D4AF6A]/30 rounded-lg px-4 py-3">
            {selectedPlanPreview}
          </p>
        )}
      </section>

      {/* Data Sovereignty & Full Deletion */}
      <section className="rounded-xl border border-white/[0.08] bg-[#111624] p-6 space-y-4">
        <h2 className="text-xl font-display font-semibold text-[#F6EBD8]">
          Deine gespeicherten Daten & Löschung
        </h2>
        <p className="text-xs text-[#A39EB3] tabular-nums">
          Gespeichert in deinem privaten Bereich: {counts.conversations} Gespräche · {counts.tarot} Tarot-Legungen · {counts.dreams} Träume · {counts.journal} Tagebucheinträge · {counts.rituals} Rituale · {memories.length} Erinnerungen
        </p>

        {!confirmDeleteStep ? (
          <button
            type="button"
            onClick={() => setConfirmDeleteStep(true)}
            className="px-4 py-2 text-xs font-medium text-rose-300 bg-rose-950/30 border border-rose-500/30 rounded-lg hover:bg-rose-950/60 transition-colors"
          >
            Alle persönlichen Daten dauerhaft löschen
          </button>
        ) : (
          <div className="rounded-lg bg-rose-950/30 border border-rose-500/40 p-4 space-y-3">
            <p className="text-xs text-rose-200 leading-relaxed">
              Möchtest du wirklich dein Profil sowie alle Gespräche, Tarot-Legungen, Träume, Rituale, Erinnerungen und Tagebucheinträge unwiderruflich löschen?
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={deletingAll}
                onClick={() => void handleDeleteAllData()}
                className="px-4 py-2 text-xs font-medium bg-rose-600 text-white rounded-lg hover:bg-rose-500 disabled:opacity-50"
              >
                {deletingAll ? 'Wird gelöscht...' : 'Ja, alles endgültig löschen'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteStep(false)}
                className="px-4 py-2 text-xs font-medium bg-white/[0.06] text-[#EDE9E3] rounded-lg"
              >
                Abbrechen
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
