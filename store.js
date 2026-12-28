/**
 * Layer di persistenza per "CineMatch".
 * - Supporta sincronizzazione in tempo reale su Firebase Firestore (raccolta `items`)
 * - Fallback automatico e immediato su localStorage se Firebase non è configurato
 */
(function () {
  const ITEMS_KEY = 'biafilm_items_v1';
  const FB_CONFIG_KEY = 'biafilm_firebase_config';

  let itemsMap = new Map();
  let listeners = [];
  let statusListeners = [];
  let syncMode = 'local'; // 'local' | 'connecting' | 'firestore' | 'error'
  let syncMessage = 'Locale';
  let firestoreApi = null;
  let unsubscribeFirestore = null;

  function itemKey(mediaType, tmdbId) {
    return `${mediaType}_${Number(tmdbId)}`;
  }

  function emit() {
    const arr = getAll();
    listeners.forEach((cb) => cb(arr));
  }

  function setStatus(mode, label) {
    syncMode = mode;
    syncMessage = label;
    statusListeners.forEach((cb) => cb({ mode, label }));
  }

  function getFirebaseConfig() {
    const raw = localStorage.getItem(FB_CONFIG_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.projectId && parsed.apiKey) return parsed;
      } catch (_e) {
        return null;
      }
    }
    const cfg = window.BiaFilmConfig?.FIREBASE_CONFIG;
    if (cfg && cfg.projectId && cfg.apiKey) return cfg;
    return null;
  }

  function setFirebaseConfig(configObjOrString) {
    if (!configObjOrString || (typeof configObjOrString === 'string' && !configObjOrString.trim())) {
      localStorage.removeItem(FB_CONFIG_KEY);
      return;
    }
    const obj = typeof configObjOrString === 'string' ? JSON.parse(configObjOrString) : configObjOrString;
    if (!obj || !obj.projectId || !obj.apiKey) {
      throw new Error('Config Firebase non valida: servono almeno apiKey e projectId.');
    }
    localStorage.setItem(FB_CONFIG_KEY, JSON.stringify(obj));
  }

  function loadLocal() {
    const raw = localStorage.getItem(ITEMS_KEY);
    itemsMap = new Map();
    if (raw) {
      try {
        const list = JSON.parse(raw);
        if (Array.isArray(list)) {
          list.forEach((it) => {
            if (it && it.tmdb_id && it.media_type) {
              itemsMap.set(itemKey(it.media_type, it.tmdb_id), normalizeItem(it));
            }
          });
        }
        return;
      } catch (_e) {
        // continua con seed
      }
    }
    // Primo avvio: carica esempi iniziali
    (window.BiaFilmSeed?.initialItems || []).forEach((it) => {
      itemsMap.set(itemKey(it.media_type, it.tmdb_id), normalizeItem(it));
    });
    saveLocal();
  }

  function saveLocal() {
    localStorage.setItem(ITEMS_KEY, JSON.stringify(Array.from(itemsMap.values())));
  }

  function normalizeItem(raw) {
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

  async function initFirestore() {
    if (unsubscribeFirestore) {
      unsubscribeFirestore();
      unsubscribeFirestore = null;
    }

    const fbConfig = getFirebaseConfig();
    if (!fbConfig) {
      firestoreApi = null;
      setStatus('local', 'Locale');
      return;
    }

    setStatus('connecting', 'Connessione…');
    try {
      const [{ initializeApp, getApps }, fs] = await Promise.all([
        import('https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js'),
        import('https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js'),
      ]);

      const appName = 'biafilm-app';
      const existing = getApps().find((a) => a.name === appName);
      const app = existing || initializeApp(fbConfig, appName);
      const db = fs.getFirestore(app);
      const colRef = fs.collection(db, 'items');

      firestoreApi = { db, colRef, doc: fs.doc, setDoc: fs.setDoc, deleteDoc: fs.deleteDoc };

      unsubscribeFirestore = fs.onSnapshot(
        colRef,
        (snapshot) => {
          const next = new Map();
          snapshot.forEach((docSnap) => {
            const data = docSnap.data();
            if (data && data.tmdb_id && data.media_type) {
              next.set(itemKey(data.media_type, data.tmdb_id), normalizeItem(data));
            }
          });
          itemsMap = next;
          saveLocal();
          setStatus('firestore', 'Cloud live');
          emit();
        },
        (err) => {
          console.error('Firestore listener error:', err);
          setStatus('error', 'Errore sync');
        }
      );
    } catch (err) {
      console.error('Firebase init error:', err);
      firestoreApi = null;
      setStatus('error', 'Errore Firebase');
    }
  }

  function getAll() {
    return Array.from(itemsMap.values()).sort((a, b) => (b.updated_at || 0) - (a.updated_at || 0));
  }

  function get(mediaType, tmdbId) {
    return itemsMap.get(itemKey(mediaType, tmdbId)) || null;
  }

  async function upsert(mediaOrItem, patch = {}) {
    const key = itemKey(mediaOrItem.media_type, mediaOrItem.tmdb_id);
    const existing = itemsMap.get(key) || normalizeItem(mediaOrItem);
    const merged = normalizeItem({
      ...existing,
      title: mediaOrItem.title || existing.title,
      year: mediaOrItem.year || existing.year,
      poster_path: mediaOrItem.poster_path !== undefined ? mediaOrItem.poster_path : existing.poster_path,
      ...patch,
      updated_at: Date.now(),
    });

    itemsMap.set(key, merged);
    saveLocal();
    emit();

    if (firestoreApi) {
      try {
        const ref = firestoreApi.doc(firestoreApi.db, 'items', key);
        await firestoreApi.setDoc(ref, merged, { merge: true });
      } catch (err) {
        console.error('Firestore save error:', err);
        setStatus('error', 'Errore salvataggio');
      }
    }
    return merged;
  }

  async function remove(mediaType, tmdbId) {
    const key = itemKey(mediaType, tmdbId);
    itemsMap.delete(key);
    saveLocal();
    emit();

    if (firestoreApi) {
      try {
        const ref = firestoreApi.doc(firestoreApi.db, 'items', key);
        await firestoreApi.deleteDoc(ref);
      } catch (err) {
        console.error('Firestore delete error:', err);
      }
    }
  }

  function resetDemo() {
    itemsMap = new Map();
    (window.BiaFilmSeed?.initialItems || []).forEach((it) => {
      itemsMap.set(itemKey(it.media_type, it.tmdb_id), normalizeItem(it));
    });
    saveLocal();
    emit();
  }

  function exportJson() {
    return JSON.stringify(getAll(), null, 2);
  }

  function importJson(jsonString) {
    const list = JSON.parse(jsonString);
    if (!Array.isArray(list)) throw new Error('Il file JSON deve contenere una lista di titoli.');
    const next = new Map();
    list.forEach((it) => {
      if (it && it.tmdb_id && it.media_type) {
        next.set(itemKey(it.media_type, it.tmdb_id), normalizeItem(it));
      }
    });
    itemsMap = next;
    saveLocal();
    emit();
  }

  function subscribe(cb) {
    listeners.push(cb);
    return () => { listeners = listeners.filter((fn) => fn !== cb); };
  }

  function subscribeStatus(cb) {
    statusListeners.push(cb);
    cb({ mode: syncMode, label: syncMessage });
    return () => { statusListeners = statusListeners.filter((fn) => fn !== cb); };
  }

  loadLocal();

  window.BiaFilmStore = {
    getAll,
    get,
    upsert,
    remove,
    resetDemo,
    exportJson,
    importJson,
    subscribe,
    subscribeStatus,
    getFirebaseConfig,
    setFirebaseConfig,
    initFirestore,
    itemKey,
  };
})();
