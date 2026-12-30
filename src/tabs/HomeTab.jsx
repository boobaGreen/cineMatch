import React, { useRef } from 'react';
import { Dices, RefreshCw, ChevronLeft, ChevronRight, Heart } from 'lucide-react';
import MediaCard from '../components/MediaCard.jsx';

export default function HomeTab({
  activeName,
  activeUser,
  heroSymbol,
  stats,
  matchKeys,
  recs,
  getSaved,
  onOpenMatch,
  onOpenPicker,
  onGoExplore,
  onGoWatchlist,
  onGoDiary,
  onGoRecs,
  onRefreshRecs,
  onOpenDetail,
  onToggleClaudio,
  onToggleEusebia,
  onToggleWatchlist,
}) {
  const recsRailRef = useRef(null);

  const scrollRecs = (dir) => {
    recsRailRef.current?.scrollBy({ left: dir * 560, behavior: 'smooth' });
  };

  // Mette automaticamente in cima i titoli nati da un Match 🎈
  const orderedTonight = [...stats.watchlist].sort((a, b) => {
    const aKey = `${a.media_type}_${a.tmdb_id}`;
    const bKey = `${b.media_type}_${b.tmdb_id}`;
    const aMatch = matchKeys?.has(aKey) || (a.note || '').includes('Match di coppia');
    const bMatch = matchKeys?.has(bKey) || (b.note || '').includes('Match di coppia');
    if (aMatch !== bMatch) return aMatch ? -1 : 1;
    return (b.updated_at || 0) - (a.updated_at || 0);
  });

  return (
    <div className="animate-fade-in-up space-y-10">
      <section className="relative grid gap-6 overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#171a26] via-[#12141e] to-[#0f1119] p-6 shadow-[0_18px_48px_rgba(0,0,0,0.45)] md:grid-cols-[1.5fr_1fr] md:items-center md:p-9">
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-amber-400/15 blur-3xl" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-5 top-3 hidden select-none items-center gap-2 text-lg opacity-20 md:flex"
        >
          <span>☀️</span>
          <span>🎈</span>
          <span>📽️</span>
        </div>

        <div className="relative z-10">
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-400">
            Serata cinema
          </span>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Ciao {activeName}, cosa guardiamo?{' '}
            <span className="inline-block" aria-hidden="true">
              {heroSymbol}
            </span>
          </h1>
          <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base">
            Sfoglia i consigli pensati per voi due oppure lascia decidere alla sorte tra i titoli in programma.
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onOpenMatch}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 px-5 py-3 text-sm font-bold text-zinc-950 shadow-lg shadow-amber-500/25 transition hover:brightness-105 active:scale-95"
            >
              <Heart className="h-4 w-4 fill-zinc-950/20" />
              Match! 🎈
            </button>
            <button
              type="button"
              onClick={onOpenPicker}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-amber-400/35 bg-amber-400/10 px-4 py-3 text-sm font-semibold text-amber-200 transition hover:bg-amber-400/20 active:scale-95"
            >
              <Dices className="h-4 w-4" />
              Pesca a sorte!
            </button>
            <button
              type="button"
              onClick={onGoExplore}
              className="cursor-pointer rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/[0.12]"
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
              onClick: onGoWatchlist,
            },
            {
              label: 'Visti da entrambi',
              val: stats.both,
              tone: 'text-emerald-300',
              hover: 'hover:border-emerald-400/40 hover:bg-emerald-500/[0.08]',
              title: 'Apri i titoli visti da entrambi',
              onClick: () => onGoDiary('both'),
            },
            {
              label: 'Visto da uno',
              val: stats.one,
              tone: 'text-sky-300',
              hover: 'hover:border-sky-400/40 hover:bg-sky-500/[0.08]',
              title: 'Apri i titoli visti solo da uno',
              onClick: () => onGoDiary('one'),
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

      {/* Pronti per stasera (Match 🎈 in cima!) */}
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
            onClick={onGoWatchlist}
            className="cursor-pointer text-xs font-semibold text-amber-400 hover:underline"
          >
            Vedi tutti →
          </button>
        </div>
        {orderedTonight.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-10 text-center">
            <div className="text-3xl">🌱</div>
            <p className="mt-2 font-display text-lg font-semibold">Nessun titolo in programma</p>
            <p className="mt-1 text-sm text-zinc-400">
              Aggiungete il primo film o serie TV per far crescere la vostra lista.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {orderedTonight.slice(0, 10).map((item) => {
              const key = `${item.media_type}_${item.tmdb_id}`;
              const isMatch = Boolean(
                matchKeys?.has(key) || (item.note || '').includes('Match di coppia')
              );
              return (
                <MediaCard
                  key={key}
                  item={item}
                  saved={item}
                  activeUser={activeUser}
                  isMatch={isMatch}
                  onOpen={onOpenDetail}
                  onToggleClaudio={onToggleClaudio}
                  onToggleEusebia={onToggleEusebia}
                  onToggleWatchlist={onToggleWatchlist}
                />
              );
            })}
          </div>
        )}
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
              onClick={onRefreshRecs}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:bg-white/[0.06] hover:text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Aggiorna
            </button>
            <button
              type="button"
              onClick={onGoRecs}
              className="cursor-pointer whitespace-nowrap px-1.5 text-xs font-semibold text-amber-400 hover:underline"
            >
              Vedi tutti →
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
                onOpen={onOpenDetail}
                onToggleClaudio={onToggleClaudio}
                onToggleEusebia={onToggleEusebia}
                onToggleWatchlist={onToggleWatchlist}
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
