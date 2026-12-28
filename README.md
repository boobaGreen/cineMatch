# CineMatch 🎬

Web app mobile-first in HTML, CSS e JavaScript puro pensata per **Claudio & Eusebia** per scegliere, salvare e ricordare film e serie TV insieme.

## Come aprirla subito
Fai doppio clic su `index.html` (non serve installare nulla né avviare server): funziona già da subito con un **catalogo locale di esempio** e salvataggio in `localStorage`.

## File principali
- `index.html` — Struttura dell'app (4 schede + modali scheda dettaglio, Pesca a sorte e Impostazioni).
- `styles.css` — Tema scuro stile cinema (antracite, ambra/oro per *In programma*, verde per *Visto da entrambi*, blu per *Visto solo da uno*).
- `config.js` — Dove puoi incollare direttamente `TMDB_API_KEY` e `FIREBASE_CONFIG`.
- `tmdb.js` — Client TMDB v3 in italiano (`/search/multi`, `/discover/movie`, `/discover/tv`, `/recommendations`, `/similar`).
- `store.js` — Sincronizzazione in tempo reale su **Firebase Firestore** (raccolta `items`) con fallback automatico su `localStorage` e backup JSON.
- `seed-data.js` — Catalogo e titoli iniziali di esempio (con veri ID TMDB).
- `app.js` — Logica delle 4 schede, toggle indipendenti Claudio/Eusebia, doppio voto a stelline, note, diario e animazione *Pesca a sorte!*.

## Collegare TMDB (catalogo infinito, trame e locandine HD in italiano)
1. Registrati gratuitamente su [themoviedb.org](https://www.themoviedb.org/signup).
2. Vai su **Impostazioni → API** e copia la **Chiave API (v3)**.
3. Clicca l'ingranaggio ⚙️ in alto a destra nell'app e incollala nel campo **TMDB API Key** (oppure in `config.js`).

## Collegare Firebase Firestore (sync in tempo reale tra i due telefoni/PC)
1. Crea un progetto gratuito su [Firebase Console](https://console.firebase.google.com/).
2. Attiva **Firestore Database**.
3. Nelle impostazioni del progetto aggiungi un'app Web e copia l'oggetto `firebaseConfig` in formato JSON.
4. Incollalo nel campo **Firebase Config** dentro l'app (⚙️) oppure in `config.js`.
5. Tutti i titoli verranno salvati automaticamente nella raccolta `items` con chiave `<media_type>_<tmdb_id>`.
