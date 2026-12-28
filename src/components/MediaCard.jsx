import React from 'react';
import { Eye, Bookmark } from 'lucide-react';
import Poster from './Poster.jsx';
import { USER_A, USER_B } from '../data/seed.js';

export function getWatchBadge(saved) {
  const c = Boolean(saved?.watched_claudio);
  const e = Boolean(saved?.watched_eusebia);
  if (c && e) {
    return {
      text: 'Visto da entrambi',
      className: 'bg-emerald-500/90 text-emerald-50 border-emerald-300/40',
    };
  }
  if (c) {
    return {
      text: `Già visto da ${USER_A}`,
      className: 'bg-sky-600/90 text-sky-50 border-sky-300/40',
    };
  }
  if (e) {
    return {
      text: `Già visto da ${USER_B}`,
      className: 'bg-orange-500/90 text-orange-50 border-orange-300/45',
    };
  }
  return {
    text: 'Nuovo per entrambi',
    className: 'bg-zinc-900/80 text-zinc-200 border-white/15',
  };
}

export default function MediaCard({
  item,
  saved,
  activeUser = 'claudio',
  isMatch = false,
  onOpen,
  onToggleClaudio,
  onToggleEusebia,
  onToggleWatchlist,
}) {
  const badge = getWatchBadge(saved);
  const c = Boolean(saved?.watched_claudio);
  const e = Boolean(saved?.watched_eusebia);
  const both = c && e;
  const wl = Boolean(saved?.watchlist);

  const btnBase =
    'flex items-center justify-center gap-1 rounded-lg border px-1.5 py-1.5 text-[11px] font-semibold transition active:scale-95 cursor-pointer';
  const cStyle = both
    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
    : c
    ? 'border-sky-400/40 bg-sky-500/15 text-sky-300'
    : activeUser === 'claudio'
    ? 'border-white/25 bg-white/[0.08] text-zinc-100 hover:border-white/40'
    : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:border-white/20 hover:text-zinc-200';
  const eStyle = both
    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
    : e
    ? 'border-orange-400/40 bg-orange-500/15 text-orange-300'
    : activeUser === 'eusebia'
    ? 'border-white/25 bg-white/[0.08] text-zinc-100 hover:border-white/40'
    : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:border-white/20 hover:text-zinc-200';
  const wlStyle = wl
    ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
    : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:border-white/20 hover:text-amber-200';

  const firstBtn =
    activeUser === 'eusebia'
      ? { label: e ? 'Visto' : 'Io', active: e, style: eStyle, onClick: () => onToggleEusebia(item), title: `Segna visto da ${USER_B}` }
      : { label: c ? 'Visto' : 'Io', active: c, style: cStyle, onClick: () => onToggleClaudio(item), title: `Segna visto da ${USER_A}` };

  const secondBtn =
    activeUser === 'eusebia'
      ? { label: `${USER_A.slice(0, 1)}.`, active: c, style: cStyle, onClick: () => onToggleClaudio(item), title: `Segna visto da ${USER_A}` }
      : { label: `${USER_B.slice(0, 1)}.`, active: e, style: eStyle, onClick: () => onToggleEusebia(item), title: `Segna visto da ${USER_B}` };

  return (
    <article className="group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141722] transition duration-200 hover:-translate-y-1 hover:border-white/20 hover:shadow-[0_14px_34px_rgba(0,0,0,0.45)]">
      <button
        type="button"
        onClick={() => onOpen(item)}
        className="relative aspect-[2/3] w-full cursor-pointer overflow-hidden bg-[#10121a] text-left"
      >
        <Poster item={item} />

        {/* Top badges */}
        <div className="pointer-events-none absolute inset-x-2 top-2 flex items-start justify-between gap-1.5">
          <span className="rounded-full border border-white/15 bg-black/70 px-2 py-0.5 text-[10px] font-bold text-zinc-100 backdrop-blur-md">
            {item.media_type === 'tv' ? 'Serie' : 'Film'}
          </span>
          {isMatch ? (
            <span className="rounded-full border border-amber-300/60 bg-gradient-to-r from-amber-400 to-orange-400 px-2 py-0.5 text-[10px] font-extrabold text-zinc-950 shadow">
              🎈 Match
            </span>
          ) : wl ? (
            <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-zinc-950 shadow">
              In programma
            </span>
          ) : null}
        </div>

        {/* Status ribbon */}
        <div className="pointer-events-none absolute inset-x-2 bottom-2">
          <span
            className={`inline-flex max-w-full truncate rounded-full border px-2.5 py-0.5 text-[10px] font-bold backdrop-blur-md ${badge.className}`}
          >
            {badge.text}
          </span>
        </div>
      </button>

      <div className="flex flex-1 flex-col gap-2 p-2.5">
        <button
          type="button"
          onClick={() => onOpen(item)}
          className="line-clamp-2 min-h-[2.45rem] cursor-pointer text-left font-display text-[14px] font-semibold leading-snug text-zinc-100 transition hover:text-amber-300"
        >
          {item.title}
        </button>

        <div className="flex items-center justify-between text-[11px] text-zinc-400">
          <span>{item.year || '—'}</span>
          {item.vote_average > 0 && (
            <span className="font-semibold text-amber-400">★ {item.vote_average}</span>
          )}
        </div>

        <div className="mt-auto grid grid-cols-[1.2fr_0.9fr_auto] gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={firstBtn.onClick}
            title={firstBtn.title}
            className={`${btnBase} ${firstBtn.style}`}
          >
            {firstBtn.active && <Eye className="h-3 w-3 shrink-0" />}
            <span>{firstBtn.label}</span>
          </button>
          <button
            type="button"
            onClick={secondBtn.onClick}
            title={secondBtn.title}
            className={`${btnBase} ${secondBtn.style}`}
          >
            {secondBtn.active && <Eye className="h-3 w-3 shrink-0" />}
            <span>{secondBtn.label}</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleWatchlist(item)}
            title={wl ? 'Rimuovi da In programma' : 'Aggiungi a In programma'}
            className={`${btnBase} px-2 ${wlStyle}`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${wl ? 'fill-amber-300' : ''}`} />
          </button>
        </div>
      </div>
    </article>
  );
}
