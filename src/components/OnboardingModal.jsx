import React, { useMemo, useState } from 'react';
import {
  X,
  Search,
  Dices,
  Smartphone,
  Share,
  MoreVertical,
  Download,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Check,
  Bookmark,
} from 'lucide-react';

function detectPlatform() {
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
  const isAndroid = /Android/i.test(ua);
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;
  return { isIOS, isAndroid, isStandalone };
}

export default function OnboardingModal({ open, activeUser = 'claudio', installPrompt, onInstall, onClose }) {
  const [step, setStep] = useState(0);
  const platform = useMemo(detectPlatform, [open]);
  const otherInitial = activeUser === 'eusebia' ? 'C.' : 'E.';

  if (!open) return null;

  const slides = [
    {
      icon: Search,
      eyebrow: 'Passo 1 di 3',
      title: 'Cerca e segna in un tap',
      desc: 'In Esplora & Cerca trovi film, serie TV, registi e attori. Usa i 3 pulsanti rapidi sotto ogni locandina:',
      body: (
        <div className="grid gap-2 text-left text-xs text-zinc-300">
          <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5">
            <span className="rounded-lg border border-sky-400/40 bg-sky-500/15 px-2 py-1 font-bold text-sky-300">
              Io / {otherInitial}
            </span>
            <span>Segna chi l’ha già visto. Se entrambi, diventa verde <strong>Visto da entrambi</strong>.</span>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5">
            <span className="inline-flex items-center justify-center rounded-lg border border-amber-400/45 bg-amber-400/15 px-2.5 py-1 text-amber-300">
              <Bookmark className="h-3.5 w-3.5 fill-amber-300" />
            </span>
            <span>Salva il titolo in <strong>In Programma</strong> con nota condivisa prima di vederlo.</span>
          </div>
        </div>
      ),
    },
    {
      icon: Dices,
      eyebrow: 'Passo 2 di 3',
      title: 'Scegliete senza fatica',
      desc: 'Tutto è sincronizzato in tempo reale tra i vostri due dispositivi:',
      body: (
        <div className="grid gap-2 text-left text-xs text-zinc-300">
          <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5">
            <Sparkles className="h-4 w-4 shrink-0 text-amber-400" />
            <span><strong>Consigliati:</strong> si aggiornano in automatico in base ai vostri gusti.</span>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5">
            <Dices className="h-4 w-4 shrink-0 text-amber-400" />
            <span><strong>Pesca a sorte!:</strong> estrae a caso un titolo da <em>In programma</em>.</span>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5">
            <Check className="h-4 w-4 shrink-0 text-emerald-400" />
            <span><strong>Diario &amp; Voti:</strong> doppio voto a stelline e commento dopo la visione.</span>
          </div>
        </div>
      ),
    },
    {
      icon: Smartphone,
      eyebrow: 'Passo 3 di 3',
      title: 'Aggiungi alla schermata Home',
      desc: platform.isStandalone
        ? 'CineMatch è già aperta come app a tutto schermo!'
        : 'Usala come una vera app a tutto schermo, senza barra del browser:',
      body: platform.isStandalone ? (
        <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-4 text-xs font-medium text-emerald-200">
          Ottimo, è già installata sul dispositivo. Buona serata cinema! 🍿
        </div>
      ) : platform.isIOS ? (
        <div className="space-y-2 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 text-left text-xs text-zinc-200">
          <div className="font-bold text-amber-300">Su iPhone (Safari):</div>
          <div className="flex items-center gap-2">
            <Share className="h-4 w-4 shrink-0 text-sky-400" />
            <span>1. Tocca <strong>Condividi</strong> in basso in Safari.</span>
          </div>
          <div className="pl-6">2. Scorri e scegli <strong>Aggiungi alla schermata Home</strong>.</div>
          <div className="pl-6">3. Premi <strong>Aggiungi</strong> in alto a destra.</div>
        </div>
      ) : (
        <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 text-left text-xs text-zinc-200">
          <div className="font-bold text-amber-300">
            {platform.isAndroid ? 'Su Android (Chrome):' : 'Da telefono o Chrome:'}
          </div>
          {installPrompt ? (
            <button
              type="button"
              onClick={onInstall}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 px-4 py-2.5 text-xs font-bold text-zinc-950 shadow-lg shadow-amber-500/20"
            >
              <Download className="h-4 w-4" />
              Installa CineMatch
            </button>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <MoreVertical className="h-4 w-4 shrink-0 text-zinc-400" />
                <span>Tocca <strong>⋮</strong> in alto a destra → <strong>Aggiungi a schermata Home</strong>.</span>
              </div>
              <div className="text-zinc-400">
                Su iPhone (Safari): <strong>Condividi</strong> → <strong>Aggiungi alla schermata Home</strong>.
              </div>
            </div>
          )}
        </div>
      ),
    },
  ];

  const current = slides[step];
  const Icon = current.icon;
  const isLast = step === slides.length - 1;

  const handleClose = () => {
    setStep(0);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={handleClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Guida rapida CineMatch"
        className="animate-fade-in-up relative w-full max-w-md rounded-3xl border border-white/15 bg-[#141722] p-6 text-center shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
        onClick={(ev) => ev.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Chiudi guida"
          className="absolute right-4 top-4 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/50 text-zinc-300 hover:bg-zinc-800"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400/20 to-amber-500/10 text-amber-300 ring-1 ring-amber-400/35">
          <Icon className="h-6 w-6" />
        </div>
        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-400">
          {current.eyebrow}
        </span>
        <h2 className="mt-1 font-display text-2xl font-bold text-white">{current.title}</h2>
        <p className="mt-1.5 text-sm text-zinc-400">{current.desc}</p>

        <div className="mt-4">{current.body}</div>

        {/* Dots */}
        <div className="mt-5 flex justify-center gap-1.5">
          {slides.map((s, idx) => (
            <button
              key={s.eyebrow}
              type="button"
              onClick={() => setStep(idx)}
              aria-label={`Vai a passo ${idx + 1}`}
              className={`h-1.5 cursor-pointer rounded-full transition-all ${
                idx === step ? 'w-6 bg-amber-400' : 'w-1.5 bg-white/20 hover:bg-white/40'
              }`}
            />
          ))}
        </div>

        {/* Actions */}
        <div className="mt-5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={step === 0 ? handleClose : () => setStep((s) => s - 1)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-white/10 px-3.5 py-2 text-xs font-semibold text-zinc-300 hover:bg-white/[0.06]"
          >
            {step === 0 ? (
              'Salta'
            ) : (
              <>
                <ChevronLeft className="h-4 w-4" /> Indietro
              </>
            )}
          </button>

          <button
            type="button"
            onClick={isLast ? handleClose : () => setStep((s) => s + 1)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 px-5 py-2 text-xs font-bold text-zinc-950 shadow-lg shadow-amber-500/20 hover:brightness-105"
          >
            {isLast ? (
              'Iniziamo! 🍿'
            ) : (
              <>
                Avanti <ChevronRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
