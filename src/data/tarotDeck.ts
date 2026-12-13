import type { TarotCard, TarotSpreadType } from '../types/spiritual';

export const TAROT_CARD_BACK_IMAGE = '/src/assets/images/tarot_card_back_1797160903210.jpg';

const MAJOR_ARCANA: TarotCard[] = [
  {
    id: 'major-0',
    number: 0,
    romanNumeral: '0',
    arcana: 'Große Arkana',
    name: 'Der Narr',
    element: 'Luft',
    keywords: ['Neubeginn', 'Vertrauen', 'Offenheit'],
    uprightMeaning: 'Ein unbeschriebenes Blatt lädt dich ein, ohne alte Vorurteile den ersten Schritt in unbekanntes Terrain zu wagen.',
    reversedMeaning: 'Zögern aus Angst vor Fehlern oder unbedachtes Vorpreschen — prüfe, wo dir echte Erdung fehlt.',
    reflectionQuestion: 'Welchen neuen Weg würde ich heute einschlagen, wenn ich kurz meine gewohnte Vorsicht beiseitelege?',
  },
  {
    id: 'major-1',
    number: 1,
    romanNumeral: 'I',
    arcana: 'Große Arkana',
    name: 'Der Magier',
    element: 'Luft',
    keywords: ['Schöpferkraft', 'Fokus', 'Handlung'],
    uprightMeaning: 'Alle Werkzeuge sind bereits in deiner Hand. Jetzt geht es darum, geistige Klarheit in konkretes Handeln zu übersetzen.',
    reversedMeaning: 'Zerstreute Energie oder Selbstzweifel halten dich davon ab, deine vorhandenen Fähigkeiten einzusetzen.',
    reflectionQuestion: 'Welche meiner Fähigkeiten wartet gerade darauf, bewusst und fokussiert eingesetzt zu werden?',
  },
  {
    id: 'major-2',
    number: 2,
    romanNumeral: 'II',
    arcana: 'Große Arkana',
    name: 'Die Hohepriesterin',
    element: 'Wasser',
    keywords: ['Intuition', 'Stille', 'Inneres Wissen'],
    uprightMeaning: 'Nicht jede Antwort liegt im lauten Analysieren. Die Stille und deine feine Wahrnehmung offenbaren tiefere Zusammenhänge.',
    reversedMeaning: 'Du überhörst dein Bauchgefühl zugunsten äußerer Erwartungen oder hältst wichtige Gefühle zurück.',
    reflectionQuestion: 'Was flüstert meine innere Stimme, wenn alle äußeren Meinungen für einen Moment verstummen?',
  },
  {
    id: 'major-3',
    number: 3,
    romanNumeral: 'III',
    arcana: 'Große Arkana',
    name: 'Die Herrscherin',
    element: 'Erde',
    keywords: ['Fülle', 'Kreativität', 'Fürsorge'],
    uprightMeaning: 'Wachstum geschieht organisch, wenn du dich selbst und deine Ideen nährst. Empfänglichkeit und Sinnlichkeit stärken dich.',
    reversedMeaning: 'Erschöpfung durch ständiges Geben oder kreative Blockade — kehre zuerst zu deiner eigenen Quelle zurück.',
    reflectionQuestion: 'Wie kann ich heute liebevoll für mein eigenes Wohlbefinden und Wachstum sorgen?',
  },
  {
    id: 'major-4',
    number: 4,
    romanNumeral: 'IV',
    arcana: 'Große Arkana',
    name: 'Der Herrscher',
    element: 'Feuer',
    keywords: ['Struktur', 'Klarheit', 'Verantwortung'],
    uprightMeaning: 'Gesunde Grenzen und verlässliche Strukturen geben deinen Visionen das Fundament, das sie für Dauerhaftigkeit brauchen.',
    reversedMeaning: 'Zu viel Kontrolle oder das Ausweichen vor klarer Verantwortung erzeugen innere Spannung.',
    reflectionQuestion: 'Wo schenkt mir eine klare Struktur oder Grenze heute echte Freiheit?',
  },
  {
    id: 'major-5',
    number: 5,
    romanNumeral: 'V',
    arcana: 'Große Arkana',
    name: 'Der Hierophant',
    element: 'Erde',
    keywords: ['Tradition', 'Weisheit', 'Werte'],
    uprightMeaning: 'Bewährte geistige Traditionen, Mentoren oder deine eigenen ethischen Grundwerte bieten dir jetzt Orientierung.',
    reversedMeaning: 'Starre Regeln passen nicht mehr zu deinem Lebensweg — es ist Zeit, eigene authentische Antworten zu prüfen.',
    reflectionQuestion: 'Welche meiner Überzeugungen trägt mich wirklich, und welche habe ich nur ungeprüft übernommen?',
  },
  {
    id: 'major-6',
    number: 6,
    romanNumeral: 'VI',
    arcana: 'Große Arkana',
    name: 'Die Liebenden',
    element: 'Luft',
    keywords: ['Herzenswahl', 'Verbundenheit', 'Einklang'],
    uprightMeaning: 'Eine Entscheidung aus voller innerer Zustimmung steht im Raum — tiefe Resonanz mit dir selbst und anderen.',
    reversedMeaning: 'Innerer Zwiespalt oder das Ausweichen vor einer klaren Herzensentscheidung.',
    reflectionQuestion: 'Wofür entscheide ich mich, wenn ich meinem tiefsten Wertekompass treu bleibe?',
  },
  {
    id: 'major-7',
    number: 7,
    romanNumeral: 'VII',
    arcana: 'Große Arkana',
    name: 'Der Wagen',
    element: 'Wasser',
    keywords: ['Aufbruch', 'Zielstrebigkeit', 'Selbstführung'],
    uprightMeaning: 'Gegensätzliche Kräfte lassen sich durch klare Ausrichtung bündeln. Entschlossene Bewegung führt dich voran.',
    reversedMeaning: 'Ungeduld oder fehlende Richtung zerren an deinen Zügeln — halte inne und justiere dein Ziel.',
    reflectionQuestion: 'Wohin lenke ich meine Energie, wenn ich gegensätzliche Impulse bewusst vereine?',
  },
  {
    id: 'major-8',
    number: 8,
    romanNumeral: 'VIII',
    arcana: 'Große Arkana',
    name: 'Die Kraft',
    element: 'Feuer',
    keywords: ['Sanftmut', 'Mut', 'Innere Stärke'],
    uprightMeaning: 'Wahre Stärke wirkt nicht durch Härte, sondern durch ruhige Präsenz, Mitgefühl und geduldige Selbstbeherrschung.',
    reversedMeaning: 'Erschöpfung oder Selbstkritik lassen dich kleiner erscheinen, als du bist — begegne dir mit Sanftheit.',
    reflectionQuestion: 'Wo darf ich einer schwierigen Situation heute mit ruhiger Sanftmut statt mit Druck begegnen?',
  },
  {
    id: 'major-9',
    number: 9,
    romanNumeral: 'IX',
    arcana: 'Große Arkana',
    name: 'Der Eremit',
    element: 'Erde',
    keywords: ['Rückzug', 'Einkehr', 'Erkenntnis'],
    uprightMeaning: 'Bewusste Einsamkeit klärt den Blick. Dein eigenes Licht genügt, um den nächsten Schritt zu erkennen.',
    reversedMeaning: 'Übertriebener Rückzug in Isolation oder die Scheu, einmal wirklich allein nachzudenken.',
    reflectionQuestion: 'Welche Einsicht zeigt sich mir, wenn ich mir heute bewusst Zeit in der Stille schenke?',
  },
  {
    id: 'major-10',
    number: 10,
    romanNumeral: 'X',
    arcana: 'Große Arkana',
    name: 'Das Rad des Schicksals',
    element: 'Feuer',
    keywords: ['Wandel', 'Zyklen', 'Wendepunkt'],
    uprightMeaning: 'Alles befindet sich in Bewegung. Ein neuer Abschnitt beginnt — Gelassenheit im Wandel schenkt dir Beweglichkeit.',
    reversedMeaning: 'Widerstand gegen unvermeidliche Veränderungen oder das Gefühl, in alten Mustern zu kreisen.',
    reflectionQuestion: 'Welcher Lebenszyklus neigt sich gerade dem Wandel zu, und wie kann ich ihm offen begegnen?',
  },
  {
    id: 'major-11',
    number: 11,
    romanNumeral: 'XI',
    arcana: 'Große Arkana',
    name: 'Die Gerechtigkeit',
    element: 'Luft',
    keywords: ['Ausgleich', 'Wahrheit', 'Klarheit'],
    uprightMeaning: 'Objektivität, Ehrlichkeit dir selbst gegenüber und ausgewogene Entscheidungen schaffen nachhaltigen Frieden.',
    reversedMeaning: 'Unausgewogenheit oder Vermeidung einer ehrlichen Bestandsaufnahme.',
    reflectionQuestion: 'Wo braucht eine Situation heute unbestechliche Ehrlichkeit und einen fairen Ausgleich?',
  },
  {
    id: 'major-12',
    number: 12,
    romanNumeral: 'XII',
    arcana: 'Große Arkana',
    name: 'Der Gehängte',
    element: 'Wasser',
    keywords: ['Perspektivwechsel', 'Innehalten', 'Loslassen'],
    uprightMeaning: 'Ein bewusster Stillstand öffnet den Blick für Zusammenhänge, die im schnellen Vorwärtsdrängen verborgen blieben.',
    reversedMeaning: 'Feststecken in Opfersituationen oder zielloses Warten ohne innere Bereitschaft zum Umdenken.',
    reflectionQuestion: 'Wie sieht meine aktuelle Herausforderung aus, wenn ich sie aus einem völlig neuen Blickwinkel betrachte?',
  },
  {
    id: 'major-13',
    number: 13,
    romanNumeral: 'XIII',
    arcana: 'Große Arkana',
    name: 'Der Tod',
    element: 'Wasser',
    keywords: ['Transformation', 'Abschied', 'Erneuerung'],
    uprightMeaning: 'Ein Kapitel schließt sich endgültig, damit Raum für authentisches Neues entsteht. Tiefer Wandel befreit.',
    reversedMeaning: 'Festhalten an Überholtem verzögert den natürlichen Erneuerungsprozess.',
    reflectionQuestion: 'Was darf ich in Dankbarkeit verabschieden, damit Neues in mein Leben treten kann?',
  },
  {
    id: 'major-14',
    number: 14,
    romanNumeral: 'XIV',
    arcana: 'Große Arkana',
    name: 'Die Mäßigkeit',
    element: 'Feuer',
    keywords: ['Alchemie', 'Balance', 'Heilung'],
    uprightMeaning: 'Durch Geduld, Maß und harmonisches Verbinden von Gegensätzen entsteht ruhige innere Reife.',
    reversedMeaning: 'Extreme Schwankungen oder Ungeduld stören dein inneres Gleichgewicht.',
    reflectionQuestion: 'Welche zwei scheinbaren Gegensätze in mir suchen gerade nach einer behutsamen Versöhnung?',
  },
  {
    id: 'major-15',
    number: 15,
    romanNumeral: 'XV',
    arcana: 'Große Arkana',
    name: 'Der Teufel',
    element: 'Erde',
    keywords: ['Schattenarbeit', 'Bindung', 'Befreiung'],
    uprightMeaning: 'Erkenne unbewusste Anhaftungen, Ängste oder Gewohnheiten — Bewusstheit ist bereits der Schlüssel zur Freiheit.',
    reversedMeaning: 'Ein alter Bann löst sich, und du gewinnst Klarheit über eigene Grenzen und Abhängigkeiten.',
    reflectionQuestion: 'Welche Gewohnheit oder innere Angst hält mich kleiner, als ich tatsächlich bin?',
  },
  {
    id: 'major-16',
    number: 16,
    romanNumeral: 'XVI',
    arcana: 'Große Arkana',
    name: 'Der Turm',
    element: 'Feuer',
    keywords: ['Erschütterung', 'Wahrheit', 'Durchbruch'],
    uprightMeaning: 'Plötzliche Erkenntnisse fegen brüchige Fassaden fort. Was echt ist, überdauert den Sturm.',
    reversedMeaning: 'Du spürst, dass etwas nicht mehr trägt, versuchst aber, den unvermeidlichen Umbruch hinauszuzögern.',
    reflectionQuestion: 'Welche Illusion darf heute fallen, damit ich wieder auf festem Grund stehe?',
  },
  {
    id: 'major-17',
    number: 17,
    romanNumeral: 'XVII',
    arcana: 'Große Arkana',
    name: 'Der Stern',
    element: 'Luft',
    keywords: ['Hoffnung', 'Inspiration', 'Vertrauen'],
    uprightMeaning: 'Nach Unruhe kehrt stille Zuversicht ein. Eine klare Vision schenkt Heilung und ruhige Orientierung.',
    reversedMeaning: 'Mutlosigkeit verdeckt den Blick auf deinen inneren Kompass — erinnere dich an deine Quellen.',
    reflectionQuestion: 'Was schenkt mir selbst an grauen Tagen stille Hoffnung und geistige Weite?',
  },
  {
    id: 'major-18',
    number: 18,
    romanNumeral: 'XVIII',
    arcana: 'Große Arkana',
    name: 'Der Mond',
    element: 'Wasser',
    keywords: ['Unterbewusstsein', 'Träume', 'Ahnung'],
    uprightMeaning: 'Nicht alles liegt klar im Tageslicht. Achte auf Träume, Symbolik und feine Stimmungen auf dem Nachtpfad.',
    reversedMeaning: 'Nebel lichten sich, Täuschungen werden durchschaut und verdrängte Gefühle finden Sprache.',
    reflectionQuestion: 'Welche unklare Stimmung oder Erinnerung möchte heute behutsam ans Licht geholt werden?',
  },
  {
    id: 'major-19',
    number: 19,
    romanNumeral: 'XIX',
    arcana: 'Große Arkana',
    name: 'Die Sonne',
    element: 'Feuer',
    keywords: ['Lebensfreude', 'Klarheit', 'Wärme'],
    uprightMeaning: 'Eindeutigkeit, Herzenswärme und offene Freude durchfluten deine Situation. Zeige dich authentisch.',
    reversedMeaning: 'Temporäre Erschöpfung oder überhöhte Erwartungen dämpfen deine natürliche Strahlkraft.',
    reflectionQuestion: 'Was bringt mich heute ganz ohne Anstrengung zum Leuchten?',
  },
  {
    id: 'major-20',
    number: 20,
    romanNumeral: 'XX',
    arcana: 'Große Arkana',
    name: 'Das Gericht',
    element: 'Feuer',
    keywords: ['Erwachen', 'Berufung', 'Vergebung'],
    uprightMeaning: 'Ein tiefer Ruf nach innerer Aufrichtigkeit. Altes wird vergeben, damit du deinem wahren Weg folgst.',
    reversedMeaning: 'Selbstverurteilung oder das Überhören eines inneren Weckrufs.',
    reflectionQuestion: 'Welcher inneren Berufung möchte ich ab heute mit mehr Mut antworten?',
  },
  {
    id: 'major-21',
    number: 21,
    romanNumeral: 'XXI',
    arcana: 'Große Arkana',
    name: 'Die Welt',
    element: 'Erde',
    keywords: ['Vollendung', 'Ganzheit', 'Integration'],
    uprightMeaning: 'Ein großer Kreis schließt sich stimmig. Erfahrungen fügen sich zu reifer Ganzheit zusammen.',
    reversedMeaning: 'Ein letzter Schritt zum Abschluss steht noch aus, bevor der neue Zyklus rund wird.',
    reflectionQuestion: 'Welchen Erfolg oder Abschluss darf ich heute bewusst feiern und integrieren?',
  },
];

// Generate full 56 Minor Arcana cleanly with German traditional meanings
interface RankDef {
  number: number;
  label: string;
  upright: string;
  reversed: string;
  keywords: [string, string];
}

const RANKS: RankDef[] = [
  { number: 1, label: 'Ass', upright: 'Reiner Urquell und frisches Potenzial in diesem Lebensbereich.', reversed: 'Blockierter Anfang oder noch ungenutzte Möglichkeit.', keywords: ['Ursprung', 'Impuls'] },
  { number: 2, label: 'Zwei', upright: 'Balance, erste Entscheidung oder bewusste Partnerschaft zweier Pole.', reversed: 'Zögern zwischen zwei Optionen oder fehlende Abstimmung.', keywords: ['Balance', 'Wahl'] },
  { number: 3, label: 'Drei', upright: 'Erstes sichtbares Wachstum, Austausch und kreative Erweiterung.', reversed: 'Verzögerung im Austausch oder mangelnde Zusammenarbeit.', keywords: ['Wachstum', 'Ausdruck'] },
  { number: 4, label: 'Vier', upright: 'Stabilität, Innehalten und Sicherung des bisher Erreichten.', reversed: 'Erstarrung in Komfortzonen oder innere Unruhe.', keywords: ['Stabilität', 'Schutz'] },
  { number: 5, label: 'Fünf', upright: 'Reibung, Herausforderung oder notwendige Prüfung der eigenen Kräfte.', reversed: 'Allmähliche Entspannung nach Konflikten oder Verdrängung.', keywords: ['Prüfung', 'Wandel'] },
  { number: 6, label: 'Sechs', upright: 'Harmonie, Fluss, Anerkennung und heilsame Gegenseitigkeit.', reversed: 'Ungleichgewicht im Geben und Nehmen.', keywords: ['Fluss', 'Ausgleich'] },
  { number: 7, label: 'Sieben', upright: 'Innere Prüfung, Standhaftigkeit und strategische Klugheit.', reversed: 'Überforderung oder Zweifel am eigenen Standpunkt.', keywords: ['Prüfung', 'Tiefe'] },
  { number: 8, label: 'Acht', upright: 'Gezielte Bewegung, Hingabe an Meisterschaft oder schnelle Klärung.', reversed: 'Gefühlter Stillstand oder selbstgemachte Einschränkung.', keywords: ['Disziplin', 'Bewegung'] },
  { number: 9, label: 'Neun', upright: 'Reife, Erfüllung kurz vor dem Abschluss und innere Resilienz.', reversed: 'Erschöpfung auf der Zielgeraden oder unnötige Sorge.', keywords: ['Reife', 'Fülle'] },
  { number: 10, label: 'Zehn', upright: 'Vollständigkeit eines Zyklus und spürbares Ergebnis langer Wege.', reversed: 'Überlastung durch zu viel Verantwortung oder ungelöster Abschluss.', keywords: ['Vollendung', 'Ernte'] },
  { number: 11, label: 'Bube', upright: 'Neugieriger Lernimpuls, frische Botschaft und spielerisches Entdecken.', reversed: 'Unreife Reaktion oder zerstreute Aufmerksamkeit.', keywords: ['Botschaft', 'Lernen'] },
  { number: 12, label: 'Ritter', upright: 'Entschlossener Einsatz und dynamische Bewegung auf ein Ziel zu.', reversed: 'Überstürztes Handeln oder fehlende Ausdauer.', keywords: ['Dynamik', 'Mut'] },
  { number: 13, label: 'Königin', upright: 'Empfängliche Reife, innere Souveränität und ruhige Verkörperung.', reversed: 'Unsicherheit im eigenen Wert oder emotionale Überforderung.', keywords: ['Weisheit', 'Präsenz'] },
  { number: 14, label: 'König', upright: 'Meisterhafte Führung, Weitsicht und verlässliche Verantwortung.', reversed: 'Starrheit oder ungenutzte Führungskraft.', keywords: ['Meisterschaft', 'Klarheit'] },
];

const SUIT_META: Array<{
  suit: 'Stäbe' | 'Kelche' | 'Schwerter' | 'Münzen';
  element: 'Feuer' | 'Wasser' | 'Luft' | 'Erde';
  domain: string;
  question: string;
}> = [
  {
    suit: 'Stäbe',
    element: 'Feuer',
    domain: 'Tatkraft, Leidenschaft und Lebensenergie',
    question: 'Wofür brennt meine Begeisterung heute ganz authentisch?',
  },
  {
    suit: 'Kelche',
    element: 'Wasser',
    domain: 'Gefühle, Beziehungen und Intuition',
    question: 'Welches Gefühl in mir wünscht sich heute achtsame Zuwendung?',
  },
  {
    suit: 'Schwerter',
    element: 'Luft',
    domain: 'Geist, Klarheit und Kommunikation',
    question: 'Welcher Gedanke wird ruhiger, wenn ich ihn klar und ehrlich ausspreche?',
  },
  {
    suit: 'Münzen',
    element: 'Erde',
    domain: 'Alltag, Körper, Werte und Verlässlichkeit',
    question: 'Welcher kleine, konkrete Schritt erdet mich heute im Alltag?',
  },
];

const MINOR_ARCANA: TarotCard[] = SUIT_META.flatMap((meta) =>
  RANKS.map((rank) => ({
    id: `minor-${meta.suit.toLowerCase()}-${rank.number}`,
    number: rank.number,
    arcana: 'Kleine Arkana' as const,
    suit: meta.suit,
    name: `${rank.label} der ${meta.suit}`,
    element: meta.element,
    keywords: [...rank.keywords, meta.element],
    uprightMeaning: `${meta.domain}: ${rank.upright}`,
    reversedMeaning: `${meta.domain}: ${rank.reversed}`,
    reflectionQuestion: meta.question,
  })),
);

export const TAROT_DECK: TarotCard[] = [...MAJOR_ARCANA, ...MINOR_ARCANA];

export interface SpreadConfig {
  id: TarotSpreadType;
  title: string;
  subtitle: string;
  positions: string[];
  minTier: 'free' | 'premium';
}

export const TAROT_SPREADS: SpreadConfig[] = [
  {
    id: 'tageskarte',
    title: 'Tageskarte',
    subtitle: 'Ein ruhiger Impuls für deine heutige Ausrichtung',
    positions: ['Heutiger Impuls'],
    minTier: 'free',
  },
  {
    id: 'einzelkarte',
    title: 'Einzelkartenlegung',
    subtitle: 'Eine fokussierte Antwort auf eine konkrete Frage',
    positions: ['Kernaussage'],
    minTier: 'free',
  },
  {
    id: 'drei_karten',
    title: 'Drei-Karten-Legung',
    subtitle: 'Zeitliche Entwicklung und roter Faden deiner Situation',
    positions: ['Vergangenheit', 'Gegenwart', 'Mögliche Entfaltung'],
    minTier: 'free',
  },
  {
    id: 'liebe',
    title: 'Liebeslegung',
    subtitle: 'Beziehungsdynamik, Herzensebene und gemeinsamer Weg',
    positions: ['Deine Haltung', 'Dein Gegenüber', 'Verbindung & Impuls'],
    minTier: 'free',
  },
  {
    id: 'entscheidung',
    title: 'Entscheidungslegung',
    subtitle: 'Zwei Wege im Vergleich plus verborgener Kern',
    positions: ['Ausgangslage', 'Weg A', 'Weg B', 'Innerer Rat'],
    minTier: 'free',
  },
];

/** Cryptographically fair Fisher-Yates shuffle */
export function shuffleDeck(deck: TarotCard[] = TAROT_DECK): TarotCard[] {
  const copy = [...deck];
  const randomBuffer = new Uint32Array(copy.length);
  crypto.getRandomValues(randomBuffer);
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomBuffer[i] % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function randomReversed(): boolean {
  const arr = new Uint8Array(1);
  crypto.getRandomValues(arr);
  return arr[0] % 4 === 0; // ~25% reversed for balanced readings
}

/** Deterministic daily card per user & calendar date */
export function getDeterministicDailyCard(seedInput: string, dateStr: string): { card: TarotCard; reversed: boolean } {
  const combined = `${seedInput}::${dateStr}`;
  let hash = 2166136261;
  for (let i = 0; i < combined.length; i++) {
    hash ^= combined.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const index = Math.abs(hash) % TAROT_DECK.length;
  const reversed = Math.abs(hash >> 3) % 5 === 0;
  return { card: TAROT_DECK[index], reversed };
}
