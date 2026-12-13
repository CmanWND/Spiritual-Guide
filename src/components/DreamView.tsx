import React, { useState } from 'react';
import { Moon, Sparkles, Trash2 } from 'lucide-react';
import type { DreamEntryRecord, MemoryItem, UserProfile } from '../types/spiritual';
import { buildAiUserContext, requestDreamInterpretation } from '../lib/aiClient';
import { getMoonStatus } from '../lib/astronomy';
import { createDreamEntry, deleteDreamEntry } from '../lib/firestoreService';

interface DreamViewProps {
  uid: string;
  profile: UserProfile | null;
  memories: MemoryItem[];
  dreamEntries: DreamEntryRecord[];
  onDreamsChanged: () => Promise<void>;
}

const MOODS = ['Ruhig & klar', 'Geheimnisvoll', 'Unruhig / Suchend', 'Erfüllt & leicht', 'Nachdenklich'];

export const DreamView: React.FC<DreamViewProps> = ({
  uid,
  profile,
  memories,
  dreamEntries,
  onDreamsChanged,
}) => {
  const [title, setTitle] = useState('');
  const [mood, setMood] = useState(MOODS[1]);
  const [dreamText, setDreamText] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [latestAnalysis, setLatestAnalysis] = useState<{
    symbols: string[];
    recurringMotifs: string;
    perspectives: Array<{ angle: string; possibleMeaning: string }>;
    reflectionQuestions: string[];
    summary: string;
  } | null>(null);

  const handleAnalyzeAndSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (dreamText.trim().length < 5 || loading) return;

    setLoading(true);
    setErrorMsg(null);
    try {
      const moon = getMoonStatus();
      const userContext = buildAiUserContext(profile, memories, `${moon.phaseName}`);
      const previousDreams = dreamEntries.slice(0, 6).map((d) => ({
        title: d.title,
        symbols: d.symbols,
      }));

      const result = await requestDreamInterpretation({
        title: title.trim() || 'Traumerinnerung',
        dreamText: dreamText.trim(),
        mood,
        previousDreams,
        userContext,
      });

      setLatestAnalysis(result);

      const formattedInterpretation = [
        `Hinweis: Alle Deutungen sind symbolische Möglichkeiten zur persönlichen Reflexion.`,
        '',
        result.summary,
        '',
        result.recurringMotifs ? `Wiederkehrende Motive: ${result.recurringMotifs}` : '',
        '',
        ...(result.perspectives || []).map(
          (p) => `Mögliche Deutung (${p.angle}): ${p.possibleMeaning}`,
        ),
        '',
        'Reflexionsfragen:',
        ...(result.reflectionQuestions || []).map((q) => `- ${q}`),
      ]
        .filter(Boolean)
        .join('\n');

      await createDreamEntry(uid, {
        title: title.trim() || 'Traumerinnerung',
        dreamText: dreamText.trim(),
        mood,
        symbols: result.symbols || [],
        interpretation: formattedInterpretation,
      });

      setTitle('');
      setDreamText('');
      await onDreamsChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Traumdeutung fehlgeschlagen.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-white/[0.08] bg-[#111624] p-6 space-y-5">
        <div className="space-y-1">
          <p className="text-xs text-[#D4AF6A] font-medium">
            Symbolische Traumarbeit · Mögliche Deutungen
          </p>
          <h1 className="text-3xl font-display font-semibold text-[#F6EBD8]">
            Traumdeutung
          </h1>
          <p className="text-sm text-[#A39EB3] max-w-2xl">
            Beschreibe deinen Traum so bildhaft wie möglich. Die KI erkennt zentrale Symbole, gleicht Motive mit früheren Einträgen ab und bietet verschiedene mögliche Perspektiven an.
          </p>
        </div>

        <form onSubmit={handleAnalyzeAndSave} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-8 space-y-1.5">
              <label htmlFor="dream-title" className="text-xs text-[#BEB2DC]">
                Kurztitel des Traums
              </label>
              <input
                id="dream-title"
                type="text"
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="z. B. Das Glashaus am nächtlichen Meer"
                className="w-full rounded-lg bg-[#0B0E17] border border-white/10 px-4 py-2.5 text-sm text-[#EDE9E3] placeholder-[#7B768C] focus:outline-none focus:border-[#D4AF6A]/60"
              />
            </div>

            <div className="md:col-span-4 space-y-1.5">
              <label htmlFor="dream-mood" className="text-xs text-[#BEB2DC]">
                Stimmung beim Aufwachen
              </label>
              <select
                id="dream-mood"
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                className="w-full rounded-lg bg-[#0B0E17] border border-white/10 px-3.5 py-2.5 text-sm text-[#EDE9E3] focus:outline-none focus:border-[#D4AF6A]/60"
              >
                {MOODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="dream-body" className="text-xs text-[#BEB2DC]">
              Was ist im Traum geschehen?
            </label>
            <textarea
              id="dream-body"
              rows={5}
              required
              minLength={5}
              maxLength={8000}
              value={dreamText}
              onChange={(e) => setDreamText(e.target.value)}
              placeholder="Schildere Orte, Personen, Farben, Gegenstände oder Gefühle aus deinem Traum..."
              className="w-full rounded-lg bg-[#0B0E17] border border-white/10 px-4 py-3 text-sm text-[#EDE9E3] placeholder-[#7B768C] focus:outline-none focus:border-[#D4AF6A]/60"
            />
          </div>

          {errorMsg && (
            <p className="text-xs text-rose-300 bg-rose-950/40 border border-rose-500/30 rounded-lg px-4 py-2.5">
              {errorMsg}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#888399]">
              Berücksichtigt {Math.min(dreamEntries.length, 6)} frühere Traumeinträge · Speichert privat im Archiv
            </span>
            <button
              type="submit"
              disabled={dreamText.trim().length < 5 || loading}
              className="px-4 py-2.5 text-sm font-medium bg-[#D4AF6A] text-[#080A12] rounded-lg hover:bg-[#EBD29E] disabled:opacity-45 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              <span>{loading ? 'Symbole werden gedeutet...' : 'Traum deuten & speichern'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Latest Structured Analysis */}
      {latestAnalysis && (
        <section className="rounded-xl border border-[#D4AF6A]/35 bg-[#111624] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-display font-semibold text-[#F6EBD8]">
              Mögliche Deutungsperspektiven
            </h2>
            <span className="text-xs text-[#BEB2DC]">
              Symbole: {(latestAnalysis.symbols || []).join(' · ')}
            </span>
          </div>

          <p className="text-sm text-[#EDE9E3] leading-relaxed">{latestAnalysis.summary}</p>

          {latestAnalysis.recurringMotifs && (
            <div className="rounded-lg bg-[#0B0E17] border border-white/[0.07] p-4 space-y-1">
              <p className="text-xs text-[#D4AF6A] font-medium">Wiederkehrende Motive</p>
              <p className="text-sm text-[#D6D2E0] leading-relaxed">
                {latestAnalysis.recurringMotifs}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(latestAnalysis.perspectives || []).map((persp, idx) => (
              <div
                key={`${persp.angle}-${idx}`}
                className="rounded-lg bg-[#0B0E17] border border-white/[0.07] p-4 space-y-2"
              >
                <p className="text-xs text-[#D4AF6A] font-medium">
                  Mögliche Deutung · {persp.angle}
                </p>
                <p className="text-sm text-[#D6D2E0] leading-relaxed">{persp.possibleMeaning}</p>
              </div>
            ))}
          </div>

          {latestAnalysis.reflectionQuestions?.length > 0 && (
            <div className="pt-4 border-t border-white/[0.07] space-y-2">
              <p className="text-xs text-[#BEB2DC] font-medium">Fragen zur persönlichen Bedeutung</p>
              <ul className="space-y-1.5 text-sm text-[#EDE9E3] list-disc list-inside">
                {latestAnalysis.reflectionQuestions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Dream Archive */}
      <section className="rounded-xl border border-white/[0.08] bg-[#111624] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-display font-semibold text-[#F6EBD8]">
            Traumarchiv
          </h2>
          <span className="text-xs text-[#A39EB3] tabular-nums">{dreamEntries.length} Einträge</span>
        </div>

        {dreamEntries.length === 0 ? (
          <div className="py-6 flex items-center gap-3 text-sm text-[#9B96AA]">
            <Moon className="w-4 h-4 text-[#D4AF6A]" />
            <span>Noch keine Träume gespeichert. Dein persönliches Archiv wächst mit jedem Eintrag.</span>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {dreamEntries.map((entry) => (
              <details key={entry.id} className="py-4 first:pt-0 last:pb-0 group">
                <summary className="cursor-pointer list-none flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-[#F6EBD8] group-hover:text-[#D4AF6A] transition-colors">
                      {entry.title}
                    </p>
                    <p className="text-xs text-[#A39EB3]">
                      Stimmung: {entry.mood}
                      {entry.symbols.length > 0 ? ` · Symbole: ${entry.symbols.join(', ')}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      void deleteDreamEntry(uid, entry.id).then(onDreamsChanged);
                    }}
                    aria-label="Traumeintrag löschen"
                    className="p-1.5 text-[#7B768C] hover:text-rose-400 transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </summary>
                <div className="mt-3 pt-3 border-t border-white/[0.05] space-y-3 text-sm text-[#D6D2E0]">
                  <p className="italic text-[#BEB2DC]">{entry.dreamText}</p>
                  <div className="whitespace-pre-wrap leading-relaxed">{entry.interpretation}</div>
                </div>
              </details>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
