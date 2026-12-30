import React from 'react';
import { Dices, Plus, X, Eye, Heart } from 'lucide-react';
import { USER_A, USER_B } from '../data/seed.js';
import Poster from '../components/Poster.jsx';
import AutoTextarea from '../components/AutoTextarea.jsx';
import { getWatchBadge } from '../components/MediaCard.jsx';

export default function WatchlistTab({
  embedded = false,
  activeUser,
  wlType,
  setWlType,
  wlSort,
  setWlSort,
  wlMovies,
  wlTv,
  watchlistItems,
  onQuickSearch,
  onOpenMatch,
  onOpenPicker,
  onOpenDetail,
  onToggleWatchlist,
  onToggleClaudio,
  onToggleEusebia,
  onUpdateField,
}) {
  return (
    <div id="watchlist-section" className={embedded ? 'scroll-mt-20 space-y-4' : 'animate-fade-in-up space-y-5'}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          {embedded ? (
            <h2 className="font-display text-xl font-bold text-white">In programma</h2>
          ) : (
            <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">Programma</h1>
          )}
          <p className="mt-0.5 text-xs text-zinc-400 sm:text-sm">
            La vostra watchlist condivisa, con note auto-espandibili e Match in cima.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onQuickSearch}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/[0.12]"
          >
            <Plus className="h-4 w-4" /> Aggiungi titolo
          </button>
          {!embedded && (
            <>
              <button
                type="button"
                onClick={onOpenMatch}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-400/10 px-3.5 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-400/20"
              >
                <Heart className="h-3.5 w-3.5 fill-amber-300/30" /> Match! 🎈
              </button>
              <button
                type="button"
                onClick={onOpenPicker}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 px-4 py-2 text-xs font-bold text-zinc-950 shadow-lg shadow-amber-500/20"
              >
                <Dices className="h-4 w-4" /> Pesca a sorte!
              </button>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl border border-white/[0.08] bg-[#141722] p-1">
          {[
            { id: 'movie', label: 'Film', count: wlMovies },
            { id: 'tv', label: 'Serie TV', count: wlTv },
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
          <div className="text-3xl">🌱</div>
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
                className="flex flex-col gap-3 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141722] p-3 transition hover:border-white/20"
              >
                <div className="grid grid-cols-[90px_minmax(0,1fr)] gap-3.5">
                  <button
                    type="button"
                    onClick={() => onOpenDetail(item)}
                    className="aspect-[2/3] w-[90px] cursor-pointer overflow-hidden rounded-xl bg-[#0e1017]"
                  >
                    <Poster item={item} compact />
                  </button>
                  <div className="flex min-w-0 flex-col gap-2">
                    <div className="flex min-w-0 items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => onOpenDetail(item)}
                          className="line-clamp-2 block w-full max-w-full cursor-pointer break-words text-left font-display text-base font-bold leading-snug text-white hover:text-amber-300"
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
                        onClick={() => onToggleWatchlist(item)}
                        title="Rimuovi da In programma"
                        className="shrink-0 cursor-pointer rounded-lg border border-white/10 p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-auto grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => onToggleClaudio(item)}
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
                        onClick={() => onToggleEusebia(item)}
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
                </div>

                {/* Note a tutta larghezza e auto-espandibili: leggibilissime su mobile e desktop */}
                <div className="grid gap-1.5 border-t border-white/[0.06] pt-2.5 sm:grid-cols-2">
                  {(activeUser === 'eusebia'
                    ? [
                        { id: 'eusebia', name: USER_B, field: 'note_eusebia', val: item.note_eusebia || '', border: 'focus:border-orange-400/60', dot: 'bg-orange-400' },
                        { id: 'claudio', name: USER_A, field: 'note', val: item.note || '', border: 'focus:border-sky-400/60', dot: 'bg-sky-400' },
                      ]
                    : [
                        { id: 'claudio', name: USER_A, field: 'note', val: item.note || '', border: 'focus:border-sky-400/60', dot: 'bg-sky-400' },
                        { id: 'eusebia', name: USER_B, field: 'note_eusebia', val: item.note_eusebia || '', border: 'focus:border-orange-400/60', dot: 'bg-orange-400' },
                      ]
                  ).map((n) => (
                    <div key={n.id} className="space-y-0.5">
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-zinc-400">
                        <span className={`h-1.5 w-1.5 rounded-full ${n.dot}`} />
                        Nota {n.name}
                      </span>
                      <AutoTextarea
                        defaultValue={n.val}
                        onBlur={(e) => {
                          const val = e.target.value.trim();
                          if (val !== n.val) {
                            onUpdateField(item, { [n.field]: val }, `Nota di ${n.name} salvata`);
                          }
                        }}
                        placeholder={`Prima di vederlo (${n.name})…`}
                        className={`w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-2 text-xs text-zinc-100 outline-none ${n.border}`}
                      />
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
