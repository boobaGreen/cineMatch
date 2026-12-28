# CineMatch 🎬

Web app mobile-first in **React + Vite + Tailwind CSS** pensata per **Claudio & Eusebia** per scegliere, salvare e ricordare film e serie TV insieme.

## Sviluppo locale
```bash
npm install
npm run dev
```

## Variabili d'ambiente su Vercel
In **Project Settings → Environment Variables** aggiungi:
1. **`TMDB_API_KEY`** — la tua chiave API v3 di TMDB (usata dal proxy serverless [api/tmdb.js](api/tmdb.js), mai esposta nel browser).
2. **`VITE_SUPABASE_URL`** — URL del progetto Supabase (`https://xxx.supabase.co`).
3. **`VITE_SUPABASE_ANON_KEY`** — chiave pubblica `anon` del progetto Supabase.

Per creare la tabella `items` e abilitare Realtime su Supabase, esegui la query in [supabase/schema.sql](supabase/schema.sql) dentro **Supabase → SQL Editor**.

## Build produzione
```bash
npm run build
```
