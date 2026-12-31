# CineDuo

Web app mobile-first (**PWA**) in **React + Vite + Tailwind CSS**, pensata per **Claudio & Eusebia** per cercare, salvare, votare e ricordare film e serie TV insieme — sincronizzata in tempo reale su **Supabase** e collegata live a **TMDB**.

---

## Funzionalità principali

### 4 Schede
- **Per Voi**
  - Saluto personalizzato sul profilo attivo con un simbolo casuale tra i vostri (`🎈 🪴 🌱 ☀️ 🎬 🍿 📽️ ▶️`).
  - **Contatori cliccabili** nella hero: *In programma*, *Visti da entrambi*, *Visto da uno*.
  - **Consigliati in base ai vostri gusti:** algoritmo ibrido bilanciato (fino a 5 seed pesati con mix film/serie, interleaving *round-robin*, tetto max 3 titoli per genere principale/Animazione, 2–3 *wildcard* dai trend settimanali, e tasto **Aggiorna** con shuffle). Frecce `◀ / ▶` e scroll con rotella su desktop.
  - **Pronti per stasera** + pulsante **Pesca a sorte!** con animazione (filtro *Tutti / Solo Film / Solo Serie TV*).
- **Esplora & Cerca**
  - Barra unica per cercare **film, serie TV, registi e attori** (usa `known_for_department` di TMDB per mostrare regie o filmografie da attore).
  - Filtri rapidi chiari: `Tutti`, `Escludi visti da entrambi`, `Non visti da me`.
  - **17 Mood & Generi** scorrevoli (con frecce `◀ / ▶` su desktop) + pannello **`Filtri`** richiudibile (*Decennio* e *Ordinamento*).
  - Paginazione **`Carica altri titoli`** direttamente da TMDB.
- **In Programma** (watchlist condivisa)
  - Divisa in **Film** e **Serie TV**, ordinabile (*Recenti / Anno / A–Z*).
  - **`Nota prima di vederlo · condivisa`** modificabile inline (salvataggio automatico su Supabase).
  - Pulsante **`+ Aggiungi titolo`** con focus rapido sulla ricerca.
- **Visti & Diario**
  - **Statistiche di coppia:** *Visti da entrambi*, *Media Claudio*, *Media Eusebia*, *Top insieme*.
  - Filtri rapidi: *Tutti*, *Visti da entrambi* (🟢), *Visto da uno*, *Solo Claudio* (🔵), *Solo Eusebia* (🟠) + ordinamento (*Recenti / Voto / Anno / A–Z*).
  - Doppio voto a stelline (1–5) con il profilo attivo per primo e **`Commento dopo la visione · condiviso`**.

### Scheda Dettaglio (`DetailModal`)
- Locandina `2/3` non tagliata, trama e metadati in italiano.
- **Dove guardarlo** in streaming/noleggio in Italia (`/watch/providers` IT).
- **Trailer ufficiale** YouTube integrato (`/videos` IT con fallback EN).
- Toggle indipendenti per Claudio, Eusebia e **Segnalibro** (*In programma* — le stelle restano dedicate solo ai voti).
- Entrambe le note condivise (*prima di vederlo* e *dopo la visione*).
- Chiusura con **`Esc`** o clic esterno; `role="dialog"` + `aria-modal="true"`.

### Profili, Guida & Sicurezza
- Selettore stile Netflix (**Claudio** / **Eusebia**).
- Flag rapido in `src/App.jsx`: `const REQUIRE_PASSWORD = false;` — imposta `true` per riattivare la password (`cinema` in `src/components/ProfileGate.jsx`).
- **Mini-guida alla prima apertura** (`OnboardingModal`) con istruzioni di installazione su Home automatiche per **Android (Chrome)** e **iPhone (Safari)**, sempre richiamabile da **⚙️ → Guida rapida & Installa**.
- In **⚙️ Impostazioni & Backup**: stato live TMDB/Supabase, cambio profilo, esportazione/importazione JSON e **Pulizia dati** (solo profilo **Claudio**, con conferma interna a doppio passo e scrittura di `CANCELLA` per il reset totale).

---

## Struttura del progetto
```text
api/tmdb.js                    Proxy serverless Vercel per TMDB (protegge TMDB_API_KEY)
public/
  icon.svg                     Icona PWA
  manifest.webmanifest         Manifest installazione mobile (iOS & Android)
src/
  App.jsx                      Shell principale, navigazione e 4 schede
  components/
    AmbientSymbols.jsx         Costellazione discreta dei simboli di coppia/cinema
    DetailModal.jsx            Scheda film/serie, streaming IT, trailer, note e voti
    MediaCard.jsx              Card locandina con badge colorati e toggle rapidi
    OnboardingModal.jsx        Tour iniziale 3 slide + installazione PWA
    PickerModal.jsx            Roulette "Pesca a sorte!"
    Poster.jsx                 Locandina TMDB con fallback grafico
    ProfileGate.jsx            Scelta profilo Claudio/Eusebia (+ password opzionale)
    SettingsModal.jsx          Stato servizi, guida, backup JSON e pulizia dati
    StarRating.jsx             Controllo voti 1–5 stelle
  data/seed.js                 Elenco mood e catalogo locale di fallback
  lib/store.js                 Sync Realtime Supabase + fallback localStorage
  lib/tmdb.js                  Client TMDB, ricerca persone, provider, trailer, consigli
supabase/schema.sql            SQL per creare tabella `items`, RLS e Realtime
```

---

## Configurazione & Deploy (Vercel + Supabase)

### 1. Database Supabase
1. Crea un progetto gratuito su [supabase.com](https://supabase.com/dashboard).
2. In **SQL Editor → New query**, esegui [supabase/schema.sql](supabase/schema.sql).
3. In **Project Settings → API Keys**, copia la **Publishable key** (`sb_publishable_...`) e il **Project URL** (`https://xxxx.supabase.co` — **senza** `/rest/v1/` alla fine).

### 2. Variabili d'ambiente su Vercel
In **Project Settings → Environment Variables**:
| Variabile | Tipo | Valore |
|---|---|---|
| `TMDB_API_KEY` | `Secret` | Chiave API v3 di TMDB (~32 caratteri, usata dal proxy `api/tmdb.js`) |
| `VITE_SUPABASE_URL` | `Config` | `https://xxxx.supabase.co` (senza `/rest/v1/`) |
| `VITE_SUPABASE_ANON_KEY` | `Config` | `sb_publishable_...` |

Dopo averle aggiunte o modificate, fai **Deployments → `⋯` → Redeploy**.

### 3. Sviluppo locale
```bash
npm install
cp .env.example .env.local   # compila VITE_TMDB_API_KEY / VITE_SUPABASE_*
npm run dev
```

### Build produzione
```bash
npm run build
```

---

## Versionamento & Changelog
- La versione mostrata nell'interfaccia (header sotto `Bia&Clod`, footer e Impostazioni) è letta automaticamente da `package.json` tramite `__APP_VERSION__` in `vite.config.js`.
- Cronologia delle modifiche: [CHANGELOG.md](CHANGELOG.md).

---

## Note sulle quote gratuite
- **TMDB:** nessun limite giornaliero fisso (~40–50 req/sec); `api/tmdb.js` fa cache per 5–10 min.
- **Supabase Free:** 500 MB DB, Realtime incluso *(mette in pausa il progetto solo dopo 7 giorni consecutivi di inattività, riattivabile in 1 clic)*.
- **Vercel Hobby:** ampiamente sufficiente per uso personale in due.
