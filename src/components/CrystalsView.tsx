import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { CRYSTALS_CATALOG, type CrystalItem } from '../data/crystals';

export const CrystalsView: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChakra, setSelectedChakra] = useState('Alle');
  const [selectedZodiac, setSelectedZodiac] = useState('Alle');
  const [selectedCrystal, setSelectedCrystal] = useState<CrystalItem | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const allChakras = useMemo(
    () => ['Alle', ...Array.from(new Set(CRYSTALS_CATALOG.flatMap((c) => c.chakras)))],
    [],
  );

  const allZodiacs = useMemo(
    () => ['Alle', ...Array.from(new Set(CRYSTALS_CATALOG.flatMap((c) => c.zodiacSigns))).sort()],
    [],
  );

  const filteredCrystals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CRYSTALS_CATALOG.filter((c) => {
      const matchesQuery =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.symbolicMeaning.toLowerCase().includes(q) ||
        c.colorAndAppearance.toLowerCase().includes(q);
      const matchesChakra = selectedChakra === 'Alle' || c.chakras.includes(selectedChakra);
      const matchesZodiac = selectedZodiac === 'Alle' || c.zodiacSigns.includes(selectedZodiac);
      return matchesQuery && matchesChakra && matchesZodiac;
    });
  }, [searchQuery, selectedChakra, selectedZodiac]);

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-white/[0.08] bg-[#111624] p-6 space-y-5">
        <div className="space-y-1">
          <p className="text-xs text-[#D4AF6A] font-medium">
            Kulturgeschichte & symbolische Zuordnungen
          </p>
          <h1 className="text-3xl font-display font-semibold text-[#F6EBD8]">
            Kristallwelt
          </h1>
          <p className="text-sm text-[#A39EB3] max-w-2xl">
            Entdecke traditionelle Überlieferungen, mineralogische Merkmale und rituelle Einsatzmöglichkeiten. Hinweis: Traditionelle und esoterische Zuordnungen sind keine wissenschaftlich nachgewiesenen Heilwirkungen.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-[#888399] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Nach Kristall, Farbe oder Thema suchen..."
              className="w-full rounded-lg bg-[#0B0E17] border border-white/10 pl-10 pr-4 py-2.5 text-sm text-[#EDE9E3] placeholder-[#7B768C] focus:outline-none focus:border-[#D4AF6A]/60"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedChakra}
              onChange={(e) => setSelectedChakra(e.target.value)}
              aria-label="Nach Chakra filtern"
              className="w-full rounded-lg bg-[#0B0E17] border border-white/10 px-3.5 py-2.5 text-sm text-[#EDE9E3] focus:outline-none focus:border-[#D4AF6A]/60"
            >
              {allChakras.map((ch) => (
                <option key={ch} value={ch}>
                  Chakra: {ch}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedZodiac}
              onChange={(e) => setSelectedZodiac(e.target.value)}
              aria-label="Nach Sternzeichen filtern"
              className="w-full rounded-lg bg-[#0B0E17] border border-white/10 px-3.5 py-2.5 text-sm text-[#EDE9E3] focus:outline-none focus:border-[#D4AF6A]/60"
            >
              {allZodiacs.map((z) => (
                <option key={z} value={z}>
                  Sternzeichen: {z}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {filteredCrystals.length === 0 ? (
        <div className="rounded-xl border border-white/[0.08] bg-[#111624] p-8 text-center space-y-3">
          <p className="text-sm text-[#BEB2DC]">Keine Kristalle entsprechen diesen Filterkriterien.</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedChakra('Alle');
              setSelectedZodiac('Alle');
            }}
            className="px-4 py-2 text-xs font-medium bg-white/[0.06] text-[#EDE9E3] border border-white/10 rounded-lg hover:bg-white/[0.1]"
          >
            Filter zurücksetzen
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCrystals.map((crystal) => (
            <article
              key={crystal.id}
              className="rounded-xl border border-white/[0.08] bg-[#111624] overflow-hidden flex flex-col justify-between hover:border-[#D4AF6A]/40 transition-colors"
            >
              <div>
                {/* Visual Header: Studio photo or custom faceted SVG mineral specimen */}
                <div className="relative h-48 bg-[#0B0E17] overflow-hidden flex items-center justify-center">
                  {crystal.image && !failedImages[crystal.id] ? (
                    <img
                      src={crystal.image}
                      alt={crystal.name}
                      referrerPolicy="no-referrer"
                      onError={() => setFailedImages((prev) => ({ ...prev, [crystal.id]: true }))}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div
                      className="w-full h-full flex items-center justify-center"
                      style={{
                        background: `radial-gradient(circle at 50% 42%, ${crystal.accentHex}29, #0B0E17 75%)`,
                      }}
                    >
                      <svg width="96" height="96" viewBox="0 0 96 96" fill="none" aria-hidden="true">
                        <polygon
                          points="48,10 74,34 66,82 30,82 22,34"
                          fill={`${crystal.accentHex}30`}
                          stroke={crystal.accentHex}
                          strokeWidth="1.5"
                        />
                        <polyline points="48,10 48,82" stroke={`${crystal.accentHex}88`} strokeWidth="1" />
                        <polyline points="22,34 48,44 74,34" stroke={`${crystal.accentHex}88`} strokeWidth="1" />
                        <polyline points="30,82 48,44 66,82" stroke={`${crystal.accentHex}55`} strokeWidth="1" />
                      </svg>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#111624] via-transparent to-transparent" />
                </div>

                <div className="p-5 space-y-2.5">
                  <p className="text-xs text-[#A39EB3]">
                    {crystal.chakras.join(' · ')}
                  </p>
                  <h2 className="text-2xl font-display font-semibold text-[#F6EBD8]">
                    {crystal.name}
                  </h2>
                  <p className="text-xs text-[#D4AF6A]">{crystal.subtitle}</p>
                  <p className="text-sm text-[#C8C3D4] leading-relaxed">
                    {crystal.symbolicMeaning}
                  </p>
                </div>
              </div>

              <div className="px-5 pb-5 pt-2 flex items-center justify-between border-t border-white/[0.06]">
                <span className="text-xs text-[#888399]">
                  {crystal.zodiacSigns.join(', ')}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedCrystal(crystal)}
                  className="text-xs font-medium text-[#D4AF6A] hover:text-[#EBD29E] whitespace-nowrap"
                >
                  Details öffnen
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      {/* Crystal Detail Modal */}
      {selectedCrystal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={selectedCrystal.name}
        >
          <div className="max-w-xl w-full rounded-xl border border-white/15 bg-[#111624] p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#D4AF6A] font-medium">{selectedCrystal.subtitle}</p>
                <h2 className="text-3xl font-display font-semibold text-[#F6EBD8]">
                  {selectedCrystal.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCrystal(null)}
                aria-label="Detailansicht schließen"
                className="p-2 text-[#A39EB3] hover:text-[#F6EBD8] rounded-lg bg-white/[0.05]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-sm text-[#D6D2E0] leading-relaxed">
              <div>
                <p className="text-xs text-[#BEB2DC] font-medium mb-1">Farbe & Erscheinungsbild</p>
                <p>{selectedCrystal.colorAndAppearance}</p>
              </div>
              <div>
                <p className="text-xs text-[#BEB2DC] font-medium mb-1">Traditionelle Zuordnungen</p>
                <p>{selectedCrystal.traditionalAssociations}</p>
              </div>
              <div>
                <p className="text-xs text-[#BEB2DC] font-medium mb-1">Symbolische Bedeutung</p>
                <p>{selectedCrystal.symbolicMeaning}</p>
              </div>
              <div>
                <p className="text-xs text-[#BEB2DC] font-medium mb-1">Verwendung in Ritualen</p>
                <p>{selectedCrystal.ritualUsage}</p>
              </div>
              <div className="pt-3 border-t border-white/[0.08] flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#A39EB3]">
                <span>Chakren: {selectedCrystal.chakras.join(', ')}</span>
                <span>Sternzeichen: {selectedCrystal.zodiacSigns.join(', ')}</span>
                <span>Element: {selectedCrystal.element}</span>
              </div>
              <p className="text-[11px] text-[#888399] pt-2">
                Hinweis: Kristallwissen beruht auf kulturellen und spirituellen Traditionen und ersetzt keine medizinische Diagnostik oder Behandlung.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
