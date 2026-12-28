import React, { useState } from 'react';
import { Film, Lock, ArrowRight } from 'lucide-react';
import { USER_A, USER_B } from '../data/seed.js';
import AmbientSymbols from './AmbientSymbols.jsx';

const APP_PASSCODE = 'cinema';

export default function ProfileGate({ onLogin, requirePassword = true, initialProfile = 'claudio' }) {
  const [selected, setSelected] = useState(initialProfile);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const profiles = [
    {
      id: 'claudio',
      name: USER_A,
      initial: USER_A.slice(0, 1),
      gradient: 'from-sky-500 to-indigo-600',
      ring: 'ring-sky-400/70',
      glow: 'shadow-sky-500/25',
    },
    {
      id: 'eusebia',
      name: USER_B,
      initial: USER_B.slice(0, 1),
      gradient: 'from-amber-400 to-orange-500',
      ring: 'ring-amber-400/70',
      glow: 'shadow-amber-500/25',
    },
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    if (requirePassword && password.trim().toLowerCase() !== APP_PASSCODE) {
      setError('Password non corretta. Riprova!');
      return;
    }
    setError('');
    onLogin(selected);
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0b0c10] px-4 py-10">
      <div className="pointer-events-none fixed -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-amber-400/20 blur-[120px]" />
      <div className="pointer-events-none fixed -bottom-44 -left-36 h-[460px] w-[460px] rounded-full bg-sky-600/20 blur-[120px]" />
      <AmbientSymbols />

      <div className="animate-fade-in-up relative z-10 w-full max-w-md rounded-3xl border border-white/10 bg-[#141722]/90 p-7 shadow-[0_28px_80px_rgba(0,0,0,0.7)] backdrop-blur-xl sm:p-8">
        <div className="flex flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 text-zinc-950 shadow-lg shadow-amber-500/25">
            <Film className="h-6 w-6" />
          </span>
          <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-white">
            CineMatch
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            {requirePassword ? 'Chi sta guardando stasera?' : 'Scegli il profilo attivo'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid grid-cols-2 gap-3">
            {profiles.map((p) => {
              const active = selected === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSelected(p.id);
                    setError('');
                  }}
                  className={`flex cursor-pointer flex-col items-center gap-2.5 rounded-2xl border p-4 transition active:scale-[0.98] ${
                    active
                      ? `border-white/30 bg-white/[0.08] ring-2 ${p.ring}`
                      : 'border-white/[0.08] bg-white/[0.03] opacity-75 hover:opacity-100'
                  }`}
                >
                  <span
                    className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br font-display text-2xl font-extrabold text-white shadow-lg ${p.gradient} ${p.glow}`}
                  >
                    {p.initial}
                  </span>
                  <span className="font-display text-base font-bold text-white">{p.name}</span>
                </button>
              );
            })}
          </div>

          {requirePassword && (
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-zinc-400">
                <Lock className="h-3.5 w-3.5" />
                Password di accesso
              </label>
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                placeholder="Inserisci la password..."
                className="w-full rounded-xl border border-white/15 bg-[#0e1017] px-3.5 py-2.5 text-sm text-white outline-none transition placeholder:text-zinc-500 focus:border-amber-400/60"
              />
              {error && <p className="mt-1.5 text-xs font-medium text-red-400">{error}</p>}
            </div>
          )}

          <button
            type="submit"
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 px-5 py-3 text-sm font-bold text-zinc-950 shadow-lg shadow-amber-500/25 transition hover:brightness-105 active:scale-[0.99]"
          >
            <span>Entra come {selected === 'claudio' ? USER_A : USER_B}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
