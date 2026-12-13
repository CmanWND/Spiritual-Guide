import React, { useState } from 'react';
import { Check, Trash2 } from 'lucide-react';
import type { RitualLogRecord } from '../types/spiritual';
import { RITUAL_GUIDES, type RitualGuide } from '../data/rituals';
import { getMoonStatus } from '../lib/astronomy';
import { createRitualLog, deleteRitualLog } from '../lib/firestoreService';

interface RitualsViewProps {
  uid: string;
  ritualLogs: RitualLogRecord[];
  onRitualLogsChanged: () => Promise<void>;
}

const CATEGORIES: Array<{ id: 'alle' | RitualGuide['category']; label: string }> = [
  { id: 'alle', label: 'Alle Rituale' },
  { id: 'mond', label: 'Mondzyklen' },
  { id: 'alltag', label: 'Alltag & Achtsamkeit' },
  { id: 'jahreskreis', label: 'Jahreskreis' },
  { id: 'rauhnaechte', label: 'Rauhnächte' },
];

export const RitualsView: React.FC<RitualsViewProps> = ({
  uid,
  ritualLogs,
  onRitualLogsChanged,
}) => {
  const [filter, setFilter] = useState<'alle' | RitualGuide['category']>('alle');
  const [activeRitual, setActiveRitual] = useState<RitualGuide>(RITUAL_GUIDES[0]);
  const [intention, setIntention] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const moon = getMoonStatus();
  const filtered = RITUAL_GUIDES.filter((r) => filter === 'alle' || r.category === filter);

  const handleLogRitual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setSavedToast(null);
    try {
      await createRitualLog(uid, {
        ritualId: activeRitual.id,
        ritualTitle: activeRitual.title,
        moonPhase: `${moon.phaseName} (${moon.moonSign.name})`,
        intention: intention.trim() || activeRitual.affirmation,
        notes: notes.trim(),
      });
      setIntention('');
      setNotes('');
      await onRitualLogsChanged();
      setSavedToast('Ritual und Intention gespeichert.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-white/[0.08] bg-[#111624] p-6 space-y-5">
        <div className="space-y-1">
          <p className="text-xs text-[#D4AF6A] font-medium">
            Aktuelle Begleitung: {moon.phaseName} · {moon.moonSign.name}
          </p>
          <h1 className="text-3xl font-display font-semibold text-[#F6EBD8]">
            Rituale & Intentionen
          </h1>
          <p className="text-sm text-[#A39EB3] max-w-2xl">
            Ruhige Achtsamkeitspraxis für Mondwechsel, Alltag und besondere Schwellen im Jahreskreis — inklusive Rauhnächte.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setFilter(cat.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                filter === cat.id
                  ? 'bg-[#D4AF6A] text-[#080A12] border-[#D4AF6A]'
                  : 'bg-[#0B0E17] text-[#C8C3D4] border-white/10 hover:border-[#D4AF6A]/40'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Ritual Selector List */}
        <div className="lg:col-span-5 space-y-3">
          {filtered.map((ritual) => {
            const isSelected = ritual.id === activeRitual.id;
            return (
              <button
                key={ritual.id}
                type="button"
                onClick={() => {
                  setActiveRitual(ritual);
                  setSavedToast(null);
                }}
                className={`w-full text-left rounded-xl border p-5 transition-colors space-y-1.5 ${
                  isSelected
                    ? 'border-[#D4AF6A] bg-[#161C2E]'
                    : 'border-white/[0.08] bg-[#111624] hover:border-white/20'
                }`}
              >
                <p className="text-xs text-[#BEB2DC] tabular-nums">
                  {ritual.bestPhase} · ca. {ritual.durationMinutes} Min.
                </p>
                <h2 className="text-lg font-display font-semibold text-[#F6EBD8]">
                  {ritual.title}
                </h2>
                <p className="text-xs text-[#A39EB3] leading-relaxed">{ritual.summary}</p>
              </button>
            );
          })}
        </div>

        {/* Guided Practice + Intention Logger */}
        <div className="lg:col-span-7 rounded-xl border border-white/[0.08] bg-[#111624] p-6 space-y-6">
          <div className="space-y-2">
            <p className="text-xs text-[#D4AF6A] font-medium">
              Anleitung · {activeRitual.bestPhase}
            </p>
            <h2 className="text-2xl font-display font-semibold text-[#F6EBD8]">
              {activeRitual.title}
            </h2>
            <p className="text-sm text-[#D6D2E0] leading-relaxed">{activeRitual.summary}</p>
          </div>

          <div className="rounded-lg bg-[#0B0E17] border border-white/[0.07] p-4 space-y-2">
            <p className="text-xs text-[#BEB2DC] font-medium">Schritte</p>
            <ol className="space-y-2 text-sm text-[#EDE9E3] list-decimal list-inside">
              {activeRitual.steps.map((step, idx) => (
                <li key={idx} className="leading-relaxed">
                  {step}
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-lg bg-[#0B0E17] border border-[#D4AF6A]/25 p-4 space-y-1">
            <p className="text-xs text-[#D4AF6A] font-medium">Affirmation</p>
            <p className="text-sm font-display text-[#F6EBD8] text-lg">
              „{activeRitual.affirmation}“
            </p>
          </div>

          <form onSubmit={handleLogRitual} className="space-y-4 pt-2 border-t border-white/[0.07]">
            <div className="space-y-1.5">
              <label htmlFor="ritual-intention" className="text-xs text-[#BEB2DC]">
                Deine persönliche Intention ({activeRitual.intentionPrompt})
              </label>
              <input
                id="ritual-intention"
                type="text"
                maxLength={600}
                value={intention}
                onChange={(e) => setIntention(e.target.value)}
                placeholder="Formuliere deine Intention in eigenen Worten..."
                className="w-full rounded-lg bg-[#0B0E17] border border-white/10 px-4 py-2.5 text-sm text-[#EDE9E3] placeholder-[#7B768C] focus:outline-none focus:border-[#D4AF6A]/60"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ritual-notes" className="text-xs text-[#BEB2DC]">
                Notizen nach dem Ritual (optional)
              </label>
              <textarea
                id="ritual-notes"
                rows={2}
                maxLength={2000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Wie fühlst du dich nach dieser Auszeit?"
                className="w-full rounded-lg bg-[#0B0E17] border border-white/10 px-4 py-2.5 text-sm text-[#EDE9E3] placeholder-[#7B768C] focus:outline-none focus:border-[#D4AF6A]/60"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              {savedToast ? (
                <span className="text-xs text-[#D4AF6A]">{savedToast}</span>
              ) : (
                <span className="text-xs text-[#888399]">Privat gespeichert in deiner Historie</span>
              )}
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2.5 text-sm font-medium bg-[#D4AF6A] text-[#080A12] rounded-lg hover:bg-[#EBD29E] disabled:opacity-50 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Check className="w-4 h-4" />
                <span>{saving ? 'Speichert...' : 'Ritual dokumentieren'}</span>
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Logged Rituals */}
      <section className="rounded-xl border border-white/[0.08] bg-[#111624] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-display font-semibold text-[#F6EBD8]">
            Dokumentierte Rituale & Intentionen
          </h2>
          <span className="text-xs text-[#A39EB3] tabular-nums">{ritualLogs.length} Einträge</span>
        </div>

        {ritualLogs.length === 0 ? (
          <p className="text-sm text-[#9B96AA]">Noch keine Rituale dokumentiert.</p>
        ) : (
          <ul className="divide-y divide-white/[0.06]">
            {ritualLogs.map((log) => (
              <li key={log.id} className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-medium text-[#F6EBD8]">
                    {log.ritualTitle} · <span className="text-xs text-[#BEB2DC]">{log.moonPhase}</span>
                  </p>
                  <p className="text-sm text-[#D6D2E0]">Intention: {log.intention}</p>
                  {log.notes && <p className="text-xs text-[#9B96AA]">{log.notes}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => void deleteRitualLog(uid, log.id).then(onRitualLogsChanged)}
                  aria-label="Ritualeintrag löschen"
                  className="p-1.5 text-[#7B768C] hover:text-rose-400 shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
