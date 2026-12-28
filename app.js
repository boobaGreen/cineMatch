/**
 * Logica UI principale di "CineMatch" (Claudio & Eusebia)
 */
(function () {
  const Store = window.BiaFilmStore;
  const TMDB = window.BiaFilmTMDB;

  const USER_A = window.BiaFilmConfig?.USER_A_NAME || 'Claudio';
  const USER_B = window.BiaFilmConfig?.USER_B_NAME || 'Eusebia';

  const state = {
    activeTab: 'home',
    exploreMood: 'trending',
    exploreQuery: '',
    exploreResults: [],
    hideBothWatched: false,
    watchlistType: 'movie',
    diaryFilter: 'all',
    recsItems: [],
    recsSeeds: [],
    pickerScope: 'all',
    pickerTimer: null,
    pickerWinner: null,
    searchDebounce: null,
    bannerDismissed: sessionStorage.getItem('biafilm_banner_dismissed') === '1',
    currentDetailItem: null,
  };

  // Helper DOM
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(msg) {
    const stack = $('#toastStack');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 2400);
  }

  function getWatchBadgeInfo(saved) {
    const c = Boolean(saved?.watched_claudio);
    const e = Boolean(saved?.watched_eusebia);
    if (c && e) {
      return { text: 'Visto da entrambi', cls: 'badge--status-both', status: 'both' };
    }
    if (c) {
      return { text: `Già visto da ${USER_A}`, cls: 'badge--status-one', status: 'claudio' };
    }
    if (e) {
      return { text: `Già visto da ${USER_B}`, cls: 'badge--status-one', status: 'eusebia' };
    }
    return { text: 'Nuovo per entrambi', cls: 'badge--status-new', status: 'new' };
  }

  function getPalette(item) {
    const local = TMDB.findLocalById(item.media_type, item.tmdb_id);
    if (local?.palette) return local.palette;
    const palettes = [
      ['#2d2440', '#694e87'],
      ['#1b3545', '#447996'],
      ['#402520', '#96543d'],
      ['#1b3a30', '#448269'],
      ['#3d2838', '#8c536d'],
    ];
    const idx = Math.abs(Number(item.tmdb_id) || 0) % palettes.length;
    return palettes[idx];
  }

  function renderPosterMarkup(item) {
    const url = TMDB.getPosterUrl(item.poster_path);
    if (url) {
      return `<img class="media-card__poster-img" src="${esc(url)}" alt="${esc(item.title)}" loading="lazy" />`;
    }
    const [c1, c2] = getPalette(item);
    return `
      <div class="poster-fallback" style="background: linear-gradient(155deg, ${c1} 0%, ${c2} 100%);">
        <div class="poster-fallback__content">
          <div class="poster-fallback__type">${item.media_type === 'tv' ? 'Serie TV' : 'Film'}</div>
          <div class="poster-fallback__title">${esc(item.title)}</div>
          ${item.year ? `<div class="poster-fallback__year">${esc(item.year)}</div>` : ''}
        </div>
      </div>
    `;
  }

  function mergeWithSaved(baseItem) {
    const saved = Store.get(baseItem.media_type, baseItem.tmdb_id);
    return {
      ...baseItem,
      saved,
      watched_claudio: Boolean(saved?.watched_claudio),
      watched_eusebia: Boolean(saved?.watched_eusebia),
      watchlist: Boolean(saved?.watchlist),
      note: saved?.note || '',
      rating_claudio: saved?.rating_claudio || 0,
      rating_eusebia: saved?.rating_eusebia || 0,
      diary_comment: saved?.diary_comment || '',
    };
  }

  // Render singola poster card
  function createMediaCardHTML(rawItem) {
    const item = mergeWithSaved(rawItem);
    const badge = getWatchBadgeInfo(item);
    const both = item.watched_claudio && item.watched_eusebia;
    const claudioCls = both ? 'is-both' : (item.watched_claudio ? 'is-watched-claudio' : '');
    const eusebiaCls = both ? 'is-both' : (item.watched_eusebia ? 'is-watched-eusebia' : '');
    const wlCls = item.watchlist ? 'is-watchlist' : '';
    const ratingTxt = item.vote_average ? `★ ${item.vote_average}` : '';
    const keyAttr = `data-type="${esc(item.media_type)}" data-id="${esc(item.tmdb_id)}"`;

    return `
      <article class="media-card" ${keyAttr}>
        <div class="media-card__poster-wrap" data-action="open-detail" ${keyAttr}>
          ${renderPosterMarkup(item)}
          <div class="media-card__top-badges">
            <span class="badge badge--type">${item.media_type === 'tv' ? 'Serie' : 'Film'}</span>
            ${item.watchlist ? '<span class="badge badge--gold">In programma</span>' : ''}
          </div>
          <div class="media-card__status-ribbon">
            <span class="badge ${badge.cls}">${esc(badge.text)}</span>
          </div>
        </div>
        <div class="media-card__body">
          <h3 class="media-card__title" data-action="open-detail" ${keyAttr}>${esc(item.title)}</h3>
          <div class="media-card__meta">
            <span>${esc(item.year || '—')}</span>
            <span class="media-card__rating">${esc(ratingTxt)}</span>
          </div>
          <div class="card-toggles">
            <button type="button" class="mini-toggle ${claudioCls}" data-action="toggle-claudio" ${keyAttr} title="Segna visto da ${USER_A}">
              ${item.watched_claudio ? '👁️' : '○'} ${USER_A.slice(0, 1)}.
            </button>
            <button type="button" class="mini-toggle ${eusebiaCls}" data-action="toggle-eusebia" ${keyAttr} title="Segna visto da ${USER_B}">
              ${item.watched_eusebia ? '👁️' : '○'} ${USER_B.slice(0, 1)}.
            </button>
            <button type="button" class="mini-toggle ${wlCls}" data-action="toggle-watchlist" ${keyAttr} title="Aggiungi o togli da In programma">
              ${item.watchlist ? '★' : '☆'}
            </button>
          </div>
        </div>
      </article>
    `;
  }

  // Trova metadati completi da cache locale/risultati
  function resolveItemData(mediaType, tmdbId) {
    const id = Number(tmdbId);
    return (
      state.exploreResults.find((i) => i.media_type === mediaType && i.tmdb_id === id) ||
      state.recsItems.find((i) => i.media_type === mediaType && i.tmdb_id === id) ||
      TMDB.findLocalById(mediaType, id) ||
      Store.get(mediaType, id) ||
      { tmdb_id: id, media_type: mediaType, title: 'Titolo' }
    );
  }

  // Navigazione schede
  function switchTab(tabName) {
    state.activeTab = tabName;
    $$('.tab-panel').forEach((p) => p.classList.toggle('is-active', p.dataset.panel === tabName));
    $$('[data-tab]').forEach((b) => b.classList.toggle('is-active', b.dataset.tab === tabName));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Aggiornamento banner modalità anteprima
  function updateBanner() {
    const banner = $('#setupBanner');
    banner.hidden = TMDB.hasApiKey() || state.bannerDismissed;
  }

  // Aggiornamento contatori globali
  function updateCounts() {
    const all = Store.getAll();
    const wl = all.filter((i) => i.watchlist);
    const wlMovies = wl.filter((i) => i.media_type === 'movie').length;
    const wlTv = wl.filter((i) => i.media_type === 'tv').length;
    const both = all.filter((i) => i.watched_claudio && i.watched_eusebia).length;
    const one = all.filter((i) => i.watched_claudio !== i.watched_eusebia).length;
    const watched = all.filter((i) => i.watched_claudio || i.watched_eusebia).length;

    $('#statWatchlist').textContent = wl.length;
    $('#statBoth').textContent = both;
    $('#statOne').textContent = one;

    $('#navWatchlistCountDesktop').textContent = wl.length;
    $('#navDiaryCountDesktop').textContent = watched;

    const mobBadge = $('#navWatchlistCountMobile');
    mobBadge.textContent = wl.length;
    mobBadge.hidden = wl.length === 0;

    $('#wlMovieCount').textContent = wlMovies;
    $('#wlTvCount').textContent = wlTv;
  }

  // RENDER TAB 1: PER VOI
  function renderHome() {
    const all = Store.getAll();
    const watchlist = all.filter((i) => i.watchlist);

    // Consigliati
    const recsRail = $('#recsRail');
    if (state.recsItems.length === 0) {
      recsRail.innerHTML = `<div class="empty-state" style="grid-column:auto; min-width:280px;"><p class="empty-state__desc">Aggiungi qualche titolo visto o in programma per sbloccare consigli mirati.</p></div>`;
    } else {
      recsRail.innerHTML = state.recsItems.map(createMediaCardHTML).join('');
    }
    const seedLabel = $('#recsSourceLabel');
    if (state.recsSeeds.length > 0) {
      seedLabel.textContent = `Ispirati a: ${state.recsSeeds.join(' • ')}`;
    } else {
      seedLabel.textContent = 'Generati dai titoli che avete segnato come visti o in programma';
    }

    // Pronti per stasera
    const tonightGrid = $('#tonightGrid');
    if (watchlist.length === 0) {
      tonightGrid.innerHTML = `
        <div class="empty-state">
          <div class="empty-state__icon">🍿</div>
          <h3 class="empty-state__title">Nessun titolo in programma</h3>
          <p class="empty-state__desc">Esplora il catalogo e aggiungi qualche film o serie TV per decidere insieme stasera.</p>
          <button class="btn btn--gold btn--sm" type="button" data-go-tab="explore">Vai a Esplora</button>
        </div>
      `;
    } else {
      tonightGrid.innerHTML = watchlist.slice(0, 8).map(createMediaCardHTML).join('');
    }
  }

  async function loadRecommendations() {
    const rail = $('#recsRail');
    if (state.recsItems.length === 0) {
      rail.innerHTML = `<div class="empty-state" style="min-width:260px;"><p class="empty-state__desc">Caricamento consigli…</p></div>`;
    }
    try {
      const saved = Store.getAll().filter((i) => i.watched_claudio || i.watched_eusebia || i.watchlist);
      const { items, seedTitles } = await TMDB.getRecommendationsForSeeds(saved);
      state.recsItems = items;
      state.recsSeeds = seedTitles;
    } catch (err) {
      console.error(err);
      showToast('Impossibile aggiornare i consigli da TMDB.');
    }
    renderHome();
  }

  // RENDER TAB 2: ESPLORA & CERCA
  function renderExplore() {
    const grid = $('#exploreGrid');
    const meta = $('#exploreMeta');

    let items = state.exploreResults;
    if (state.hideBothWatched) {
      items = items.filter((item) => {
        const s = Store.get(item.media_type, item.tmdb_id);
        return !(s?.watched_claudio && s?.watched_eusebia);
      });
    }

    const sourceTag = TMDB.hasApiKey() ? 'TMDB live' : 'Catalogo locale';
    if (state.exploreQuery) {
      meta.textContent = `${items.length} risultat${items.length === 1 ? 'o' : 'i'} per "${state.exploreQuery}" • ${sourceTag}`;
    } else {
      meta.textContent = `${items.length} titoli • ${sourceTag}`;
    }

    if (items.length === 0) {
      grid.innerHTML = `
        <div class="empty-state">
          <div class="empty-state__icon">🔎</div>
          <h3 class="empty-state__title">Nessun risultato trovato</h3>
          <p class="empty-state__desc">Prova a cambiare parole chiave o disattiva il filtro dei titoli già visti da entrambi.</p>
        </div>
      `;
      return;
    }
    grid.innerHTML = items.map(createMediaCardHTML).join('');
  }

  async function runExploreFetch() {
    const grid = $('#exploreGrid');
    grid.innerHTML = `<div class="empty-state"><p class="empty-state__desc">Ricerca in corso…</p></div>`;
    try {
      if (state.exploreQuery.trim()) {
        state.exploreResults = await TMDB.searchMulti(state.exploreQuery);
      } else {
        state.exploreResults = await TMDB.discoverByMood(state.exploreMood);
      }
    } catch (err) {
      console.error(err);
      showToast('Errore di connessione a TMDB: controlla la chiave nelle impostazioni.');
      state.exploreResults = [];
    }
    renderExplore();
  }

  // RENDER TAB 3: IN PROGRAMMA
  function renderWatchlist() {
    const container = $('#watchlistContainer');
    const items = Store.getAll().filter((i) => i.watchlist && i.media_type === state.watchlistType);

    if (items.length === 0) {
      const label = state.watchlistType === 'tv' ? 'serie TV' : 'film';
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state__icon">📌</div>
          <h3 class="empty-state__title">Ancora nessuna ${label} qui</h3>
          <p class="empty-state__desc">Aggiungi un titolo dalla scheda Esplora usando la stellina ☆.</p>
          <button class="btn btn--gold btn--sm" type="button" data-go-tab="explore">Esplora catalogo</button>
        </div>
      `;
      return;
    }

    container.innerHTML = items
      .map((item) => {
        const badge = getWatchBadgeInfo(item);
        const both = item.watched_claudio && item.watched_eusebia;
        const cCls = both ? 'is-both' : (item.watched_claudio ? 'is-watched-claudio' : '');
        const eCls = both ? 'is-both' : (item.watched_eusebia ? 'is-watched-eusebia' : '');
        const keyAttr = `data-type="${esc(item.media_type)}" data-id="${esc(item.tmdb_id)}"`;

        return `
          <article class="row-card" ${keyAttr}>
            <div class="row-card__poster" data-action="open-detail" ${keyAttr}>
              ${renderPosterMarkup(item)}
            </div>
            <div class="row-card__body">
              <div class="row-card__top">
                <div>
                  <h3 class="row-card__title" data-action="open-detail" ${keyAttr}>${esc(item.title)}</h3>
                  <div class="row-card__sub">${esc(item.year || '—')} • <span class="badge ${badge.cls}" style="padding:2px 7px; font-size:0.65rem;">${esc(badge.text)}</span></div>
                </div>
                <button class="btn btn--ghost btn--sm" type="button" data-action="toggle-watchlist" ${keyAttr} title="Rimuovi da In programma">✕</button>
              </div>
              <textarea
                class="inline-note"
                rows="2"
                placeholder="Aggiungi una nota (es. Lo guardiamo domenica, consigliato da…)"
                data-action="save-note"
                ${keyAttr}
              >${esc(item.note)}</textarea>
              <div class="card-toggles" style="grid-template-columns: 1fr 1fr;">
                <button type="button" class="mini-toggle ${cCls}" data-action="toggle-claudio" ${keyAttr}>
                  ${item.watched_claudio ? '👁️ Visto' : 'Non visto'} · ${USER_A}
                </button>
                <button type="button" class="mini-toggle ${eCls}" data-action="toggle-eusebia" ${keyAttr}>
                  ${item.watched_eusebia ? '👁️ Visto' : 'Non visto'} · ${USER_B}
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  // RENDER TAB 4: VISTI & DIARIO
  function renderStars(who, value, item) {
    const keyAttr = `data-type="${esc(item.media_type)}" data-id="${esc(item.tmdb_id)}" data-who="${who}"`;
    let html = '<div class="stars">';
    for (let s = 1; s <= 5; s++) {
      html += `<button type="button" class="star-btn ${s <= value ? 'is-on' : ''}" data-action="set-rating" data-value="${s}" ${keyAttr} aria-label="${s} stelle">★</button>`;
    }
    html += '</div>';
    return html;
  }

  function renderDiary() {
    const container = $('#diaryContainer');
    let items = Store.getAll().filter((i) => i.watched_claudio || i.watched_eusebia);

    if (state.diaryFilter === 'both') {
      items = items.filter((i) => i.watched_claudio && i.watched_eusebia);
    } else if (state.diaryFilter === 'claudio') {
      items = items.filter((i) => i.watched_claudio && !i.watched_eusebia);
    } else if (state.diaryFilter === 'eusebia') {
      items = items.filter((i) => !i.watched_claudio && i.watched_eusebia);
    }

    if (items.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state__icon">📖</div>
          <h3 class="empty-state__title">Nessun titolo in questa vista</h3>
          <p class="empty-state__desc">Segna un film o una serie come visto per iniziare il vostro diario con voti e ricordi.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = items
      .map((item) => {
        const badge = getWatchBadgeInfo(item);
        const keyAttr = `data-type="${esc(item.media_type)}" data-id="${esc(item.tmdb_id)}"`;
        const isBoth = item.watched_claudio && item.watched_eusebia;
        return `
          <article class="row-card" ${keyAttr}>
            <div class="row-card__poster" data-action="open-detail" ${keyAttr}>
              ${renderPosterMarkup(item)}
            </div>
            <div class="row-card__body">
              <div class="row-card__top">
                <div>
                  <h3 class="row-card__title" data-action="open-detail" ${keyAttr}>${esc(item.title)}</h3>
                  <div class="row-card__sub">
                    ${item.media_type === 'tv' ? 'Serie TV' : 'Film'} • ${esc(item.year || '—')} •
                    <span class="badge ${badge.cls}" style="padding:2px 7px; font-size:0.65rem;">${esc(badge.text)}</span>
                  </div>
                </div>
              </div>
              <div class="dual-rating">
                <div class="rating-box">
                  <span class="rating-box__label">Voto ${USER_A}</span>
                  ${renderStars('claudio', item.rating_claudio, item)}
                </div>
                <div class="rating-box">
                  <span class="rating-box__label">Voto ${USER_B}</span>
                  ${renderStars('eusebia', item.rating_eusebia, item)}
                </div>
              </div>
              <textarea
                class="inline-note"
                rows="2"
                placeholder="${isBoth ? 'Frasetta ricordo della serata insieme…' : 'Aggiungi un commento o impressione…'}"
                data-action="save-diary"
                ${keyAttr}
              >${esc(item.diary_comment)}</textarea>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderAll() {
    updateBanner();
    updateCounts();
    renderHome();
    renderExplore();
    renderWatchlist();
    renderDiary();
  }

  // DETAIL MODAL
  async function openDetailModal(mediaType, tmdbId) {
    const base = resolveItemData(mediaType, tmdbId);
    state.currentDetailItem = base;
    renderDetailModal(base);
    $('#detailModal').hidden = false;

    try {
      const full = await TMDB.getDetails(mediaType, tmdbId);
      if (full && state.currentDetailItem?.tmdb_id === Number(tmdbId) && state.currentDetailItem?.media_type === mediaType) {
        state.currentDetailItem = full;
        renderDetailModal(full);
      }
    } catch (_e) {
      // Mantiene dati già mostrati
    }
  }

  function renderDetailModal(rawItem) {
    const item = mergeWithSaved(rawItem);
    const badge = getWatchBadgeInfo(item);
    const both = item.watched_claudio && item.watched_eusebia;
    const keyAttr = `data-type="${esc(item.media_type)}" data-id="${esc(item.tmdb_id)}"`;

    const cCls = both ? 'is-active-green' : (item.watched_claudio ? 'is-active-blue' : '');
    const eCls = both ? 'is-active-green' : (item.watched_eusebia ? 'is-active-blue' : '');
    const wlCls = item.watchlist ? 'is-active-gold' : '';

    const runtimeStr = item.runtime
      ? (item.media_type === 'tv' ? `${item.runtime} min/ep` : `${item.runtime} min`)
      : '';
    const genresStr = (item.genres || []).join(', ');

    $('#detailContent').innerHTML = `
      <div class="detail-layout">
        <div class="detail-poster">${renderPosterMarkup(item)}</div>
        <div class="detail-info">
          <div>
            <span class="badge ${badge.cls}" style="margin-bottom:8px;">${esc(badge.text)}</span>
            <h2 class="detail-title" id="detailTitle">${esc(item.title)}</h2>
          </div>
          <div class="detail-meta-row">
            <span>${item.media_type === 'tv' ? 'Serie TV' : 'Film'}</span>
            ${item.year ? `<span>• ${esc(item.year)}</span>` : ''}
            ${runtimeStr ? `<span>• ${esc(runtimeStr)}</span>` : ''}
            ${item.vote_average ? `<span class="media-card__rating">• ★ ${esc(item.vote_average)}</span>` : ''}
          </div>
          ${genresStr ? `<div style="font-size:0.8rem; color:var(--text-muted);">${esc(genresStr)}</div>` : ''}
          <p class="detail-overview">${esc(item.overview || 'Aggiungi la chiave TMDB nelle impostazioni per leggere la trama completa in italiano.')}</p>

          <div class="detail-toggles">
            <button type="button" class="detail-toggle-btn ${cCls}" data-action="toggle-claudio" ${keyAttr}>
              <strong>${USER_A}</strong>
              <span>${item.watched_claudio ? '👁️ Visto' : 'Non visto'}</span>
            </button>
            <button type="button" class="detail-toggle-btn ${eCls}" data-action="toggle-eusebia" ${keyAttr}>
              <strong>${USER_B}</strong>
              <span>${item.watched_eusebia ? '👁️ Visto' : 'Non visto'}</span>
            </button>
            <button type="button" class="detail-toggle-btn ${wlCls}" data-action="toggle-watchlist" ${keyAttr}>
              <strong>Lista</strong>
              <span>${item.watchlist ? '★ In programma' : '☆ Aggiungi'}</span>
            </button>
          </div>

          <div class="form-group">
            <label class="form-label" style="font-size:0.78rem; color:var(--text-muted);">Nota condivisa</label>
            <textarea class="inline-note" rows="2" placeholder="Es. Me l’ha consigliato lei, lo guardiamo venerdì…" data-action="save-note" ${keyAttr}>${esc(item.note)}</textarea>
          </div>

          ${(item.watched_claudio || item.watched_eusebia) ? `
            <div class="dual-rating">
              <div class="rating-box">
                <span class="rating-box__label">Voto ${USER_A}</span>
                ${renderStars('claudio', item.rating_claudio, item)}
              </div>
              <div class="rating-box">
                <span class="rating-box__label">Voto ${USER_B}</span>
                ${renderStars('eusebia', item.rating_eusebia, item)}
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" style="font-size:0.78rem; color:var(--text-muted);">Ricordo della serata</label>
              <textarea class="inline-note" rows="2" placeholder="Una frasetta per ricordare com’è andata…" data-action="save-diary" ${keyAttr}>${esc(item.diary_comment)}</textarea>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  // PESCA A SORTE (ROULETTE)
  function openPicker() {
    $('#pickerModal').hidden = false;
    runPickerSpin();
  }

  function runPickerSpin() {
    if (state.pickerTimer) {
      clearInterval(state.pickerTimer);
      state.pickerTimer = null;
    }

    let pool = Store.getAll().filter((i) => i.watchlist);
    if (state.pickerScope !== 'all') {
      pool = pool.filter((i) => i.media_type === state.pickerScope);
    }

    const cardEl = $('#pickerCard');
    const statusEl = $('#pickerStatus');
    const openBtn = $('#pickerOpenDetailBtn');

    if (pool.length === 0) {
      cardEl.classList.remove('is-spinning');
      cardEl.innerHTML = renderPosterMarkup({ title: 'Lista vuota', media_type: 'movie', tmdb_id: 1 });
      statusEl.textContent = 'Aggiungi almeno un titolo in "In programma" per pescare a sorte!';
      openBtn.hidden = true;
      state.pickerWinner = null;
      return;
    }

    openBtn.hidden = true;
    cardEl.classList.add('is-spinning');
    statusEl.textContent = 'Mescolo i vostri titoli…';

    let ticks = 0;
    const totalTicks = 16;
    state.pickerTimer = setInterval(() => {
      const candidate = pool[Math.floor(Math.random() * pool.length)];
      cardEl.innerHTML = renderPosterMarkup(candidate);
      ticks++;
      if (ticks >= totalTicks) {
        clearInterval(state.pickerTimer);
        state.pickerTimer = null;
        const winner = pool[Math.floor(Math.random() * pool.length)];
        state.pickerWinner = winner;
        cardEl.classList.remove('is-spinning');
        cardEl.innerHTML = renderPosterMarkup(winner);
        const badge = getWatchBadgeInfo(winner);
        statusEl.innerHTML = `🎉 Stasera si guarda: <strong style="color:var(--gold);">${esc(winner.title)}</strong><br><span style="font-size:0.78rem;">${esc(badge.text)}</span>`;
        openBtn.hidden = false;
      }
    }, 90);
  }

  // SETTINGS MODAL
  function openSettings() {
    $('#tmdbKeyInput').value = TMDB.getApiKey();
    const fb = Store.getFirebaseConfig();
    $('#firebaseConfigInput').value = fb ? JSON.stringify(fb, null, 2) : '';
    $('#settingsModal').hidden = false;
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.hidden = true;
    if (id === 'pickerModal' && state.pickerTimer) {
      clearInterval(state.pickerTimer);
      state.pickerTimer = null;
    }
  }

  // DELEGAZIONE EVENTI AZIONI SU CARD E MODALI
  async function handleActionClick(e) {
    const target = e.target.closest('[data-action]');
    if (!target) return;

    const action = target.dataset.action;
    const mediaType = target.dataset.type;
    const tmdbId = Number(target.dataset.id);
    if (!mediaType || !tmdbId) return;

    if (action === 'open-detail') {
      openDetailModal(mediaType, tmdbId);
      return;
    }

    const base = resolveItemData(mediaType, tmdbId);
    const saved = Store.get(mediaType, tmdbId);

    if (action === 'toggle-claudio') {
      const next = !saved?.watched_claudio;
      await Store.upsert(base, { watched_claudio: next });
      showToast(next ? `${USER_A}: segnato come visto 👁️` : `${USER_A}: segnato come non visto`);
    } else if (action === 'toggle-eusebia') {
      const next = !saved?.watched_eusebia;
      await Store.upsert(base, { watched_eusebia: next });
      showToast(next ? `${USER_B}: segnato come visto 👁️` : `${USER_B}: segnato come non visto`);
    } else if (action === 'toggle-watchlist') {
      const next = !saved?.watchlist;
      await Store.upsert(base, { watchlist: next });
      showToast(next ? 'Aggiunto a In programma ★' : 'Rimosso da In programma');
    } else if (action === 'set-rating') {
      const who = target.dataset.who;
      const val = Number(target.dataset.value);
      if (who === 'claudio') {
        const cur = saved?.rating_claudio || 0;
        await Store.upsert(base, { rating_claudio: cur === val ? 0 : val, watched_claudio: true });
      } else if (who === 'eusebia') {
        const cur = saved?.rating_eusebia || 0;
        await Store.upsert(base, { rating_eusebia: cur === val ? 0 : val, watched_eusebia: true });
      }
    }

    if (!$('#detailModal').hidden && state.currentDetailItem?.tmdb_id === tmdbId && state.currentDetailItem?.media_type === mediaType) {
      renderDetailModal(state.currentDetailItem);
    }
  }

  function bindEvents() {
    // Nav tabs
    $$('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
    $('#brandHomeBtn').addEventListener('click', () => switchTab('home'));
    $('#goExploreBtn').addEventListener('click', () => switchTab('explore'));
    $('#seeAllWatchlistBtn').addEventListener('click', () => switchTab('watchlist'));

    // Banner
    $('#bannerConfigBtn').addEventListener('click', openSettings);
    $('#bannerDismissBtn').addEventListener('click', () => {
      state.bannerDismissed = true;
      sessionStorage.setItem('biafilm_banner_dismissed', '1');
      updateBanner();
    });

    // Home actions
    $('#spinPickerBtn').addEventListener('click', openPicker);
    $('#watchlistSpinBtn').addEventListener('click', openPicker);
    $('#refreshRecsBtn').addEventListener('click', loadRecommendations);

    // Search
    const searchInput = $('#searchInput');
    const clearSearchBtn = $('#clearSearchBtn');
    searchInput.addEventListener('input', () => {
      const q = searchInput.value;
      state.exploreQuery = q;
      clearSearchBtn.hidden = !q;
      clearTimeout(state.searchDebounce);
      state.searchDebounce = setTimeout(runExploreFetch, 320);
    });
    clearSearchBtn.addEventListener('click', () => {
      searchInput.value = '';
      state.exploreQuery = '';
      clearSearchBtn.hidden = true;
      runExploreFetch();
    });

    // Hide both watched switch
    $('#hideBothToggle').addEventListener('change', (e) => {
      state.hideBothWatched = e.target.checked;
      renderExplore();
    });

    // Mood chips
    $('#moodBar').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-mood]');
      if (!chip) return;
      state.exploreMood = chip.dataset.mood;
      state.exploreQuery = '';
      searchInput.value = '';
      clearSearchBtn.hidden = true;
      $$('#moodBar .mood-chip').forEach((c) => c.classList.toggle('is-active', c === chip));
      runExploreFetch();
    });

    // Watchlist segmented
    $$('[data-watchlist-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.watchlistType = btn.dataset.watchlistType;
        $$('[data-watchlist-type]').forEach((b) => b.classList.toggle('is-active', b === btn));
        renderWatchlist();
      });
    });

    // Diary filter
    $('#diaryFilterBar').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-diary-filter]');
      if (!chip) return;
      state.diaryFilter = chip.dataset.diaryFilter;
      $$('#diaryFilterBar .mood-chip').forEach((c) => c.classList.toggle('is-active', c === chip));
      renderDiary();
    });

    // Picker modal
    $('#pickerRespinBtn').addEventListener('click', runPickerSpin);
    $('#pickerOpenDetailBtn').addEventListener('click', () => {
      if (state.pickerWinner) {
        closeModal('pickerModal');
        openDetailModal(state.pickerWinner.media_type, state.pickerWinner.tmdb_id);
      }
    });
    $('#pickerFilter').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-picker-scope]');
      if (!chip) return;
      state.pickerScope = chip.dataset.pickerScope;
      $$('#pickerFilter .mood-chip').forEach((c) => c.classList.toggle('is-active', c === chip));
      runPickerSpin();
    });

    // Settings
    $('#openSettingsBtn').addEventListener('click', openSettings);
    $('#settingsForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const key = $('#tmdbKeyInput').value.trim();
      const fbRaw = $('#firebaseConfigInput').value.trim();
      try {
        Store.setFirebaseConfig(fbRaw);
      } catch (err) {
        showToast(err.message || 'JSON Firebase non valido.');
        return;
      }
      TMDB.setApiKey(key);
      closeModal('settingsModal');
      showToast('Impostazioni salvate!');
      updateBanner();
      await Store.initFirestore();
      await Promise.all([loadRecommendations(), runExploreFetch()]);
    });

    $('#clearKeysBtn').addEventListener('click', async () => {
      TMDB.setApiKey('');
      Store.setFirebaseConfig('');
      $('#tmdbKeyInput').value = '';
      $('#firebaseConfigInput').value = '';
      showToast('Chiavi rimosse: modalità locale attiva.');
      updateBanner();
      await Store.initFirestore();
      await Promise.all([loadRecommendations(), runExploreFetch()]);
    });

    $('#exportDataBtn').addEventListener('click', () => {
      const blob = new Blob([Store.exportJson()], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `cinematch-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
    });

    $('#importDataInput').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          Store.importJson(String(reader.result));
          showToast('Backup importato!');
        } catch (err) {
          showToast('Errore importazione: ' + err.message);
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    $('#resetDemoBtn').addEventListener('click', () => {
      if (confirm('Vuoi ripristinare i titoli di esempio iniziali?')) {
        Store.resetDemo();
        showToast('Dati di esempio ripristinati.');
        loadRecommendations();
      }
    });

    // Global click delegation
    document.addEventListener('click', (e) => {
      const closeBtn = e.target.closest('[data-close-modal]');
      if (closeBtn) {
        closeModal(closeBtn.dataset.closeModal);
        return;
      }
      if (e.target.classList.contains('modal-backdrop')) {
        closeModal(e.target.id);
        return;
      }
      const goTab = e.target.closest('[data-go-tab]');
      if (goTab) {
        switchTab(goTab.dataset.goTab);
        return;
      }
      handleActionClick(e);
    });

    // Salvataggio note e ricordi (al blur / cambio)
    document.addEventListener('change', async (e) => {
      const el = e.target.closest('textarea[data-action]');
      if (!el) return;
      const base = resolveItemData(el.dataset.type, el.dataset.id);
      if (el.dataset.action === 'save-note') {
        await Store.upsert(base, { note: el.value.trim() });
        showToast('Nota salvata');
      } else if (el.dataset.action === 'save-diary') {
        await Store.upsert(base, { diary_comment: el.value.trim() });
        showToast('Ricordo salvato');
      }
    });

    // Tasto Escape per chiudere modali
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        ['detailModal', 'pickerModal', 'settingsModal'].forEach(closeModal);
      }
    });
  }

  // Avvio
  async function init() {
    bindEvents();

    Store.subscribe(() => {
      renderAll();
    });

    Store.subscribeStatus(({ mode, label }) => {
      const pill = $('#syncStatusPill');
      const lbl = $('#syncStatusLabel');
      pill.classList.toggle('is-synced', mode === 'firestore');
      pill.classList.toggle('is-error', mode === 'error');
      lbl.textContent = label;
    });

    renderAll();
    await Store.initFirestore();
    await Promise.all([runExploreFetch(), loadRecommendations()]);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
