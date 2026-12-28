import React, { useEffect, useState } from 'react';
import { X, Eye, Bookmark, Play, Tv } from 'lucide-react';
import Poster from './Poster.jsx';
import StarRating from './StarRating.jsx';
import { getWatchBadge } from './MediaCard.jsx';
import { getDetails, getExtras } from '../lib/tmdb.js';
import { USER_A, USER_B } from '../data/seed.js';

export default function DetailModal({
  item,
  saved,
  activeUser = 'claudio',
  onClose,
  onToggleClaudio,
  onToggleEusebia,
  onToggleWatchlist,
  onUpdateField,
  onSetRating,
  onSearchPerson,
}) {
  const [details, setDetails] = useState(item);
  const [extras, setExtras] = useState({ providers: [], rentProviders: [], providersLink: null, trailerKey: null });
  const [showTrailer, setShowTrailer] = useState(false);
  const [noteClaudio, setNoteClaudio] = useState(saved?.note || '');
  const [noteEusebia, setNoteEusebia] = useState(saved?.note_eusebia || '');
  const [commentClaudio, setCommentClaudio] = useState(saved?.diary_comment || '');
  const [commentEusebia, setCommentEusebia] = useState(saved?.diary_comment_eusebia || '');

  useEffect(() => {
    setDetails(item);
    setExtras({ providers: [], rentProviders: [], providersLink: null, trailerKey: null });
    setShowTrailer(false);
    setNoteClaudio(saved?.note || '');
    setNoteEusebia(saved?.note_eusebia || '');
    setCommentClaudio(saved?.diary_comment || '');
    setCommentEusebia(saved?.diary_comment_eusebia || '');
    if (!item) return;

    let cancelled = false;
    getDetails(item.media_type, item.tmdb_id)
      .then((full) => {
        if (!cancelled && full) setDetails((prev) => ({ ...prev, ...full }));
      })
      .catch(() => {});

    getExtras(item.media_type, item.tmdb_id)
      .then((ex) => {
        if (!cancelled && ex) setExtras(ex);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [item?.media_type, item?.tmdb_id]);

  if (!item) return null;

  const badge = getWatchBadge(saved);
  const c = Boolean(saved?.watched_claudio);
  const e = Boolean(saved?.watched_eusebia);
  const both = c && e;
  const wl = Boolean(saved?.watchlist);

  const runtime = details?.runtime
    ? details.media_type === 'tv'
      ? `${details.runtime} min/ep`
      : `${details.runtime} min`
    : '';

  const activeProviders = extras.providers.length > 0 ? extras.providers : extras.rentProviders;
  const isRentOnly = extras.providers.length === 0 && extras.rentProviders.length > 0;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={details?.title || item.title}
        className="animate-fade-in-up relative grid max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-white/15 bg-[#141722] shadow-[0_24px_70px_rgba(0,0,0,0.75)] md:grid-cols-[260px_1fr]"
        onClick={(ev) => ev.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Chiudi scheda"
          className="absolute right-3.5 top-3.5 z-20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/70 text-zinc-200 transition hover:bg-zinc-800"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center justify-center bg-[#0e1017] md:sticky md:top-0">
          <div className="aspect-[2/3] w-full max-w-[260px] md:max-w-none">
            <Poster item={details || item} />
          </div>
        </div>

        <div className="flex flex-col gap-4 p-6">
          <div>
            <span className={`mb-2 inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badge.className}`}>
              {badge.text}
            </span>
            <h2 className="pr-8 font-display text-2xl font-bold leading-tight text-white">
              {details?.title || item.title}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
              <span>{item.media_type === 'tv' ? 'Serie TV' : 'Film'}</span>
              {details?.year && <span>• {details.year}</span>}
              {runtime && <span>• {runtime}</span>}
              {details?.vote_average > 0 && (
                <span className="font-semibold text-amber-400">• ★ {details.vote_average}</span>
              )}
            </div>
            {details?.genres?.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {details.genres.map((g) => (
                  <span
                    key={g}
                    className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] text-zinc-300"
                  >
                    {g}
                  </span>
                ))}
              </div>
            )}
          </div>

          <p className="text-sm leading-relaxed text-zinc-300">
            {details?.overview || 'Nessuna trama disponibile in italiano per questo titolo.'}
          </p>

          {/* Cast, Regia & Musiche (cliccabili per cercare subito!) */}
          {(details?.directors?.length > 0 || details?.composers?.length > 0 || details?.cast?.length > 0) && (
            <div className="space-y-2 rounded-2xl border border-white/[0.08] bg-white/[0.025] px-3.5 py-3 text-xs">
              {details?.directors?.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-zinc-400">
                    {item.media_type === 'tv' ? 'Creata da:' : 'Regia:'}
                  </span>
                  {details.directors.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => onSearchPerson?.(name)}
                      title={`Cerca tutti i titoli di ${name}`}
                      className="cursor-pointer rounded-md bg-white/[0.05] px-1.5 py-0.5 font-medium text-amber-200 transition hover:bg-amber-400/20 hover:text-amber-100"
                    >
                      {name}
                    </button>
                  ))}
                </div>
              )}

              {details?.composers?.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-zinc-400">Musiche:</span>
                  {details.composers.map((name) => (
                    <span
                      key={name}
                      className="rounded-md bg-white/[0.04] px-1.5 py-0.5 text-zinc-300"
                    >
                      {name}
                    </span>
                  ))}
                </div>
              )}

              {details?.cast?.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-zinc-400">Cast:</span>
                  {details.cast.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => onSearchPerson?.(name)}
                      title={`Cerca film e serie con ${name}`}
                      className="cursor-pointer rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[11px] text-zinc-200 transition hover:border-amber-400/40 hover:bg-amber-400/10 hover:text-amber-200"
                    >
                      {name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Dove guardarlo + Trailer */}
          {(activeProviders.length > 0 || extras.trailerKey) && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5">
              {activeProviders.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-400">
                    <Tv className="h-3.5 w-3.5" />
                    {isRentOnly ? 'Noleggio:' : 'In streaming:'}
                  </span>
                  {activeProviders.map((p) => (
                    <a
                      key={p.id}
                      href={extras.providersLink || '#'}
                      target="_blank"
                      rel="noreferrer"
                      title={p.name}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-black/30 px-1.5 py-1 text-[11px] font-medium text-zinc-200 transition hover:border-amber-400/40"
                    >
                      {p.logo && (
                        <img
                          src={p.logo}
                          alt={p.name}
                          className="h-5 w-5 rounded-md object-cover"
                        />
                      )}
                      <span className="hidden sm:inline">{p.name}</span>
                    </a>
                  ))}
                </div>
              ) : (
                <span className="text-[11px] text-zinc-500">Streaming IT non segnalato</span>
              )}

              {extras.trailerKey && (
                <button
                  type="button"
                  onClick={() => setShowTrailer((s) => !s)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-400/15 px-3 py-1.5 text-xs font-bold text-amber-300 transition hover:bg-amber-400/25"
                >
                  <Play className="h-3.5 w-3.5 fill-amber-300" />
                  {showTrailer ? 'Chiudi trailer' : 'Trailer'}
                </button>
              )}
            </div>
          )}

          {showTrailer && extras.trailerKey && (
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-black aspect-video">
              <iframe
                src={`https://www.youtube.com/embed/${extras.trailerKey}?autoplay=1&rel=0`}
                title={`Trailer di ${details?.title || item.title}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
          )}

          {/* Toggle principali */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onToggleClaudio(details || item)}
              className={`cursor-pointer rounded-xl border px-2 py-2.5 text-center transition ${
                both
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                  : c
                  ? 'border-sky-400/40 bg-sky-500/15 text-sky-200'
                  : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:border-white/20'
              }`}
            >
              <div className="text-xs font-bold">{USER_A}</div>
              <div className="mt-0.5 flex items-center justify-center gap-1 text-[11px] opacity-85">
                {c && <Eye className="h-3 w-3" />}
                <span>{c ? 'Visto' : 'Non visto'}</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onToggleEusebia(details || item)}
              className={`cursor-pointer rounded-xl border px-2 py-2.5 text-center transition ${
                both
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                  : e
                  ? 'border-orange-400/40 bg-orange-500/15 text-orange-200'
                  : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:border-white/20'
              }`}
            >
              <div className="text-xs font-bold">{USER_B}</div>
              <div className="mt-0.5 flex items-center justify-center gap-1 text-[11px] opacity-85">
                {e && <Eye className="h-3 w-3" />}
                <span>{e ? 'Visto' : 'Non visto'}</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onToggleWatchlist(details || item)}
              className={`cursor-pointer rounded-xl border px-2 py-2.5 text-center transition ${
                wl
                  ? 'border-amber-400/45 bg-amber-400/15 text-amber-200'
                  : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:border-white/20'
              }`}
            >
              <div className="text-xs font-bold">Lista</div>
              <div className="mt-0.5 flex items-center justify-center gap-1 text-[11px] opacity-85">
                <Bookmark className={`h-3 w-3 ${wl ? 'fill-amber-300' : ''}`} />
                <span>{wl ? 'In programma' : 'Aggiungi'}</span>
              </div>
            </button>
          </div>

          {/* Note personali prima della visione (separate per Claudio ed Eusebia) */}
          <div className="grid gap-2 sm:grid-cols-2">
            {(activeUser === 'eusebia'
              ? [
                  { id: 'eusebia', name: USER_B, isMe: true, val: noteEusebia, set: setNoteEusebia, field: 'note_eusebia', border: 'focus:border-orange-400/60' },
                  { id: 'claudio', name: USER_A, isMe: false, val: noteClaudio, set: setNoteClaudio, field: 'note', border: 'focus:border-sky-400/60' },
                ]
              : [
                  { id: 'claudio', name: USER_A, isMe: true, val: noteClaudio, set: setNoteClaudio, field: 'note', border: 'focus:border-sky-400/60' },
                  { id: 'eusebia', name: USER_B, isMe: false, val: noteEusebia, set: setNoteEusebia, field: 'note_eusebia', border: 'focus:border-orange-400/60' },
                ]
            ).map((n) => (
              <div key={n.id}>
                <label className="mb-1 block text-xs font-semibold text-zinc-400">
                  Nota {n.name} {n.isMe && <span className="font-normal text-zinc-500">(tu)</span>}
                </label>
                <textarea
                  rows={2}
                  value={n.val}
                  onChange={(ev) => n.set(ev.target.value)}
                  onBlur={() => onUpdateField(details || item, { [n.field]: n.val.trim() }, `Nota di ${n.name} salvata`)}
                  placeholder={`Prima di vederlo (${n.name})…`}
                  className={`w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-zinc-100 outline-none transition placeholder:text-zinc-500 ${n.border}`}
                />
              </div>
            ))}
          </div>

          {/* Doppio voto & diario se visto da almeno uno */}
          {(c || e) && (
            <div className="space-y-3 border-t border-white/[0.08] pt-3">
              <div className="grid grid-cols-2 gap-2.5">
                {activeUser === 'eusebia' ? (
                  <>
                    <StarRating
                      label={`Voto ${USER_B} (tu)`}
                      value={saved?.rating_eusebia || 0}
                      onChange={(val) => onSetRating(details || item, 'eusebia', val)}
                    />
                    <StarRating
                      label={`Voto ${USER_A}`}
                      value={saved?.rating_claudio || 0}
                      onChange={(val) => onSetRating(details || item, 'claudio', val)}
                    />
                  </>
                ) : (
                  <>
                    <StarRating
                      label={`Voto ${USER_A} (tu)`}
                      value={saved?.rating_claudio || 0}
                      onChange={(val) => onSetRating(details || item, 'claudio', val)}
                    />
                    <StarRating
                      label={`Voto ${USER_B}`}
                      value={saved?.rating_eusebia || 0}
                      onChange={(val) => onSetRating(details || item, 'eusebia', val)}
                    />
                  </>
                )}
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {(activeUser === 'eusebia'
                  ? [
                      { id: 'eusebia', name: USER_B, isMe: true, val: commentEusebia, set: setCommentEusebia, field: 'diary_comment_eusebia', border: 'focus:border-orange-400/60' },
                      { id: 'claudio', name: USER_A, isMe: false, val: commentClaudio, set: setCommentClaudio, field: 'diary_comment', border: 'focus:border-sky-400/60' },
                    ]
                  : [
                      { id: 'claudio', name: USER_A, isMe: true, val: commentClaudio, set: setCommentClaudio, field: 'diary_comment', border: 'focus:border-sky-400/60' },
                      { id: 'eusebia', name: USER_B, isMe: false, val: commentEusebia, set: setCommentEusebia, field: 'diary_comment_eusebia', border: 'focus:border-orange-400/60' },
                    ]
                ).map((cItem) => (
                  <div key={cItem.id}>
                    <label className="mb-1 block text-xs font-semibold text-zinc-400">
                      Commento {cItem.name} {cItem.isMe && <span className="font-normal text-zinc-500">(tu)</span>}
                    </label>
                    <textarea
                      rows={2}
                      value={cItem.val}
                      onChange={(ev) => cItem.set(ev.target.value)}
                      onBlur={() =>
                        onUpdateField(
                          details || item,
                          { [cItem.field]: cItem.val.trim() },
                          `Commento di ${cItem.name} salvato`
                        )
                      }
                      placeholder={`Dopo la visione (${cItem.name})…`}
                      className={`w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-zinc-100 outline-none transition placeholder:text-zinc-500 ${cItem.border}`}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
