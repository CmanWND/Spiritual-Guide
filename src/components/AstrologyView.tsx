import React, { useMemo, useState } from 'react';
import { Compass, Sparkles } from 'lucide-react';
import type { MemoryItem, UserProfile } from '../types/spiritual';
import {
  calculateNatalChart,
  DACH_CITIES,
  getCompatibilitySummary,
  getCurrentTransitSummary,
  getMoonStatus,
  resolveCityCoordinates,
  ZODIAC_SIGNS,
} from '../lib/astronomy';
import { buildAiUserContext, requestAstrologyImpulse } from '../lib/aiClient';
import { updateUserProfileFields } from '../lib/firestoreService';

interface AstrologyViewProps {
  uid: string;
  profile: UserProfile | null;
  memories: MemoryItem[];
  onProfileUpdated: () => Promise<void>;
}

export const AstrologyView: React.FC<AstrologyViewProps> = ({
  uid,
  profile,
  memories,
  onProfileUpdated,
}) => {
  const [birthDate, setBirthDate] = useState(profile?.birthDate || '1994-05-14');
  const [birthTime, setBirthTime] = useState(profile?.birthTime || '08:30');
  const [birthPlace, setBirthPlace] = useState(profile?.birthPlace || 'Berlin');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const [partnerSign, setPartnerSign] = useState('Waage');
  const [impulseText, setImpulseText] = useState('');
  const [loadingImpulse, setLoadingImpulse] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const resolvedCity = useMemo(() => resolveCityCoordinates(birthPlace), [birthPlace]);
  const chart = useMemo(() => {
    if (!birthDate) return null;
    return calculateNatalChart(
      birthDate,
      birthTime,
      resolvedCity.lat,
      resolvedCity.lon,
      resolvedCity.matchedName,
    );
  }, [birthDate, birthTime, resolvedCity]);

  const currentSky = useMemo(() => getCurrentTransitSummary(new Date()), []);
  const activeSunSign = chart?.sun.sign.name || profile?.sunSign || 'Widder';
  const compatibility = useMemo(
    () => getCompatibilitySummary(activeSunSign, partnerSign),
    [activeSunSign, partnerSign],
  );

  const handleSaveBirthData = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chart || saving) return;
    setSaving(true);
    setSavedMsg(null);
    setErrorMsg(null);
    try {
      await updateUserProfileFields(uid, {
        birthDate,
        birthTime,
        birthPlace: birthPlace.trim() || resolvedCity.matchedName,
        birthLat: resolvedCity.lat,
        birthLon: resolvedCity.lon,
        sunSign: chart.sun.sign.name,
        moonSign: chart.moon.sign.name,
        ascendantSign: chart.ascendant.sign.name,
      });
      await onProfileUpdated();
      setSavedMsg('Geburtshoroskop berechnet und dauerhaft im Profil gespeichert.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Speichern fehlgeschlagen.');
    } finally {
      setSaving(false);
    }
  };

  const handleFetchDailyImpulse = async () => {
    if (loadingImpulse) return;
    setLoadingImpulse(true);
    setErrorMsg(null);
    try {
      const moon = getMoonStatus();
      const userContext = buildAiUserContext(profile, memories, `${moon.phaseName}`);
      const text = await requestAstrologyImpulse({
        sunSign: chart?.sun.sign.name || profile?.sunSign,
        moonSign: chart?.moon.sign.name || profile?.moonSign,
        ascendantSign: chart?.ascendant.sign.name || profile?.ascendantSign,
        currentSky: {
          sunSign: currentSky.sunSign.name,
          moonSign: currentSky.moonSign.name,
          mercurySign: currentSky.mercurySign.name,
          venusSign: currentSky.venusSign.name,
        },
        userContext,
      });
      setImpulseText(text);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Tagesimpuls konnte nicht erstellt werden.');
    } finally {
      setLoadingImpulse(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header + Birth Data Input */}
      <section className="rounded-xl border border-white/[0.08] bg-[#111624] p-6 space-y-6">
        <div className="space-y-1">
          <p className="text-xs text-[#D4AF6A] font-medium">
            Astronomische Berechnung via Ephemeriden-Engine
          </p>
          <h1 className="text-3xl font-display font-semibold text-[#F6EBD8]">
            Astrologie & Geburtshoroskop
          </h1>
          <p className="text-sm text-[#A39EB3] max-w-2xl">
            Alle Sonnen-, Mond-, Planeten- und Aszendentenstände werden mathematisch aus realen astronomischen Ephemeriden berechnet.
          </p>
        </div>

        <form onSubmit={handleSaveBirthData} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-3 space-y-1.5">
            <label htmlFor="astro-date" className="text-xs text-[#BEB2DC]">
              Geburtsdatum
            </label>
            <input
              id="astro-date"
              type="date"
              required
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className="w-full rounded-lg bg-[#0B0E17] border border-white/10 px-3.5 py-2.5 text-sm text-[#EDE9E3] tabular-nums focus:outline-none focus:border-[#D4AF6A]/60"
            />
          </div>

          <div className="md:col-span-3 space-y-1.5">
            <label htmlFor="astro-time" className="text-xs text-[#BEB2DC]">
              Geburtszeit (lokal)
            </label>
            <input
              id="astro-time"
              type="time"
              value={birthTime}
              onChange={(e) => setBirthTime(e.target.value)}
              className="w-full rounded-lg bg-[#0B0E17] border border-white/10 px-3.5 py-2.5 text-sm text-[#EDE9E3] tabular-nums focus:outline-none focus:border-[#D4AF6A]/60"
            />
          </div>

          <div className="md:col-span-4 space-y-1.5">
            <label htmlFor="astro-place" className="text-xs text-[#BEB2DC]">
              Geburtsort
            </label>
            <input
              id="astro-place"
              type="text"
              list="dach-cities-list"
              maxLength={120}
              value={birthPlace}
              onChange={(e) => setBirthPlace(e.target.value)}
              placeholder="z. B. München, Zürich, Wien"
              className="w-full rounded-lg bg-[#0B0E17] border border-white/10 px-3.5 py-2.5 text-sm text-[#EDE9E3] focus:outline-none focus:border-[#D4AF6A]/60"
            />
            <datalist id="dach-cities-list">
              {DACH_CITIES.map((city) => (
                <option key={city.name} value={city.name}>
                  {city.name}, {city.country}
                </option>
              ))}
            </datalist>
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={saving || !birthDate}
              className="w-full px-4 py-2.5 text-sm font-medium bg-[#D4AF6A] text-[#080A12] rounded-lg hover:bg-[#EBD29E] disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {saving ? 'Speichert...' : 'Speichern'}
            </button>
          </div>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#888399]">
          <span>Koordinatenbasis: {resolvedCity.matchedName} ({resolvedCity.lat.toFixed(2)}° N, {resolvedCity.lon.toFixed(2)}° O)</span>
          {savedMsg && <span className="text-[#D4AF6A]">{savedMsg}</span>}
        </div>
      </section>

      {/* Big Three + SVG Zodiac Wheel + Planets */}
      {chart && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Natal Wheel & Big 3 */}
          <div className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#111624] p-6 space-y-6">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-lg bg-[#0B0E17] border border-white/[0.07] p-3">
                <p className="text-[11px] text-[#A39EB3]">Sternzeichen</p>
                <p className="text-lg font-display font-semibold text-[#F6EBD8] mt-0.5">
                  {chart.sun.sign.symbol} {chart.sun.sign.name}
                </p>
                <p className="text-[11px] font-mono text-[#D4AF6A] tabular-nums">
                  {chart.sun.degree}°
                </p>
              </div>
              <div className="rounded-lg bg-[#0B0E17] border border-white/[0.07] p-3">
                <p className="text-[11px] text-[#A39EB3]">Mondzeichen</p>
                <p className="text-lg font-display font-semibold text-[#F6EBD8] mt-0.5">
                  {chart.moon.sign.symbol} {chart.moon.sign.name}
                </p>
                <p className="text-[11px] font-mono text-[#BEB2DC] tabular-nums">
                  {chart.moon.degree}°
                </p>
              </div>
              <div className="rounded-lg bg-[#0B0E17] border border-white/[0.07] p-3">
                <p className="text-[11px] text-[#A39EB3]">Aszendent</p>
                <p className="text-lg font-display font-semibold text-[#F6EBD8] mt-0.5">
                  {chart.ascendant.sign.symbol} {chart.ascendant.sign.name}
                </p>
                <p className="text-[11px] font-mono text-[#D4AF6A] tabular-nums">
                  {chart.ascendant.degree}°
                </p>
              </div>
            </div>

            {/* Clean SVG Zodiac Wheel */}
            <div className="flex justify-center">
              <svg viewBox="0 0 280 280" className="w-60 h-60" aria-label="Symbolisches Horoskoprad">
                <circle cx="140" cy="140" r="126" fill="#0B0E17" stroke="rgba(212,175,106,0.35)" strokeWidth="1.2" />
                <circle cx="140" cy="140" r="92" fill="none" stroke="rgba(155,142,196,0.22)" strokeWidth="1" />
                <circle cx="140" cy="140" r="46" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                {ZODIAC_SIGNS.map((z, idx) => {
                  const angleRad = ((idx * 30 - 90) * Math.PI) / 180;
                  const x1 = 140 + 92 * Math.cos(angleRad);
                  const y1 = 140 + 92 * Math.sin(angleRad);
                  const x2 = 140 + 126 * Math.cos(angleRad);
                  const y2 = 140 + 126 * Math.sin(angleRad);
                  const midRad = (((idx * 30 + 15) - 90) * Math.PI) / 180;
                  const tx = 140 + 109 * Math.cos(midRad);
                  const ty = 140 + 109 * Math.sin(midRad);
                  return (
                    <g key={z.name}>
                      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
                      <text
                        x={tx}
                        y={ty}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="#BEB2DC"
                        fontSize="12"
                      >
                        {z.symbol}
                      </text>
                    </g>
                  );
                })}
                {chart.planets.map((p) => {
                  const rad = ((p.longitude - 90) * Math.PI) / 180;
                  const px = 140 + 70 * Math.cos(rad);
                  const py = 140 + 70 * Math.sin(rad);
                  return (
                    <g key={p.planet}>
                      <circle cx={px} cy={py} r="10" fill="#161C2E" stroke="#D4AF6A" strokeWidth="1" />
                      <text
                        x={px}
                        y={py}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="#F6EBD8"
                        fontSize="10"
                      >
                        {p.symbol}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Planetary Table + Element Balance */}
          <div className="lg:col-span-7 rounded-xl border border-white/[0.08] bg-[#111624] p-6 space-y-6">
            <div>
              <h2 className="text-xl font-display font-semibold text-[#F6EBD8] mb-3">
                Berechnete Planetenstände
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-xs text-[#9B96AA]">
                      <th className="py-2 text-left font-medium">Himmelskörper</th>
                      <th className="py-2 text-left font-medium">Tierkreiszeichen</th>
                      <th className="py-2 text-left font-medium">Element</th>
                      <th className="py-2 text-right font-medium">Grad im Zeichen</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {chart.planets.map((p) => (
                      <tr key={p.planet} className="hover:bg-white/[0.02]">
                        <td className="py-2.5 text-[#F6EBD8]">
                          <span className="mr-2 text-[#D4AF6A]">{p.symbol}</span>
                          {p.planet}
                        </td>
                        <td className="py-2.5 text-[#EDE9E3]">
                          {p.sign.symbol} {p.sign.name}
                        </td>
                        <td className="py-2.5 text-[#A39EB3]">{p.sign.element}</td>
                        <td className="py-2.5 text-right font-mono tabular-nums text-[#BEB2DC]">
                          {p.degree.toFixed(1)}°
                        </td>
                      </tr>
                    ))}
                    <tr>
                      <td className="py-2.5 text-[#F6EBD8]">
                        <Compass className="w-3.5 h-3.5 inline mr-2 text-[#D4AF6A]" />
                        Aszendent
                      </td>
                      <td className="py-2.5 text-[#EDE9E3]">
                        {chart.ascendant.sign.symbol} {chart.ascendant.sign.name}
                      </td>
                      <td className="py-2.5 text-[#A39EB3]">{chart.ascendant.sign.element}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-[#BEB2DC]">
                        {chart.ascendant.degree.toFixed(1)}°
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="pt-4 border-t border-white/[0.07] space-y-2">
              <p className="text-xs text-[#D4AF6A] font-medium">Elemente-Verteilung im Geburtshoroskop</p>
              <div className="grid grid-cols-4 gap-3 text-center">
                {(['Feuer', 'Erde', 'Luft', 'Wasser'] as const).map((el) => (
                  <div key={el} className="rounded-lg bg-[#0B0E17] border border-white/[0.06] py-2.5 px-2">
                    <p className="text-xs text-[#A39EB3]">{el}</p>
                    <p className="text-base font-semibold text-[#F6EBD8] tabular-nums mt-0.5">
                      {chart.elementBalance[el]}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Daily Impulse & Partnership Compatibility */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-xl border border-white/[0.08] bg-[#111624] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-display font-semibold text-[#F6EBD8]">
                Astrologischer Tagesimpuls
              </h2>
              <p className="text-xs text-[#9B96AA] mt-0.5">
                Aktueller Himmel: Sonne in {currentSky.sunSign.name} · Mond in {currentSky.moonSign.name} · Merkur in {currentSky.mercurySign.name} · Venus in {currentSky.venusSign.name}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleFetchDailyImpulse()}
              disabled={loadingImpulse}
              className="px-3.5 py-2 text-xs font-medium bg-[#D4AF6A] text-[#080A12] rounded-lg hover:bg-[#EBD29E] disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{loadingImpulse ? 'Lädt...' : 'Persönlichen Impuls abrufen'}</span>
            </button>
          </div>

          {errorMsg && (
            <p className="text-xs text-rose-300 bg-rose-950/40 border border-rose-500/30 rounded-lg px-4 py-2.5">
              {errorMsg}
            </p>
          )}

          {impulseText ? (
            <div className="text-sm text-[#EDE9E3] leading-relaxed whitespace-pre-wrap pt-2 border-t border-white/[0.06]">
              {impulseText}
            </div>
          ) : (
            <p className="text-sm text-[#A39EB3] leading-relaxed">
              Klicke auf „Persönlichen Impuls abrufen“, um die heutigen real berechneten Planetenstände auf dein persönliches Sonnen-, Mond- und Aszendentenzeichen zu beziehen.
            </p>
          )}
        </div>

        <div className="lg:col-span-6 rounded-xl border border-white/[0.08] bg-[#111624] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-display font-semibold text-[#F6EBD8]">
              Partnerschaftskompatibilität
            </h2>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#A39EB3]">{activeSunSign} &</span>
              <select
                value={partnerSign}
                onChange={(e) => setPartnerSign(e.target.value)}
                aria-label="Sternzeichen der anderen Person"
                className="bg-[#0B0E17] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-[#EDE9E3] focus:outline-none focus:border-[#D4AF6A]/60"
              >
                {ZODIAC_SIGNS.map((z) => (
                  <option key={z.name} value={z.name}>
                    {z.symbol} {z.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3 text-sm pt-2 border-t border-white/[0.06]">
            <p className="text-xs text-[#D4AF6A] font-medium">{compatibility.elementPair}</p>
            <p className="text-[#EDE9E3] leading-relaxed">{compatibility.dynamics}</p>
            <p className="text-xs text-[#C8C3D4] leading-relaxed">
              <strong className="text-[#F6EBD8] font-medium">Stärke:</strong> {compatibility.strengths}
            </p>
            <p className="text-xs text-[#C8C3D4] leading-relaxed">
              <strong className="text-[#F6EBD8] font-medium">Wachstumsfeld:</strong> {compatibility.growthArea}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
