import React, { useState } from 'react';
import {
  X,
  Download,
  Upload,
  Trash2,
  CheckCircle2,
  HardDrive,
  LogOut,
  AlertTriangle,
  HelpCircle,
} from 'lucide-react';

export default function SettingsModal({
  open,
  activeUser,
  requirePassword = false,
  dataSource,
  syncStatus,
  counts = { total: 0, watchlist: 0, watched: 0, discoverSwipes: 0 },
  onClose,
  onOpenGuide,
  onSwitchProfile,
  onLogout,
  onExportPersonal,
  onExport,
  onImport,
  onClearWatchlist,
  onClearDiary,
  onClearDiscoverSwipes,
  onClearAll,
}) {
  const [confirmMode, setConfirmMode] = useState(null); // null | 'watchlist' | 'diary' | 'discoverSwipes' | 'all'
  const [confirmText, setConfirmText] = useState('');

  if (!open) return null;

  const tmdbLive = dataSource === 'proxy' || dataSource === 'direct';
  const cloudLive = syncStatus?.mode === 'cloud';

  const resetConfirm = () => {
    setConfirmMode(null);
    setConfirmText('');
  };

  const executeConfirm = async () => {
    if (confirmMode === 'watchlist') {
      await onClearWatchlist();
    } else if (confirmMode === 'diary') {
      await onClearDiary();
    } else if (confirmMode === 'discoverSwipes') {
      await onClearDiscoverSwipes();
    } else if (confirmMode === 'all' && confirmText.trim().toUpperCase() === 'CANCELLA') {
      await onClearAll();
    } else {
      return;
    }
    resetConfirm();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={() => {
        resetConfirm();
        onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Impostazioni e Backup"
        className="animate-fade-in-up relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-white/15 bg-[#141722] p-6 shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
        onClick={(ev) => ev.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => {
            resetConfirm();
            onClose();
          }}
          aria-label="Chiudi impostazioni"
          className="absolute right-4 top-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/60 text-zinc-200 hover:bg-zinc-800"
        >
          <X className="h-4 w-4" />
        </button>

        <h2 className="font-display text-xl font-bold text-white">Impostazioni &amp; Backup</h2>
        <p className="mt-1 text-sm text-zinc-400">
          Stato dei servizi collegati, profilo attivo e pulizia sicura dei dati.
        </p>

        {/* Stato servizi */}
        <div className="mt-5 space-y-2.5">
          <div className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3">
            <div>
              <div className="text-sm font-semibold text-zinc-100">Catalogo TMDB</div>
              <div className="text-xs text-zinc-400">
                {tmdbLive ? 'Connesso via variabili Vercel' : 'Catalogo locale di anteprima'}
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                tmdbLive
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-amber-400/40 bg-amber-400/15 text-amber-300'
              }`}
            >
              <CheckCircle2 className="h-3 w-3" />
              {tmdbLive ? 'Attivo' : 'Locale'}
            </span>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3">
            <div>
              <div className="text-sm font-semibold text-zinc-100">Sincronizzazione dati</div>
              <div className="text-xs text-zinc-400">
                {cloudLive ? 'Database Supabase live attivo' : 'Salvataggio solo su questo dispositivo'}
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                cloudLive
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-amber-400/40 bg-amber-400/15 text-amber-300'
              }`}
            >
              <HardDrive className="h-3 w-3" />
              {syncStatus?.label || 'Locale'}
            </span>
          </div>
        </div>

        <hr className="my-5 border-white/[0.08]" />

        {/* Profilo */}
        <div className="space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Profilo ({activeUser === 'eusebia' ? 'Eusebia' : 'Claudio'})
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                resetConfirm();
                onClose();
                onSwitchProfile();
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-white/[0.1]"
            >
              Cambia profilo
            </button>
            <button
              type="button"
              onClick={() => {
                resetConfirm();
                onClose();
                onOpenGuide();
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-400/10 px-3.5 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-400/20"
            >
              <HelpCircle className="h-3.5 w-3.5" /> Guida rapida &amp; Installa
            </button>
            {requirePassword && (
              <button
                type="button"
                onClick={() => {
                  resetConfirm();
                  onClose();
                  onLogout();
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2 text-xs font-semibold text-zinc-300 transition hover:bg-white/[0.1]"
              >
                <LogOut className="h-3.5 w-3.5" /> Esci
              </button>
            )}
          </div>
        </div>

        <hr className="my-5 border-white/[0.08]" />

        {/* Backup */}
        <div className="space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Backup
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onExportPersonal}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-400/10 px-3.5 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-400/20"
            >
              <Download className="h-3.5 w-3.5" /> I miei dati ({activeUser === 'eusebia' ? 'Eusebia' : 'Claudio'})
            </button>
            <button
              type="button"
              onClick={onExport}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-white/[0.1]"
            >
              <Download className="h-3.5 w-3.5" /> Backup stanza
            </button>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-white/[0.1]">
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
          </div>
        </div>

        {activeUser === 'claudio' && (
          <>
            <hr className="my-5 border-white/[0.08]" />

            {/* Pulizia dati con conferma (solo Claudio) */}
            <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold uppercase tracking-wider text-red-300">
              Pulizia dati ({counts.total} {counts.total === 1 ? 'titolo' : 'titoli'})
            </div>
          </div>

          {!confirmMode ? (
            <div className="grid gap-2">
              <button
                type="button"
                disabled={counts.watchlist === 0}
                onClick={() => setConfirmMode('watchlist')}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs font-semibold text-zinc-200 transition hover:border-amber-400/40 hover:bg-amber-400/10 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span>Svuota solo &ldquo;In programma&rdquo;</span>
                <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                  {counts.watchlist}
                </span>
              </button>

              <button
                type="button"
                disabled={counts.watched === 0}
                onClick={() => setConfirmMode('diary')}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs font-semibold text-zinc-200 transition hover:border-sky-400/40 hover:bg-sky-500/10 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span>Azzera solo &ldquo;Visti &amp; Diario&rdquo;</span>
                <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                  {counts.watched}
                </span>
              </button>

              <button
                type="button"
                disabled={(counts.discoverSwipes || 0) === 0}
                onClick={() => setConfirmMode('discoverSwipes')}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs font-semibold text-zinc-200 transition hover:border-purple-400/40 hover:bg-purple-500/10 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span>Azzera swipe &ldquo;Scopri nuovi&rdquo;</span>
                <span className="rounded-full bg-purple-500/15 px-2 py-0.5 text-[10px] font-bold text-purple-300">
                  {counts.discoverSwipes || 0}
                </span>
              </button>

              <button
                type="button"
                disabled={counts.total === 0}
                onClick={() => {
                  setConfirmText('');
                  setConfirmMode('all');
                }}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-red-400/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-semibold text-red-200 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Trash2 className="h-3.5 w-3.5" /> Cancella tutto il database
                </span>
                <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-[10px] font-bold text-red-200">
                  {counts.total}
                </span>
              </button>
            </div>
          ) : (
            <div className="space-y-3 rounded-2xl border border-red-400/40 bg-red-500/10 p-4">
              <div className="flex items-start gap-2.5 text-xs text-red-100">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" />
                <div>
                  {confirmMode === 'watchlist' && (
                    <>
                      Vuoi rimuovere tutti i <strong>{counts.watchlist}</strong> titoli da{' '}
                      <strong>In programma</strong>? I titoli già visti restano nel Diario.
                    </>
                  )}
                  {confirmMode === 'diary' && (
                    <>
                      Vuoi azzerare stati <em>Visto</em>, voti e ricordi di{' '}
                      <strong>{counts.watched}</strong> titoli? I titoli salvati in{' '}
                      <em>In programma</em> resteranno.
                    </>
                  )}
                  {confirmMode === 'discoverSwipes' && (
                    <>
                      Vuoi azzerare tutti i <strong>{counts.discoverSwipes || 0}</strong> swipe di{' '}
                      <strong>Scopri nuovi</strong> (per entrambi)? La lista <em>In programma</em>{' '}
                      e il <em>Diario</em> non verranno toccati.
                    </>
                  )}
                  {confirmMode === 'all' && (
                    <>
                      Azione irreversibile: cancellerà tutti i <strong>{counts.total}</strong>{' '}
                      titoli sia da questo dispositivo che da Supabase. Scrivi{' '}
                      <code className="rounded bg-black/30 px-1 font-bold text-white">CANCELLA</code>{' '}
                      per confermare.
                    </>
                  )}
                </div>
              </div>

              {confirmMode === 'all' && (
                <input
                  type="text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="Scrivi CANCELLA"
                  autoFocus
                  className="w-full rounded-xl border border-red-300/30 bg-[#0e1017] px-3 py-2 text-xs text-white outline-none focus:border-red-400"
                />
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={executeConfirm}
                  disabled={confirmMode === 'all' && confirmText.trim().toUpperCase() !== 'CANCELLA'}
                  className="flex-1 cursor-pointer rounded-xl bg-red-500 px-3 py-2 text-xs font-bold text-white transition hover:bg-red-400 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Conferma eliminazione
                </button>
                <button
                  type="button"
                  onClick={resetConfirm}
                  className="cursor-pointer rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-white/[0.12]"
                >
                  Annulla
                </button>
              </div>
            </div>
          )}
        </div>
          </>
        )}

        <div className="mt-5 flex items-center justify-center gap-1.5 border-t border-white/[0.06] pt-3 text-[11px] text-zinc-400">
          <span>
            CineDuo ·{' '}
            <span className="font-medium text-zinc-200">
              Bia<span className="mx-[0.5px] font-serif italic text-amber-400">&amp;</span>Clod
            </span>
          </span>
          <span className="rounded-full border border-white/15 bg-white/[0.04] px-1.5 py-[1px] font-mono text-[9px] text-zinc-400">
            v{typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev'}
          </span>
        </div>
      </div>
    </div>
  );
}
