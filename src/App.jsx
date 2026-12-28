import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Film,
  Sparkles,
  Search,
  Bookmark,
  BookOpen,
  Settings,
  Dices,
  RefreshCw,
  X,
  Eye,
  ChevronLeft,
  ChevronRight,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import { MOODS, USER_A, USER_B } from './data/seed.js';
import {
  clearAllCloud,
  connectCloud,
  deleteItemsCloud,
  itemKey,
  loadLocalItems,
  normalizeItem,
  persistItemCloud,
  saveLocalItems,
} from './lib/store.js';
import {
  discoverByMood,
  getDetails,
  getRecommendations,
  searchMulti,
} from './lib/tmdb.js';
import MediaCard, { getWatchBadge } from './components/MediaCard.jsx';
import Poster from './components/Poster.jsx';
import StarRating from './components/StarRating.jsx';
import DetailModal from './components/DetailModal.jsx';
import PickerModal from './components/PickerModal.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import ProfileGate from './components/ProfileGate.jsx';
import OnboardingModal from './components/OnboardingModal.jsx';
import AmbientSymbols from './components/AmbientSymbols.jsx';

const PROFILE_KEY = 'cinematch_active_profile';
const AUTH_KEY = 'cinematch_auth_ok';
const ONBOARDING_KEY = 'cinematch_onboarding_done';
const REQUIRE_PASSWORD = false; // Imposta true per riattivare la password "cinema"
const HOME_SYMBOLS = ['🎈', '🪴', '🌱', '☀️', '🎬', '🍿', '📽️', '▶️'];

export default function App() {
  const [activeUser, setActiveUser] = useState(
    () => localStorage.getItem(PROFILE_KEY) || null
  );
  const [isUnlocked, setIsUnlocked] = useState(
    () => localStorage.getItem(AUTH_KEY) === '1'
  );
  const [switchingProfile, setSwitchingProfile] = useState(false);

  const [items, setItems] = useState(() => loadLocalItems());
  const [syncStatus, setSyncStatus] = useState({ mode: 'local', label: 'Locale' });
  const [dataSource, setDataSource] = useState('local'); // 'local' | 'proxy' | 'direct'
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
  const [exploreLoading, setExploreLoading] = useState(false);
  const [exploreFilter, setExploreFilter] = useState('all'); // 'all' | 'hideBoth' | 'unseenByMe'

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
  const hydratedRef = useRef(new Set());
  const recsRailRef = useRef(null);
  const moodRailRef = useRef(null);
  const searchInputRef = useRef(null);

  const openQuickSearch = () => {
    setActiveTab('explore');
    setTimeout(() => searchInputRef.current?.focus(), 60);
  };

  const scrollRecs = (dir) => {
    recsRailRef.current?.scrollBy({ left: dir * 560, behavior: 'smooth' });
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

  // Supabase Realtime listener
  const reconnectCloud = useCallback(() => {
    unsubRef.current();
    unsubRef.current = connectCloud(
      (cloudItems) => setItems(cloudItems),
      (st) => setSyncStatus(st)
    );
  }, []);

  useEffect(() => {
    reconnectCloud();
    return () => unsubRef.current();
  }, [reconnectCloud]);

  // Chiude le modali con il tasto Escape
  useEffect(() => {
    const onKey = (ev) => {
      if (ev.key !== 'Escape') return;
      if (detailItem) setDetailItem(null);
      else if (pickerOpen) setPickerOpen(false);
      else if (settingsOpen) setSettingsOpen(false);
      else if (onboardingOpen) {
        localStorage.setItem(ONBOARDING_KEY, '1');
        setOnboardingOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [detailItem, pickerOpen, settingsOpen, onboardingOpen]);

  // Cattura evento nativo PWA Install (Android/Chrome)
  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // Upsert helper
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
        !merged.diary_comment &&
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
    const becomesBoth = next && Boolean(saved?.watched_eusebia);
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
    const becomesBoth = next && Boolean(saved?.watched_claudio);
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

  // Fetch recommendations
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

  // Initial load for recs & explore
  useEffect(() => {
    refreshRecs();
  }, []);

  // Auto-idrata locandine mancanti sui titoli iniziali/salvati appena TMDB live è attivo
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
            upsert(it, {
              poster_path: full.poster_path,
              year: full.year || it.year,
            });
          }
        } catch {
          // ignora singolo fallimento
        }
      })
    );
  }, [dataSource, items, upsert]);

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
          setDataSource(res.source);
        }
      } catch (err) {
        console.error(err);
        if (!cancelled) {
          setExploreResults([]);
          setExploreTotalPages(1);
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
    if (exploreFilter === 'all') return exploreResults;
    return exploreResults.filter((item) => {
      const s = getSaved(item.media_type, item.tmdb_id);
      if (exploreFilter === 'hideBoth') {
        return !(s?.watched_claudio && s?.watched_eusebia);
      }
      if (exploreFilter === 'unseenByMe') {
        return activeUser === 'eusebia' ? !s?.watched_eusebia : !s?.watched_claudio;
      }
      return true;
    });
  }, [exploreResults, exploreFilter, activeUser, getSaved]);

  const sortItems = (list, mode) => {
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
  };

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

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(items, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `cinematch-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const handleImport = (file) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) throw new Error('Formato non valido.');
        const normalized = parsed.map(normalizeItem);
        saveLocalItems(normalized);
        setItems(normalized);
        showToast('Backup importato!');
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
    { id: 'home', label: 'Per Voi', short: 'Per Voi', icon: Sparkles },
    { id: 'explore', label: 'Esplora & Cerca', short: 'Esplora', icon: Search },
    { id: 'watchlist', label: 'In Programma', short: 'Programma', icon: Bookmark, count: stats.watchlistCount },
    { id: 'diary', label: 'Visti & Diario', short: 'Diario', icon: BookOpen, count: stats.watchedCount },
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
    <div className="relative min-h-screen overflow-x-hidden pb-24 md:pb-12">
      {/* Ambient cinema glow */}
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
                CineMatch
              </span>
              <span className="block text-[11px] text-zinc-400">
                {USER_A} &amp; {USER_B}
              </span>
            </span>
          </button>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.04] p-1 md:flex">
            {navItems.map((nav) => {
              const active = activeTab === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => setActiveTab(nav.id)}
                  className={`flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                    active
                      ? 'bg-[#1e2230] text-white shadow'
                      : 'text-zinc-400 hover:text-zinc-100'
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
            <button
              type="button"
              onClick={() => setSwitchingProfile(true)}
              title="Cambia profilo"
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition hover:brightness-110 ${
                activeUser === 'eusebia'
                  ? 'border-amber-400/40 bg-amber-400/15 text-amber-200'
                  : 'border-sky-400/40 bg-sky-500/15 text-sky-200'
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              {activeName}
            </button>
            <span className="hidden items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-zinc-300 sm:inline-flex">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  syncStatus.mode === 'cloud'
                    ? 'bg-emerald-400'
                    : syncStatus.mode === 'error'
                    ? 'bg-red-400'
                    : 'bg-amber-400'
                }`}
              />
              {syncStatus.label}
            </span>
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
        {/* Banner anteprima */}
        {dataSource === 'local' && !bannerDismissed && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/35 bg-gradient-to-r from-amber-400/15 to-amber-500/5 px-4 py-3 text-sm text-amber-100">
            <p className="max-w-3xl text-xs sm:text-sm">
              <strong>Modalità anteprima attiva:</strong> stai esplorando il catalogo locale. Imposta{' '}
              <code className="rounded bg-black/30 px-1.5 py-0.5 text-xs">TMDB_API_KEY</code> su Vercel o clicca{' '}
              <strong>Configura TMDB</strong> per avere locandine HD, trame e consigli live in italiano.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="cursor-pointer rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-amber-300"
              >
                Configura TMDB
              </button>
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
          </div>
        )}

        {/* TAB 1: PER VOI */}
        {activeTab === 'home' && (
          <div className="animate-fade-in-up space-y-10">
            <section className="relative grid gap-6 overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#171a26] via-[#12141e] to-[#0f1119] p-6 shadow-[0_18px_48px_rgba(0,0,0,0.45)] md:grid-cols-[1.5fr_1fr] md:items-center md:p-9">
              <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-amber-400/15 blur-3xl" />
              <div aria-hidden="true" className="pointer-events-none absolute right-5 top-3 hidden select-none items-center gap-2 text-lg opacity-20 md:flex">
                <span>☀️</span>
                <span>🎈</span>
                <span>📽️</span>
              </div>
              <div className="relative z-10">
                <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-400">
                  Serata cinema
                </span>
                <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                  Ciao {activeName}, cosa guardiamo? <span className="inline-block" aria-hidden="true">{heroSymbol}</span>
                </h1>
                <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base">
                  Sfoglia i consigli pensati per voi due oppure lascia decidere alla sorte tra i titoli in programma.
                </p>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 px-5 py-3 text-sm font-bold text-zinc-950 shadow-lg shadow-amber-500/25 transition hover:brightness-105 active:scale-95"
                  >
                    <Dices className="h-4 w-4" />
                    Pesca a sorte!
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('explore')}
                    className="cursor-pointer rounded-2xl border border-white/15 bg-white/[0.06] px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/[0.12]"
                  >
                    Cerca un titolo
                  </button>
                </div>
              </div>

              <div className="relative z-10 grid grid-cols-3 gap-2.5">
                {[
                  {
                    label: 'In programma',
                    val: stats.watchlistCount,
                    tone: 'text-amber-300',
                    hover: 'hover:border-amber-400/40 hover:bg-amber-400/[0.08]',
                    title: 'Apri la lista In programma',
                    onClick: () => setActiveTab('watchlist'),
                  },
                  {
                    label: 'Visti da entrambi',
                    val: stats.both,
                    tone: 'text-emerald-300',
                    hover: 'hover:border-emerald-400/40 hover:bg-emerald-500/[0.08]',
                    title: 'Apri i titoli visti da entrambi',
                    onClick: () => {
                      setDiaryFilter('both');
                      setActiveTab('diary');
                    },
                  },
                  {
                    label: 'Visto da uno',
                    val: stats.one,
                    tone: 'text-sky-300',
                    hover: 'hover:border-sky-400/40 hover:bg-sky-500/[0.08]',
                    title: 'Apri i titoli visti solo da uno',
                    onClick: () => {
                      setDiaryFilter('one');
                      setActiveTab('diary');
                    },
                  },
                ].map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    title={s.title}
                    onClick={s.onClick}
                    className={`cursor-pointer rounded-2xl border border-white/[0.08] bg-white/[0.04] px-2 py-4 text-center transition duration-200 hover:-translate-y-0.5 active:scale-95 ${s.hover}`}
                  >
                    <div className={`font-display text-2xl font-bold sm:text-3xl ${s.tone}`}>
                      {s.val}
                    </div>
                    <div className="mt-1 text-[11px] leading-tight text-zinc-400">{s.label}</div>
                  </button>
                ))}
              </div>
            </section>

            {/* Consigliati */}
            <section>
              <div className="mb-3.5 flex items-end justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    Consigliati in base ai vostri gusti
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-400 sm:text-sm">
                    {recs.seedTitles.length > 0
                      ? `Ispirati a: ${recs.seedTitles.join(' • ')}`
                      : 'Generati dai titoli che avete segnato come visti o in programma'}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => scrollRecs(-1)}
                    aria-label="Scorri consigliati a sinistra"
                    className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:bg-white/[0.1] hover:text-white md:inline-flex"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollRecs(1)}
                    aria-label="Scorri consigliati a destra"
                    className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:bg-white/[0.1] hover:text-white md:inline-flex"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => refreshRecs(true)}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:bg-white/[0.06] hover:text-white"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Aggiorna
                  </button>
                </div>
              </div>
              <div
                ref={recsRailRef}
                onWheel={(e) => {
                  const el = recsRailRef.current;
                  if (!el || el.scrollWidth <= el.clientWidth) return;
                  if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                    el.scrollLeft += e.deltaY;
                  }
                }}
                className="no-scrollbar flex items-stretch gap-3.5 overflow-x-auto pb-2"
              >
                {recs.items.map((item) => (
                  <div key={`${item.media_type}_${item.tmdb_id}`} className="flex w-[164px] shrink-0 sm:w-[186px]">
                    <MediaCard
                      item={item}
                      saved={getSaved(item.media_type, item.tmdb_id)}
                      activeUser={activeUser}
                      onOpen={setDetailItem}
                      onToggleClaudio={toggleClaudio}
                      onToggleEusebia={toggleEusebia}
                      onToggleWatchlist={toggleWatchlist}
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* Pronti per stasera */}
            <section>
              <div className="mb-3.5 flex items-end justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">Pronti per stasera</h2>
                  <p className="mt-0.5 text-xs text-zinc-400 sm:text-sm">
                    I titoli già approvati nella vostra lista In programma
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('watchlist')}
                  className="cursor-pointer text-xs font-semibold text-amber-400 hover:underline"
                >
                  Vedi tutti →
                </button>
              </div>
              {stats.watchlist.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-10 text-center">
                  <div className="text-3xl">🌱</div>
                  <p className="mt-2 font-display text-lg font-semibold">Nessun titolo in programma</p>
                  <p className="mt-1 text-sm text-zinc-400">
                    Aggiungete il primo film o serie TV per far crescere la vostra lista.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {stats.watchlist.slice(0, 10).map((item) => (
                    <MediaCard
                      key={`${item.media_type}_${item.tmdb_id}`}
                      item={item}
                      saved={item}
                      activeUser={activeUser}
                      onOpen={setDetailItem}
                      onToggleClaudio={toggleClaudio}
                      onToggleEusebia={toggleEusebia}
                      onToggleWatchlist={toggleWatchlist}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 2: ESPLORA & CERCA */}
        {activeTab === 'explore' && (
          <div className="animate-fade-in-up space-y-4">
            <div>
              <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                Esplora &amp; Cerca
              </h1>
              <p className="mt-1 text-sm text-zinc-400">
                Cerca film e serie TV in un&apos;unica barra oppure scegli un mood per lasciarti ispirare.
              </p>
            </div>

            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={exploreQuery}
                  onChange={(e) => setExploreQuery(e.target.value)}
                  placeholder="Cerca film, serie TV, regista o attore..."
                  className="w-full rounded-2xl border border-white/15 bg-[#141722] py-3 pl-10 pr-10 text-sm text-white outline-none transition placeholder:text-zinc-500 focus:border-amber-400/50 focus:ring-2 focus:ring-amber-400/15"
                />
                {exploreQuery && (
                  <button
                    type="button"
                    onClick={() => setExploreQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-full bg-white/10 p-1 text-zinc-300 hover:bg-white/20"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>

              <div className="inline-flex shrink-0 rounded-2xl border border-white/[0.08] bg-[#141722] p-1">
                {[
                  { id: 'all', label: 'Tutti', title: 'Mostra tutti i risultati' },
                  {
                    id: 'hideBoth',
                    label: 'Escludi visti da entrambi',
                    title: `Nasconde solo i titoli già visti sia da ${USER_A} che da ${USER_B}`,
                  },
                  {
                    id: 'unseenByMe',
                    label: 'Non visti da me',
                    title: `Mostra solo i titoli che ${activeName} non ha ancora visto`,
                  },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    title={f.title}
                    onClick={() => setExploreFilter(f.id)}
                    className={`cursor-pointer whitespace-nowrap rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition ${
                      exploreFilter === f.id
                        ? 'bg-[#202536] text-amber-300'
                        : 'text-zinc-400 hover:text-zinc-100'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <div
                ref={moodRailRef}
                onWheel={(e) => {
                  const el = moodRailRef.current;
                  if (!el || el.scrollWidth <= el.clientWidth) return;
                  if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                    el.scrollLeft += e.deltaY;
                  }
                }}
                className="no-scrollbar flex flex-1 gap-2 overflow-x-auto pb-1"
              >
                {MOODS.map((m) => {
                  const active = !exploreQuery && exploreMood === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setExploreQuery('');
                        setExploreMood(m.id);
                      }}
                      className={`cursor-pointer whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
                          : 'border-white/10 bg-[#141722] text-zinc-400 hover:border-white/20 hover:text-zinc-100'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
              <div className="mb-1 flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => moodRailRef.current?.scrollBy({ left: -320, behavior: 'smooth' })}
                  aria-label="Scorri tag a sinistra"
                  className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-[#141722] text-zinc-300 transition hover:bg-white/[0.1] hover:text-white md:inline-flex"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => moodRailRef.current?.scrollBy({ left: 320, behavior: 'smooth' })}
                  aria-label="Scorri tag a destra"
                  className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-[#141722] text-zinc-300 transition hover:bg-white/[0.1] hover:text-white md:inline-flex"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowFilters((s) => !s)}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                    showFilters || activeAdvancedFiltersCount > 0
                      ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
                      : 'border-white/10 bg-[#141722] text-zinc-300 hover:border-white/20'
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>Filtri</span>
                  {activeAdvancedFiltersCount > 0 && (
                    <span className="rounded-full bg-amber-400 px-1.5 text-[10px] font-bold text-zinc-950">
                      {activeAdvancedFiltersCount}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {showFilters && !exploreQuery.trim() && (
              <div className="animate-fade-in-up flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#141722] p-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                    Decennio
                  </span>
                  {[
                    { id: 'all', label: 'Tutti' },
                    { id: '2020s', label: 'Anni ’20' },
                    { id: '2010s', label: '2010s' },
                    { id: '2000s', label: '2000s' },
                    { id: '1990s', label: 'Anni ’90' },
                    { id: 'classici', label: 'Classici' },
                  ].map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setExploreDecade(d.id)}
                      className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                        exploreDecade === d.id
                          ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
                          : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:text-zinc-100'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={exploreSortBy}
                    onChange={(e) => setExploreSortBy(e.target.value)}
                    aria-label="Ordina risultati"
                    className="cursor-pointer rounded-xl border border-white/10 bg-[#0e1017] px-3 py-1.5 text-xs font-semibold text-zinc-200 outline-none focus:border-amber-400/50"
                  >
                    <option value="popularity.desc">Ordina: Popolarità</option>
                    <option value="vote_average.desc">Ordina: Voto più alto</option>
                    <option value="primary_release_date.desc">Ordina: Più recenti</option>
                  </select>
                  {activeAdvancedFiltersCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setExploreDecade('all');
                        setExploreSortBy('popularity.desc');
                      }}
                      className="cursor-pointer text-[11px] font-semibold text-amber-400 hover:underline"
                    >
                      Azzera
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
              <span>
                {exploreLoading
                  ? 'Ricerca in corso…'
                  : `${filteredExplore.length} titoli • ${sourceLabel}`}
              </span>
              {!exploreLoading && matchedPerson && exploreQuery.trim() && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                  🎬 {matchedPerson.role} {matchedPerson.name}
                </span>
              )}
            </div>

            {!exploreLoading && filteredExplore.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-12 text-center">
                <div className="text-3xl">🔎</div>
                <p className="mt-2 font-display text-lg font-semibold">Nessun risultato trovato</p>
                <p className="mt-1 text-sm text-zinc-400">
                  Prova un&apos;altra ricerca o disattiva il filtro dei titoli già visti da entrambi.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {filteredExplore.map((item) => (
                    <MediaCard
                      key={`${item.media_type}_${item.tmdb_id}`}
                      item={item}
                      saved={getSaved(item.media_type, item.tmdb_id)}
                      activeUser={activeUser}
                      onOpen={setDetailItem}
                      onToggleClaudio={toggleClaudio}
                      onToggleEusebia={toggleEusebia}
                      onToggleWatchlist={toggleWatchlist}
                    />
                  ))}
                </div>
                {explorePage < exploreTotalPages && !exploreLoading && (
                  <div className="flex justify-center pt-4">
                    <button
                      type="button"
                      disabled={loadingMore}
                      onClick={handleLoadMore}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-white/15 bg-[#141722] px-6 py-2.5 text-sm font-semibold text-zinc-100 transition hover:border-amber-400/40 hover:bg-[#1e2230] disabled:opacity-50"
                    >
                      {loadingMore ? 'Caricamento…' : 'Carica altri titoli'}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* TAB 3: IN PROGRAMMA */}
        {activeTab === 'watchlist' && (
          <div className="animate-fade-in-up space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                  In Programma
                </h1>
                <p className="mt-1 text-sm text-zinc-400">
                  La vostra watchlist condivisa, con note libere per ricordarvi perché l&apos;avete salvato.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={openQuickSearch}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/[0.12]"
                >
                  <Plus className="h-4 w-4" /> Aggiungi titolo
                </button>
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 px-4 py-2 text-xs font-bold text-zinc-950 shadow-lg shadow-amber-500/20"
                >
                  <Dices className="h-4 w-4" /> Pesca a sorte!
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-2xl border border-white/[0.08] bg-[#141722] p-1">
                {[
                  { id: 'movie', label: 'Film', count: stats.wlMovies },
                  { id: 'tv', label: 'Serie TV', count: stats.wlTv },
                ].map((t) => {
                  const active = wlType === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setWlType(t.id)}
                      className={`flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                        active ? 'bg-[#202536] text-white' : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {t.label}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          active ? 'bg-amber-400/20 text-amber-300' : 'bg-white/10 text-zinc-300'
                        }`}
                      >
                        {t.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <select
                value={wlSort}
                onChange={(e) => setWlSort(e.target.value)}
                aria-label="Ordina lista"
                className="cursor-pointer rounded-xl border border-white/10 bg-[#141722] px-3 py-2 text-xs font-semibold text-zinc-200 outline-none focus:border-amber-400/50"
              >
                <option value="recent">Ordina: Recenti</option>
                <option value="year">Ordina: Anno</option>
                <option value="az">Ordina: A–Z</option>
              </select>
            </div>

            {watchlistItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-12 text-center">
                <div className="text-3xl">📌</div>
                <p className="mt-2 font-display text-lg font-semibold">
                  Ancora {wlType === 'tv' ? 'nessuna serie TV' : 'nessun film'} qui
                </p>
                <p className="mt-1 text-sm text-zinc-400">
                  Aggiungi un titolo dalla scheda Esplora usando il segnalibro.
                </p>
              </div>
            ) : (
              <div className="grid gap-3.5 md:grid-cols-2">
                {watchlistItems.map((item) => {
                  const badge = getWatchBadge(item);
                  const both = item.watched_claudio && item.watched_eusebia;
                  return (
                    <article
                      key={`${item.media_type}_${item.tmdb_id}`}
                      className="grid grid-cols-[90px_1fr] gap-3.5 rounded-2xl border border-white/[0.08] bg-[#141722] p-3 transition hover:border-white/20"
                    >
                      <button
                        type="button"
                        onClick={() => setDetailItem(item)}
                        className="aspect-[2/3] w-[90px] cursor-pointer overflow-hidden rounded-xl bg-[#0e1017]"
                      >
                        <Poster item={item} compact />
                      </button>
                      <div className="flex min-w-0 flex-col gap-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => setDetailItem(item)}
                              className="truncate font-display text-base font-bold text-white hover:text-amber-300"
                            >
                              {item.title}
                            </button>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
                              <span>{item.year || '—'}</span>
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.className}`}
                              >
                                {badge.text}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleWatchlist(item)}
                            title="Rimuovi da In programma"
                            className="cursor-pointer rounded-lg border border-white/10 p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <textarea
                          rows={2}
                          defaultValue={item.note}
                          onBlur={(e) => {
                            const val = e.target.value.trim();
                            if (val !== item.note) upsert(item, { note: val }, 'Nota salvata');
                          }}
                          placeholder="Nota condivisa prima di vederlo (es. Lo guardiamo domenica…)"
                          className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400/50"
                        />

                        <div className="mt-auto grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleClaudio(item)}
                            className={`flex cursor-pointer items-center justify-center gap-1 rounded-lg border py-1.5 text-[11px] font-semibold transition ${
                              both
                                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                                : item.watched_claudio
                                ? 'border-sky-400/40 bg-sky-500/15 text-sky-300'
                                : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            {item.watched_claudio && <Eye className="h-3 w-3" />}
                            {item.watched_claudio ? 'Visto' : 'Non visto'} · {USER_A}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleEusebia(item)}
                            className={`flex cursor-pointer items-center justify-center gap-1 rounded-lg border py-1.5 text-[11px] font-semibold transition ${
                              both
                                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                                : item.watched_eusebia
                                ? 'border-orange-400/40 bg-orange-500/15 text-orange-300'
                                : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            {item.watched_eusebia && <Eye className="h-3 w-3" />}
                            {item.watched_eusebia ? 'Visto' : 'Non visto'} · {USER_B}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: VISTI & DIARIO */}
        {activeTab === 'diary' && (
          <div className="animate-fade-in-up space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                  Visti &amp; Diario
                </h1>
                <p className="mt-1 text-sm text-zinc-400">
                  L&apos;archivio di ciò che avete visto insieme o da soli, con doppio voto a stelline e ricordo della serata.
                </p>
              </div>
              <button
                type="button"
                onClick={openQuickSearch}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/[0.12]"
              >
                <Plus className="h-4 w-4" /> Segna già visto
              </button>
            </div>

            {stats.watchedCount > 0 && (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-2xl border border-white/[0.08] bg-[#141722] px-4 py-3">
                  <div className="text-[11px] text-zinc-400">Visti da entrambi</div>
                  <div className="mt-0.5 font-display text-xl font-bold text-emerald-300">
                    {stats.both}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-[#141722] px-4 py-3">
                  <div className="text-[11px] text-zinc-400">Media {USER_A}</div>
                  <div className="mt-0.5 font-display text-xl font-bold text-sky-300">
                    {diaryStats.avgClaudio === '—' ? '—' : `★ ${diaryStats.avgClaudio}`}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-[#141722] px-4 py-3">
                  <div className="text-[11px] text-zinc-400">Media {USER_B}</div>
                  <div className="mt-0.5 font-display text-xl font-bold text-amber-300">
                    {diaryStats.avgEusebia === '—' ? '—' : `★ ${diaryStats.avgEusebia}`}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-[#141722] px-4 py-3">
                  <div className="text-[11px] text-zinc-400">Top insieme</div>
                  <div className="mt-0.5 truncate font-display text-sm font-bold text-white">
                    {diaryStats.favorite ? diaryStats.favorite.title : '—'}
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                {[
                  { id: 'all', label: 'Tutti' },
                  { id: 'both', label: '🟢 Visti da entrambi' },
                  { id: 'one', label: '👀 Visto da uno' },
                  { id: 'claudio', label: `🔵 Solo ${USER_A}` },
                  { id: 'eusebia', label: `🟠 Solo ${USER_B}` },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setDiaryFilter(f.id)}
                    className={`cursor-pointer whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                      diaryFilter === f.id
                        ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
                        : 'border-white/10 bg-[#141722] text-zinc-400 hover:text-zinc-100'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <select
                value={diarySort}
                onChange={(e) => setDiarySort(e.target.value)}
                aria-label="Ordina diario"
                className="cursor-pointer rounded-xl border border-white/10 bg-[#141722] px-3 py-1.5 text-xs font-semibold text-zinc-200 outline-none focus:border-amber-400/50"
              >
                <option value="recent">Ordina: Recenti</option>
                <option value="rating">Ordina: Voto</option>
                <option value="year">Ordina: Anno</option>
                <option value="az">Ordina: A–Z</option>
              </select>
            </div>

            {diaryItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-12 text-center">
                <div className="text-3xl">📖</div>
                <p className="mt-2 font-display text-lg font-semibold">Nessun titolo in questa vista</p>
                <p className="mt-1 text-sm text-zinc-400">
                  Segna un film o una serie come visto per iniziare il vostro diario.
                </p>
              </div>
            ) : (
              <div className="grid gap-3.5 md:grid-cols-2">
                {diaryItems.map((item) => {
                  const badge = getWatchBadge(item);
                  const isBoth = item.watched_claudio && item.watched_eusebia;
                  return (
                    <article
                      key={`${item.media_type}_${item.tmdb_id}`}
                      className="grid grid-cols-[90px_1fr] gap-3.5 rounded-2xl border border-white/[0.08] bg-[#141722] p-3"
                    >
                      <button
                        type="button"
                        onClick={() => setDetailItem(item)}
                        className="aspect-[2/3] w-[90px] cursor-pointer overflow-hidden rounded-xl bg-[#0e1017]"
                      >
                        <Poster item={item} compact />
                      </button>
                      <div className="flex min-w-0 flex-col gap-2">
                        <div>
                          <button
                            type="button"
                            onClick={() => setDetailItem(item)}
                            className="truncate font-display text-base font-bold text-white hover:text-amber-300"
                          >
                            {item.title}
                          </button>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
                            <span>{item.media_type === 'tv' ? 'Serie TV' : 'Film'}</span>
                            <span>• {item.year || '—'}</span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.className}`}
                            >
                              {badge.text}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          {activeUser === 'eusebia' ? (
                            <>
                              <StarRating
                                label={`Voto ${USER_B} (tu)`}
                                value={item.rating_eusebia}
                                onChange={(val) => setRating(item, 'eusebia', val)}
                              />
                              <StarRating
                                label={`Voto ${USER_A}`}
                                value={item.rating_claudio}
                                onChange={(val) => setRating(item, 'claudio', val)}
                              />
                            </>
                          ) : (
                            <>
                              <StarRating
                                label={`Voto ${USER_A} (tu)`}
                                value={item.rating_claudio}
                                onChange={(val) => setRating(item, 'claudio', val)}
                              />
                              <StarRating
                                label={`Voto ${USER_B}`}
                                value={item.rating_eusebia}
                                onChange={(val) => setRating(item, 'eusebia', val)}
                              />
                            </>
                          )}
                        </div>

                        <textarea
                          rows={2}
                          defaultValue={item.diary_comment}
                          onBlur={(e) => {
                            const val = e.target.value.trim();
                            if (val !== item.diary_comment) {
                              upsert(item, { diary_comment: val }, 'Commento salvato');
                            }
                          }}
                          placeholder={
                            isBoth
                              ? 'Commento / ricordo condiviso dopo la visione…'
                              : 'Commento dopo la visione (es. te lo consiglio…)…'
                          }
                          className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-amber-400/50"
                        />
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="relative z-10 mx-auto max-w-6xl px-4 pb-6 pt-2 text-center text-[11px] tracking-wide text-zinc-500">
        CineMatch · {USER_A} &amp; {USER_B}
      </footer>

      {/* Mobile Bottom Nav */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid h-[68px] grid-cols-4 border-t border-white/[0.08] bg-[#0b0c10]/90 backdrop-blur-xl md:hidden">
        {navItems.map((nav) => {
          const Icon = nav.icon;
          const active = activeTab === nav.id;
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
              {nav.id === 'watchlist' && stats.watchlistCount > 0 && (
                <span className="absolute right-[calc(50%-20px)] top-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-extrabold text-zinc-950">
                  {stats.watchlistCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Modals */}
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
        }}
        onClose={() => setSettingsOpen(false)}
        onOpenGuide={() => setOnboardingOpen(true)}
        onSwitchProfile={() => setSwitchingProfile(true)}
        onLogout={handleLogout}
        onExport={handleExport}
        onImport={handleImport}
        onClearWatchlist={handleClearWatchlist}
        onClearDiary={handleClearDiary}
        onClearAll={handleClearAll}
      />

      <OnboardingModal
        open={onboardingOpen}
        activeUser={activeUser}
        installPrompt={installPrompt}
        onInstall={handleInstallPwa}
        onClose={handleCloseOnboarding}
      />

      {/* Toast */}
      {toast && (
        <div className="pointer-events-none fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-white/15 bg-[#181c28]/95 px-4 py-2.5 text-sm font-medium text-white shadow-2xl md:bottom-6">
          {toast}
        </div>
      )}
    </div>
  );
}
