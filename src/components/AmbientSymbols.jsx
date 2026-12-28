import React from 'react';

const SYMBOLS = [
  { char: '🎈', className: 'left-[3%] top-[12%] -rotate-12 text-5xl sm:text-6xl' },
  { char: '🎬', className: 'right-[4%] top-[16%] rotate-12 text-5xl sm:text-6xl' },
  { char: '☀️', className: 'left-[7%] top-[44%] rotate-6 text-4xl sm:text-5xl' },
  { char: '🍿', className: 'right-[6%] top-[48%] -rotate-12 text-5xl sm:text-6xl' },
  { char: '🪴', className: 'left-[4%] bottom-[22%] rotate-6 text-5xl sm:text-6xl' },
  { char: '📽️', className: 'right-[5%] bottom-[24%] -rotate-6 text-4xl sm:text-6xl' },
  { char: '🌱', className: 'left-[18%] bottom-[8%] -rotate-12 text-4xl sm:text-5xl' },
  { char: '▶️', className: 'right-[20%] bottom-[10%] rotate-12 text-3xl sm:text-4xl' },
];

export default function AmbientSymbols() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 select-none overflow-hidden"
    >
      {SYMBOLS.map((s) => (
        <span
          key={s.char}
          className={`absolute opacity-[0.06] blur-[0.5px] ${s.className}`}
        >
          {s.char}
        </span>
      ))}
    </div>
  );
}
