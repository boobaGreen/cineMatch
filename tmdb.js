/**
 * Client TMDB API (v3) in italiano con fallback automatico al catalogo locale
 * quando non è ancora stata configurata una chiave API.
 */
(function () {
  const BASE_URL = 'https://api.themoviedb.org/3';
  const IMG_BASE = 'https://image.tmdb.org/t/p/w500';
  const KEY_STORAGE = 'biafilm_tmdb_key';

  function getApiKey() {
    const stored = (localStorage.getItem(KEY_STORAGE) || '').trim();
    if (stored) return stored;
    return (window.BiaFilmConfig?.TMDB_API_KEY || '').trim();
  }

  function hasApiKey() {
    return Boolean(getApiKey());
  }

  function setApiKey(key) {
    const clean = (key || '').trim();
    if (clean) {
      localStorage.setItem(KEY_STORAGE, clean);
    } else {
      localStorage.removeItem(KEY_STORAGE);
    }
  }

  function getPosterUrl(path) {
    if (!path) return null;
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    return IMG_BASE + path;
  }

  async function request(endpoint, params = {}) {
    const key = getApiKey();
    if (!key) throw new Error('NO_TMDB_KEY');

    const url = new URL(BASE_URL + endpoint);
    url.searchParams.set('api_key', key);
    url.searchParams.set('language', window.BiaFilmConfig?.LANGUAGE || 'it-IT');
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        url.searchParams.set(k, String(v));
      }
    });

    const res = await fetch(url.toString());
    if (!res.ok) {
      throw new Error(`TMDB_HTTP_${res.status}`);
    }
    return res.json();
  }

  function normalizeTmdbItem(raw, forcedType) {
    const mediaType = forcedType || raw.media_type || (raw.first_air_date ? 'tv' : 'movie');
    const title = mediaType === 'tv' ? (raw.name || raw.original_name) : (raw.title || raw.original_title);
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

  function getLocalCatalog() {
    return (window.BiaFilmSeed?.catalog || []).map((item) => ({ ...item }));
  }

  function findLocalById(mediaType, tmdbId) {
    return getLocalCatalog().find(
      (i) => i.media_type === mediaType && Number(i.tmdb_id) === Number(tmdbId)
    ) || null;
  }

  async function searchMulti(query) {
    const q = (query || '').trim();
    if (!q) return getTrending();

    if (!hasApiKey()) {
      const lower = q.toLowerCase();
      return getLocalCatalog().filter(
        (item) =>
          item.title.toLowerCase().includes(lower) ||
          (item.overview || '').toLowerCase().includes(lower) ||
          (item.genres || []).some((g) => g.toLowerCase().includes(lower)) ||
          (item.year || '').includes(lower)
      );
    }

    const data = await request('/search/multi', { query: q, include_adult: 'false', page: 1 });
    return (data.results || [])
      .filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
      .map((r) => normalizeTmdbItem(r));
  }

  async function getTrending() {
    if (!hasApiKey()) {
      return getLocalCatalog().sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
    }
    const data = await request('/trending/all/week');
    return (data.results || [])
      .filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
      .map((r) => normalizeTmdbItem(r));
  }

  async function discoverByMood(mood) {
    if (mood === 'trending') return getTrending();

    if (!hasApiKey()) {
      return getLocalCatalog().filter((item) => {
        if (mood === 'corto') return item.media_type === 'movie' && item.runtime && item.runtime <= 100;
        if (mood === 'serie') return item.media_type === 'tv';
        return (item.moods || []).includes(mood);
      });
    }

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
    const type = cfg.path.endsWith('/tv') ? 'tv' : 'movie';
    const data = await request(cfg.path, cfg.params);
    return (data.results || []).map((r) => normalizeTmdbItem(r, type));
  }

  async function getDetails(mediaType, tmdbId) {
    if (!hasApiKey()) {
      return findLocalById(mediaType, tmdbId);
    }
    const raw = await request(`/${mediaType}/${tmdbId}`);
    return normalizeTmdbItem(raw, mediaType);
  }

  /**
   * Genera consigli a partire dai titoli salvati (visti o in programma)
   * interrogando /recommendations e /similar su TMDB.
   */
  async function getRecommendationsForSeeds(savedItems) {
    const existingKeys = new Set(savedItems.map((i) => `${i.media_type}_${i.tmdb_id}`));

    if (!hasApiKey()) {
      // Fallback locale intelligente basato sui generi/mood dei titoli salvati
      const catalog = getLocalCatalog();
      const likedMoods = new Map();
      savedItems.forEach((s) => {
        const ref = findLocalById(s.media_type, s.tmdb_id);
        if (!ref) return;
        const weight = s.watched_claudio && s.watched_eusebia ? 2 : 1;
        (ref.moods || []).forEach((m) => likedMoods.set(m, (likedMoods.get(m) || 0) + weight));
      });

      const candidates = catalog.filter((c) => !existingKeys.has(`${c.media_type}_${c.tmdb_id}`));
      candidates.sort((a, b) => {
        const scoreA = (a.moods || []).reduce((acc, m) => acc + (likedMoods.get(m) || 0), 0) + (a.vote_average || 0) * 0.2;
        const scoreB = (b.moods || []).reduce((acc, m) => acc + (likedMoods.get(m) || 0), 0) + (b.vote_average || 0) * 0.2;
        return scoreB - scoreA;
      });
      return {
        items: candidates.slice(0, 12),
        seedTitles: savedItems.slice(0, 3).map((s) => s.title),
      };
    }

    const sortedSeeds = [...savedItems]
      .sort((a, b) => (b.updated_at || 0) - (a.updated_at || 0))
      .slice(0, 3);

    if (sortedSeeds.length === 0) {
      const trending = await getTrending();
      return { items: trending.slice(0, 12), seedTitles: [] };
    }

    const resultsMap = new Map();
    for (const seed of sortedSeeds) {
      const pathBase = `/${seed.media_type}/${seed.tmdb_id}`;
      try {
        const [recRes, simRes] = await Promise.all([
          request(`${pathBase}/recommendations`, { page: 1 }),
          request(`${pathBase}/similar`, { page: 1 }),
        ]);
        const combined = [...(recRes.results || []).slice(0, 6), ...(simRes.results || []).slice(0, 4)];
        combined.forEach((raw) => {
          const item = normalizeTmdbItem(raw, seed.media_type);
          const key = `${item.media_type}_${item.tmdb_id}`;
          if (!existingKeys.has(key) && !resultsMap.has(key)) {
            resultsMap.set(key, item);
          }
        });
      } catch (_err) {
        // Salta il singolo seed se non restituisce risultati
      }
    }

    const items = Array.from(resultsMap.values()).slice(0, 14);
    if (items.length === 0) {
      const trending = await getTrending();
      return {
        items: trending.filter((t) => !existingKeys.has(`${t.media_type}_${t.tmdb_id}`)).slice(0, 12),
        seedTitles: sortedSeeds.map((s) => s.title),
      };
    }
    return { items, seedTitles: sortedSeeds.map((s) => s.title) };
  }

  window.BiaFilmTMDB = {
    getApiKey,
    hasApiKey,
    setApiKey,
    getPosterUrl,
    searchMulti,
    getTrending,
    discoverByMood,
    getDetails,
    getRecommendationsForSeeds,
    findLocalById,
    getLocalCatalog,
  };
})();
