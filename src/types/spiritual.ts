export type AppSection =
  | 'dashboard'
  | 'begleiter'
  | 'tarot'
  | 'astrologie'
  | 'traeume'
  | 'kristalle'
  | 'mondkalender'
  | 'rituale'
  | 'tagebuch'
  | 'profil';

export type SubscriptionPlan = 'free' | 'premium' | 'premium_plus';

export const FIELD_LIMITS = {
  DISPLAY_NAME_MAX: 100,
  BIRTH_PLACE_MAX: 120,
  MEMORY_CONTENT_MAX: 500,
  CONVERSATION_TITLE_MAX: 140,
  MESSAGE_CONTENT_MAX: 12000,
  TAROT_QUESTION_MAX: 600,
  DREAM_TITLE_MAX: 140,
  DREAM_TEXT_MAX: 8000,
  JOURNAL_TITLE_MAX: 140,
  JOURNAL_CONTENT_MAX: 10000,
  RITUAL_INTENTION_MAX: 600,
  RITUAL_NOTES_MAX: 2000,
  LIST_MAX: 12,
  TAGS_MAX: 10,
} as const;

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  plan: SubscriptionPlan;
  memoryEnabled: boolean;
  birthDate?: string;
  birthTime?: string;
  birthPlace?: string;
  birthLat?: number;
  birthLon?: number;
  sunSign?: string;
  moonSign?: string;
  ascendantSign?: string;
  interests: string[];
  preferredTopics: string[];
  dailyAiRequests: number;
  dailyAiDate: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type MemoryCategory = 'fokus' | 'praxis' | 'thema' | 'notiz';

export interface MemoryItem {
  id: string;
  userId: string;
  category: MemoryCategory;
  content: string;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Conversation {
  id: string;
  userId: string;
  title: string;
  topic: string;
  lastMessagePreview: string;
  messageCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessage {
  id: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  topic?: string;
  createdAt?: unknown;
}

export type TarotSpreadType =
  | 'tageskarte'
  | 'einzelkarte'
  | 'drei_karten'
  | 'liebe'
  | 'entscheidung';

export interface TarotCard {
  id: string;
  number: number;
  arcana: 'Große Arkana' | 'Kleine Arkana';
  suit?: 'Stäbe' | 'Kelche' | 'Schwerter' | 'Münzen';
  name: string;
  keywords: string[];
  uprightMeaning: string;
  reversedMeaning: string;
  reflectionQuestion: string;
  element: 'Feuer' | 'Wasser' | 'Luft' | 'Erde' | 'Äther';
  romanNumeral?: string;
}

export interface DrawnTarotCard {
  card: TarotCard;
  position: string;
  reversed: boolean;
}

export interface TarotReadingRecord {
  id: string;
  userId: string;
  spreadType: TarotSpreadType;
  spreadTitle: string;
  question: string;
  cardSummary: string[];
  interpretation: string;
  createdAt?: unknown;
}

export interface DreamEntryRecord {
  id: string;
  userId: string;
  title: string;
  dreamText: string;
  mood: string;
  symbols: string[];
  interpretation: string;
  createdAt?: unknown;
}

export type JournalCategory = 'gedanken' | 'intention' | 'tarot' | 'traum' | 'ritual';

export interface JournalEntryRecord {
  id: string;
  userId: string;
  category: JournalCategory;
  title: string;
  content: string;
  mood: string;
  tags: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RitualLogRecord {
  id: string;
  userId: string;
  ritualId: string;
  ritualTitle: string;
  moonPhase: string;
  intention: string;
  notes: string;
  createdAt?: unknown;
}
