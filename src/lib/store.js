import { initializeApp, getApps } from 'firebase/app';
import { getFirestore, collection, doc, setDoc, onSnapshot } from 'firebase/firestore';
import { INITIAL_ITEMS } from '../data/seed.js';

const ITEMS_KEY = 'cinematch_items_v2';
const FB_KEY = 'cinematch_firebase_config';

export function itemKey(mediaType, tmdbId) {
  return `${mediaType}_${Number(tmdbId)}`;
}

export function normalizeItem(raw) {
  return {
    tmdb_id: Number(raw.tmdb_id),
    media_type: raw.media_type === 'tv' ? 'tv' : 'movie',
    title: raw.title || 'Senza titolo',
    year: raw.year ? String(raw.year) : '',
    poster_path: raw.poster_path || null,
    watched_claudio: Boolean(raw.watched_claudio),
    watched_eusebia: Boolean(raw.watched_eusebia),
    watchlist: Boolean(raw.watchlist),
    note: typeof raw.note === 'string' ? raw.note : '',
    rating_claudio: Number(raw.rating_claudio) || 0,
    rating_eusebia: Number(raw.rating_eusebia) || 0,
    diary_comment: typeof raw.diary_comment === 'string' ? raw.diary_comment : '',
    updated_at: Number(raw.updated_at) || Date.now(),
  };
}

export function getFirebaseConfig() {
  const stored = localStorage.getItem(FB_KEY);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (parsed?.projectId && parsed?.apiKey) return parsed;
    } catch {
      return null;
    }
  }
  const envRaw = (import.meta.env.VITE_FIREBASE_CONFIG || '').trim();
  if (envRaw) {
    try {
      const parsed = JSON.parse(envRaw);
      if (parsed?.projectId && parsed?.apiKey) return parsed;
    } catch {
      return null;
    }
  }
  return null;
}

export function setFirebaseConfig(raw) {
  if (!raw || (typeof raw === 'string' && !raw.trim())) {
    localStorage.removeItem(FB_KEY);
    return;
  }
  const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
  if (!obj?.projectId || !obj?.apiKey) {
    throw new Error('Config Firebase non valida: servono almeno apiKey e projectId.');
  }
  localStorage.setItem(FB_KEY, JSON.stringify(obj));
}

export function loadLocalItems() {
  try {
    const raw = localStorage.getItem(ITEMS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map(normalizeItem);
    }
  } catch {
    // usa seed
  }
  const seeded = INITIAL_ITEMS.map(normalizeItem);
  saveLocalItems(seeded);
  return seeded;
}

export function saveLocalItems(items) {
  localStorage.setItem(ITEMS_KEY, JSON.stringify(items));
}

let dbInstance = null;

export function connectFirestore(onItems, onStatus) {
  const cfg = getFirebaseConfig();
  if (!cfg) {
    dbInstance = null;
    onStatus({ mode: 'local', label: 'Locale' });
    return () => {};
  }

  onStatus({ mode: 'connecting', label: 'Connessione…' });
  try {
    const appName = 'cinematch-app';
    const existing = getApps().find((a) => a.name === appName);
    const app = existing || initializeApp(cfg, appName);
    dbInstance = getFirestore(app);
    const colRef = collection(dbInstance, 'items');

    return onSnapshot(
      colRef,
      (snap) => {
        const list = [];
        snap.forEach((d) => {
          const data = d.data();
          if (data?.tmdb_id && data?.media_type) list.push(normalizeItem(data));
        });
        list.sort((a, b) => (b.updated_at || 0) - (a.updated_at || 0));
        saveLocalItems(list);
        onItems(list);
        onStatus({ mode: 'cloud', label: 'Cloud live' });
      },
      (err) => {
        console.error('Firestore error:', err);
        onStatus({ mode: 'error', label: 'Errore sync' });
      }
    );
  } catch (err) {
    console.error('Firebase init error:', err);
    dbInstance = null;
    onStatus({ mode: 'error', label: 'Errore Firebase' });
    return () => {};
  }
}

export async function persistItemCloud(item) {
  if (!dbInstance) return;
  const key = itemKey(item.media_type, item.tmdb_id);
  await setDoc(doc(dbInstance, 'items', key), item, { merge: true });
}
