import React, { useMemo, useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import type { JournalCategory, JournalEntryRecord } from '../types/spiritual';
import { createJournalEntry, deleteJournalEntry } from '../lib/firestoreService';

interface JournalViewProps {
  uid: string;
  entries: JournalEntryRecord[];
  onEntriesChanged: () => Promise<void>;
}

const CATEGORY_LABELS: Record<JournalCategory, string> = {
  gedanken: 'Gedanken',
  intention: 'Intention',
  tarot: 'Tarot',
  traum: 'Traum',
  ritual: 'Ritual',
};

export const JournalView: React.FC<JournalViewProps> = ({
  uid,
  entries,
  onEntriesChanged,
}) => {
  const [filter, setFilter] = useState<'alle' | JournalCategory>('alle');
  const [search, setSearch] = useState('');

  const [category, setCategory] = useState<JournalCategory>('gedanken');
  const [title, setTitle] = useState('');
  const [mood, setMood] = useState('Ruhig');
  const [tagsRaw, setTagsRaw] = useState('');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((e) => {
      const catOk = filter === 'alle' || e.category === filter;
      const qOk =
        !q ||
        e.title.toLowerCase().includes(q) ||
        e.content.toLowerCase().includes(q) ||
        e.tags.some((t) => t.toLowerCase().includes(q));
      return catOk && qOk;
    });
  }, [entries, filter, search]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim() || saving) return;
    setSaving(true);
    try {
      const tags = tagsRaw
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 10);
      await createJournalEntry(uid, {
        category,
        title: title.trim(),
        content: content.trim(),
        mood: mood.trim() || 'Ruhig',
        tags,
      });
      setTitle('');
      setContent('');
      setTagsRaw('');
      await onEntriesChanged();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header & New Entry Form */}
      <section className="rounded-xl border border-white/[0.08] bg-[#111624] p-6 space-y-5">
        <div className="space-y-1">
          <p className="text-xs text-[#D4AF6A] font-medium">
            Privates Reflexionsarchiv · Ausschließlich für dich sichtbar
          </p>
          <h1 className="text-3xl font-display font-semibold text-[#F6EBD8]">
            Spirituelles Tagebuch
          </h1>
          <p className="text-sm text-[#A39EB3] max-w-2xl">
            Halte Gedanken, Intentionen, Tarot-Impulse, Träume und Rituale an einem geschützten Ort fest.
          </p>
        </div>

        <form onSubmit={handleCreate} className="space-y-4 pt-2 border-t border-white/[0.07]">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-3 space-y-1.5">
              <label htmlFor="j-cat" className="text-xs text-[#BEB2DC]">
                Kategorie
              </label>
              <select
                id="j-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as JournalCategory)}
                className="w-full rounded-lg bg-[#0B0E17] border border-white/10 px-3.5 py-2.5 text-sm text-[#EDE9E3] focus:outline-none focus:border-[#D4AF6A]/60"
              >
                {(Object.keys(CATEGORY_LABELS) as JournalCategory[]).map((k) => (
                  <option key={k} value={k}>
                    {CATEGORY_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-5 space-y-1.5">
              <label htmlFor="j-title" className="text-xs text-[#BEB2DC]">
                Überschrift
              </label>
              <input
                id="j-title"
                type="text"
                required
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="z. B. Abendgedanken nach dem Vollmond"
                className="w-full rounded-lg bg-[#0B0E17] border border-white/10 px-4 py-2.5 text-sm text-[#EDE9E3] placeholder-[#7B768C] focus:outline-none focus:border-[#D4AF6A]/60"
              />
            </div>

            <div className="md:col-span-4 space-y-1.5">
              <label htmlFor="j-mood" className="text-xs text-[#BEB2DC]">
                Stimmung
              </label>
              <input
                id="j-mood"
                type="text"
                maxLength={60}
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                placeholder="z. B. Dankbar, ruhig, suchend"
                className="w-full rounded-lg bg-[#0B0E17] border border-white/10 px-4 py-2.5 text-sm text-[#EDE9E3] focus:outline-none focus:border-[#D4AF6A]/60"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="j-content" className="text-xs text-[#BEB2DC]">
              Eintrag
            </label>
            <textarea
              id="j-content"
              rows={4}
              required
              maxLength={10000}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Was möchtest du heute für dich selbst festhalten?"
              className="w-full rounded-lg bg-[#0B0E17] border border-white/10 px-4 py-3 text-sm text-[#EDE9E3] placeholder-[#7B768C] focus:outline-none focus:border-[#D4AF6A]/60"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <input
              type="text"
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              placeholder="Schlagworte (kommagetrennt, z. B. Klarheit, Ruhe)"
              className="flex-1 min-w-[220px] rounded-lg bg-[#0B0E17] border border-white/10 px-4 py-2 text-xs text-[#EDE9E3] placeholder-[#7B768C] focus:outline-none focus:border-[#D4AF6A]/60"
            />
            <button
              type="submit"
              disabled={!title.trim() || !content.trim() || saving}
              className="px-4 py-2.5 text-sm font-medium bg-[#D4AF6A] text-[#080A12] rounded-lg hover:bg-[#EBD29E] disabled:opacity-45 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{saving ? 'Speichert...' : 'Eintrag speichern'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Filter & Search + Entries */}
      <section className="rounded-xl border border-white/[0.08] bg-[#111624] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setFilter('alle')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                filter === 'alle'
                  ? 'bg-[#D4AF6A] text-[#080A12] border-[#D4AF6A]'
                  : 'bg-[#0B0E17] text-[#C8C3D4] border-white/10'
              }`}
            >
              Alle ({entries.length})
            </button>
            {(Object.keys(CATEGORY_LABELS) as JournalCategory[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(k)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                  filter === k
                    ? 'bg-[#D4AF6A] text-[#080A12] border-[#D4AF6A]'
                    : 'bg-[#0B0E17] text-[#C8C3D4] border-white/10'
                }`}
              >
                {CATEGORY_LABELS[k]}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#888399] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Im Tagebuch suchen..."
              className="w-full rounded-lg bg-[#0B0E17] border border-white/10 pl-9 pr-3 py-2 text-xs text-[#EDE9E3] placeholder-[#7B768C] focus:outline-none focus:border-[#D4AF6A]/60"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <p className="text-sm text-[#9B96AA] py-4">
            Keine Einträge gefunden. Schreibe deinen ersten persönlichen Gedanken oben in das Tagebuch.
          </p>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {filtered.map((entry) => (
              <article key={entry.id} className="py-5 first:pt-0 last:pb-0 space-y-2">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#D4AF6A]">
                      {CATEGORY_LABELS[entry.category]} · Stimmung: {entry.mood}
                      {entry.tags.length > 0 ? ` · ${entry.tags.join(', ')}` : ''}
                    </p>
                    <h2 className="text-xl font-display font-semibold text-[#F6EBD8] mt-0.5">
                      {entry.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteJournalEntry(uid, entry.id).then(onEntriesChanged)}
                    aria-label="Tagebucheintrag löschen"
                    className="p-1.5 text-[#7B768C] hover:text-rose-400 transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-sm text-[#D6D2E0] leading-relaxed whitespace-pre-wrap">
                  {entry.content}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
