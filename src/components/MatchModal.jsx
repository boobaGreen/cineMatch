import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Heart,
  RotateCcw,
  Info,
  Sparkles,
  Bookmark,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import Poster from './Poster.jsx';
import { discoverByMood, getRecommendations } from '../lib/tmdb.js';
import { USER_A, USER_B } from '../data/seed.js';

const DISCOVER_THEMES = [
  { id: 'forYou', label: '✨ Per Voi' },
  { id: 'trending', label: '🔥 Tendenze' },
  { id: 'leggero', label: '☀️ Leggero' },
  { id: 'romantico', label: '❤️ Romantico' },
  { id: 'thriller', label: '🕵️ Thriller' },
  { id: 'francese', label: '🇫🇷 Francese' },
  { id: 'italiano', label: '🇮🇹 Italiano' },
  { id: 'corto', label: '⏱️ Sotto 1h40m' },
  { id: 'serie', label: '📺 Serie TV' },
];

export default function MatchModal({
  open,
  activeUser,
  items,
  watchlist,
  swipes,
  onClose,
  onVote,
  onUndo,
  onResetTonight,
  onOpenDetail,
  onEnsureWatchlist,
}) {
  const [mode, setMode] = useState('tonight'); // 'tonight' | 'discover' | 'matches'
  const [theme, setTheme] = useState('forYou');
  const [discoverDeck, setDiscoverDeck] = useState([]);
  const [discoverPage, setDiscoverPage] = useState(1);
  const [discoverLoading, setDiscoverLoading] = useState(false);
  const [lastSwipe, setLastSwipe] = useState(null);
  const [celebration, setCelebration] = useState(null);

  // Drag / swipe state
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef(null);
  const themeRailRef = useRef(null);

  const otherUser = activeUser === 'eusebia' ? 'claudio' : 'eusebia';
  const otherName = activeUser === 'eusebia' ? USER_A : USER_B;

  const existingItemKeys = useMemo(
    () => new Set(items.map((i) => `${i.media_type}_${i.tmdb_id}`)),
    [items]
  );

  // Carica mazzo TMDB per modalità "Scopri nuovi"
  useEffect(() => {
    if (!open || mode !== 'discover') return;
    let cancelled = false;
    setDiscoverLoading(true);
    setDiscoverPage(1);

    const load =
      theme === 'forYou'
        ? getRecommendations(
            items.filter((i) => i.watched_claudio || i.watched_eusebia || i.watchlist),
            { shuffle: false, limit: 20 }
          )
        : discoverByMood(theme, { page: 1 });

    load
      .then((res) => {
        if (!cancelled) setDiscoverDeck(res.items || []);
      })
      .catch(() => {
        if (!cancelled) setDiscoverDeck([]);
      })
      .finally(() => {
        if (!cancelled) setDiscoverLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, mode, theme]);

  // Helper swipes per modalità corrente
  const swipeLookup = useMemo(() => {
    const map = new Map();
    swipes.forEach((s) => {
      map.set(`${s.user_id}_${s.mode}_${s.media_type}_${s.tmdb_id}`, s);
    });
    return map;
  }, [swipes]);

  // Mazzo ordinato in modo DETERMINISTICO (identico per Claudio ed Eusebia!)
  const tonightQueue = useMemo(() => {
    return [...watchlist]
      .sort((a, b) => (a.title || '').localeCompare(b.title || '', 'it'))
      .filter((it) => !swipeLookup.has(`${activeUser}_tonight_${it.media_type}_${it.tmdb_id}`));
  }, [watchlist, swipeLookup, activeUser]);

  const discoverQueue = useMemo(() => {
    return discoverDeck.filter((it) => {
      const key = `${it.media_type}_${it.tmdb_id}`;
      if (existingItemKeys.has(key)) return false;
      return !swipeLookup.has(`${activeUser}_discover_${key}`);
    });
  }, [discoverDeck, existingItemKeys, swipeLookup, activeUser]);

  // Carica pagina 2 automaticamente se il mazzo discover scende sotto 3 titoli (solo temi standard TMDB)
  useEffect(() => {
    if (!open || mode !== 'discover' || theme === 'forYou' || discoverLoading) return;
    if (discoverQueue.length <= 2 && discoverDeck.length > 0 && discoverPage < 4) {
      const nextPage = discoverPage + 1;
      setDiscoverPage(nextPage);
      discoverByMood(theme, { page: nextPage })
        .then((res) => {
          setDiscoverDeck((prev) => {
            const seen = new Set(prev.map((i) => `${i.media_type}_${i.tmdb_id}`));
            const added = (res.items || []).filter((i) => !seen.has(`${i.media_type}_${i.tmdb_id}`));
            return [...prev, ...added];
          });
        })
        .catch(() => {});
    }
  }, [open, mode, discoverQueue.length, discoverDeck.length, discoverPage, discoverLoading, theme]);

  // Tutti i match (entrambi hanno votato `yes` nella stessa modalità)
  const allMatches = useMemo(() => {
    const result = [];
    const seen = new Set();
    swipes.forEach((s) => {
      if (s.vote !== 'yes' || s.user_id !== activeUser) return;
      const other = swipeLookup.get(`${otherUser}_${s.mode}_${s.media_type}_${s.tmdb_id}`);
      if (other?.vote === 'yes') {
        const key = `${s.mode}_${s.media_type}_${s.tmdb_id}`;
        if (!seen.has(key)) {
          seen.add(key);
          result.push(s);
        }
      }
    });
    return result.sort((a, b) => (b.updated_at || 0) - (a.updated_at || 0));
  }, [swipes, swipeLookup, activeUser, otherUser]);

  const currentQueue = mode === 'discover' ? discoverQueue : tonightQueue;
  const activeCard = currentQueue[0] || null;
  const nextCard = currentQueue[1] || null;

  const commitVote = (card, vote) => {
    if (!card || (mode !== 'tonight' && mode !== 'discover')) return;
    setDragX(0);
    setIsDragging(false);
    setLastSwipe({ mode, item: card });
    onVote(card, mode, vote);

    if (vote === 'yes') {
      const otherSwipe = swipeLookup.get(`${otherUser}_${mode}_${card.media_type}_${card.tmdb_id}`);
      if (otherSwipe?.vote === 'yes') {
        setCelebration({ item: card, mode });
        if (mode === 'discover') {
          onEnsureWatchlist(card);
        }
      }
    }
  };

  const handleUndo = () => {
    if (!lastSwipe) return;
    onUndo(lastSwipe.mode, lastSwipe.item);
    setLastSwipe(null);
  };

  // Frecce tastiera ← / → su desktop
  useEffect(() => {
    if (!open || celebration || (mode !== 'tonight' && mode !== 'discover')) return;
    const onKey = (ev) => {
      if (!activeCard) return;
      if (ev.key === 'ArrowRight') commitVote(activeCard, 'yes');
      else if (ev.key === 'ArrowLeft') commitVote(activeCard, 'no');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, celebration, mode, activeCard]);

  if (!open) return null;

  // Pointer drag handlers (mouse + touch)
  const handlePointerDown = (e) => {
    if (!activeCard) return;
    dragStartRef.current = e.clientX;
    setIsDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const handlePointerMove = (e) => {
    if (!isDragging || dragStartRef.current === null) return;
    setDragX(e.clientX - dragStartRef.current);
  };
  const handlePointerUp = () => {
    if (!isDragging) return;
    const dx = dragX;
    dragStartRef.current = null;
    setIsDragging(false);
    if (dx > 95) commitVote(activeCard, 'yes');
    else if (dx < -95) commitVote(activeCard, 'no');
    else setDragX(0);
  };

  const tilt = Math.max(-14, Math.min(14, dragX * 0.05));
  const yesOpacity = Math.max(0, Math.min(1, dragX / 90));
  const noOpacity = Math.max(0, Math.min(1, -dragX / 90));

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#0b0c10]/98 backdrop-blur-xl"
      role="dialog"
      aria-modal="true"
      aria-label="Match di coppia"
    >
      {/* Top bar */}
      <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-2 px-4 py-3.5">
        <div className="flex items-center gap-2">
          <span className="text-xl" aria-hidden="true">🎈</span>
          <h2 className="font-display text-lg font-extrabold text-white">Match di coppia</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Chiudi Match"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-zinc-200 hover:bg-white/[0.14]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Mode switcher */}
      <div className="mx-auto w-full max-w-md px-4">
        <div className="grid grid-cols-3 gap-1 rounded-2xl border border-white/[0.08] bg-[#141722] p-1">
          {[
            { id: 'tonight', label: 'Stasera quale?' },
            { id: 'discover', label: 'Scopri nuovi' },
            { id: 'matches', label: `Match (${allMatches.length})` },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setMode(m.id);
                setCelebration(null);
                setDragX(0);
              }}
              className={`cursor-pointer rounded-xl px-2 py-2 text-xs font-semibold transition ${
                mode === m.id
                  ? 'bg-[#22273a] text-amber-300 shadow'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Micro-spiegazione elegante della tab attiva */}
        <p className="mt-2.5 text-center text-[11px] leading-relaxed text-zinc-400">
          {mode === 'tonight' && (
            <>
              Voto segreto sui vostri <strong className="text-zinc-200">In programma</strong> · se entrambi mettete{' '}
              <span className="text-emerald-300">♥</span>, scatta il <strong className="text-amber-300">Match 🎈</strong> per stasera.
            </>
          )}
          {mode === 'discover' && (
            <>
              Titoli mai visti {theme === 'forYou' ? <>dai <strong className="text-zinc-200">vostri gusti</strong></> : <>da <strong className="text-zinc-200">TMDB</strong></>} · ogni{' '}
              <strong className="text-amber-300">Match 🎈</strong> va in <strong className="text-zinc-200">In programma</strong>.
            </>
          )}
          {mode === 'matches' && (
            <>
              Tutti i titoli su cui tu e <strong className="text-zinc-200">{otherName}</strong> avete messo{' '}
              <span className="text-emerald-300">♥</span>.
            </>
          )}
        </p>
      </div>

      {/* Discover theme chips */}
      {mode === 'discover' && (
        <div className="mx-auto mt-2.5 flex w-full max-w-2xl items-center gap-1.5 px-4">
          <button
            type="button"
            onClick={() => themeRailRef.current?.scrollBy({ left: -240, behavior: 'smooth' })}
            aria-label="Scorri temi a sinistra"
            className="hidden h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-[#141722] text-zinc-300 transition hover:bg-white/[0.1] hover:text-white md:inline-flex"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <div
            ref={themeRailRef}
            className="no-scrollbar flex min-w-0 flex-1 gap-1.5 overflow-x-auto pb-1"
          >
            {DISCOVER_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTheme(t.id)}
                className={`cursor-pointer whitespace-nowrap rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                  theme === t.id
                    ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
                    : 'border-white/10 bg-[#141722] text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => themeRailRef.current?.scrollBy({ left: 240, behavior: 'smooth' })}
            aria-label="Scorri temi a destra"
            className="hidden h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-[#141722] text-zinc-300 transition hover:bg-white/[0.1] hover:text-white md:inline-flex"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Main content */}
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-4">
        {celebration ? (
          <div className="animate-fade-in-up flex w-full flex-col items-center rounded-3xl border border-amber-400/40 bg-gradient-to-b from-amber-400/15 to-[#141722] p-6 text-center shadow-[0_24px_70px_rgba(245,184,65,0.2)]">
            <div className="text-4xl">🎈</div>
            <h3 className="mt-2 font-display text-3xl font-extrabold text-amber-300">
              È un Match!
            </h3>
            <p className="mt-1 text-sm text-zinc-300">
              Sia tu che <strong>{otherName}</strong> volete vedere:
            </p>
            <div className="my-4 aspect-[2/3] w-44 overflow-hidden rounded-2xl border-2 border-amber-400/60 shadow-2xl">
              <Poster item={celebration.item} />
            </div>
            <div className="font-display text-lg font-bold text-white">
              {celebration.item.title}
            </div>
            {celebration.mode === 'discover' && (
              <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-0.5 text-[11px] font-semibold text-emerald-300">
                <Bookmark className="h-3 w-3 fill-emerald-300" /> Salvato in In programma
              </div>
            )}
            <div className="mt-5 flex w-full gap-2">
              <button
                type="button"
                onClick={() => onOpenDetail(celebration.item)}
                className="flex-1 cursor-pointer rounded-xl border border-white/15 bg-white/[0.08] py-2.5 text-sm font-semibold text-white hover:bg-white/[0.15]"
              >
                Info / Trailer
              </button>
              <button
                type="button"
                onClick={() => setCelebration(null)}
                className="flex-1 cursor-pointer rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 py-2.5 text-sm font-bold text-zinc-950"
              >
                Continua
              </button>
            </div>
          </div>
        ) : mode === 'matches' ? (
          allMatches.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-white/15 bg-white/[0.02] p-8 text-center">
              <div className="text-3xl">🌱</div>
              <p className="mt-2 font-display text-lg font-bold text-white">Ancora nessun match</p>
              <p className="mt-1 text-sm text-zinc-400">
                Vota qualche titolo in <em>Stasera quale?</em> o <em>Scopri nuovi</em>: appena anche{' '}
                <strong>{otherName}</strong> mette Sì, apparirà qui!
              </p>
            </div>
          ) : (
            <div className="grid w-full gap-2.5 self-start">
              {allMatches.map((m) => (
                <button
                  key={`${m.mode}_${m.media_type}_${m.tmdb_id}`}
                  type="button"
                  onClick={() => onOpenDetail(m)}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-amber-400/25 bg-[#141722] p-2.5 text-left transition hover:border-amber-400/50"
                >
                  <div className="aspect-[2/3] w-14 shrink-0 overflow-hidden rounded-xl bg-[#0e1017]">
                    <Poster item={m} compact />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-display text-base font-bold text-white">
                      {m.title}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
                      <span>{m.media_type === 'tv' ? 'Serie TV' : 'Film'}</span>
                      {m.year && <span>• {m.year}</span>}
                      <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                        {m.mode === 'discover' ? 'Scopri nuovi' : 'Stasera'}
                      </span>
                    </div>
                  </div>
                  <span className="text-lg">🎈</span>
                </button>
              ))}
            </div>
          )
        ) : discoverLoading && mode === 'discover' ? (
          <div className="text-sm text-zinc-400">Preparo il mazzo…</div>
        ) : !activeCard ? (
          <div className="w-full rounded-3xl border border-dashed border-white/15 bg-white/[0.02] p-8 text-center">
            <div className="text-3xl">{allMatches.length > 0 ? '🎉' : '⏳'}</div>
            <h3 className="mt-2 font-display text-xl font-bold text-white">
              {mode === 'tonight' && watchlist.length === 0
                ? 'Lista "In programma" vuota'
                : 'Hai votato tutti i titoli!'}
            </h3>
            <p className="mt-1 text-sm text-zinc-400">
              {mode === 'tonight' && watchlist.length === 0
                ? 'Passa a "Scopri nuovi" per riempire la lista insieme!'
                : `Appena vota anche ${otherName}, eventuali match appariranno qui e in notifica.`}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {mode === 'tonight' && watchlist.length > 0 && (
                <button
                  type="button"
                  onClick={onResetTonight}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/15 px-4 py-2 text-xs font-bold text-amber-300 hover:bg-amber-400/25"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Nuova serata
                </button>
              )}
              {mode === 'tonight' && watchlist.length === 0 && (
                <button
                  type="button"
                  onClick={() => setMode('discover')}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-zinc-950"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Scopri nuovi
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="flex w-full flex-col items-center gap-4">
            {/* Swipe card stack */}
            <div className="relative aspect-[2/3] w-full max-w-[300px] touch-none select-none">
              {nextCard && (
                <div className="pointer-events-none absolute inset-0 scale-95 overflow-hidden rounded-3xl border border-white/10 bg-[#141722] opacity-55">
                  <Poster item={nextCard} />
                </div>
              )}

              <div
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                style={{
                  transform: `translateX(${dragX}px) rotate(${tilt}deg)`,
                  transition: isDragging ? 'none' : 'transform 0.22s ease',
                }}
                className="relative h-full w-full cursor-grab overflow-hidden rounded-3xl border border-white/20 bg-[#141722] shadow-[0_24px_60px_rgba(0,0,0,0.65)] active:cursor-grabbing"
              >
                <Poster item={activeCard} />

                {/* Timbri SÌ / PASSO */}
                <div
                  style={{ opacity: yesOpacity }}
                  className="pointer-events-none absolute left-4 top-6 -rotate-12 rounded-xl border-4 border-emerald-400 bg-black/50 px-3 py-1 font-display text-2xl font-extrabold text-emerald-300"
                >
                  SÌ!
                </div>
                <div
                  style={{ opacity: noOpacity }}
                  className="pointer-events-none absolute right-4 top-6 rotate-12 rounded-xl border-4 border-red-400 bg-black/50 px-3 py-1 font-display text-2xl font-extrabold text-red-300"
                >
                  PASSO
                </div>

                {/* Overlay info bottom */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/65 to-transparent p-4 pt-16">
                  <div className="mb-1 flex items-center gap-2 text-[11px] font-bold text-zinc-300">
                    <span className="rounded-full bg-white/15 px-2 py-0.5 backdrop-blur">
                      {activeCard.media_type === 'tv' ? 'Serie TV' : 'Film'}
                    </span>
                    {activeCard.year && <span>{activeCard.year}</span>}
                    {activeCard.vote_average > 0 && (
                      <span className="text-amber-400">★ {activeCard.vote_average}</span>
                    )}
                  </div>
                  <h3 className="font-display text-xl font-extrabold leading-tight text-white">
                    {activeCard.title}
                  </h3>
                </div>

                {/* Info / Trailer button */}
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => onOpenDetail(activeCard)}
                  aria-label="Info e trailer"
                  className="absolute right-3 top-3 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/65 text-white backdrop-blur transition hover:bg-black/85"
                >
                  <Info className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => commitVote(activeCard, 'no')}
                aria-label="Passo"
                className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-full border border-red-400/40 bg-red-500/15 text-red-300 shadow-lg transition hover:scale-105 hover:bg-red-500/25 active:scale-95"
              >
                <X className="h-7 w-7" />
              </button>

              <button
                type="button"
                onClick={handleUndo}
                disabled={!lastSwipe}
                title="Annulla ultimo voto"
                aria-label="Annulla ultimo voto"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-zinc-300 transition hover:bg-white/[0.12] disabled:cursor-not-allowed disabled:opacity-30"
              >
                <RotateCcw className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => commitVote(activeCard, 'yes')}
                aria-label="Sì"
                className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/15 text-emerald-300 shadow-lg transition hover:scale-105 hover:bg-emerald-500/25 active:scale-95"
              >
                <Heart className="h-7 w-7 fill-emerald-400/30" />
              </button>
            </div>

            <div className="flex items-center gap-3 text-xs text-zinc-500">
              <span>{currentQueue.length} rimast{currentQueue.length === 1 ? 'o' : 'i'}</span>
              {mode === 'tonight' && (
                <button
                  type="button"
                  onClick={onResetTonight}
                  className="cursor-pointer font-semibold text-amber-400/80 hover:text-amber-300 hover:underline"
                >
                  Nuova serata
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
