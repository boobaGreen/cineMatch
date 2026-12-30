import React, { useEffect, useRef } from 'react';
import {
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Loader2,
} from 'lucide-react';
import { MOODS, USER_A, USER_B } from '../data/seed.js';
import MediaCard from '../components/MediaCard.jsx';

export default function ExploreTab({
  activeUser,
  activeName,
  searchInputRef,
  exploreQuery,
  setExploreQuery,
  exploreMood,
  setExploreMood,
  exploreFilter,
  setExploreFilter,
  exploreDecade,
  setExploreDecade,
  exploreSortBy,
  setExploreSortBy,
  showFilters,
  setShowFilters,
  activeAdvancedFiltersCount,
  exploreLoading,
  loadingMore,
  explorePage,
  exploreTotalPages,
  filteredExplore,
  sourceLabel,
  matchedPerson,
  fallbackLang,
  getSaved,
  onLoadMore,
  onOpenDetail,
  onToggleClaudio,
  onToggleEusebia,
  onToggleWatchlist,
}) {
  const moodRailRef = useRef(null);
  const sentinelRef = useRef(null);
  const hasMore = explorePage < exploreTotalPages;
  const allowAutoLoad = hasMore && explorePage < 10;

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !allowAutoLoad || exploreLoading || loadingMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onLoadMore();
        }
      },
      { rootMargin: '260px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [allowAutoLoad, exploreLoading, loadingMore, onLoadMore]);

  return (
    <div className="animate-fade-in-up space-y-4">
      <div>
        <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
          Esplora
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Cerca film e serie TV in un&apos;unica barra oppure scegli un mood per lasciarti ispirare.
        </p>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            ref={searchInputRef}
            type="search"
            value={exploreQuery}
            onChange={(e) => setExploreQuery(e.target.value)}
            placeholder="Cerca film, serie TV, regista o attore..."
            className="w-full rounded-2xl border border-white/10 bg-[#141722] py-2.5 pl-10 pr-10 text-sm text-white outline-none transition placeholder:text-zinc-500 focus:border-amber-400/50"
          />
          {exploreQuery && (
            <button
              type="button"
              onClick={() => setExploreQuery('')}
              aria-label="Pulisci ricerca"
              className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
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

      <div className="flex min-w-0 items-center gap-1.5">
        <div
          ref={moodRailRef}
          onWheel={(e) => {
            const el = moodRailRef.current;
            if (!el || el.scrollWidth <= el.clientWidth) return;
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
              el.scrollLeft += e.deltaY;
            }
          }}
          className="no-scrollbar flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1"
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
            className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition md:hidden ${
              showFilters || exploreDecade !== 'all'
                ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
                : 'border-white/10 bg-[#141722] text-zinc-300 hover:border-white/20'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Decennio</span>
            {exploreDecade !== 'all' && (
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            )}
          </button>
        </div>
      </div>

      {/* Decennio (sempre visibile su desktop, apribile su mobile) + Ordina (sempre visibile ovunque!) */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-white/[0.08] bg-[#141722]/75 p-3 md:flex-row md:items-center md:justify-between">
        <div
          className={`${
            showFilters ? 'flex' : 'hidden'
          } flex-wrap items-center gap-1.5 md:flex`}
        >
          <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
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

        <div className="flex items-center justify-between gap-2 md:justify-end">
          <select
            value={exploreSortBy}
            onChange={(e) => setExploreSortBy(e.target.value)}
            aria-label="Ordina risultati"
            className="w-full cursor-pointer rounded-xl border border-white/10 bg-[#0e1017] px-3 py-1.5 text-xs font-semibold text-zinc-200 outline-none focus:border-amber-400/50 md:w-auto"
          >
            <option value="popularity.desc">Ordina: Popolarità</option>
            <option value="vote_average.desc">Ordina: Voto più alto</option>
            <option value="primary_release_date.desc">Ordina: Più recenti</option>
            <option value="title.asc">Ordina: A–Z (Nome)</option>
          </select>
          {activeAdvancedFiltersCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setExploreDecade('all');
                setExploreSortBy('popularity.desc');
              }}
              className="shrink-0 cursor-pointer text-[11px] font-semibold text-amber-400 hover:underline"
            >
              Azzera
            </button>
          )}
        </div>
      </div>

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
        {!exploreLoading && fallbackLang === 'en-US' && exploreQuery.trim() && (
          <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/35 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-sky-300">
            🌐 Trovati con ricerca internazionale
          </span>
        )}
      </div>

      {!exploreLoading && filteredExplore.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-12 text-center">
          <div className="text-3xl">🔎</div>
          <p className="mt-2 font-display text-lg font-semibold">Nessun risultato trovato</p>
          <p className="mt-1 text-sm text-zinc-400">
            Prova un&apos;altra ricerca (o il titolo originale) oppure cambia filtro.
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
                onOpen={onOpenDetail}
                onToggleClaudio={onToggleClaudio}
                onToggleEusebia={onToggleEusebia}
                onToggleWatchlist={onToggleWatchlist}
              />
            ))}
          </div>
          {hasMore && !exploreLoading && (
            <div ref={sentinelRef} className="flex justify-center pt-5 pb-2">
              {allowAutoLoad ? (
                <div className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400">
                  {loadingMore ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
                      <span>Carico altri titoli…</span>
                    </>
                  ) : (
                    <span className="opacity-60">Scorri per caricare altri titoli</span>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={onLoadMore}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-white/15 bg-[#141722] px-6 py-2.5 text-sm font-semibold text-zinc-100 transition hover:border-amber-400/40 hover:bg-[#1e2230] disabled:opacity-50"
                >
                  {loadingMore ? 'Caricamento…' : 'Carica altri titoli'}
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
