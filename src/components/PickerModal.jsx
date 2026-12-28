import React, { useEffect, useRef, useState } from 'react';
import { X, Dices } from 'lucide-react';
import Poster from './Poster.jsx';
import { getWatchBadge } from './MediaCard.jsx';

export default function PickerModal({ open, watchlist, onClose, onOpenDetail }) {
  const [scope, setScope] = useState('all');
  const [spinning, setSpinning] = useState(false);
  const [current, setCurrent] = useState(null);
  const [winner, setWinner] = useState(null);
  const timerRef = useRef(null);

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const spin = (targetScope = scope) => {
    stopTimer();
    const pool =
      targetScope === 'all' ? watchlist : watchlist.filter((i) => i.media_type === targetScope);

    if (pool.length === 0) {
      setSpinning(false);
      setCurrent(null);
      setWinner(null);
      return;
    }

    setSpinning(true);
    setWinner(null);
    let ticks = 0;
    timerRef.current = setInterval(() => {
      const candidate = pool[Math.floor(Math.random() * pool.length)];
      setCurrent(candidate);
      ticks += 1;
      if (ticks >= 16) {
        stopTimer();
        const picked = pool[Math.floor(Math.random() * pool.length)];
        setCurrent(picked);
        setWinner(picked);
        setSpinning(false);
      }
    }, 85);
  };

  useEffect(() => {
    if (open) spin(scope);
    return stopTimer;
  }, [open]);

  if (!open) return null;

  const badge = winner ? getWatchBadge(winner) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Pesca a sorte"
        className="animate-fade-in-up relative w-full max-w-md rounded-3xl border border-white/15 bg-[#141722] p-6 text-center shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
        onClick={(ev) => ev.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Chiudi"
          className="absolute right-3.5 top-3.5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/60 text-zinc-200 hover:bg-zinc-800"
        >
          <X className="h-4 w-4" />
        </button>

        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-400">
          Estrazione casuale
        </span>
        <h2 className="mt-1 font-display text-2xl font-bold text-white">Pesca a sorte!</h2>

        <div className="mt-4 inline-flex gap-1.5 rounded-full border border-white/10 bg-white/[0.04] p-1">
          {[
            { id: 'all', label: 'Tutti' },
            { id: 'movie', label: 'Solo Film' },
            { id: 'tv', label: 'Solo Serie TV' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setScope(opt.id);
                spin(opt.id);
              }}
              className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition ${
                scope === opt.id
                  ? 'bg-amber-400/20 text-amber-300'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="my-5 flex justify-center">
          <div
            className={`aspect-[2/3] w-52 overflow-hidden rounded-2xl border-2 border-amber-400/50 bg-[#0f1119] shadow-[0_18px_45px_rgba(0,0,0,0.6),0_0_32px_rgba(245,184,65,0.2)] ${
              spinning ? 'animate-picker-pulse' : ''
            }`}
          >
            {current ? (
              <Poster item={current} />
            ) : (
              <Poster item={{ tmdb_id: 1, media_type: 'movie', title: 'Lista vuota' }} />
            )}
          </div>
        </div>

        <div className="mb-5 min-h-[2.8rem] text-sm text-zinc-300">
          {!current && 'Aggiungi almeno un titolo in "In programma" per estrarre!'}
          {spinning && 'Mescolo i vostri titoli…'}
          {winner && (
            <>
              <div>
                🍿 Stasera si guarda:{' '}
                <strong className="text-amber-300">{winner.title}</strong> ▶️
              </div>
              {badge && (
                <span className={`mt-1.5 inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badge.className}`}>
                  {badge.text}
                </span>
              )}
            </>
          )}
        </div>

        <div className="flex justify-center gap-2.5">
          <button
            type="button"
            onClick={() => spin(scope)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 px-5 py-2.5 text-sm font-bold text-zinc-950 shadow-lg shadow-amber-500/25 transition hover:brightness-105 active:scale-95"
          >
            <Dices className="h-4 w-4" />
            Ripesca
          </button>
          {winner && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenDetail(winner);
              }}
              className="cursor-pointer rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/[0.12]"
            >
              Apri scheda
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
