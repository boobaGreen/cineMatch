import React from 'react';
import { X, Download, Upload, Trash2, CheckCircle2, HardDrive, LogOut } from 'lucide-react';

export default function SettingsModal({
  open,
  activeUser,
  dataSource,
  syncStatus,
  onClose,
  onSwitchProfile,
  onLogout,
  onExport,
  onImport,
  onClearAll,
}) {
  if (!open) return null;

  const tmdbLive = dataSource === 'proxy' || dataSource === 'direct';
  const cloudLive = syncStatus?.mode === 'cloud';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="animate-fade-in-up relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-white/15 bg-[#141722] p-6 shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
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

        <h2 className="font-display text-xl font-bold text-white">Impostazioni &amp; Backup</h2>
        <p className="mt-1 text-sm text-zinc-400">
          Stato dei servizi collegati e gestione dei dati salvati.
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
                {cloudLive ? 'Database cloud condiviso attivo' : 'Salvataggio solo su questo dispositivo'}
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

        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Profilo ({activeUser === 'eusebia' ? 'Eusebia' : 'Claudio'})
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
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
                onClose();
                onLogout();
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2 text-xs font-semibold text-zinc-300 transition hover:bg-white/[0.1]"
            >
              <LogOut className="h-3.5 w-3.5" /> Esci
            </button>
          </div>
        </div>

        <hr className="my-5 border-white/[0.08]" />

        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Backup &amp; dati
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onExport}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-white/[0.1]"
            >
              <Download className="h-3.5 w-3.5" /> Esporta JSON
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
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-red-400/30 bg-red-500/10 px-3.5 py-2 text-xs font-semibold text-red-200 transition hover:bg-red-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" /> Svuota tutto
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
