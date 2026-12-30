import React, { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { USER_A, USER_B } from '../data/seed.js';
import Poster from '../components/Poster.jsx';
import StarRating from '../components/StarRating.jsx';
import AutoTextarea from '../components/AutoTextarea.jsx';
import { getWatchBadge } from '../components/MediaCard.jsx';

export default function DiaryTab({
  activeUser,
  stats,
  diaryStats,
  diaryFilter,
  setDiaryFilter,
  diarySort,
  setDiarySort,
  diaryItems,
  onQuickSearch,
  onOpenDetail,
  onSetRating,
  onUpdateField,
}) {
  const [diaryQuery, setDiaryQuery] = useState('');

  const visibleItems = useMemo(() => {
    const q = diaryQuery.trim().toLowerCase();
    if (!q) return diaryItems;
    return diaryItems.filter((item) => {
      const hay = [
        item.title,
        item.year,
        item.note,
        item.note_eusebia,
        item.diary_comment,
        item.diary_comment_eusebia,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [diaryItems, diaryQuery]);

  return (
    <div className="animate-fade-in-up space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Diario
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            L&apos;archivio di ciò che avete visto insieme o da soli, con doppio voto a stelline e commento.
          </p>
        </div>
        <button
          type="button"
          onClick={onQuickSearch}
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

      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input
          type="search"
          value={diaryQuery}
          onChange={(e) => setDiaryQuery(e.target.value)}
          placeholder="Cerca nel diario per titolo, anno o commento..."
          aria-label="Cerca nel diario"
          className="w-full rounded-2xl border border-white/10 bg-[#141722] py-2.5 pl-10 pr-10 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-amber-400/50"
        />
        {diaryQuery && (
          <button
            type="button"
            onClick={() => setDiaryQuery('')}
            aria-label="Pulisci ricerca"
            className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
          {[
            { id: 'all', label: 'Tutti' },
            { id: 'both', label: '🟢 Visti da entrambi' },
            { id: 'claudio', label: `🔵 Solo ${USER_A}` },
            { id: 'eusebia', label: `🟠 Solo ${USER_B}` },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setDiaryFilter(f.id)}
              className={`cursor-pointer whitespace-nowrap rounded-xl border px-3 py-2 text-center text-xs font-semibold transition sm:rounded-full sm:px-3.5 sm:py-1.5 ${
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
          className="cursor-pointer self-end rounded-xl border border-white/10 bg-[#141722] px-3 py-1.5 text-xs font-semibold text-zinc-200 outline-none focus:border-amber-400/50 sm:self-auto"
        >
          <option value="recent">Ordina: Recenti</option>
          <option value="rating">Ordina: Voto</option>
          <option value="year">Ordina: Anno</option>
          <option value="az">Ordina: A–Z</option>
        </select>
      </div>

      {visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-12 text-center">
          <div className="text-3xl">📖</div>
          <p className="mt-2 font-display text-lg font-semibold">
            {diaryQuery.trim()
              ? `Nessun risultato per «${diaryQuery.trim()}»`
              : 'Nessun titolo in questa vista'}
          </p>
          <p className="mt-1 text-sm text-zinc-400">
            {diaryQuery.trim()
              ? 'Prova a cercare un’altra parola oppure cercalo in Esplora.'
              : 'Segna un film o una serie come visto per iniziare il vostro diario.'}
          </p>
          {diaryQuery.trim() && (
            <button
              type="button"
              onClick={onQuickSearch}
              className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/15 px-4 py-2 text-xs font-bold text-amber-200 hover:bg-amber-400/25"
            >
              <Search className="h-3.5 w-3.5" /> Cerca in Esplora
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-3.5 md:grid-cols-2">
          {visibleItems.map((item) => {
            const badge = getWatchBadge(item);
            const isBoth = item.watched_claudio && item.watched_eusebia;
            return (
              <article
                key={`${item.media_type}_${item.tmdb_id}`}
                className="flex flex-col gap-3 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141722] p-3"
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
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onOpenDetail(item)}
                        className="line-clamp-2 block w-full max-w-full cursor-pointer break-words text-left font-display text-base font-bold leading-snug text-white hover:text-amber-300"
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

                    <div className="mt-auto grid grid-cols-1 gap-1.5 sm:grid-cols-2 sm:gap-2">
                      {activeUser === 'eusebia' ? (
                        <>
                          <StarRating
                            label={`Voto ${USER_B} (tu)`}
                            value={item.rating_eusebia}
                            onChange={(val) => onSetRating(item, 'eusebia', val)}
                          />
                          <StarRating
                            label={`Voto ${USER_A}`}
                            value={item.rating_claudio}
                            onChange={(val) => onSetRating(item, 'claudio', val)}
                          />
                        </>
                      ) : (
                        <>
                          <StarRating
                            label={`Voto ${USER_A} (tu)`}
                            value={item.rating_claudio}
                            onChange={(val) => onSetRating(item, 'claudio', val)}
                          />
                          <StarRating
                            label={`Voto ${USER_B}`}
                            value={item.rating_eusebia}
                            onChange={(val) => onSetRating(item, 'eusebia', val)}
                          />
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Commenti a tutta larghezza e auto-espandibili */}
                <div className="grid gap-1.5 border-t border-white/[0.06] pt-2.5 sm:grid-cols-2">
                  {(activeUser === 'eusebia'
                    ? [
                        { id: 'eusebia', name: USER_B, field: 'diary_comment_eusebia', val: item.diary_comment_eusebia || '', border: 'focus:border-orange-400/60', dot: 'bg-orange-400' },
                        { id: 'claudio', name: USER_A, field: 'diary_comment', val: item.diary_comment || '', border: 'focus:border-sky-400/60', dot: 'bg-sky-400' },
                      ]
                    : [
                        { id: 'claudio', name: USER_A, field: 'diary_comment', val: item.diary_comment || '', border: 'focus:border-sky-400/60', dot: 'bg-sky-400' },
                        { id: 'eusebia', name: USER_B, field: 'diary_comment_eusebia', val: item.diary_comment_eusebia || '', border: 'focus:border-orange-400/60', dot: 'bg-orange-400' },
                      ]
                  ).map((cItem) => (
                    <div key={cItem.id} className="space-y-0.5">
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-zinc-400">
                        <span className={`h-1.5 w-1.5 rounded-full ${cItem.dot}`} />
                        Commento {cItem.name}
                      </span>
                      <AutoTextarea
                        defaultValue={cItem.val}
                        onBlur={(e) => {
                          const val = e.target.value.trim();
                          if (val !== cItem.val) {
                            onUpdateField(item, { [cItem.field]: val }, `Commento di ${cItem.name} salvato`);
                          }
                        }}
                        placeholder={`Dopo la visione (${cItem.name})…`}
                        className={`w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-2 text-xs text-zinc-100 outline-none ${cItem.border}`}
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
