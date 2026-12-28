import React, { useEffect, useState } from 'react';
import { X, Download, Upload, RotateCcw } from 'lucide-react';
import { getApiKey } from '../lib/tmdb.js';
import { getFirebaseConfig } from '../lib/store.js';

export default function SettingsModal({
  open,
  onClose,
  onSaveKeys,
  onClearKeys,
  onExport,
  onImport,
  onResetDemo,
}) {
  const [tmdbKey, setTmdbKey] = useState('');
  const [fbText, setFbText] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setTmdbKey(getApiKey());
    const fb = getFirebaseConfig();
    setFbText(fb ? JSON.stringify(fb, null, 2) : '');
    setError('');
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    try {
      onSaveKeys(tmdbKey.trim(), fbText.trim());
      onClose();
    } catch (err) {
      setError(err.message || 'Configurazione non valida.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="animate-fade-in-up relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/15 bg-[#141722] p-6 shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
        onClick={(ev) => ev.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Chiudi impostazioni"
          className="absolute right-4 top-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/60 text-zinc-200 hover:bg-zinc-800"
        >
          <X className="h-4 w-4" />
        </button>

        <h2 className="font-display text-xl font-bold text-white">Impostazioni &amp; Sincronizzazione</h2>
        <p className="mt-1 text-sm text-zinc-400">
          Su Vercel puoi impostare <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs">TMDB_API_KEY</code> come variabile d&apos;ambiente (zero chiavi nel browser). Qui puoi anche inserirle localmente.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
              TMDB API Key (v3)
            </label>
            <input
              type="text"
              value={tmdbKey}
              onChange={(e) => setTmdbKey(e.target.value)}
              placeholder="Es. a1b2c3d4e5f6..."
              className="w-full rounded-xl border border-white/15 bg-[#0e1017] px-3 py-2.5 text-sm text-white outline-none focus:border-amber-400/60"
            />
            <p className="mt-1 text-xs text-zinc-500">
              Usa solo la chiave corta v3 da{' '}
              <a
                href="https://www.themoviedb.org/settings/api"
                target="_blank"
                rel="noreferrer"
                className="text-amber-400 hover:underline"
              >
                themoviedb.org/settings/api
              </a>
              .
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
              Firebase Config (JSON opzionale)
            </label>
            <textarea
              rows={5}
              value={fbText}
              onChange={(e) => setFbText(e.target.value)}
              placeholder='{"apiKey":"...","authDomain":"...","projectId":"...","appId":"..."}'
              className="w-full resize-y rounded-xl border border-white/15 bg-[#0e1017] px-3 py-2.5 font-mono text-xs text-zinc-100 outline-none focus:border-amber-400/60"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
              {error}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className="cursor-pointer rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 px-4 py-2.5 text-sm font-bold text-zinc-950 transition hover:brightness-105"
            >
              Salva impostazioni
            </button>
            <button
              type="button"
              onClick={onClearKeys}
              className="cursor-pointer rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-zinc-300 transition hover:bg-white/[0.06]"
            >
              Rimuovi chiavi
            </button>
          </div>
        </form>

        <hr className="my-5 border-white/[0.08]" />

        <div className="space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Backup &amp; dati locali
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onExport}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-white/[0.1]"
            >
              <Download className="h-3.5 w-3.5" /> Esporta JSON
            </button>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-white/[0.1]">
              <Upload className="h-3.5 w-3.5" /> Importa JSON
              <input
                type="file"
                accept="application/json"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImport(file);
                  e.target.value = '';
                }}
              />
            </label>
            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-200 hover:bg-red-500/20"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Ripristina esempi
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
