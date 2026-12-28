import { SEED_CATALOG } from '../data/seed.js';

const IMG_BASE = 'https://image.tmdb.org/t/p/w500';
const KEY_STORAGE = 'cinematch_tmdb_key';

let proxyAvailable = null; // null = non ancora testato

export function getApiKey() {
  const stored = (localStorage.getItem(KEY_STORAGE) || '').trim();
  if (stored) return stored;
  return (import.meta.env.VITE_TMDB_API_KEY || '').trim();
}

export function setApiKey(key) {
  const clean = (key || '').trim();
  if (clean) localStorage.setItem(KEY_STORAGE, clean);
  else localStorage.removeItem(KEY_STORAGE);
  proxyAvailable = null;
}

export function getPosterUrl(path) {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return IMG_BASE + path;
}

export function findLocalById(mediaType, tmdbId) {
  return SEED_CATALOG.find(
    (i) => i.media_type === mediaType && Number(i.tmdb_id) === Number(tmdbId)
  ) || null;
}

function normalize(raw, forcedType) {
  const mediaType = forcedType || raw.media_type || (raw.first_air_date ? 'tv' : 'movie');
  const title = mediaType === 'tv' ? raw.name || raw.original_name : raw.title || raw.original_title;
  const dateStr = mediaType === 'tv' ? raw.first_air_date : raw.release_date;
  return {
    tmdb_id: Number(raw.id),
    media_type: mediaType,
    title: title || 'Senza titolo',
    year: dateStr ? String(dateStr).slice(0, 4) : '',
    poster_path: raw.poster_path || null,
    vote_average: raw.vote_average ? Number(raw.vote_average.toFixed(1)) : 0,
    runtime: raw.runtime || (Array.isArray(raw.episode_run_time) ? raw.episode_run_time[0] : null) || null,
    genres: Array.isArray(raw.genres) ? raw.genres.map((g) => g.name) : [],
    overview: raw.overview || 'Nessuna trama disponibile in italiano.',
  };
}

/**
 * Ordine di priorità:
 * 1) Proxy serverless Vercel `/api/tmdb` (usa `TMDB_API_KEY` lato server, zero esposizione!)
 * 2) Chiave locale / `VITE_TMDB_API_KEY` chiamando direttamente `api.themoviedb.org`
 * 3) Fallback al catalogo locale di esempio (`SEED_CATALOG`)
 */
async function tmdbFetch(path, params = {}) {
  const localKey = getApiKey();

  // 1) Se non abbiamo una chiave locale esplicita (o in produzione Vercel), prova il proxy
  if (proxyAvailable !== false && !localKey) {
    try {
      const proxyUrl = new URL('/api/tmdb', window.location.origin);
      proxyUrl.searchParams.set('path', path);
      proxyUrl.searchParams.set('language', 'it-IT');
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') proxyUrl.searchParams.set(k, String(v));
      });
      const res = await fetch(proxyUrl.toString());
      if (res.ok) {
        proxyAvailable = true;
        return { data: await res.json(), mode: 'proxy' };
      }
      if (res.status === 404 || res.status === 503) {
        proxyAvailable = false;
      }
    } catch {
      proxyAvailable = false;
    }
  }

  // 2) Chiave client (localStorage o VITE_TMDB_API_KEY)
  if (localKey) {
    const url = new URL(`https://api.themoviedb.org/3${path}`);
    url.searchParams.set('api_key', localKey);
    url.searchParams.set('language', 'it-IT');
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
    });
    const res = await fetch(url.toString());
    if (!res.ok) throw new Error(`TMDB_HTTP_${res.status}`);
    return { data: await res.json(), mode: 'direct' };
  }

  return null; // segnala uso catalogo locale
}

export async function getTrending() {
  const res = await tmdbFetch('/trending/all/week');
  if (!res) {
    return {
      items: [...SEED_CATALOG].sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0)),
      source: 'local',
    };
  }
  return {
    items: (res.data.results || [])
      .filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
      .map((r) => normalize(r)),
    source: res.mode,
  };
}

export async function searchMulti(query) {
  const q = (query || '').trim();
  if (!q) return getTrending();

  const res = await tmdbFetch('/search/multi', { query: q, include_adult: 'false', page: 1 });
  if (!res) {
    const lower = q.toLowerCase();
    return {
      items: SEED_CATALOG.filter(
        (item) =>
          item.title.toLowerCase().includes(lower) ||
          (item.overview || '').toLowerCase().includes(lower) ||
          (item.genres || []).some((g) => g.toLowerCase().includes(lower)) ||
          (item.year || '').includes(lower)
      ),
      source: 'local',
      matchedPerson: null,
    };
  }

  const rawResults = res.data.results || [];
  const itemsMap = new Map();

  // 1) Titoli diretti (film e serie TV)
  rawResults
    .filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
    .forEach((r) => {
      const item = normalize(r);
      itemsMap.set(`${item.media_type}_${item.tmdb_id}`, item);
    });

  // 2) Se la ricerca combacia con un regista/attore, usa known_for_department per la filmografia più pertinente
  let matchedPerson = null;
  const topPerson = rawResults.find((r) => r.media_type === 'person' && r.id);
  if (topPerson) {
    try {
      const creditsRes = await tmdbFetch(`/person/${topPerson.id}/combined_credits`);
      const prefersDirecting = topPerson.known_for_department === 'Directing';
      const crewDirected = (creditsRes?.data?.crew || []).filter(
        (c) => c.job === 'Director' || c.job === 'Creator'
      );
      const castList = creditsRes?.data?.cast || [];
      const isDirector = prefersDirecting ? crewDirected.length > 0 : castList.length === 0 && crewDirected.length > 0;
      const sourceList = isDirector ? crewDirected : castList;

      if (sourceList.length > 0) {
        matchedPerson = {
          name: topPerson.name,
          role: isDirector ? 'Regia di' : 'Con',
        };
      }

      sourceList
        .filter((c) => (c.media_type === 'movie' || c.media_type === 'tv') && (c.vote_count || 0) >= 20)
        .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
        .slice(0, 18)
        .forEach((c) => {
          const item = normalize(c, c.media_type);
          const key = `${item.media_type}_${item.tmdb_id}`;
          if (!itemsMap.has(key)) itemsMap.set(key, item);
        });
    } catch {
      // ignora se credits non disponibile
    }
  }

  return {
    items: Array.from(itemsMap.values()),
    source: res.mode,
    matchedPerson,
  };
}

export async function discoverByMood(mood) {
  if (mood === 'trending') return getTrending();

  const configs = {
    leggero: { path: '/discover/movie', params: { with_genres: '35', sort_by: 'popularity.desc', 'vote_count.gte': 150 } },
    thriller: { path: '/discover/movie', params: { with_genres: '53', sort_by: 'popularity.desc', 'vote_count.gte': 200 } },
    francese: { path: '/discover/movie', params: { with_original_language: 'fr', sort_by: 'vote_average.desc', 'vote_count.gte': 150 } },
    drammatico: { path: '/discover/movie', params: { with_genres: '18', sort_by: 'vote_average.desc', 'vote_count.gte': 400 } },
    corto: { path: '/discover/movie', params: { 'with_runtime.lte': 100, 'with_runtime.gte': 70, sort_by: 'vote_average.desc', 'vote_count.gte': 250 } },
    scifi: { path: '/discover/movie', params: { with_genres: '878', sort_by: 'popularity.desc', 'vote_count.gte': 200 } },
    serie: { path: '/discover/tv', params: { sort_by: 'popularity.desc', 'vote_count.gte': 120 } },
  };
  const cfg = configs[mood] || configs.leggero;
  const res = await tmdbFetch(cfg.path, cfg.params);

  if (!res) {
    return {
      items: SEED_CATALOG.filter((item) => {
        if (mood === 'corto') return item.media_type === 'movie' && item.runtime && item.runtime <= 100;
        if (mood === 'serie') return item.media_type === 'tv';
        return (item.moods || []).includes(mood);
      }),
      source: 'local',
    };
  }
  const type = cfg.path.endsWith('/tv') ? 'tv' : 'movie';
  return {
    items: (res.data.results || []).map((r) => normalize(r, type)),
    source: res.mode,
  };
}

export async function getDetails(mediaType, tmdbId) {
  const res = await tmdbFetch(`/${mediaType}/${tmdbId}`);
  if (!res) return findLocalById(mediaType, tmdbId);
  return normalize(res.data, mediaType);
}

/**
 * Restituisce le piattaforme streaming in Italia (flatrate/rent) e il trailer YouTube (IT → EN).
 */
export async function getExtras(mediaType, tmdbId) {
  const [provRes, vidRes] = await Promise.all([
    tmdbFetch(`/${mediaType}/${tmdbId}/watch/providers`).catch(() => null),
    tmdbFetch(`/${mediaType}/${tmdbId}/videos`).catch(() => null),
  ]);

  const it = provRes?.data?.results?.IT || null;
  const flatrate = (it?.flatrate || []).slice(0, 5).map((p) => ({
    id: p.provider_id,
    name: p.provider_name,
    logo: p.logo_path ? `https://image.tmdb.org/t/p/w92${p.logo_path}` : null,
  }));
  const rent = flatrate.length === 0
    ? (it?.rent || []).slice(0, 4).map((p) => ({
        id: p.provider_id,
        name: p.provider_name,
        logo: p.logo_path ? `https://image.tmdb.org/t/p/w92${p.logo_path}` : null,
      }))
    : [];

  let trailerKey = null;
  const pickTrailer = (list) =>
    (list || []).find((v) => v.site === 'YouTube' && v.type === 'Trailer') ||
    (list || []).find((v) => v.site === 'YouTube' && v.type === 'Teaser') ||
    null;

  let chosen = pickTrailer(vidRes?.data?.results);
  if (!chosen && vidRes) {
    const enRes = await tmdbFetch(`/${mediaType}/${tmdbId}/videos`, { language: 'en-US' }).catch(() => null);
    chosen = pickTrailer(enRes?.data?.results);
  }
  if (chosen?.key) trailerKey = chosen.key;

  return {
    providers: flatrate,
    rentProviders: rent,
    providersLink: it?.link || null,
    trailerKey,
  };
}

export async function getRecommendations(savedItems) {
  const existingKeys = new Set(savedItems.map((i) => `${i.media_type}_${i.tmdb_id}`));
  const seeds = [...savedItems].sort((a, b) => (b.updated_at || 0) - (a.updated_at || 0)).slice(0, 3);

  // Se il database è ancora vuoto, mostra le tendenze TMDB live (non il fallback locale!)
  if (seeds.length === 0) {
    const tr = await getTrending();
    return {
      items: tr.items.slice(0, 12),
      seedTitles: [],
      source: tr.source,
    };
  }

  const probe = await tmdbFetch(`/${seeds[0].media_type}/${seeds[0].tmdb_id}/recommendations`, { page: 1 }).catch(() => null);

  if (!probe) {
    // Fallback locale basato sui mood dei titoli salvati
    const likedMoods = new Map();
    savedItems.forEach((s) => {
      const ref = findLocalById(s.media_type, s.tmdb_id);
      if (!ref) return;
      const weight = s.watched_claudio && s.watched_eusebia ? 2 : 1;
      (ref.moods || []).forEach((m) => likedMoods.set(m, (likedMoods.get(m) || 0) + weight));
    });
    const candidates = SEED_CATALOG.filter((c) => !existingKeys.has(`${c.media_type}_${c.tmdb_id}`));
    candidates.sort((a, b) => {
      const scoreA = (a.moods || []).reduce((acc, m) => acc + (likedMoods.get(m) || 0), 0) + (a.vote_average || 0) * 0.2;
      const scoreB = (b.moods || []).reduce((acc, m) => acc + (likedMoods.get(m) || 0), 0) + (b.vote_average || 0) * 0.2;
      return scoreB - scoreA;
    });
    return {
      items: candidates.slice(0, 12),
      seedTitles: seeds.map((s) => s.title),
      source: 'local',
    };
  }

  const resultsMap = new Map();
  for (const seed of seeds) {
    try {
      const [recRes, simRes] = await Promise.all([
        tmdbFetch(`/${seed.media_type}/${seed.tmdb_id}/recommendations`, { page: 1 }),
        tmdbFetch(`/${seed.media_type}/${seed.tmdb_id}/similar`, { page: 1 }),
      ]);
      const combined = [...(recRes?.data?.results || []).slice(0, 6), ...(simRes?.data?.results || []).slice(0, 4)];
      combined.forEach((raw) => {
        const item = normalize(raw, seed.media_type);
        const key = `${item.media_type}_${item.tmdb_id}`;
        if (!existingKeys.has(key) && !resultsMap.has(key)) {
          resultsMap.set(key, item);
        }
      });
    } catch {
      // salta il seed
    }
  }

  const items = Array.from(resultsMap.values()).slice(0, 14);
  if (items.length === 0) {
    const tr = await getTrending();
    return {
      items: tr.items.filter((t) => !existingKeys.has(`${t.media_type}_${t.tmdb_id}`)).slice(0, 12),
      seedTitles: seeds.map((s) => s.title),
      source: tr.source,
    };
  }
  return { items, seedTitles: seeds.map((s) => s.title), source: probe.mode };
}
