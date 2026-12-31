import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Film,
  Sparkles,
  Search,
  Bookmark,
  BookOpen,
  Settings,
} from 'lucide-react';
import { USER_A, USER_B } from './data/seed.js';
import {
  clearAllCloud,
  clearSwipesByModeCloud,
  connectCloud,
  connectPresence,
  connectSwipes,
  deleteItemsCloud,
  deleteSwipeCloud,
  itemKey,
  loadLocalItems,
  loadLocalSwipes,
  normalizeItem,
  normalizeSwipe,
  persistItemCloud,
  saveLocalItems,
  saveLocalSwipes,
  swipeKey,
  upsertSwipeCloud,
} from './lib/store.js';
import {
  discoverByMood,
  getDetails,
  getRecommendations,
  searchMulti,
} from './lib/tmdb.js';
import DetailModal from './components/DetailModal.jsx';
import PickerModal from './components/PickerModal.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import ProfileGate from './components/ProfileGate.jsx';
import OnboardingModal from './components/OnboardingModal.jsx';
import AmbientSymbols from './components/AmbientSymbols.jsx';
import MatchModal from './components/MatchModal.jsx';
import HomeTab from './tabs/HomeTab.jsx';
import RecsTab from './tabs/RecsTab.jsx';
import ExploreTab from './tabs/ExploreTab.jsx';
import WatchlistTab from './tabs/WatchlistTab.jsx';
import DiaryTab from './tabs/DiaryTab.jsx';

const PROFILE_KEY = 'cinematch_active_profile';
const AUTH_KEY = 'cinematch_auth_ok';
const ONBOARDING_KEY = 'cinematch_onboarding_done';
const REQUIRE_PASSWORD = false; // Imposta true per riattivare la password "cinema"
const HOME_SYMBOLS = ['🎈', '🪴', '🌱', '☀️', '🎬', '🍿', '📽️', '▶️'];

function sortItems(list, mode) {
  const copy = [...list];
  if (mode === 'year') return copy.sort((a, b) => (Number(b.year) || 0) - (Number(a.year) || 0));
  if (mode === 'az') return copy.sort((a, b) => (a.title || '').localeCompare(b.title || '', 'it'));
  if (mode === 'rating') {
    const avg = (it) => {
      const vals = [it.rating_claudio, it.rating_eusebia].filter((v) => v > 0);
      return vals.length ? vals.reduce((acc, v) => acc + v, 0) / vals.length : 0;
    };
    return copy.sort((a, b) => avg(b) - avg(a));
  }
  return copy.sort((a, b) => (b.updated_at || 0) - (a.updated_at || 0));
}

export default function App() {
  const [activeUser, setActiveUser] = useState(() => localStorage.getItem(PROFILE_KEY) || null);
  const [isUnlocked, setIsUnlocked] = useState(() => localStorage.getItem(AUTH_KEY) === '1');
  const [switchingProfile, setSwitchingProfile] = useState(false);

  const [items, setItems] = useState(() => loadLocalItems());
  const [swipes, setSwipes] = useState(() => loadLocalSwipes());
  const [matchOpen, setMatchOpen] = useState(false);
  const [syncStatus, setSyncStatus] = useState({ mode: 'local', label: 'Locale' });
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [dataSource, setDataSource] = useState('local');
  const [bannerDismissed, setBannerDismissed] = useState(
    () => sessionStorage.getItem('cinematch_banner_dismissed') === '1'
  );

  const [activeTab, setActiveTab] = useState('home');
  const [recs, setRecs] = useState({ items: [], seedTitles: [] });

  const [exploreMood, setExploreMood] = useState('trending');
  const [exploreQuery, setExploreQuery] = useState('');
  const [exploreResults, setExploreResults] = useState([]);
  const [explorePage, setExplorePage] = useState(1);
  const [exploreTotalPages, setExploreTotalPages] = useState(1);
  const [exploreDecade, setExploreDecade] = useState('all');
  const [exploreSortBy, setExploreSortBy] = useState('popularity.desc');
  const [showFilters, setShowFilters] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [matchedPerson, setMatchedPerson] = useState(null);
  const [fallbackLang, setFallbackLang] = useState(null);
  const [exploreLoading, setExploreLoading] = useState(false);
  const [exploreFilter, setExploreFilter] = useState('all');

  const [wlType, setWlType] = useState('movie');
  const [wlSort, setWlSort] = useState('recent');
  const [diaryFilter, setDiaryFilter] = useState('all');
  const [diarySort, setDiarySort] = useState('recent');

  const [detailItem, setDetailItem] = useState(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [toast, setToast] = useState(null);

  const heroSymbol = useMemo(
    () => HOME_SYMBOLS[Math.floor(Math.random() * HOME_SYMBOLS.length)],
    []
  );

  const toastTimer = useRef(null);
  const unsubRef = useRef(() => {});
  const unsubSwipesRef = useRef(() => {});
  const knownMatchesRef = useRef(new Set());
  const hydratedRef = useRef(new Set());
  const recsHydratedRef = useRef(false);
  const searchInputRef = useRef(null);

  const openQuickSearch = () => {
    setActiveTab('explore');
    setTimeout(() => searchInputRef.current?.focus(), 60);
  };

  const handleSearchPerson = (name) => {
    setDetailItem(null);
    setMatchOpen(false);
    setExploreFilter('all');
    setExploreQuery(name);
    setActiveTab('explore');
  };

  const showToast = useCallback((msg) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  }, []);

  const itemsMap = useMemo(() => {
    const map = new Map();
    items.forEach((it) => map.set(itemKey(it.media_type, it.tmdb_id), it));
    return map;
  }, [items]);

  const getSaved = useCallback(
    (mediaType, tmdbId) => itemsMap.get(itemKey(mediaType, tmdbId)) || null,
    [itemsMap]
  );

  const matchKeys = useMemo(() => {
    const yesMap = new Map();
    swipes.forEach((s) => {
      if (s.vote !== 'yes') return;
      yesMap.set(`${s.user_id}_${s.mode}_${s.media_type}_${s.tmdb_id}`, true);
    });
    const keys = new Set();
    swipes.forEach((s) => {
      if (s.vote !== 'yes' || s.user_id !== 'claudio') return;
      if (yesMap.has(`eusebia_${s.mode}_${s.media_type}_${s.tmdb_id}`)) {
        keys.add(`${s.media_type}_${s.tmdb_id}`);
      }
    });
    return keys;
  }, [swipes]);

  const stats = useMemo(() => {
    const watchlist = items.filter((i) => i.watchlist);
    return {
      watchlistCount: watchlist.length,
      wlMovies: watchlist.filter((i) => i.media_type === 'movie').length,
      wlTv: watchlist.filter((i) => i.media_type === 'tv').length,
      both: items.filter((i) => i.watched_claudio && i.watched_eusebia).length,
      one: items.filter((i) => i.watched_claudio !== i.watched_eusebia).length,
      watchedCount: items.filter((i) => i.watched_claudio || i.watched_eusebia).length,
      watchlist,
    };
  }, [items]);

  // Supabase Realtime listener (items + swipes)
  const reconnectCloud = useCallback(() => {
    unsubRef.current();
    unsubSwipesRef.current();
    unsubRef.current = connectCloud(
      (cloudItems) => setItems(cloudItems),
      (st) => setSyncStatus(st)
    );
    unsubSwipesRef.current = connectSwipes((cloudSwipes) => setSwipes(cloudSwipes));
  }, []);

  useEffect(() => {
    reconnectCloud();
    return () => {
      unsubRef.current();
      unsubSwipesRef.current();
    };
  }, [reconnectCloud]);

  // Presence online in tempo reale (pallino verde se l'altro ha l'app aperta)
  useEffect(() => {
    if (!activeUser || syncStatus.mode !== 'cloud') {
      setOnlineUsers([]);
      return () => {};
    }
    return connectPresence(activeUser, setOnlineUsers);
  }, [activeUser, syncStatus.mode]);

  // Notifica toast live quando scatta un nuovo match in tempo reale anche fuori da MatchModal
  useEffect(() => {
    if (!activeUser) return;
    const otherUser = activeUser === 'eusebia' ? 'claudio' : 'eusebia';
    const otherName = activeUser === 'eusebia' ? USER_A : USER_B;
    const map = new Map();
    swipes.forEach((s) => map.set(`${s.user_id}_${s.mode}_${s.media_type}_${s.tmdb_id}`, s));

    const firstInit = knownMatchesRef.current.size === 0;
    swipes.forEach((s) => {
      if (s.vote !== 'yes' || s.user_id !== activeUser) return;
      const other = map.get(`${otherUser}_${s.mode}_${s.media_type}_${s.tmdb_id}`);
      if (other?.vote === 'yes') {
        const mk = `${s.mode}_${s.media_type}_${s.tmdb_id}`;
        if (!knownMatchesRef.current.has(mk)) {
          knownMatchesRef.current.add(mk);
          if (!firstInit && !matchOpen) {
            showToast(`🎈 Nuovo Match con ${otherName}: ${s.title}!`);
          }
        }
      }
    });
  }, [swipes, activeUser, matchOpen, showToast]);

  // Escape chiude modali (in ordine di sovrapposizione)
  useEffect(() => {
    const onKey = (ev) => {
      if (ev.key !== 'Escape') return;
      if (detailItem) setDetailItem(null);
      else if (matchOpen) setMatchOpen(false);
      else if (pickerOpen) setPickerOpen(false);
      else if (settingsOpen) setSettingsOpen(false);
      else if (onboardingOpen) {
        localStorage.setItem(ONBOARDING_KEY, '1');
        setOnboardingOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [detailItem, matchOpen, pickerOpen, settingsOpen, onboardingOpen]);

  // Evento PWA install (Android/Chrome)
  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // Upsert con auto-eliminazione dei record vuoti (zero righe orfane)
  const upsert = useCallback(
    async (baseItem, patch, toastMsg) => {
      const key = itemKey(baseItem.media_type, baseItem.tmdb_id);
      const existing = itemsMap.get(key) || normalizeItem(baseItem);
      const merged = normalizeItem({
        ...existing,
        title: baseItem.title || existing.title,
        year: baseItem.year || existing.year,
        poster_path: baseItem.poster_path !== undefined ? baseItem.poster_path : existing.poster_path,
        ...patch,
        updated_at: Date.now(),
      });

      const isEmptyRecord =
        !merged.watched_claudio &&
        !merged.watched_eusebia &&
        !merged.watchlist &&
        !merged.note &&
        !merged.note_eusebia &&
        !merged.diary_comment &&
        !merged.diary_comment_eusebia &&
        !merged.rating_claudio &&
        !merged.rating_eusebia;

      if (isEmptyRecord) {
        setItems((prev) => {
          const updated = prev.filter((x) => itemKey(x.media_type, x.tmdb_id) !== key);
          saveLocalItems(updated);
          return updated;
        });
        if (toastMsg) showToast(toastMsg);
        try {
          await deleteItemsCloud([key]);
        } catch (err) {
          console.error(err);
        }
        return null;
      }

      setItems((prev) => {
        const next = prev.filter((x) => itemKey(x.media_type, x.tmdb_id) !== key);
        const updated = [merged, ...next].sort((a, b) => (b.updated_at || 0) - (a.updated_at || 0));
        saveLocalItems(updated);
        return updated;
      });

      if (toastMsg) showToast(toastMsg);

      try {
        await persistItemCloud(merged);
      } catch (err) {
        console.error(err);
        showToast('Errore salvataggio cloud');
      }
      return merged;
    },
    [itemsMap, showToast]
  );

  const toggleClaudio = (item) => {
    const saved = getSaved(item.media_type, item.tmdb_id);
    const next = !saved?.watched_claudio;
    const otherWatched = Boolean(saved?.watched_eusebia);
    const becomesBoth = next && otherWatched;

    upsert(
      item,
      { watched_claudio: next },
      becomesBoth
        ? 'Visto da entrambi! 🎈 🎬'
        : next
        ? `${USER_A}: segnato come visto 👁️`
        : `${USER_A}: segnato come non visto`
    );
  };

  const toggleEusebia = (item) => {
    const saved = getSaved(item.media_type, item.tmdb_id);
    const next = !saved?.watched_eusebia;
    const otherWatched = Boolean(saved?.watched_claudio);
    const becomesBoth = next && otherWatched;

    upsert(
      item,
      { watched_eusebia: next },
      becomesBoth
        ? 'Visto da entrambi! 🎈 🎬'
        : next
        ? `${USER_B}: segnato come visto 👁️`
        : `${USER_B}: segnato come non visto`
    );
  };

  const toggleWatchlist = (item) => {
    const cur = getSaved(item.media_type, item.tmdb_id)?.watchlist;
    upsert(
      item,
      { watchlist: !cur },
      !cur ? 'Aggiunto a In programma 🔖' : 'Rimosso da In programma'
    );
  };

  const setRating = (item, who, value) => {
    if (who === 'claudio') {
      upsert(item, { rating_claudio: value, watched_claudio: true });
    } else {
      upsert(item, { rating_eusebia: value, watched_eusebia: true });
    }
  };

  // Consigliati
  const refreshRecs = useCallback(async (shuffle = false) => {
    try {
      const seeds = items.filter((i) => i.watched_claudio || i.watched_eusebia || i.watchlist);
      const res = await getRecommendations(seeds, { shuffle });
      setRecs({ items: res.items, seedTitles: res.seedTitles });
      setDataSource(res.source);
    } catch (err) {
      console.error(err);
      showToast('Impossibile aggiornare i consigli da TMDB.');
    }
  }, [items, showToast]);

  useEffect(() => {
    refreshRecs();
  }, []);

  // Quando si apre da un dispositivo nuovo o dopo aver svuotato la cache browser,
  // localStorage è vuoto al mount: appena Supabase carica i titoli, ricalcola i Consigliati!
  useEffect(() => {
    if (recsHydratedRef.current) return;
    const hasSeeds = items.some((i) => i.watched_claudio || i.watched_eusebia || i.watchlist);
    if (hasSeeds && recs.seedTitles.length === 0) {
      recsHydratedRef.current = true;
      refreshRecs(false);
    }
  }, [items, recs.seedTitles.length, refreshRecs]);

  // Auto-idrata locandine mancanti sui titoli salvati
  useEffect(() => {
    if (dataSource === 'local') return;
    const missing = items.filter((it) => {
      const k = itemKey(it.media_type, it.tmdb_id);
      return !it.poster_path && !hydratedRef.current.has(k);
    });
    if (missing.length === 0) return;

    missing.forEach((it) => hydratedRef.current.add(itemKey(it.media_type, it.tmdb_id)));

    Promise.all(
      missing.slice(0, 12).map(async (it) => {
        try {
          const full = await getDetails(it.media_type, it.tmdb_id);
          if (full?.poster_path) {
            upsert(it, { poster_path: full.poster_path, year: full.year || it.year });
          }
        } catch {
          // ignora singolo errore
        }
      })
    );
  }, [dataSource, items, upsert]);

  // Ricerca / discover
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setExploreLoading(true);
      setExplorePage(1);
      try {
        const res = exploreQuery.trim()
          ? await searchMulti(exploreQuery, 1)
          : await discoverByMood(exploreMood, {
              page: 1,
              decade: exploreDecade,
              sortBy: exploreSortBy,
            });
        if (!cancelled) {
          setExploreResults(res.items);
          setExploreTotalPages(res.totalPages || 1);
          setMatchedPerson(res.matchedPerson || null);
          setFallbackLang(res.fallbackLang || null);
          setDataSource(res.source);
        }
      } catch (err) {
        console.error(err);
        if (!cancelled) {
          setExploreResults([]);
          setExploreTotalPages(1);
          setFallbackLang(null);
          showToast('Errore TMDB: verifica la chiave nelle impostazioni.');
        }
      } finally {
        if (!cancelled) setExploreLoading(false);
      }
    }, exploreQuery ? 300 : 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [exploreQuery, exploreMood, exploreDecade, exploreSortBy, showToast]);

  const handleLoadMore = async () => {
    if (loadingMore || explorePage >= exploreTotalPages) return;
    const nextPage = explorePage + 1;
    setLoadingMore(true);
    try {
      const res = exploreQuery.trim()
        ? await searchMulti(exploreQuery, nextPage)
        : await discoverByMood(exploreMood, {
            page: nextPage,
            decade: exploreDecade,
            sortBy: exploreSortBy,
          });
      setExploreResults((prev) => {
        const seen = new Set(prev.map((i) => `${i.media_type}_${i.tmdb_id}`));
        const added = res.items.filter((i) => !seen.has(`${i.media_type}_${i.tmdb_id}`));
        return [...prev, ...added];
      });
      setExplorePage(nextPage);
      setExploreTotalPages(res.totalPages || nextPage);
    } catch (err) {
      console.error(err);
      showToast('Impossibile caricare altri titoli.');
    } finally {
      setLoadingMore(false);
    }
  };

  const activeAdvancedFiltersCount =
    (exploreDecade !== 'all' ? 1 : 0) + (exploreSortBy !== 'popularity.desc' ? 1 : 0);

  const filteredExplore = useMemo(() => {
    let list = exploreResults;

    if (exploreFilter !== 'all') {
      list = list.filter((item) => {
        const s = getSaved(item.media_type, item.tmdb_id);
        if (exploreFilter === 'hideBoth') {
          return !(s?.watched_claudio && s?.watched_eusebia);
        }
        if (exploreFilter === 'unseenByMe') {
          return activeUser === 'eusebia' ? !s?.watched_eusebia : !s?.watched_claudio;
        }
        return true;
      });
    }

    // Applica Decennio e Ordinamento anche client-side sulle ricerche testuali/attori/registi
    if (exploreQuery.trim()) {
      if (exploreDecade !== 'all') {
        const ranges = {
          '2020s': [2020, 2029],
          '2010s': [2010, 2019],
          '2000s': [2000, 2009],
          '1990s': [1990, 1999],
          classici: [1900, 1989],
        };
        const r = ranges[exploreDecade];
        if (r) {
          list = list.filter((item) => {
            const y = Number(item.year);
            return y >= r[0] && y <= r[1];
          });
        }
      }

      if (exploreSortBy === 'vote_average.desc') {
        list = [...list].sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
      } else if (exploreSortBy === 'primary_release_date.desc') {
        list = [...list].sort((a, b) => (Number(b.year) || 0) - (Number(a.year) || 0));
      } else if (exploreSortBy === 'title.asc') {
        list = [...list].sort((a, b) => (a.title || '').localeCompare(b.title || '', 'it'));
      }
    }

    return list;
  }, [exploreResults, exploreFilter, exploreQuery, exploreDecade, exploreSortBy, activeUser, getSaved]);

  const watchlistItems = useMemo(
    () => sortItems(stats.watchlist.filter((i) => i.media_type === wlType), wlSort),
    [stats.watchlist, wlType, wlSort]
  );

  const diaryItems = useMemo(() => {
    let watched = items.filter((i) => i.watched_claudio || i.watched_eusebia);
    if (diaryFilter === 'both') watched = watched.filter((i) => i.watched_claudio && i.watched_eusebia);
    else if (diaryFilter === 'one') watched = watched.filter((i) => i.watched_claudio !== i.watched_eusebia);
    else if (diaryFilter === 'claudio') watched = watched.filter((i) => i.watched_claudio && !i.watched_eusebia);
    else if (diaryFilter === 'eusebia') watched = watched.filter((i) => !i.watched_claudio && i.watched_eusebia);
    return sortItems(watched, diarySort);
  }, [items, diaryFilter, diarySort]);

  const diaryStats = useMemo(() => {
    const cRatings = items.filter((i) => i.rating_claudio > 0).map((i) => i.rating_claudio);
    const eRatings = items.filter((i) => i.rating_eusebia > 0).map((i) => i.rating_eusebia);
    const avg = (arr) => (arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1) : '—');
    const bothRated = items
      .filter((i) => i.watched_claudio && i.watched_eusebia && i.rating_claudio > 0 && i.rating_eusebia > 0)
      .sort((a, b) => (b.rating_claudio + b.rating_eusebia) - (a.rating_claudio + a.rating_eusebia));
    return {
      avgClaudio: avg(cRatings),
      avgEusebia: avg(eRatings),
      favorite: bothRated[0] || null,
    };
  }, [items]);

  // Auth & onboarding
  const handleLogin = (profileId) => {
    localStorage.setItem(PROFILE_KEY, profileId);
    localStorage.setItem(AUTH_KEY, '1');
    setActiveUser(profileId);
    setIsUnlocked(true);
    setSwitchingProfile(false);
    if (localStorage.getItem(ONBOARDING_KEY) !== '1') {
      setOnboardingOpen(true);
    } else {
      showToast(`Ciao ${profileId === 'eusebia' ? USER_B : USER_A}! 🍿`);
    }
  };

  const handleCloseOnboarding = () => {
    localStorage.setItem(ONBOARDING_KEY, '1');
    setOnboardingOpen(false);
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    try {
      await installPrompt.userChoice;
    } finally {
      setInstallPrompt(null);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(AUTH_KEY);
    setIsUnlocked(false);
    setSwitchingProfile(false);
  };

  const handleVoteSwipe = async (card, mode, vote) => {
    if (!activeUser) return;
    const entry = normalizeSwipe({
      user_id: activeUser,
      mode,
      tmdb_id: card.tmdb_id,
      media_type: card.media_type,
      vote,
      title: card.title,
      year: card.year || '',
      poster_path: card.poster_path || null,
      updated_at: Date.now(),
    });
    setSwipes((prev) => {
      const next = [entry, ...prev.filter((s) => s.id !== entry.id)];
      saveLocalSwipes(next);
      return next;
    });
    upsertSwipeCloud(entry).catch(console.error);
  };

  const handleUndoSwipe = async (mode, card) => {
    if (!activeUser) return;
    const id = swipeKey(activeUser, mode, card.media_type, card.tmdb_id);
    setSwipes((prev) => {
      const next = prev.filter((s) => s.id !== id);
      saveLocalSwipes(next);
      return next;
    });
    deleteSwipeCloud(id).catch(console.error);
    showToast('Voto annullato');
  };

  const handleResetTonightSwipes = async () => {
    setSwipes((prev) => {
      const next = prev.filter((s) => s.mode !== 'tonight');
      saveLocalSwipes(next);
      return next;
    });
    await clearSwipesByModeCloud('tonight');
    showToast('Pronti per una nuova serata! 🎈');
  };

  const handleEnsureWatchlist = (card) => {
    const existing = getSaved(card.media_type, card.tmdb_id);
    if (existing?.watchlist) return;
    upsert(card, {
      watchlist: true,
      note: existing?.note || 'Match di coppia 🎈',
    });
  };

  const handleResetDiscoverSwipes = async () => {
    setSwipes((prev) => {
      const next = prev.filter((s) => s.mode !== 'discover');
      saveLocalSwipes(next);
      return next;
    });
    await clearSwipesByModeCloud('discover');
    showToast('Swipe "Scopri nuovi" azzerati!');
  };

  // Export personale (solo i dati del profilo attivo, portabile in altre stanze/app pubblica CineDuo)
  const handleExportPersonal = () => {
    const isEusebia = activeUser === 'eusebia';
    const userId = isEusebia ? 'eusebia' : 'claudio';
    const displayName = isEusebia ? USER_B : USER_A;

    const myMovies = items
      .filter((it) =>
        isEusebia
          ? it.watched_eusebia || it.rating_eusebia > 0 || it.note_eusebia || it.diary_comment_eusebia
          : it.watched_claudio || it.rating_claudio > 0 || it.note || it.diary_comment
      )
      .map((it) => ({
        tmdb_id: it.tmdb_id,
        media_type: it.media_type,
        title: it.title,
        year: it.year || '',
        poster_path: it.poster_path || null,
        watched: Boolean(isEusebia ? it.watched_eusebia : it.watched_claudio),
        rating: isEusebia
          ? it.rating_eusebia > 0 ? it.rating_eusebia : null
          : it.rating_claudio > 0 ? it.rating_claudio : null,
        personal_note: isEusebia ? it.note_eusebia || '' : it.note || '',
        personal_comment: isEusebia ? it.diary_comment_eusebia || '' : it.diary_comment || '',
      }));

    const bundle = {
      schema_version: 2,
      export_type: 'personal',
      exported_at: new Date().toISOString(),
      app: 'cineduo-private',
      user: { legacy_id: userId, display_name: displayName },
      user_movies: myMovies,
    };

    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `cineduo-personale-${userId}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    showToast(`Archivio personale di ${displayName} esportato!`);
  };

  // Backup stanza completo (formato v2 compatibile con futura app pubblica multi-stanza)
  const handleExport = () => {
    const userMovies = [];
    const roomItems = [];

    items.forEach((it) => {
      if (it.watched_claudio || it.rating_claudio > 0 || it.note || it.diary_comment) {
        userMovies.push({
          legacy_user_id: 'claudio',
          tmdb_id: it.tmdb_id,
          media_type: it.media_type,
          watched: Boolean(it.watched_claudio),
          rating: it.rating_claudio > 0 ? it.rating_claudio : null,
          personal_note: it.note || '',
          personal_comment: it.diary_comment || '',
        });
      }
      if (it.watched_eusebia || it.rating_eusebia > 0 || it.note_eusebia || it.diary_comment_eusebia) {
        userMovies.push({
          legacy_user_id: 'eusebia',
          tmdb_id: it.tmdb_id,
          media_type: it.media_type,
          watched: Boolean(it.watched_eusebia),
          rating: it.rating_eusebia > 0 ? it.rating_eusebia : null,
          personal_note: it.note_eusebia || '',
          personal_comment: it.diary_comment_eusebia || '',
        });
      }
      roomItems.push({
        tmdb_id: it.tmdb_id,
        media_type: it.media_type,
        title: it.title,
        year: it.year || '',
        poster_path: it.poster_path || null,
        watchlist: Boolean(it.watchlist),
        shared_note: it.note || '',
        shared_comment: it.diary_comment || '',
      });
    });

    const bundle = {
      schema_version: 2,
      exported_at: new Date().toISOString(),
      app: 'cinematch-private',
      default_notes_owner: 'claudio',
      room: {
        name: `${USER_A} & ${USER_B}`,
        members: [
          { legacy_id: 'claudio', display_name: USER_A },
          { legacy_id: 'eusebia', display_name: USER_B },
        ],
      },
      user_movies: userMovies,
      room_items: roomItems,
      swipes,
      items_legacy: items,
    };

    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `cineduo-stanza-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    showToast('Backup stanza esportato!');
  };

  const handleImport = (file) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));

        // 1) Import personale (merge solo del profilo contenuto nel file, senza toccare l'altro!)
        if (parsed?.export_type === 'personal' && Array.isArray(parsed?.user_movies)) {
          const isEusebia = parsed?.user?.legacy_id === 'eusebia';
          const who = isEusebia ? USER_B : USER_A;
          const map = new Map();
          items.forEach((it) => map.set(itemKey(it.media_type, it.tmdb_id), { ...it }));

          parsed.user_movies.forEach((um) => {
            if (!um?.tmdb_id || !um?.media_type) return;
            const key = itemKey(um.media_type, um.tmdb_id);
            const cur = map.get(key) || normalizeItem(um);
            const patch = isEusebia
              ? {
                  watched_eusebia: Boolean(um.watched),
                  rating_eusebia: Number(um.rating) || 0,
                  note_eusebia: typeof um.personal_note === 'string' ? um.personal_note : cur.note_eusebia,
                  diary_comment_eusebia:
                    typeof um.personal_comment === 'string' ? um.personal_comment : cur.diary_comment_eusebia,
                }
              : {
                  watched_claudio: Boolean(um.watched),
                  rating_claudio: Number(um.rating) || 0,
                  note: typeof um.personal_note === 'string' ? um.personal_note : cur.note,
                  diary_comment:
                    typeof um.personal_comment === 'string' ? um.personal_comment : cur.diary_comment,
                };
            map.set(key, normalizeItem({ ...cur, ...patch, updated_at: Date.now() }));
          });

          const merged = Array.from(map.values()).sort((a, b) => (b.updated_at || 0) - (a.updated_at || 0));
          saveLocalItems(merged);
          setItems(merged);
          showToast(`Dati personali di ${who} importati (${parsed.user_movies.length} titoli)!`);
          return;
        }

        // 2) Import backup stanza v2 o vecchio formato array
        const rawItems = Array.isArray(parsed)
          ? parsed
          : Array.isArray(parsed?.items_legacy)
          ? parsed.items_legacy
          : null;
        if (!rawItems) throw new Error('Formato backup non riconosciuto.');

        const normalized = rawItems.map(normalizeItem);
        saveLocalItems(normalized);
        setItems(normalized);

        if (!Array.isArray(parsed) && Array.isArray(parsed?.swipes)) {
          const normSwipes = parsed.swipes.map(normalizeSwipe);
          saveLocalSwipes(normSwipes);
          setSwipes(normSwipes);
        }

        showToast('Backup stanza importato!');
      } catch (err) {
        showToast('Errore importazione: ' + err.message);
      }
    };
    reader.readAsText(file);
  };

  const handleClearWatchlist = async () => {
    const toDelete = [];
    const next = [];
    for (const it of items) {
      if (!it.watchlist) {
        next.push(it);
      } else if (it.watched_claudio || it.watched_eusebia) {
        const updated = { ...it, watchlist: false, note: '', updated_at: Date.now() };
        next.push(updated);
        persistItemCloud(updated).catch(console.error);
      } else {
        toDelete.push(itemKey(it.media_type, it.tmdb_id));
      }
    }
    saveLocalItems(next);
    setItems(next);
    try {
      await deleteItemsCloud(toDelete);
      showToast('Lista "In programma" svuotata!');
    } catch (err) {
      console.error(err);
      showToast('Errore pulizia cloud.');
    }
    refreshRecs();
  };

  const handleClearDiary = async () => {
    const toDelete = [];
    const next = [];
    for (const it of items) {
      if (!it.watched_claudio && !it.watched_eusebia) {
        next.push(it);
      } else if (it.watchlist) {
        const updated = {
          ...it,
          watched_claudio: false,
          watched_eusebia: false,
          rating_claudio: 0,
          rating_eusebia: 0,
          diary_comment: '',
          updated_at: Date.now(),
        };
        next.push(updated);
        persistItemCloud(updated).catch(console.error);
      } else {
        toDelete.push(itemKey(it.media_type, it.tmdb_id));
      }
    }
    saveLocalItems(next);
    setItems(next);
    try {
      await deleteItemsCloud(toDelete);
      showToast('Sezione "Visti & Diario" azzerata!');
    } catch (err) {
      console.error(err);
      showToast('Errore pulizia cloud.');
    }
    refreshRecs();
  };

  const handleClearAll = async () => {
    saveLocalItems([]);
    setItems([]);
    hydratedRef.current.clear();
    try {
      await clearAllCloud();
      showToast('Database azzerato!');
    } catch (err) {
      console.error(err);
      showToast('Svuotato in locale, errore pulizia cloud.');
    }
    refreshRecs();
  };

  const navItems = [
    { id: 'home', label: 'Stasera', short: 'Stasera', icon: Sparkles, count: stats.watchlistCount },
    { id: 'explore', label: 'Esplora', short: 'Esplora', icon: Search },
    { id: 'diary', label: 'Diario', short: 'Diario', icon: BookOpen, count: stats.watchedCount },
  ];

  const sourceLabel =
    dataSource === 'proxy'
      ? 'TMDB live (sicuro)'
      : dataSource === 'direct'
      ? 'TMDB live'
      : 'Catalogo locale';

  const activeName = activeUser === 'eusebia' ? USER_B : USER_A;

  if ((REQUIRE_PASSWORD && !isUnlocked) || !activeUser || switchingProfile) {
    return (
      <ProfileGate
        onLogin={handleLogin}
        requirePassword={REQUIRE_PASSWORD && !isUnlocked}
        initialProfile={activeUser || 'claudio'}
      />
    );
  }

  return (
    <div className="relative min-h-screen overflow-x-clip pb-24 md:pb-12">
      <div className="pointer-events-none fixed -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-amber-400/20 blur-[120px]" />
      <div className="pointer-events-none fixed -bottom-44 -left-36 h-[460px] w-[460px] rounded-full bg-sky-600/20 blur-[120px]" />
      <AmbientSymbols />

      {/* Header */}
      <header className="sticky top-0 z-40 h-16 border-b border-white/[0.08] bg-[#0b0c10]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-3 px-4 md:px-6">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex cursor-pointer items-center gap-2.5 text-left"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 text-zinc-950 shadow-lg shadow-amber-500/25">
              <Film className="h-5 w-5" />
            </span>
            <span className="leading-tight">
              <span className="block font-display text-[17px] font-bold tracking-tight text-white">
                CineDuo
              </span>
              <span className="flex items-center gap-1.5 text-[11px] leading-none">
                <span className="font-medium text-zinc-200">
                  Bia<span className="mx-[0.5px] font-serif italic text-amber-400">&amp;</span>Clod
                </span>
                <span className="rounded-full border border-white/15 bg-white/[0.04] px-1.5 py-[1px] font-mono text-[9px] text-zinc-400">
                  v{typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev'}
                </span>
              </span>
            </span>
          </button>

          <nav className="hidden items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.04] p-1 md:flex">
            {navItems.map((nav) => {
              const active =
                activeTab === nav.id || (nav.id === 'home' && activeTab === 'recs');
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => setActiveTab(nav.id)}
                  className={`flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                    active ? 'bg-[#1e2230] text-white shadow' : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  <span>{nav.label}</span>
                  {typeof nav.count === 'number' && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active ? 'bg-amber-400/20 text-amber-300' : 'bg-white/10 text-zinc-300'
                      }`}
                    >
                      {nav.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {(() => {
              const otherName = activeUser === 'eusebia' ? USER_A : USER_B;
              const otherOnline = onlineUsers.includes(
                activeUser === 'eusebia' ? 'claudio' : 'eusebia'
              );
              return (
                <span
                  title={otherOnline ? `${otherName} online adesso` : `${otherName} offline`}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                    otherOnline
                      ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                      : 'border-white/[0.08] bg-white/[0.04] text-zinc-400'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      otherOnline
                        ? 'animate-pulse bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]'
                        : 'bg-zinc-500'
                    }`}
                  />
                  <span>
                    {otherName}
                    {otherOnline ? ' online' : ''}
                  </span>
                </span>
              );
            })()}
            {syncStatus.mode === 'error' && (
              <span className="hidden items-center gap-1.5 rounded-full border border-red-400/35 bg-red-500/15 px-2.5 py-1 text-[11px] font-semibold text-red-200 sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
                {syncStatus.label}
              </span>
            )}
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Impostazioni"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-zinc-300 transition hover:border-white/20 hover:bg-[#1e2230] hover:text-white"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 py-6 md:px-6 md:py-8">
        {dataSource === 'local' && !bannerDismissed && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/35 bg-gradient-to-r from-amber-400/15 to-amber-500/5 px-4 py-3 text-sm text-amber-100">
            <p className="max-w-3xl text-xs sm:text-sm">
              <strong>Modalità anteprima attiva:</strong> stai esplorando il catalogo locale. Imposta{' '}
              <code className="rounded bg-black/30 px-1.5 py-0.5 text-xs">TMDB_API_KEY</code> su Vercel per avere locandine HD, trame e consigli live in italiano.
            </p>
            <button
              type="button"
              onClick={() => {
                setBannerDismissed(true);
                sessionStorage.setItem('cinematch_banner_dismissed', '1');
              }}
              className="cursor-pointer rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-white/10"
            >
              Nascondi
            </button>
          </div>
        )}

        {activeTab === 'home' && (
          <HomeTab
            activeName={activeName}
            activeUser={activeUser}
            heroSymbol={heroSymbol}
            stats={stats}
            matchKeys={matchKeys}
            recs={recs}
            wlType={wlType}
            setWlType={setWlType}
            wlSort={wlSort}
            setWlSort={setWlSort}
            watchlistItems={watchlistItems}
            getSaved={getSaved}
            onOpenMatch={() => setMatchOpen(true)}
            onOpenPicker={() => setPickerOpen(true)}
            onGoExplore={openQuickSearch}
            onGoWatchlist={() => {
              const el = document.getElementById('watchlist-section');
              el?.scrollIntoView({ behavior: 'smooth' });
            }}
            onGoDiary={(filter) => {
              setDiaryFilter(filter);
              setActiveTab('diary');
            }}
            onGoRecs={() => setActiveTab('recs')}
            onRefreshRecs={() => refreshRecs(true)}
            onOpenDetail={setDetailItem}
            onToggleClaudio={toggleClaudio}
            onToggleEusebia={toggleEusebia}
            onToggleWatchlist={toggleWatchlist}
            onUpdateField={upsert}
          />
        )}

        {activeTab === 'recs' && (
          <RecsTab
            activeUser={activeUser}
            recs={recs}
            getSaved={getSaved}
            onBack={() => setActiveTab('home')}
            onRefreshRecs={() => refreshRecs(true)}
            onOpenMatch={() => setMatchOpen(true)}
            onOpenDetail={setDetailItem}
            onToggleClaudio={toggleClaudio}
            onToggleEusebia={toggleEusebia}
            onToggleWatchlist={toggleWatchlist}
          />
        )}

        {activeTab === 'explore' && (
          <ExploreTab
            activeUser={activeUser}
            activeName={activeName}
            searchInputRef={searchInputRef}
            exploreQuery={exploreQuery}
            setExploreQuery={setExploreQuery}
            exploreMood={exploreMood}
            setExploreMood={setExploreMood}
            exploreFilter={exploreFilter}
            setExploreFilter={setExploreFilter}
            exploreDecade={exploreDecade}
            setExploreDecade={setExploreDecade}
            exploreSortBy={exploreSortBy}
            setExploreSortBy={setExploreSortBy}
            showFilters={showFilters}
            setShowFilters={setShowFilters}
            activeAdvancedFiltersCount={activeAdvancedFiltersCount}
            exploreLoading={exploreLoading}
            loadingMore={loadingMore}
            explorePage={explorePage}
            exploreTotalPages={exploreTotalPages}
            filteredExplore={filteredExplore}
            sourceLabel={sourceLabel}
            matchedPerson={matchedPerson}
            fallbackLang={fallbackLang}
            getSaved={getSaved}
            onLoadMore={handleLoadMore}
            onOpenDetail={setDetailItem}
            onToggleClaudio={toggleClaudio}
            onToggleEusebia={toggleEusebia}
            onToggleWatchlist={toggleWatchlist}
          />
        )}

        {activeTab === 'watchlist' && (
          <WatchlistTab
            activeUser={activeUser}
            wlType={wlType}
            setWlType={setWlType}
            wlSort={wlSort}
            setWlSort={setWlSort}
            wlMovies={stats.wlMovies}
            wlTv={stats.wlTv}
            watchlistItems={watchlistItems}
            onQuickSearch={openQuickSearch}
            onOpenMatch={() => setMatchOpen(true)}
            onOpenPicker={() => setPickerOpen(true)}
            onOpenDetail={setDetailItem}
            onToggleWatchlist={toggleWatchlist}
            onToggleClaudio={toggleClaudio}
            onToggleEusebia={toggleEusebia}
            onUpdateField={upsert}
          />
        )}

        {activeTab === 'diary' && (
          <DiaryTab
            activeUser={activeUser}
            stats={stats}
            diaryStats={diaryStats}
            diaryFilter={diaryFilter}
            setDiaryFilter={setDiaryFilter}
            diarySort={diarySort}
            setDiarySort={setDiarySort}
            diaryItems={diaryItems}
            onQuickSearch={openQuickSearch}
            onOpenDetail={setDetailItem}
            onSetRating={setRating}
            onUpdateField={upsert}
          />
        )}
      </main>

      <footer className="relative z-10 mx-auto max-w-6xl px-4 pb-6 pt-2 text-center text-[11px] tracking-wide text-zinc-500">
        CineDuo · {USER_A} &amp; {USER_B} · v{typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev'}
      </footer>

      {/* Mobile Bottom Nav (3 tab pulitissime: Stasera · Esplora · Diario) */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid h-[68px] grid-cols-3 border-t border-white/[0.08] bg-[#0b0c10]/90 backdrop-blur-xl md:hidden">
        {navItems.map((nav) => {
          const Icon = nav.icon;
          const active = activeTab === nav.id || (nav.id === 'home' && activeTab === 'recs');
          return (
            <button
              key={nav.id}
              type="button"
              onClick={() => setActiveTab(nav.id)}
              className={`relative flex cursor-pointer flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
                active ? 'text-amber-400' : 'text-zinc-500'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{nav.short}</span>
              {nav.id === 'home' && stats.watchlistCount > 0 && (
                <span className="absolute right-[calc(50%-22px)] top-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-extrabold text-zinc-950">
                  {stats.watchlistCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      <MatchModal
        open={matchOpen}
        activeUser={activeUser}
        items={items}
        watchlist={stats.watchlist}
        swipes={swipes}
        onClose={() => setMatchOpen(false)}
        onVote={handleVoteSwipe}
        onUndo={handleUndoSwipe}
        onResetTonight={handleResetTonightSwipes}
        onOpenDetail={setDetailItem}
        onEnsureWatchlist={handleEnsureWatchlist}
      />

      <DetailModal
        item={detailItem}
        saved={detailItem ? getSaved(detailItem.media_type, detailItem.tmdb_id) : null}
        activeUser={activeUser}
        onClose={() => setDetailItem(null)}
        onToggleClaudio={toggleClaudio}
        onToggleEusebia={toggleEusebia}
        onToggleWatchlist={toggleWatchlist}
        onUpdateField={upsert}
        onSetRating={setRating}
        onSearchPerson={handleSearchPerson}
      />

      <PickerModal
        open={pickerOpen}
        watchlist={stats.watchlist}
        onClose={() => setPickerOpen(false)}
        onOpenDetail={setDetailItem}
      />

      <SettingsModal
        open={settingsOpen}
        activeUser={activeUser}
        requirePassword={REQUIRE_PASSWORD}
        dataSource={dataSource}
        syncStatus={syncStatus}
        counts={{
          total: items.length,
          watchlist: stats.watchlistCount,
          watched: stats.watchedCount,
          discoverSwipes: swipes.filter((s) => s.mode === 'discover').length,
        }}
        onClose={() => setSettingsOpen(false)}
        onOpenGuide={() => setOnboardingOpen(true)}
        onSwitchProfile={() => setSwitchingProfile(true)}
        onLogout={handleLogout}
        onExportPersonal={handleExportPersonal}
        onExport={handleExport}
        onImport={handleImport}
        onClearWatchlist={handleClearWatchlist}
        onClearDiary={handleClearDiary}
        onClearDiscoverSwipes={handleResetDiscoverSwipes}
        onClearAll={handleClearAll}
      />

      <OnboardingModal
        open={onboardingOpen}
        activeUser={activeUser}
        installPrompt={installPrompt}
        onInstall={handleInstallPwa}
        onClose={handleCloseOnboarding}
      />

      {toast && (
        <div className="pointer-events-none fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-white/15 bg-[#181c28]/95 px-4 py-2.5 text-sm font-medium text-white shadow-2xl md:bottom-6">
          {toast}
        </div>
      )}
    </div>
  );
}
