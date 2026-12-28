import React from 'react';
import { Star } from 'lucide-react';

export default function StarRating({ label, value = 0, onChange }) {
  return (
    <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-2.5 py-2">
      <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400">{label}</div>
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => {
          const active = star <= value;
          return (
            <button
              key={star}
              type="button"
              onClick={() => onChange(active && value === star ? 0 : star)}
              aria-label={star === 1 ? '1 stella' : `${star} stelle`}
              className="cursor-pointer p-0.5 transition hover:scale-110"
            >
              <Star
                className={`h-4 w-4 ${
                  active ? 'fill-amber-400 text-amber-400' : 'text-zinc-600 hover:text-zinc-400'
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
