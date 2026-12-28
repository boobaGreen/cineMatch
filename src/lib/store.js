import { createClient } from '@supabase/supabase-js';

const ITEMS_KEY = 'cinematch_items_v3';
const SWIPES_KEY = 'cinematch_swipes_v1';

export function swipeKey(userId, mode, mediaType, tmdbId) {
  return `${userId}_${mode}_${mediaType}_${Number(tmdbId)}`;
}

export function normalizeSwipe(raw) {
  return {
    id: swipeKey(raw.user_id, raw.mode, raw.media_type, raw.tmdb_id),
    user_id: raw.user_id === 'eusebia' ? 'eusebia' : 'claudio',
    mode: raw.mode === 'discover' ? 'discover' : 'tonight',
    tmdb_id: Number(raw.tmdb_id),
    media_type: raw.media_type === 'tv' ? 'tv' : 'movie',
    vote: raw.vote === 'no' ? 'no' : 'yes',
    title: raw.title || 'Senza titolo',
    year: raw.year ? String(raw.year) : '',
    poster_path: raw.poster_path || null,
    updated_at: Number(raw.updated_at) || Date.now(),
  };
}

export function loadLocalSwipes() {
  try {
    const raw = localStorage.getItem(SWIPES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map(normalizeSwipe);
    }
  } catch {
    // continua vuoto
  }
  return [];
}

export function saveLocalSwipes(swipes) {
  localStorage.setItem(SWIPES_KEY, JSON.stringify(swipes));
}

export function itemKey(mediaType, tmdbId) {
  return `${mediaType}_${Number(tmdbId)}`;
}

export function normalizeItem(raw) {
  return {
    id: itemKey(raw.media_type, raw.tmdb_id),
    tmdb_id: Number(raw.tmdb_id),
    media_type: raw.media_type === 'tv' ? 'tv' : 'movie',
    title: raw.title || 'Senza titolo',
    year: raw.year ? String(raw.year) : '',
    poster_path: raw.poster_path || null,
    watched_claudio: Boolean(raw.watched_claudio),
    watched_eusebia: Boolean(raw.watched_eusebia),
    watchlist: Boolean(raw.watchlist),
    note: typeof raw.note === 'string' ? raw.note : '',
    note_eusebia: typeof raw.note_eusebia === 'string' ? raw.note_eusebia : '',
    rating_claudio: Number(raw.rating_claudio) || 0,
    rating_eusebia: Number(raw.rating_eusebia) || 0,
    diary_comment: typeof raw.diary_comment === 'string' ? raw.diary_comment : '',
    diary_comment_eusebia: typeof raw.diary_comment_eusebia === 'string' ? raw.diary_comment_eusebia : '',
    updated_at: Number(raw.updated_at) || Date.now(),
  };
}

export function loadLocalItems() {
  try {
    const raw = localStorage.getItem(ITEMS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map(normalizeItem);
    }
  } catch {
    // continua con lista vuota
  }
  return [];
}

export function saveLocalItems(items) {
  localStorage.setItem(ITEMS_KEY, JSON.stringify(items));
}

function getSupabaseCredentials() {
  const url = (import.meta.env.VITE_SUPABASE_URL || '').trim();
  const key = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
  if (!url || !key) return null;
  return { url, key };
}

let supabase = null;

export function connectCloud(onItems, onStatus) {
  const creds = getSupabaseCredentials();
  if (!creds) {
    supabase = null;
    onStatus({ mode: 'local', label: 'Locale' });
    return () => {};
  }

  onStatus({ mode: 'connecting', label: 'Connessione…' });
  try {
    supabase = createClient(creds.url, creds.key);
  } catch (err) {
    console.error('Supabase init error:', err);
    supabase = null;
    onStatus({ mode: 'error', label: 'Errore Supabase' });
    return () => {};
  }

  let cancelled = false;

  async function fetchAll() {
    const { data, error } = await supabase
      .from('items')
      .select('*')
      .order('updated_at', { ascending: false });

    if (cancelled) return;
    if (error) {
      console.error('Supabase fetch error:', error);
      onStatus({ mode: 'error', label: 'Errore sync' });
      return;
    }

    const list = (data || []).map(normalizeItem);
    saveLocalItems(list);
    onItems(list);
    onStatus({ mode: 'cloud', label: 'Cloud live' });
  }

  fetchAll();

  const channel = supabase
    .channel('cinematch-items-realtime')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'items' },
      () => {
        fetchAll();
      }
    )
    .subscribe((status) => {
      if (cancelled) return;
      if (status === 'SUBSCRIBED') {
        onStatus({ mode: 'cloud', label: 'Cloud live' });
      }
    });

  return () => {
    cancelled = true;
    supabase?.removeChannel(channel);
  };
}

export async function persistItemCloud(item) {
  if (!supabase) return;
  let row = normalizeItem(item);
  const { error } = await supabase
    .from('items')
    .upsert(row, { onConflict: 'id' });
  if (error) {
    const msg = String(error.message || '');
    // Fallback silenzioso se le colonne note separate non sono ancora state aggiunte su Supabase
    if (msg.includes('note_eusebia') || msg.includes('diary_comment_eusebia')) {
      const legacyRow = { ...row };
      delete legacyRow.note_eusebia;
      delete legacyRow.diary_comment_eusebia;
      const retry = await supabase.from('items').upsert(legacyRow, { onConflict: 'id' });
      if (retry.error) throw retry.error;
      return;
    }
    throw error;
  }
}

export async function clearAllCloud() {
  if (!supabase) return;
  const { error } = await supabase.from('items').delete().neq('id', '');
  if (error) throw error;
}

export async function deleteItemsCloud(ids) {
  if (!supabase || !Array.isArray(ids) || ids.length === 0) return;
  const { error } = await supabase.from('items').delete().in('id', ids);
  if (error) throw error;
}

export function connectSwipes(onSwipes) {
  const creds = getSupabaseCredentials();
  if (!creds || !supabase) return () => {};

  let cancelled = false;

  async function fetchAll() {
    const { data, error } = await supabase
      .from('swipes')
      .select('*')
      .order('updated_at', { ascending: false });

    if (cancelled || error) return;
    const list = (data || []).map(normalizeSwipe);
    saveLocalSwipes(list);
    onSwipes(list);
  }

  fetchAll();

  const channel = supabase
    .channel('cinematch-swipes-realtime')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'swipes' },
      () => {
        fetchAll();
      }
    )
    .subscribe();

  return () => {
    cancelled = true;
    supabase?.removeChannel(channel);
  };
}

export async function upsertSwipeCloud(swipe) {
  if (!supabase) return;
  const { error } = await supabase.from('swipes').upsert(normalizeSwipe(swipe), { onConflict: 'id' });
  if (error) {
    // Fallback silenzioso se la tabella `swipes` non è ancora stata creata su Supabase
    console.warn('Swipes cloud sync skipped:', error.message);
  }
}

export async function deleteSwipeCloud(id) {
  if (!supabase || !id) return;
  const { error } = await supabase.from('swipes').delete().eq('id', id);
  if (error) console.warn('Swipes cloud delete skipped:', error.message);
}

export async function clearSwipesByModeCloud(mode) {
  if (!supabase) return;
  const { error } = await supabase.from('swipes').delete().eq('mode', mode);
  if (error) console.warn('Swipes cloud clear skipped:', error.message);
}

/**
 * Presence in tempo reale per mostrare il pallino verde quando l'altro ha l'app aperta.
 * Zero modifiche al database.
 */
export function connectPresence(userId, onOnlineUsers) {
  const creds = getSupabaseCredentials();
  if (!creds || !supabase || !userId) {
    onOnlineUsers?.([]);
    return () => {};
  }

  let cancelled = false;
  const channel = supabase
    .channel('cinematch-presence', {
      config: { presence: { key: userId } },
    })
    .on('presence', { event: 'sync' }, () => {
      if (cancelled) return;
      const state = channel.presenceState();
      onOnlineUsers?.(Object.keys(state || {}));
    })
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        try {
          await channel.track({ user_id: userId, online_at: new Date().toISOString() });
        } catch {
          // Presence opzionale
        }
      }
    });

  return () => {
    cancelled = true;
    supabase?.removeChannel(channel);
  };
}
