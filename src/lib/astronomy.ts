import * as Astronomy from 'astronomy-engine';

export interface ZodiacSignInfo {
  name: string;
  symbol: string;
  element: 'Feuer' | 'Erde' | 'Luft' | 'Wasser';
  quality: 'Kardinal' | 'Fix' | 'Veränderlich';
  ruler: string;
  keywords: string;
}

export const ZODIAC_SIGNS: ZodiacSignInfo[] = [
  { name: 'Widder', symbol: '♈', element: 'Feuer', quality: 'Kardinal', ruler: 'Mars', keywords: 'Aufbruch, Mut, Pioniergeist' },
  { name: 'Stier', symbol: '♉', element: 'Erde', quality: 'Fix', ruler: 'Venus', keywords: 'Beständigkeit, Sinnlichkeit, Erdung' },
  { name: 'Zwillinge', symbol: '♊', element: 'Luft', quality: 'Veränderlich', ruler: 'Merkur', keywords: 'Neugier, Austausch, Beweglichkeit' },
  { name: 'Krebs', symbol: '♋', element: 'Wasser', quality: 'Kardinal', ruler: 'Mond', keywords: 'Geborgenheit, Intuition, Fürsorge' },
  { name: 'Löwe', symbol: '♌', element: 'Feuer', quality: 'Fix', ruler: 'Sonne', keywords: 'Ausdruckskraft, Herzenswärme, Würde' },
  { name: 'Jungfrau', symbol: '♍', element: 'Erde', quality: 'Veränderlich', ruler: 'Merkur', keywords: 'Klarheit, Ordnung, Achtsamkeit' },
  { name: 'Waage', symbol: '♎', element: 'Luft', quality: 'Kardinal', ruler: 'Venus', keywords: 'Balance, Harmonie, Ästhetik' },
  { name: 'Skorpion', symbol: '♏', element: 'Wasser', quality: 'Fix', ruler: 'Pluto', keywords: 'Tiefe, Transformation, Wahrhaftigkeit' },
  { name: 'Schütze', symbol: '♐', element: 'Feuer', quality: 'Veränderlich', ruler: 'Jupiter', keywords: 'Weitblick, Sinnsuche, Freiheit' },
  { name: 'Steinbock', symbol: '♑', element: 'Erde', quality: 'Kardinal', ruler: 'Saturn', keywords: 'Struktur, Reife, Ausdauer' },
  { name: 'Wassermann', symbol: '♒', element: 'Luft', quality: 'Fix', ruler: 'Uranus', keywords: 'Vision, Unabhängigkeit, Erneuerung' },
  { name: 'Fische', symbol: '♓', element: 'Wasser', quality: 'Veränderlich', ruler: 'Neptun', keywords: 'Mitgefühl, Traumwelt, Verbundenheit' },
];

export function longitudeToSign(lonDeg: number): { sign: ZodiacSignInfo; degree: number } {
  const normalized = ((lonDeg % 360) + 360) % 360;
  const index = Math.floor(normalized / 30);
  const degree = normalized % 30;
  return {
    sign: ZODIAC_SIGNS[index],
    degree: Number(degree.toFixed(1)),
  };
}

export interface MoonStatus {
  phaseAngle: number; // 0..360
  illuminationPct: number; // 0..100
  lunarAgeDays: number;
  phaseName: string;
  phaseKey:
    | 'neumond'
    | 'zunehmende_sichel'
    | 'erstes_viertel'
    | 'zunehmender_mond'
    | 'vollmond'
    | 'abnehmender_mond'
    | 'letztes_viertel'
    | 'abnehmende_sichel';
  moonSign: ZodiacSignInfo;
  moonDegree: number;
  impulse: string;
}

const PHASE_IMPULSES: Record<MoonStatus['phaseKey'], string> = {
  neumond: 'Stille Einkehr, Samen setzen und klare Intentionen für den kommenden Zyklus formulieren.',
  zunehmende_sichel: 'Erste behutsame Schritte wagen und deinen neuen Vorhaben sanfte Aufmerksamkeit schenken.',
  erstes_viertel: 'Innere Entschlossenheit prüfen, Hindernisse konstruktiv annehmen und Entscheidungen verankern.',
  zunehmender_mond: 'Wachstum verfeinern, bestehende Pläne nähren und vor dem Höhepunkt fokussiert bleiben.',
  vollmond: 'Fülle würdigen, innere Erkenntnisse beleuchten und bewusst loslassen, was nicht mehr dient.',
  abnehmender_mond: 'Erfahrungen integrieren, Dankbarkeit kultivieren und Überflüssiges sanft sortieren.',
  letztes_viertel: 'Klare Grenzen ziehen, Ballast abstreifen und Raum für bevorstehende Ruhe schaffen.',
  abnehmende_sichel: 'Rückzug, tiefe Regeneration und achtsame Vorbereitung auf den Neubeginn.',
};

export function getMoonStatus(date: Date = new Date()): MoonStatus {
  const phaseAngle = Astronomy.MoonPhase(date); // 0=New, 90=FirstQ, 180=Full, 270=LastQ
  const illum = Astronomy.Illumination(Astronomy.Body.Moon, date);
  const illuminationPct = Math.round(illum.phase_fraction * 100);
  const synodicMonth = 29.53058867;
  const lunarAgeDays = Number(((phaseAngle / 360) * synodicMonth).toFixed(1));

  const moonGeo = Astronomy.EclipticGeoMoon(date);
  const { sign: moonSign, degree: moonDegree } = longitudeToSign(moonGeo.lon);

  let phaseKey: MoonStatus['phaseKey'];
  let phaseName: string;

  if (phaseAngle < 22.5 || phaseAngle >= 337.5) {
    phaseKey = 'neumond';
    phaseName = 'Neumond';
  } else if (phaseAngle < 67.5) {
    phaseKey = 'zunehmende_sichel';
    phaseName = 'Zunehmende Sichel';
  } else if (phaseAngle < 112.5) {
    phaseKey = 'erstes_viertel';
    phaseName = 'Erstes Viertel';
  } else if (phaseAngle < 157.5) {
    phaseKey = 'zunehmender_mond';
    phaseName = 'Zunehmender Mond';
  } else if (phaseAngle < 202.5) {
    phaseKey = 'vollmond';
    phaseName = 'Vollmond';
  } else if (phaseAngle < 247.5) {
    phaseKey = 'abnehmender_mond';
    phaseName = 'Abnehmender Mond';
  } else if (phaseAngle < 292.5) {
    phaseKey = 'letztes_viertel';
    phaseName = 'Letztes Viertel';
  } else {
    phaseKey = 'abnehmende_sichel';
    phaseName = 'Abnehmende Sichel';
  }

  return {
    phaseAngle,
    illuminationPct,
    lunarAgeDays,
    phaseName,
    phaseKey,
    moonSign,
    moonDegree,
    impulse: PHASE_IMPULSES[phaseKey],
  };
}

export interface UpcomingLunarEvent {
  id: string;
  type: 'neumond' | 'vollmond' | 'viertel' | 'sonnenwende' | 'rauhnaechte';
  title: string;
  date: Date;
  zodiacSign?: string;
  description: string;
}

export function getUpcomingLunarEvents(fromDate: Date = new Date(), count = 6): UpcomingLunarEvent[] {
  const events: UpcomingLunarEvent[] = [];

  // Next 2 New Moons and 2 Full Moons
  let searchStart = fromDate;
  for (let i = 0; i < 2; i++) {
    const nm = Astronomy.SearchMoonPhase(0, searchStart, 40);
    if (nm) {
      const moonGeo = Astronomy.EclipticGeoMoon(nm.date);
      const { sign } = longitudeToSign(moonGeo.lon);
      events.push({
        id: `nm-${nm.date.toISOString()}`,
        type: 'neumond',
        title: `Neumond im Zeichen ${sign.name}`,
        date: nm.date,
        zodiacSign: sign.name,
        description: 'Günstiger Zeitpunkt für stille Einkehr, Neubeginn und klare Intentionen.',
      });
      searchStart = new Date(nm.date.getTime() + 2 * 86400000);
    }
  }

  let fullStart = fromDate;
  for (let i = 0; i < 2; i++) {
    const fm = Astronomy.SearchMoonPhase(180, fullStart, 40);
    if (fm) {
      const moonGeo = Astronomy.EclipticGeoMoon(fm.date);
      const { sign } = longitudeToSign(moonGeo.lon);
      events.push({
        id: `fm-${fm.date.toISOString()}`,
        type: 'vollmond',
        title: `Vollmond im Zeichen ${sign.name}`,
        date: fm.date,
        zodiacSign: sign.name,
        description: 'Zeitpunkt der Klarheit, Würdigung und des bewussten Loslassens.',
      });
      fullStart = new Date(fm.date.getTime() + 2 * 86400000);
    }
  }

  // Seasons of current & next year
  const years = [fromDate.getFullYear(), fromDate.getFullYear() + 1];
  for (const year of years) {
    const seasons = Astronomy.Seasons(year);
    const seasonEntries = [
      { title: 'Frühlings-Tagundnachtgleiche (Ostara)', date: seasons.mar_equinox.date, desc: 'Gleichgewicht von Licht und Dunkelheit, Neubeginn der Natur.' },
      { title: 'Sommersonnenwende (Litha)', date: seasons.jun_solstice.date, desc: 'Längster Tag des Jahres, Fülle und innere Strahlkraft.' },
      { title: 'Herbst-Tagundnachtgleiche (Mabon)', date: seasons.sep_equinox.date, desc: 'Dankbarkeit, Ernte und Rückkehr zur inneren Balance.' },
      { title: 'Wintersonnenwende (Yule)', date: seasons.dec_solstice.date, desc: 'Tiefste Nacht und Rückkehr des Lichts — Auftakt der stillen Zeit.' },
    ];
    for (const s of seasonEntries) {
      if (s.date.getTime() >= fromDate.getTime() - 86400000) {
        events.push({
          id: `season-${s.date.toISOString()}`,
          type: 'sonnenwende',
          title: s.title,
          date: s.date,
          description: s.desc,
        });
      }
    }

    // Rauhnächte window
    const rauhnachtStart = new Date(year, 11, 25, 0, 0, 0);
    if (rauhnachtStart.getTime() >= fromDate.getTime() - 12 * 86400000) {
      events.push({
        id: `rauhnaechte-${year}`,
        type: 'rauhnaechte',
        title: 'Die zwölf Rauhnächte',
        date: rauhnachtStart,
        description: 'Traditionelle Zeit „zwischen den Jahren“ (25. Dez. – 5. Jan.) für Traumbeobachtung, Räucherwerk und Jahresrückblick.',
      });
    }
  }

  return events
    .filter((e) => e.date.getTime() >= fromDate.getTime() - 86400000)
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, count);
}

export interface MonthMoonDay {
  day: number;
  date: Date;
  illuminationPct: number;
  phaseAngle: number;
  phaseName: string;
  isNewMoon: boolean;
  isFullMoon: boolean;
  moonSignName: string;
}

export function getMonthMoonCalendar(year: number, monthIndexZeroBased: number): MonthMoonDay[] {
  const daysInMonth = new Date(year, monthIndexZeroBased + 1, 0).getDate();
  const monthStart = new Date(year, monthIndexZeroBased, 1, 0, 0, 0);
  const monthEnd = new Date(year, monthIndexZeroBased, daysInMonth, 23, 59, 59);

  // Exact New & Full moon day numbers in this month
  const newMoonDays = new Set<number>();
  const fullMoonDays = new Set<number>();

  let cur = new Date(monthStart.getTime() - 86400000);
  for (let i = 0; i < 2; i++) {
    const nm = Astronomy.SearchMoonPhase(0, cur, 35);
    if (nm && nm.date >= monthStart && nm.date <= monthEnd) {
      newMoonDays.add(nm.date.getDate());
    }
    if (nm) cur = new Date(nm.date.getTime() + 2 * 86400000);
  }

  cur = new Date(monthStart.getTime() - 86400000);
  for (let i = 0; i < 2; i++) {
    const fm = Astronomy.SearchMoonPhase(180, cur, 35);
    if (fm && fm.date >= monthStart && fm.date <= monthEnd) {
      fullMoonDays.add(fm.date.getDate());
    }
    if (fm) cur = new Date(fm.date.getTime() + 2 * 86400000);
  }

  const result: MonthMoonDay[] = [];
  for (let day = 1; day <= daysInMonth; day++) {
    const noon = new Date(year, monthIndexZeroBased, day, 12, 0, 0);
    const status = getMoonStatus(noon);
    result.push({
      day,
      date: noon,
      illuminationPct: status.illuminationPct,
      phaseAngle: status.phaseAngle,
      phaseName: status.phaseName,
      isNewMoon: newMoonDays.has(day),
      isFullMoon: fullMoonDays.has(day),
      moonSignName: status.moonSign.name,
    });
  }
  return result;
}

export interface CityLocation {
  name: string;
  country: string;
  lat: number;
  lon: number;
}

export const DACH_CITIES: CityLocation[] = [
  { name: 'Berlin', country: 'Deutschland', lat: 52.52, lon: 13.405 },
  { name: 'München', country: 'Deutschland', lat: 48.1351, lon: 11.582 },
  { name: 'Hamburg', country: 'Deutschland', lat: 53.5511, lon: 9.9937 },
  { name: 'Köln', country: 'Deutschland', lat: 50.9375, lon: 6.9603 },
  { name: 'Frankfurt am Main', country: 'Deutschland', lat: 50.1109, lon: 8.6821 },
  { name: 'Stuttgart', country: 'Deutschland', lat: 48.7758, lon: 9.1829 },
  { name: 'Düsseldorf', country: 'Deutschland', lat: 51.2277, lon: 6.7735 },
  { name: 'Leipzig', country: 'Deutschland', lat: 51.3397, lon: 12.3731 },
  { name: 'Dresden', country: 'Deutschland', lat: 51.0504, lon: 13.7373 },
  { name: 'Nürnberg', country: 'Deutschland', lat: 49.4521, lon: 11.0767 },
  { name: 'Hannover', country: 'Deutschland', lat: 52.3759, lon: 9.732 },
  { name: 'Bremen', country: 'Deutschland', lat: 53.0793, lon: 8.8017 },
  { name: 'Freiburg im Breisgau', country: 'Deutschland', lat: 47.999, lon: 7.8421 },
  { name: 'Heidelberg', country: 'Deutschland', lat: 49.3988, lon: 8.6724 },
  { name: 'Wien', country: 'Österreich', lat: 48.2082, lon: 16.3738 },
  { name: 'Graz', country: 'Österreich', lat: 47.0707, lon: 15.4395 },
  { name: 'Linz', country: 'Österreich', lat: 48.3069, lon: 14.2858 },
  { name: 'Salzburg', country: 'Österreich', lat: 47.8095, lon: 13.055 },
  { name: 'Innsbruck', country: 'Österreich', lat: 47.2692, lon: 11.4041 },
  { name: 'Zürich', country: 'Schweiz', lat: 47.3769, lon: 8.5417 },
  { name: 'Genf', country: 'Schweiz', lat: 46.2044, lon: 6.1432 },
  { name: 'Basel', country: 'Schweiz', lat: 47.5596, lon: 7.5886 },
  { name: 'Bern', country: 'Schweiz', lat: 46.948, lon: 7.4474 },
  { name: 'Luzern', country: 'Schweiz', lat: 47.0502, lon: 8.3093 },
  { name: 'London', country: 'Vereinigtes Königreich', lat: 51.5074, lon: -0.1278 },
  { name: 'Paris', country: 'Frankreich', lat: 48.8566, lon: 2.3522 },
  { name: 'Rom', country: 'Italien', lat: 41.9028, lon: 12.4964 },
  { name: 'Madrid', country: 'Spanien', lat: 40.4168, lon: -3.7038 },
  { name: 'New York', country: 'USA', lat: 40.7128, lon: -74.006 },
  { name: 'Tokio', country: 'Japan', lat: 35.6762, lon: 139.6503 },
];

export function resolveCityCoordinates(placeName: string): { lat: number; lon: number; matchedName: string; exactMatch: boolean } {
  const cleaned = placeName.trim().toLowerCase();
  const found = DACH_CITIES.find(
    (c) => c.name.toLowerCase() === cleaned || cleaned.includes(c.name.toLowerCase()),
  );
  if (found) {
    return { lat: found.lat, lon: found.lon, matchedName: `${found.name}, ${found.country}`, exactMatch: true };
  }
  return { lat: 51.1657, lon: 10.4515, matchedName: 'Mitteleuropa (Referenzkoordinaten 51.17° N, 10.45° O)', exactMatch: false };
}

export interface PlanetaryPosition {
  planet: string;
  symbol: string;
  sign: ZodiacSignInfo;
  degree: number;
  longitude: number;
}

export interface NatalChartResult {
  sun: PlanetaryPosition;
  moon: PlanetaryPosition;
  ascendant: { sign: ZodiacSignInfo; degree: number; longitude: number; exactTimeUsed: boolean };
  planets: PlanetaryPosition[];
  elementBalance: Record<'Feuer' | 'Erde' | 'Luft' | 'Wasser', number>;
  calculatedAtUtc: string;
  coordinatesLabel: string;
}

/**
 * Computes genuine geocentric ecliptic longitudes for Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn
 * and true local Ascendant using astronomy-engine.
 */
export function calculateNatalChart(
  birthDateStr: string,
  birthTimeStr: string | undefined,
  lat: number,
  lon: number,
  coordinatesLabel: string,
): NatalChartResult {
  const [y, m, d] = birthDateStr.split('-').map(Number);
  const hasTime = Boolean(birthTimeStr && /^\d{2}:\d{2}$/.test(birthTimeStr));
  const [hh, mm] = hasTime ? birthTimeStr!.split(':').map(Number) : [12, 0];

  // Approximate local civil time in Central Europe (UTC+1 / DST UTC+2) via Date constructor in local runtime or explicit UTC adjustment from longitude
  const approxTzHours = Math.round(lon / 15);
  const utcDate = new Date(Date.UTC(y, (m || 1) - 1, d || 1, (hh || 12) - approxTzHours, mm || 0, 0));

  const sunEcl = Astronomy.SunPosition(utcDate);
  const sunSign = longitudeToSign(sunEcl.elon);
  const sunPos: PlanetaryPosition = {
    planet: 'Sonne',
    symbol: '☉',
    sign: sunSign.sign,
    degree: sunSign.degree,
    longitude: sunEcl.elon,
  };

  const moonEcl = Astronomy.EclipticGeoMoon(utcDate);
  const moonSign = longitudeToSign(moonEcl.lon);
  const moonPos: PlanetaryPosition = {
    planet: 'Mond',
    symbol: '☽',
    sign: moonSign.sign,
    degree: moonSign.degree,
    longitude: moonEcl.lon,
  };

  const bodyConfigs: Array<{ body: Astronomy.Body; name: string; symbol: string }> = [
    { body: Astronomy.Body.Mercury, name: 'Merkur', symbol: '☿' },
    { body: Astronomy.Body.Venus, name: 'Venus', symbol: '♀' },
    { body: Astronomy.Body.Mars, name: 'Mars', symbol: '♂' },
    { body: Astronomy.Body.Jupiter, name: 'Jupiter', symbol: '♃' },
    { body: Astronomy.Body.Saturn, name: 'Saturn', symbol: '♄' },
  ];

  const otherPlanets: PlanetaryPosition[] = bodyConfigs.map(({ body, name, symbol }) => {
    const vec = Astronomy.GeoVector(body, utcDate, true);
    const ecl = Astronomy.Ecliptic(vec);
    const parsed = longitudeToSign(ecl.elon);
    return {
      planet: name,
      symbol,
      sign: parsed.sign,
      degree: parsed.degree,
      longitude: ecl.elon,
    };
  });

  // Ascendant formula:
  // GMST in hours -> RAMC in radians = ((GMST * 15 + lon) mod 360) * PI/180
  const gmstHours = Astronomy.SiderealTime(utcDate);
  const lstDeg = (((gmstHours * 15 + lon) % 360) + 360) % 360;
  const ramc = (lstDeg * Math.PI) / 180;
  const tilt = Astronomy.e_tilt(Astronomy.MakeTime(utcDate));
  const eps = (tilt.tobl * Math.PI) / 180; // true obliquity of ecliptic
  const phi = (lat * Math.PI) / 180;

  const yAsc = Math.cos(ramc);
  const xAsc = -(Math.sin(ramc) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps));
  let ascDeg = (Math.atan2(yAsc, xAsc) * 180) / Math.PI;
  ascDeg = ((ascDeg % 360) + 360) % 360;

  const ascParsed = longitudeToSign(ascDeg);

  const allPlanets = [sunPos, moonPos, ...otherPlanets];
  const elementBalance: Record<'Feuer' | 'Erde' | 'Luft' | 'Wasser', number> = {
    Feuer: 0,
    Erde: 0,
    Luft: 0,
    Wasser: 0,
  };
  for (const p of allPlanets) {
    elementBalance[p.sign.element] += 1;
  }

  return {
    sun: sunPos,
    moon: moonPos,
    ascendant: {
      sign: ascParsed.sign,
      degree: ascParsed.degree,
      longitude: ascDeg,
      exactTimeUsed: hasTime,
    },
    planets: allPlanets,
    elementBalance,
    calculatedAtUtc: utcDate.toISOString(),
    coordinatesLabel,
  };
}

export function getCompatibilitySummary(signA: string, signB: string): {
  elementPair: string;
  dynamics: string;
  strengths: string;
  growthArea: string;
} {
  const a = ZODIAC_SIGNS.find((s) => s.name === signA) || ZODIAC_SIGNS[0];
  const b = ZODIAC_SIGNS.find((s) => s.name === signB) || ZODIAC_SIGNS[6];

  const pair = [a.element, b.element].sort().join(' & ');

  if (a.element === b.element) {
    return {
      elementPair: `${a.element} & ${b.element} (Element-Gleichklang)`,
      dynamics: `Zwischen ${a.name} und ${b.name} entsteht ein spontanes Grundverständnis, da beide denselben elementaren Ausdruck (${a.element}) teilen.`,
      strengths: 'Natürliche Resonanz, ähnliche Werte und ein intuitives Verständnis für das Tempo des anderen.',
      growthArea: 'Achtet darauf, gemeinsame Gewohnheiten nicht zu starr werden zu lassen und bewusste Gegenimpulse einzuladen.',
    };
  }

  const harmoniousPairs = new Set(['Feuer & Luft', 'Erde & Wasser']);
  if (harmoniousPairs.has(pair)) {
    return {
      elementPair: `${a.element} & ${b.element} (Komplementäre Harmonie)`,
      dynamics: `${a.name} (${a.element}) und ${b.name} (${b.element}) nähren und inspirieren einander auf natürliche Weise.`,
      strengths: 'Inspirierender Austausch zwischen Impuls und Reflexion oder zwischen Gefühlstiefe und verlässlicher Bodenhaftung.',
      growthArea: 'Unterschiedliche Kommunikationsstile als Bereicherung statt als Missverständnis lesen.',
    };
  }

  return {
    elementPair: `${a.element} & ${b.element} (Reibung & Entwicklung)`,
    dynamics: `${a.name} (${a.element}) und ${b.name} (${b.element}) bringen sehr unterschiedliche Perspektiven ein — eine Einladung zu gegenseitigem Wachstum.`,
    strengths: 'Hohes Lernpotenzial, Ergänzung blinder Flecken und Tiefe durch echte Auseinandersetzung.',
    growthArea: 'Geduld für das Anderssein des Gegenübers bewahren und Bedürfnisse klar und wertfrei benennen.',
  };
}

export function getCurrentTransitSummary(date: Date = new Date()): {
  sunSign: ZodiacSignInfo;
  moonSign: ZodiacSignInfo;
  mercurySign: ZodiacSignInfo;
  venusSign: ZodiacSignInfo;
} {
  const sun = longitudeToSign(Astronomy.SunPosition(date).elon).sign;
  const moon = longitudeToSign(Astronomy.EclipticGeoMoon(date).lon).sign;
  const mercury = longitudeToSign(Astronomy.Ecliptic(Astronomy.GeoVector(Astronomy.Body.Mercury, date, true)).elon).sign;
  const venus = longitudeToSign(Astronomy.Ecliptic(Astronomy.GeoVector(Astronomy.Body.Venus, date, true)).elon).sign;
  return { sunSign: sun, moonSign: moon, mercurySign: mercury, venusSign: venus };
}
