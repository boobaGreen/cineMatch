import React, { useMemo, useState } from 'react';
import { ArrowLeft, RefreshCw, Heart } from 'lucide-react';
import MediaCard from '../components/MediaCard.jsx';

export default function RecsTab({
  activeUser,
  recs,
  getSaved,
  onBack,
  onRefreshRecs,
  onOpenMatch,
  onOpenDetail,
  onToggleClaudio,
  onToggleEusebia,
  onToggleWatchlist,
}) {
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'movie' | 'tv'

  const filtered = useMemo(() => {
    const items = recs?.items || [];
    if (typeFilter === 'all') return items;
    return items.filter((it) => it.media_type === typeFilter);
  }, [recs?.items, typeFilter]);

  return (
    <div className="animate-fade-in-up space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="mb-2 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-zinc-400 transition hover:text-amber-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Torna a Per Voi
          </button>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Consigliati per voi
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            {recs?.seedTitles?.length > 0
              ? `Ispirati a: ${recs.seedTitles.join(' • ')}`
              : 'Generati dai titoli che avete segnato come visti o in programma.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenMatch}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 px-4 py-2 text-xs font-bold text-zinc-950 shadow-lg shadow-amber-500/20"
          >
            <Heart className="h-3.5 w-3.5 fill-zinc-950/20" /> Match! 🎈
          </button>
          <button
            type="button"
            onClick={onRefreshRecs}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/[0.12]"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Aggiorna
          </button>
        </div>
      </div>

      <div className="inline-flex rounded-2xl border border-white/[0.08] bg-[#141722] p-1">
        {[
          { id: 'all', label: `Tutti (${(recs?.items || []).length})` },
          { id: 'movie', label: 'Film' },
          { id: 'tv', label: 'Serie TV' },
        ].map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setTypeFilter(opt.id)}
            className={`cursor-pointer rounded-xl px-4 py-1.5 text-xs font-semibold transition ${
              typeFilter === opt.id ? 'bg-[#202536] text-amber-300' : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-12 text-center">
          <div className="text-3xl">✨</div>
          <p className="mt-2 font-display text-lg font-semibold">Nessun titolo in questo filtro</p>
          <p className="mt-1 text-sm text-zinc-400">
            Prova a cambiare filtro oppure premi Aggiorna per pescare nuovi consigli.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {filtered.map((item) => (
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
      )}
    </div>
  );
}
