export interface RitualGuide {
  id: string;
  title: string;
  category: 'mond' | 'alltag' | 'jahreskreis' | 'rauhnaechte';
  durationMinutes: number;
  bestPhase: string;
  summary: string;
  intentionPrompt: string;
  affirmation: string;
  steps: string[];
}

export const RITUAL_GUIDES: RitualGuide[] = [
  {
    id: 'neumond-intention',
    title: 'Neumond-Intention & leere Seite',
    category: 'mond',
    durationMinutes: 15,
    bestPhase: 'Neumond',
    summary: 'Ein ruhiges Schreib- und Atemritual, um für den beginnenden Mondzyklus ein klares Thema zu setzen.',
    intentionPrompt: 'Was möchte in den kommenden vier Wochen behutsam wachsen?',
    affirmation: 'Ich vertraue dem stillen Anfang und schenke meinen nächsten Schritten ruhige Klarheit.',
    steps: [
      'Schaffe dir zehn Minuten Stille und dimme grelles Licht.',
      'Atme fünfmal tief bis in den Bauch ein und verlängere das Ausatmen.',
      'Formuliere eine einzige, positiv gewählte Intention für diesen Zyklus.',
      'Notiere den ersten kleinen, alltagsnahen Schritt dafür in deinem Tagebuch.',
    ],
  },
  {
    id: 'vollmond-loslassen',
    title: 'Vollmond-Reflexion & Loslassen',
    category: 'mond',
    durationMinutes: 20,
    bestPhase: 'Vollmond',
    summary: 'Bewusstes Würdigen dessen, was gereift ist, verbunden mit dem sanften Abgeben alter Anspannung.',
    intentionPrompt: 'Welche Haltung oder Sorge darf ich heute in Dankbarkeit loslassen?',
    affirmation: 'Ich würdige meinen Weg und lasse los, was mich nicht mehr stärkt.',
    steps: [
      'Blicke kurz auf die letzten zwei Wochen zurück und benenne drei Dinge, für die du dankbar bist.',
      'Schreibe auf, welche innere Anspannung oder Erwartung dich gerade beschwert.',
      'Lies den Satz einmal laut oder im Stillen und entscheide bewusst, ihm heute weniger Raum zu geben.',
      'Schließe mit einem Glas Wasser und ruhigem Blick in den Nachthimmel.',
    ],
  },
  {
    id: 'morgen-erdung',
    title: 'Stille Morgen-Ausrichtung',
    category: 'alltag',
    durationMinutes: 7,
    bestPhase: 'Jede Phase',
    summary: 'Kurzer Anker vor den ersten Nachrichten des Tages für mehr Präsenz und innere Ruhe.',
    intentionPrompt: 'Mit welcher inneren Haltung möchte ich mir heute selbst begegnen?',
    affirmation: 'Ich begegne diesem Tag wach, gesammelt und in meinem eigenen Tempo.',
    steps: [
      'Bleibe vor dem Griff zum Smartphone drei Minuten sitzen und spüre den Boden unter deinen Füßen.',
      'Wähle ein Wort als inneren Kompass für heute (z. B. Geduld, Klarheit, Freundlichkeit).',
      'Ziehe optional deine persönliche Tageskarte als Impuls.',
    ],
  },
  {
    id: 'abend-traumvorbereitung',
    title: 'Abendritual für ruhige Träume',
    category: 'alltag',
    durationMinutes: 10,
    bestPhase: 'Abnehmender Mond & Vollmond',
    summary: 'Sanftes Ablegen des Tagesgeschehens, um den Geist für erholsamen Schlaf und Traumerinnerung zu öffnen.',
    intentionPrompt: 'Welcher Gedanke darf heute noch bis morgen ruhen?',
    affirmation: 'Der Tag ist vollendet. Ich übergebe meine Gedanken der Ruhe der Nacht.',
    steps: [
      'Notiere in drei Stichpunkten, was den Tag abrundet.',
      'Lege Notizbuch und Stift neben dein Bett, falls du am Morgen Träume festhalten möchtest.',
      'Atme im 4-6-Rhythmus (4 Sekunden ein, 6 Sekunden aus) für acht Wiederholungen.',
    ],
  },
  {
    id: 'sonnenwende-schwelle',
    title: 'Jahreskreis-Schwellenritual',
    category: 'jahreskreis',
    durationMinutes: 25,
    bestPhase: 'Sonnenwenden & Tagundnachtgleichen',
    summary: 'Würdigung der vier astronomischen Jahreszeitenwechsel als natürliche Orientierungspunkte.',
    intentionPrompt: 'Was geht mit dieser Jahreszeit zu Ende, und welche Qualität lädt die nächste ein?',
    affirmation: 'Im Rhythmus der Jahreszeiten finde ich meinen eigenen, natürlichen Takt.',
    steps: [
      'Zünde eine Kerze an und markiere bewusst den Übergang in die neue Jahreszeit.',
      'Halte Rückschau auf das vergangene Quartal: Was hat Kraft geschenkt?',
      'Formuliere ein einfaches Leitmotiv für die kommenden drei Monate.',
    ],
  },
  {
    id: 'rauhnaechte-einkehr',
    title: 'Rauhnächte: Einkehr zwischen den Jahren',
    category: 'rauhnaechte',
    durationMinutes: 20,
    bestPhase: '25. Dezember – 5. Januar',
    summary: 'Traditionelle Auszeit zur Besinnung, Traumbeobachtung und ruhigen Ausrichtung für das neue Jahr.',
    intentionPrompt: 'Welche stille Qualität möchte ich als Begleiter in den nächsten Monat mitnehmen?',
    affirmation: 'In der Stille zwischen den Jahren höre ich klarer, was wesentlich ist.',
    steps: [
      'Nimm dir am Abend bewusst Zeit ohne digitale Ablenkung.',
      'Betrachte einen Monat des kommenden Jahres als symbolisches Thema und notiere einen Wunsch dazu.',
      'Halte morgens Träume oder spontane Gedanken kurz im Tagebuch fest.',
    ],
  },
];

export const DAILY_MESSAGES: string[] = [
  'Nicht jede Antwort entsteht durch Anstrengung. Manchmal zeigt sich Klarheit genau dann, wenn du dem Moment erlaubst, still zu werden.',
  'Kleine, aufrichtige Schritte im Alltag tragen mehr spirituelle Kraft als große Pläne, die nur im Kopf bleiben.',
  'Deine Intuition spricht selten laut. Sie meldet sich oft als ruhiges Stimmigkeitsgefühl, bevor der Verstand alle Gründe sortiert hat.',
  'Grenzen zu wahren ist kein Rückzug aus der Verbundenheit, sondern die Grundlage für echte Präsenz.',
  'Jeder Zyklus kennt Zeiten des Aufbruchs und Zeiten der Ruhe. Beides gehört gleichwertig zu deinem Wachstum.',
  'Wenn ein Gedanke dich unruhig macht, prüfe liebevoll: Gehört er zu diesem Augenblick oder zu einer alten Geschichte?',
  'Dankbarkeit für das Unscheinbare verwandelt gewöhnliche Stunden in bewusste Rituale.',
];

export const DAILY_REFLECTION_QUESTIONS: string[] = [
  'Welcher Moment hat mir heute das Gefühl gegeben, ganz bei mir zu sein?',
  'Wo darf ich heute etwas weniger kontrollieren und dem Prozess etwas mehr vertrauen?',
  'Welche Erwartung an mich selbst könnte ich heute durch Freundlichkeit ersetzen?',
  'Was in meinem Alltag nährt meine Ruhe — und was zieht unbemerkt Energie?',
  'Welchen kleinen Schritt schiebe ich auf, obwohl er mir innerlich Erleichterung bringen würde?',
  'Was würde mein ruhigeres, weiseres Ich mir in meiner aktuellen Situation raten?',
  'Wofür in den letzten Tagen habe ich mir selbst noch nicht gedankt?',
];

export function getDailyGuidanceSeed(date: Date = new Date()): { message: string; question: string } {
  const dayIndex = Math.floor(date.getTime() / 86400000);
  return {
    message: DAILY_MESSAGES[dayIndex % DAILY_MESSAGES.length],
    question: DAILY_REFLECTION_QUESTIONS[dayIndex % DAILY_REFLECTION_QUESTIONS.length],
  };
}
