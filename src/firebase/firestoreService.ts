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
} from 'firebase/firestore';
import type {
  CalendarEvent,
  TempUnit,
  TravelRecommendation,
  WindUnit,
} from '../data/weatherData';
import { db, handleFirestoreError, OperationType } from './client';

export interface UserPrefsRecord {
  cityId: string;
  tempUnit: TempUnit;
  windUnit: WindUnit;
}

export interface TravelNote {
  id: string;
  cityId: string;
  title: string;
  body: string;
  updatedLabel: string;
}

const VALID_WEEKDAYS = new Set(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
const VALID_CATEGORIES = new Set(['trail', 'activity', 'trip']);

function safeCityId(cityId: string): string {
  const cleaned = cityId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
  return cleaned || 'bhopal';
}

function safeDocId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  return cleaned || `item-${Date.now()}`;
}

export async function loadUserPrefs(uid: string): Promise<UserPrefsRecord | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      cityId: safeCityId(String(data.cityId ?? 'bhopal')),
      tempUnit: data.tempUnit === 'F' ? 'F' : 'C',
      windUnit: data.windUnit === 'mph' ? 'mph' : 'kmh',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserPrefs(uid: string, prefs: UserPrefsRecord): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const payload = {
    ownerId: uid,
    cityId: safeCityId(prefs.cityId),
    tempUnit: prefs.tempUnit === 'F' ? 'F' : 'C',
    windUnit: prefs.windUnit === 'mph' ? 'mph' : 'kmh',
    updatedAt: serverTimestamp(),
  };
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        cityId: payload.cityId,
        tempUnit: payload.tempUnit,
        windUnit: payload.windUnit,
        updatedAt: payload.updatedAt,
      });
    } else {
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadUserEvents(uid: string): Promise<CalendarEvent[]> {
  const path = `users/${uid}/events`;
  try {
    const q = query(collection(db, 'users', uid, 'events'), where('ownerId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        cityId: safeCityId(String(data.cityId ?? 'bhopal')),
        day: Math.min(31, Math.max(1, Math.round(Number(data.day ?? 19)))),
        weekday: VALID_WEEKDAYS.has(String(data.weekday)) ? String(data.weekday) : 'Mon',
        title: String(data.title ?? '').slice(0, 100),
        time: String(data.time ?? '7:00 AM').slice(0, 24),
        location: String(data.location ?? 'Bhopal').slice(0, 100),
        category: VALID_CATEGORIES.has(String(data.category))
          ? (data.category as 'trail' | 'activity' | 'trip')
          : 'trail',
        thumb: String(data.thumb ?? '').slice(0, 250),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createUserEvent(uid: string, event: CalendarEvent): Promise<CalendarEvent> {
  const eventId = safeDocId(event.id);
  const path = `users/${uid}/events/${eventId}`;
  const cleanEvent: CalendarEvent = {
    ...event,
    id: eventId,
    cityId: safeCityId(event.cityId),
    day: Math.min(31, Math.max(1, Math.round(event.day))),
    weekday: VALID_WEEKDAYS.has(event.weekday) ? event.weekday : 'Mon',
    title: event.title.trim().slice(0, 100),
    time: event.time.trim().slice(0, 24) || '7:00 AM',
    location: event.location.trim().slice(0, 100) || 'Bhopal',
    category: VALID_CATEGORIES.has(event.category) ? event.category : 'trail',
    thumb: event.thumb.slice(0, 250),
  };
  try {
    await setDoc(doc(db, 'users', uid, 'events', eventId), {
      ownerId: uid,
      cityId: cleanEvent.cityId,
      day: cleanEvent.day,
      weekday: cleanEvent.weekday,
      title: cleanEvent.title,
      time: cleanEvent.time,
      location: cleanEvent.location,
      category: cleanEvent.category,
      thumb: cleanEvent.thumb,
      createdAt: serverTimestamp(),
    });
    return cleanEvent;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteUserEvent(uid: string, eventId: string): Promise<void> {
  const cleanId = safeDocId(eventId);
  const path = `users/${uid}/events/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'events', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadSavedSpots(uid: string): Promise<string[]> {
  const path = `users/${uid}/savedSpots`;
  try {
    const q = query(
      collection(db, 'users', uid, 'savedSpots'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => String(d.data().spotId ?? d.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addSavedSpot(uid: string, item: TravelRecommendation): Promise<void> {
  const spotId = safeDocId(item.id).slice(0, 64);
  const path = `users/${uid}/savedSpots/${spotId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'savedSpots', spotId), {
      ownerId: uid,
      spotId,
      cityId: safeCityId(item.cityId),
      title: item.title.slice(0, 120),
      location: item.location.slice(0, 120),
      distance: item.distance.slice(0, 24),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeSavedSpot(uid: string, spotId: string): Promise<void> {
  const cleanId = safeDocId(spotId).slice(0, 64);
  const path = `users/${uid}/savedSpots/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'savedSpots', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadTravelNotes(uid: string): Promise<TravelNote[]> {
  const path = `users/${uid}/notes`;
  try {
    const q = query(collection(db, 'users', uid, 'notes'), where('ownerId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const updatedAt = data.updatedAt?.toDate ? data.updatedAt.toDate() : null;
      return {
        id: d.id,
        cityId: safeCityId(String(data.cityId ?? 'bhopal')),
        title: String(data.title ?? '').slice(0, 100),
        body: String(data.body ?? '').slice(0, 2000),
        updatedLabel: updatedAt
          ? updatedAt.toLocaleDateString([], { month: 'short', day: 'numeric' })
          : 'Saved',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createTravelNote(
  uid: string,
  note: { id: string; cityId: string; title: string; body: string }
): Promise<TravelNote> {
  const noteId = safeDocId(note.id);
  const path = `users/${uid}/notes/${noteId}`;
  const cleanTitle = note.title.trim().slice(0, 100);
  const cleanBody = note.body.trim().slice(0, 2000);
  const cleanCity = safeCityId(note.cityId);
  try {
    await setDoc(doc(db, 'users', uid, 'notes', noteId), {
      ownerId: uid,
      cityId: cleanCity,
      title: cleanTitle,
      body: cleanBody,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: noteId,
      cityId: cleanCity,
      title: cleanTitle,
      body: cleanBody,
      updatedLabel: 'Just now',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTravelNote(
  uid: string,
  noteId: string,
  patch: { cityId: string; title: string; body: string }
): Promise<void> {
  const cleanId = safeDocId(noteId);
  const path = `users/${uid}/notes/${cleanId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'notes', cleanId), {
      cityId: safeCityId(patch.cityId),
      title: patch.title.trim().slice(0, 100),
      body: patch.body.trim().slice(0, 2000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTravelNote(uid: string, noteId: string): Promise<void> {
  const cleanId = safeDocId(noteId);
  const path = `users/${uid}/notes/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'notes', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
