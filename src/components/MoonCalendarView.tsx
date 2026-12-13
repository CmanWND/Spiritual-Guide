import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getMonthMoonCalendar, getMoonStatus, getUpcomingLunarEvents } from '../lib/astronomy';
import { MoonPhaseSvg } from './MoonPhaseSvg';

export const MoonCalendarView: React.FC = () => {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selectedDay, setSelectedDay] = useState<number>(now.getDate());

  const currentMoon = useMemo(() => getMoonStatus(new Date()), []);
  const monthDays = useMemo(() => getMonthMoonCalendar(year, month), [year, month]);
  const upcomingEvents = useMemo(() => getUpcomingLunarEvents(new Date(), 8), []);

  const firstWeekdayMonBased = useMemo(() => {
    const dayOfWeek = new Date(year, month, 1).getDay(); // 0=Sun..6=Sat
    return (dayOfWeek + 6) % 7; // 0=Mon..6=Sun
  }, [year, month]);

  const monthLabel = new Date(year, month, 1).toLocaleDateString('de-DE', {
    month: 'long',
    year: 'numeric',
  });

  const handlePrevMonth = () => {
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else {
      setMonth((m) => m - 1);
    }
    setSelectedDay(1);
  };

  const handleNextMonth = () => {
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else {
      setMonth((m) => m + 1);
    }
    setSelectedDay(1);
  };

  const inspectedDay = monthDays.find((d) => d.day === selectedDay) || monthDays[0];
  const inspectedStatus = useMemo(
    () => getMoonStatus(inspectedDay?.date || new Date()),
    [inspectedDay],
  );

  return (
    <div className="space-y-8">
      {/* Header & Live Moon */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-white/[0.08] bg-[#111624] p-6 space-y-3">
          <p className="text-xs text-[#D4AF6A] font-medium">
            Astronomisch präziser Mondzyklus
          </p>
          <h1 className="text-3xl font-display font-semibold text-[#F6EBD8]">
            Mondkalender & Jahreskreis
          </h1>
          <p className="text-sm text-[#A39EB3] leading-relaxed">
            Alle Mondphasen, Beleuchtungsgrade, Neumond- und Vollmondtermine sowie Sonnenwenden werden exakt für den jeweiligen Tag berechnet.
          </p>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#111624] p-6 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-[#BEB2DC]">Heute am Himmel</p>
            <h2 className="text-2xl font-display font-semibold text-[#F6EBD8]">
              {currentMoon.phaseName}
            </h2>
            <p className="text-xs text-[#A39EB3] tabular-nums">
              {currentMoon.illuminationPct}% beleuchtet · Mond in {currentMoon.moonSign.name}
            </p>
          </div>
          <MoonPhaseSvg phaseAngle={currentMoon.phaseAngle} size={64} />
        </div>
      </section>

      {/* Calendar Grid + Selected Day Detail */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-xl border border-white/[0.08] bg-[#111624] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-display font-semibold text-[#F6EBD8] capitalize">
              {monthLabel}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Vorheriger Monat"
                className="p-2 rounded-lg bg-[#0B0E17] border border-white/10 text-[#EDE9E3] hover:border-[#D4AF6A]/50"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Nächster Monat"
                className="p-2 rounded-lg bg-[#0B0E17] border border-white/10 text-[#EDE9E3] hover:border-[#D4AF6A]/50"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] text-[#888399]">
            {['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((wd) => (
              <div key={wd} className="py-1 font-medium">
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: firstWeekdayMonBased }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-16 sm:h-20" />
            ))}
            {monthDays.map((d) => {
              const isSelected = d.day === selectedDay;
              const isToday =
                d.day === now.getDate() &&
                month === now.getMonth() &&
                year === now.getFullYear();

              return (
                <button
                  key={d.day}
                  type="button"
                  onClick={() => setSelectedDay(d.day)}
                  className={`h-16 sm:h-20 rounded-lg border p-1.5 flex flex-col items-center justify-between transition-colors ${
                    isSelected
                      ? 'border-[#D4AF6A] bg-[#1A2136]'
                      : d.isFullMoon || d.isNewMoon
                        ? 'border-[#BEB2DC]/35 bg-[#141A2C] hover:border-[#D4AF6A]/60'
                        : 'border-white/[0.06] bg-[#0B0E17] hover:border-white/20'
                  }`}
                >
                  <span
                    className={`text-[11px] font-mono tabular-nums ${
                      isToday ? 'text-[#D4AF6A] font-semibold' : 'text-[#C8C3D4]'
                    }`}
                  >
                    {d.day}
                  </span>
                  <MoonPhaseSvg phaseAngle={d.phaseAngle} size={22} />
                  <span className="text-[10px] text-[#9B96AA] tabular-nums">
                    {d.isFullMoon ? 'Voll' : d.isNewMoon ? 'Neu' : `${d.illuminationPct}%`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Inspector */}
        <div className="lg:col-span-4 rounded-xl border border-white/[0.08] bg-[#111624] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-[#D4AF6A] font-medium">Tagesansicht</p>
              <h2 className="text-2xl font-display font-semibold text-[#F6EBD8]">
                {inspectedDay.date.toLocaleDateString('de-DE', {
                  day: 'numeric',
                  month: 'long',
                })}
              </h2>
            </div>
            <MoonPhaseSvg phaseAngle={inspectedStatus.phaseAngle} size={52} />
          </div>

          <div className="space-y-2 text-sm">
            <p className="text-[#F6EBD8] font-medium">{inspectedStatus.phaseName}</p>
            <p className="text-xs text-[#A39EB3] tabular-nums">
              Beleuchtung: {inspectedStatus.illuminationPct}% · Mond im Zeichen {inspectedStatus.moonSign.name}
            </p>
            <p className="text-sm text-[#D6D2E0] leading-relaxed pt-2">
              {inspectedStatus.impulse}
            </p>
          </div>

          <div className="pt-4 border-t border-white/[0.07] space-y-3">
            <p className="text-xs text-[#BEB2DC] font-medium">Kommende Mondereignisse & Zyklen</p>
            <ul className="space-y-2.5">
              {upcomingEvents.map((ev) => (
                <li key={ev.id} className="flex items-start justify-between gap-3 text-xs">
                  <span className="text-[#EDE9E3]">{ev.title}</span>
                  <span className="font-mono tabular-nums text-[#D4AF6A] shrink-0">
                    {ev.date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
};
