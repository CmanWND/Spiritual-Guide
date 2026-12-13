import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  FIELD_LIMITS,
  type ChatMessage,
  type Conversation,
  type DreamEntryRecord,
  type JournalCategory,
  type JournalEntryRecord,
  type MemoryCategory,
  type MemoryItem,
  type RitualLogRecord,
  type TarotReadingRecord,
  type TarotSpreadType,
  type UserProfile,
} from '../types/spiritual';

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function cleanStringList(items: string[], maxItems: number, maxChars = 80): string[] {
  return items
    .map((s) => String(s).trim().slice(0, maxChars))
    .filter(Boolean)
    .slice(0, maxItems);
}

function extractIdTimestamp(docId: string): number {
  const match = /_(\d{10,15})_/.exec(docId);
  return match ? Number(match[1]) : 0;
}

export function timestampToMillis(value: unknown, docId = ''): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    if (!Number.isNaN(parsed)) return parsed;
  }
  if (value && typeof value === 'object') {
    const obj = value as { toMillis?: () => number; seconds?: number; nanoseconds?: number };
    if (typeof obj.toMillis === 'function') {
      return obj.toMillis();
    }
    if (typeof obj.seconds === 'number') {
      return obj.seconds * 1000 + Math.floor((obj.nanoseconds ?? 0) / 1e6);
    }
  }
  return extractIdTimestamp(docId);
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }

    const displayName = (user.displayName || user.email?.split('@')[0] || 'Reisende').slice(
      0,
      FIELD_LIMITS.DISPLAY_NAME_MAX,
    );
    const initialProfile = {
      uid: user.uid,
      displayName,
      email: (user.email || '').slice(0, 200),
      plan: 'free' as const,
      memoryEnabled: true,
      interests: ['Tarot', 'Mondphasen', 'Achtsamkeit'],
      preferredTopics: ['Selbstreflexion', 'Innere Klarheit'],
      dailyAiRequests: 0,
      dailyAiDate: todayIsoDate(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, initialProfile);
    const createdSnap = await getDoc(ref);
    return (createdSnap.data() as UserProfile) ?? initialProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileFields(
  uid: string,
  updates: Partial<
    Pick<
      UserProfile,
      | 'displayName'
      | 'memoryEnabled'
      | 'birthDate'
      | 'birthTime'
      | 'birthPlace'
      | 'birthLat'
      | 'birthLon'
      | 'sunSign'
      | 'moonSign'
      | 'ascendantSign'
      | 'interests'
      | 'preferredTopics'
    >
  >,
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.displayName !== undefined) {
    payload.displayName = updates.displayName.trim().slice(0, FIELD_LIMITS.DISPLAY_NAME_MAX) || 'Reisende';
  }
  if (updates.memoryEnabled !== undefined) {
    payload.memoryEnabled = Boolean(updates.memoryEnabled);
  }
  if (updates.birthDate !== undefined && updates.birthDate !== '') {
    payload.birthDate = updates.birthDate.slice(0, 20);
  }
  if (updates.birthTime !== undefined && updates.birthTime !== '') {
    payload.birthTime = updates.birthTime.slice(0, 10);
  }
  if (updates.birthPlace !== undefined && updates.birthPlace !== '') {
    payload.birthPlace = updates.birthPlace.trim().slice(0, FIELD_LIMITS.BIRTH_PLACE_MAX);
  }
  if (typeof updates.birthLat === 'number' && Number.isFinite(updates.birthLat)) {
    payload.birthLat = updates.birthLat;
  }
  if (typeof updates.birthLon === 'number' && Number.isFinite(updates.birthLon)) {
    payload.birthLon = updates.birthLon;
  }
  if (updates.sunSign !== undefined && updates.sunSign !== '') {
    payload.sunSign = updates.sunSign.slice(0, 40);
  }
  if (updates.moonSign !== undefined && updates.moonSign !== '') {
    payload.moonSign = updates.moonSign.slice(0, 40);
  }
  if (updates.ascendantSign !== undefined && updates.ascendantSign !== '') {
    payload.ascendantSign = updates.ascendantSign.slice(0, 40);
  }
  if (updates.interests !== undefined) {
    payload.interests = cleanStringList(updates.interests, FIELD_LIMITS.LIST_MAX);
  }
  if (updates.preferredTopics !== undefined) {
    payload.preferredTopics = cleanStringList(updates.preferredTopics, FIELD_LIMITS.LIST_MAX);
  }

  try {
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function incrementDailyAiUsage(uid: string, profile: UserProfile): Promise<{ dailyAiRequests: number; dailyAiDate: string }> {
  const today = todayIsoDate();
  const nextCount = profile.dailyAiDate === today ? profile.dailyAiRequests + 1 : 1;
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      dailyAiRequests: Math.min(nextCount, 1000),
      dailyAiDate: today,
      updatedAt: serverTimestamp(),
    });
    return { dailyAiRequests: nextCount, dailyAiDate: today };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Memory Items ---
export async function listMemoryItems(uid: string): Promise<MemoryItem[]> {
  const path = `users/${uid}/memoryItems`;
  try {
    const q = query(
      collection(db, 'users', uid, 'memoryItems'),
      where('userId', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<MemoryItem, 'id'>) }))
      .sort((a, b) => timestampToMillis(b.createdAt, b.id) - timestampToMillis(a.createdAt, a.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createMemoryItem(
  uid: string,
  category: MemoryCategory,
  content: string,
): Promise<MemoryItem> {
  const id = makeDocId('mem');
  const path = `users/${uid}/memoryItems/${id}`;
  const cleanContent = content.trim().slice(0, FIELD_LIMITS.MEMORY_CONTENT_MAX);
  try {
    await setDoc(doc(db, 'users', uid, 'memoryItems', id), {
      userId: uid,
      category,
      content: cleanContent,
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id,
      userId: uid,
      category,
      content: cleanContent,
      active: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleMemoryItemActive(
  uid: string,
  memoryId: string,
  active: boolean,
): Promise<void> {
  const path = `users/${uid}/memoryItems/${memoryId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'memoryItems', memoryId), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMemoryItem(uid: string, memoryId: string): Promise<void> {
  const path = `users/${uid}/memoryItems/${memoryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'memoryItems', memoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Conversations & Messages ---
export async function listConversations(uid: string): Promise<Conversation[]> {
  const path = `users/${uid}/conversations`;
  try {
    const q = query(
      collection(db, 'users', uid, 'conversations'),
      where('userId', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Conversation, 'id'>) }))
      .sort(
        (a, b) =>
          timestampToMillis(b.updatedAt ?? b.createdAt, b.id) -
          timestampToMillis(a.updatedAt ?? a.createdAt, a.id),
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createConversation(
  uid: string,
  title: string,
  topic: string,
): Promise<Conversation> {
  const id = makeDocId('conv');
  const path = `users/${uid}/conversations/${id}`;
  const cleanTitle = title.trim().slice(0, FIELD_LIMITS.CONVERSATION_TITLE_MAX) || 'Neues Gespräch';
  const cleanTopic = topic.trim().slice(0, 60) || 'Allgemeine Begleitung';

  try {
    await setDoc(doc(db, 'users', uid, 'conversations', id), {
      userId: uid,
      title: cleanTitle,
      topic: cleanTopic,
      lastMessagePreview: '',
      messageCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id,
      userId: uid,
      title: cleanTitle,
      topic: cleanTopic,
      lastMessagePreview: '',
      messageCount: 0,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function renameConversation(
  uid: string,
  conversationId: string,
  newTitle: string,
): Promise<string> {
  const path = `users/${uid}/conversations/${conversationId}`;
  const cleanTitle =
    newTitle.replace(/\s+/g, ' ').trim().slice(0, FIELD_LIMITS.CONVERSATION_TITLE_MAX) ||
    'Gespräch';
  try {
    await updateDoc(doc(db, 'users', uid, 'conversations', conversationId), {
      title: cleanTitle,
      updatedAt: serverTimestamp(),
    });
    return cleanTitle;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listMessages(uid: string, conversationId: string): Promise<ChatMessage[]> {
  const path = `users/${uid}/conversations/${conversationId}/messages`;
  try {
    const q = query(
      collection(db, 'users', uid, 'conversations', conversationId, 'messages'),
      where('userId', '==', uid),
      limit(200),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, 'id'>) }))
      .sort((a, b) => timestampToMillis(a.createdAt, a.id) - timestampToMillis(b.createdAt, b.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addChatMessage(
  uid: string,
  conversationId: string,
  role: 'user' | 'assistant',
  content: string,
  topic: string,
  nextMessageCount: number,
  titleOverride?: string,
): Promise<ChatMessage> {
  const msgId = makeDocId('msg');
  const msgPath = `users/${uid}/conversations/${conversationId}/messages/${msgId}`;
  const cleanContent = content.trim().slice(0, FIELD_LIMITS.MESSAGE_CONTENT_MAX);
  const cleanTopic = topic.trim().slice(0, 60);

  try {
    await setDoc(doc(db, 'users', uid, 'conversations', conversationId, 'messages', msgId), {
      userId: uid,
      role,
      content: cleanContent,
      topic: cleanTopic,
      createdAt: serverTimestamp(),
    });

    const convUpdate: Record<string, unknown> = {
      lastMessagePreview: cleanContent.replace(/\s+/g, ' ').slice(0, 220),
      messageCount: Math.min(nextMessageCount, 5000),
      updatedAt: serverTimestamp(),
    };
    if (titleOverride) {
      convUpdate.title = titleOverride.trim().slice(0, FIELD_LIMITS.CONVERSATION_TITLE_MAX);
    }

    await updateDoc(doc(db, 'users', uid, 'conversations', conversationId), convUpdate);

    return {
      id: msgId,
      userId: uid,
      role,
      content: cleanContent,
      topic: cleanTopic,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, msgPath);
  }
}

export async function deleteConversation(uid: string, conversationId: string): Promise<void> {
  const path = `users/${uid}/conversations/${conversationId}`;
  try {
    const msgSnap = await getDocs(
      query(
        collection(db, 'users', uid, 'conversations', conversationId, 'messages'),
        where('userId', '==', uid),
        limit(200),
      ),
    );
    const batch = writeBatch(db);
    for (const d of msgSnap.docs) {
      batch.delete(d.ref);
    }
    batch.delete(doc(db, 'users', uid, 'conversations', conversationId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Tarot Readings ---
export async function listTarotReadings(uid: string): Promise<TarotReadingRecord[]> {
  const path = `users/${uid}/tarotReadings`;
  try {
    const q = query(
      collection(db, 'users', uid, 'tarotReadings'),
      where('userId', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<TarotReadingRecord, 'id'>) }))
      .sort((a, b) => timestampToMillis(b.createdAt, b.id) - timestampToMillis(a.createdAt, a.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createTarotReading(
  uid: string,
  params: {
    spreadType: TarotSpreadType;
    spreadTitle: string;
    question: string;
    cardSummary: string[];
    interpretation: string;
  },
): Promise<TarotReadingRecord> {
  const id = makeDocId('tarot');
  const path = `users/${uid}/tarotReadings/${id}`;
  const cardSummary = cleanStringList(params.cardSummary, 10, 80);
  const spreadTitle = params.spreadTitle.trim().slice(0, 100);
  const question = params.question.trim().slice(0, FIELD_LIMITS.TAROT_QUESTION_MAX);
  const interpretation = params.interpretation.trim().slice(0, FIELD_LIMITS.MESSAGE_CONTENT_MAX);

  try {
    await setDoc(doc(db, 'users', uid, 'tarotReadings', id), {
      userId: uid,
      spreadType: params.spreadType,
      spreadTitle,
      question,
      cardSummary,
      interpretation,
      createdAt: serverTimestamp(),
    });
    return {
      id,
      userId: uid,
      spreadType: params.spreadType,
      spreadTitle,
      question,
      cardSummary,
      interpretation,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteTarotReading(uid: string, readingId: string): Promise<void> {
  const path = `users/${uid}/tarotReadings/${readingId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'tarotReadings', readingId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Dream Entries ---
export async function listDreamEntries(uid: string): Promise<DreamEntryRecord[]> {
  const path = `users/${uid}/dreamEntries`;
  try {
    const q = query(
      collection(db, 'users', uid, 'dreamEntries'),
      where('userId', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<DreamEntryRecord, 'id'>) }))
      .sort((a, b) => timestampToMillis(b.createdAt, b.id) - timestampToMillis(a.createdAt, a.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createDreamEntry(
  uid: string,
  params: {
    title: string;
    dreamText: string;
    mood: string;
    symbols: string[];
    interpretation: string;
  },
): Promise<DreamEntryRecord> {
  const id = makeDocId('dream');
  const path = `users/${uid}/dreamEntries/${id}`;
  const title = params.title.trim().slice(0, FIELD_LIMITS.DREAM_TITLE_MAX) || 'Traumeintrag';
  const dreamText = params.dreamText.trim().slice(0, FIELD_LIMITS.DREAM_TEXT_MAX);
  const mood = params.mood.trim().slice(0, 80);
  const symbols = cleanStringList(params.symbols, FIELD_LIMITS.LIST_MAX, 80);
  const interpretation = params.interpretation.trim().slice(0, FIELD_LIMITS.MESSAGE_CONTENT_MAX);

  try {
    await setDoc(doc(db, 'users', uid, 'dreamEntries', id), {
      userId: uid,
      title,
      dreamText,
      mood,
      symbols,
      interpretation,
      createdAt: serverTimestamp(),
    });
    return {
      id,
      userId: uid,
      title,
      dreamText,
      mood,
      symbols,
      interpretation,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteDreamEntry(uid: string, dreamId: string): Promise<void> {
  const path = `users/${uid}/dreamEntries/${dreamId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'dreamEntries', dreamId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Spiritual Journal ---
export async function listJournalEntries(uid: string): Promise<JournalEntryRecord[]> {
  const path = `users/${uid}/journalEntries`;
  try {
    const q = query(
      collection(db, 'users', uid, 'journalEntries'),
      where('userId', '==', uid),
      limit(80),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<JournalEntryRecord, 'id'>) }))
      .sort((a, b) => timestampToMillis(b.createdAt, b.id) - timestampToMillis(a.createdAt, a.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createJournalEntry(
  uid: string,
  params: {
    category: JournalCategory;
    title: string;
    content: string;
    mood: string;
    tags: string[];
  },
): Promise<JournalEntryRecord> {
  const id = makeDocId('journal');
  const path = `users/${uid}/journalEntries/${id}`;
  const title = params.title.trim().slice(0, FIELD_LIMITS.JOURNAL_TITLE_MAX) || 'Eintrag';
  const content = params.content.trim().slice(0, FIELD_LIMITS.JOURNAL_CONTENT_MAX);
  const mood = params.mood.trim().slice(0, 60);
  const tags = cleanStringList(params.tags, FIELD_LIMITS.TAGS_MAX, 50);

  try {
    await setDoc(doc(db, 'users', uid, 'journalEntries', id), {
      userId: uid,
      category: params.category,
      title,
      content,
      mood,
      tags,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id,
      userId: uid,
      category: params.category,
      title,
      content,
      mood,
      tags,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteJournalEntry(uid: string, entryId: string): Promise<void> {
  const path = `users/${uid}/journalEntries/${entryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'journalEntries', entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Ritual Logs ---
export async function listRitualLogs(uid: string): Promise<RitualLogRecord[]> {
  const path = `users/${uid}/ritualLogs`;
  try {
    const q = query(
      collection(db, 'users', uid, 'ritualLogs'),
      where('userId', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<RitualLogRecord, 'id'>) }))
      .sort((a, b) => timestampToMillis(b.createdAt, b.id) - timestampToMillis(a.createdAt, a.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createRitualLog(
  uid: string,
  params: {
    ritualId: string;
    ritualTitle: string;
    moonPhase: string;
    intention: string;
    notes: string;
  },
): Promise<RitualLogRecord> {
  const id = makeDocId('ritual');
  const path = `users/${uid}/ritualLogs/${id}`;
  const cleanRitualId = params.ritualId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80) || 'ritual';
  const ritualTitle = params.ritualTitle.trim().slice(0, 120);
  const moonPhase = params.moonPhase.trim().slice(0, 80);
  const intention = params.intention.trim().slice(0, FIELD_LIMITS.RITUAL_INTENTION_MAX);
  const notes = params.notes.trim().slice(0, FIELD_LIMITS.RITUAL_NOTES_MAX);

  try {
    await setDoc(doc(db, 'users', uid, 'ritualLogs', id), {
      userId: uid,
      ritualId: cleanRitualId,
      ritualTitle,
      moonPhase,
      intention,
      notes,
      createdAt: serverTimestamp(),
    });
    return {
      id,
      userId: uid,
      ritualId: cleanRitualId,
      ritualTitle,
      moonPhase,
      intention,
      notes,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteRitualLog(uid: string, logId: string): Promise<void> {
  const path = `users/${uid}/ritualLogs/${logId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'ritualLogs', logId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Full Account Data Deletion (GDPR / User Sovereignty) ---
export async function deleteAllUserData(uid: string): Promise<void> {
  const subcollections = ['memoryItems', 'tarotReadings', 'dreamEntries', 'journalEntries', 'ritualLogs'] as const;
  try {
    // Delete conversations + their messages
    const convs = await listConversations(uid);
    for (const c of convs) {
      await deleteConversation(uid, c.id);
    }

    for (const sub of subcollections) {
      const snap = await getDocs(
        query(collection(db, 'users', uid, sub), where('userId', '==', uid), limit(200)),
      );
      if (!snap.empty) {
        const batch = writeBatch(db);
        for (const d of snap.docs) {
          batch.delete(d.ref);
        }
        await batch.commit();
      }
    }

    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
}
