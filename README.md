# CineMatch 🎬

Web app mobile-first in **React + Vite + Tailwind CSS** pensata per **Claudio & Eusebia** per scegliere, salvare e ricordare film e serie TV insieme.

## Sviluppo locale
```bash
npm install
npm run dev
```

## Variabili d'ambiente (Vercel & locale)
1. **Su Vercel** (consigliato, chiave mai esposta nel browser):
   - Vai in **Project Settings → Environment Variables**
   - Aggiungi **`TMDB_API_KEY`** con la tua **Chiave API (v3)** di TMDB (la stringa corta da ~32 caratteri; il *Read Access Token* non serve)
   - L'app usa automaticamente la funzione serverless [api/tmdb.js](api/tmdb.js).
2. **In locale** (opzionale):
   - Copia `.env.example` in `.env.local` e compila `VITE_TMDB_API_KEY=...` (e opzionalmente `VITE_FIREBASE_CONFIG={...}`).
   - In alternativa puoi incollare le chiavi direttamente dal pulsante **⚙️** nell'app.

## Build produzione
```bash
npm run build
```
