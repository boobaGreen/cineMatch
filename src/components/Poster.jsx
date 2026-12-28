import React from 'react';
import { findLocalById, getPosterUrl } from '../lib/tmdb.js';

const PALETTES = [
  ['#2d2440', '#694e87'],
  ['#1b3545', '#447996'],
  ['#402520', '#96543d'],
  ['#1b3a30', '#448269'],
  ['#3d2838', '#8c536d'],
];

export default function Poster({ item, compact = false, className = '' }) {
  const url = getPosterUrl(item.poster_path);

  if (url) {
    return (
      <img
        src={url}
        alt={item.title}
        loading="lazy"
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  const local = findLocalById(item.media_type, item.tmdb_id);
  const [c1, c2] = local?.palette || PALETTES[Math.abs(Number(item.tmdb_id) || 0) % PALETTES.length];

  return (
    <div
      className={`relative flex h-full w-full flex-col overflow-hidden ${
        compact ? 'justify-center p-2' : 'justify-end p-3.5 pb-11'
      } ${className}`}
      style={{ background: `linear-gradient(155deg, ${c1} 0%, ${c2} 100%)` }}
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 20% 18%, rgba(255,255,255,0.22), transparent 55%), linear-gradient(180deg, rgba(0,0,0,0.06) 0%, rgba(0,0,0,0.78) 100%)',
        }}
      />
      <div className="relative z-10 min-w-0">
        <div
          className={`mb-1 font-semibold uppercase tracking-[0.14em] text-white/80 ${
            compact ? 'text-[9px]' : 'text-[10px]'
          }`}
        >
          {item.media_type === 'tv' ? 'Serie TV' : 'Film'}
        </div>
        <div
          className={`font-display font-bold leading-tight text-white drop-shadow ${
            compact ? 'line-clamp-3 text-[11px] break-words' : 'line-clamp-3 text-[15px]'
          }`}
        >
          {item.title}
        </div>
        {item.year && (
          <div className={`mt-1 text-white/75 ${compact ? 'text-[10px]' : 'text-xs'}`}>
            {item.year}
          </div>
        )}
      </div>
    </div>
  );
}
