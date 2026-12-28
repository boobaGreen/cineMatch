import React from 'react';
import { Plus, Calendar } from 'lucide-react';
import { USER_A, USER_B } from '../data/seed.js';
import Poster from '../components/Poster.jsx';
import StarRating from '../components/StarRating.jsx';
import { getWatchBadge } from '../components/MediaCard.jsx';

function toDateInputValue(ts) {
  if (!ts) return '';
  const d = new Date(Number(ts));
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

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
  return (
    <div className="animate-fade-in-up space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Visti &amp; Diario
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            L&apos;archivio di ciò che avete visto insieme o da soli, con doppio voto a stelline, data e commento.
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
          <option value="watchedDate">Ordina: Data visione</option>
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
                  onClick={() => onOpenDetail(item)}
                  className="aspect-[2/3] w-[90px] cursor-pointer overflow-hidden rounded-xl bg-[#0e1017]"
                >
                  <Poster item={item} compact />
                </button>
                <div className="flex min-w-0 flex-col gap-2">
                  <div>
                    <button
                      type="button"
                      onClick={() => onOpenDetail(item)}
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

                  <label className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2 py-1 text-[11px] text-zinc-400">
                    <Calendar className="h-3 w-3 shrink-0" />
                    <span>Visto il:</span>
                    <input
                      type="date"
                      defaultValue={toDateInputValue(item.watched_at)}
                      onChange={(e) => {
                        const val = e.target.value;
                        const ts = val ? new Date(`${val}T12:00:00`).getTime() : null;
                        onUpdateField(item, { watched_at: ts }, 'Data salvata');
                      }}
                      className="cursor-pointer bg-transparent text-[11px] font-medium text-zinc-200 outline-none [color-scheme:dark]"
                    />
                  </label>

                  <div className="grid gap-1.5">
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
                        <textarea
                          rows={1}
                          defaultValue={cItem.val}
                          onBlur={(e) => {
                            const val = e.target.value.trim();
                            if (val !== cItem.val) {
                              onUpdateField(item, { [cItem.field]: val }, `Commento di ${cItem.name} salvato`);
                            }
                          }}
                          placeholder={`Dopo la visione (${cItem.name})…`}
                          className={`w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-zinc-100 outline-none ${cItem.border}`}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
