/**
 * Vercel Serverless Proxy per TMDB API (v3).
 * Permette di salvare `TMDB_API_KEY` nelle Environment Variables di Vercel
 * senza mai esporla nel codice frontend o su GitHub.
 */
export default async function handler(req, res) {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: 'TMDB_API_KEY non configurata su Vercel.' });
  }

  const { path, ...rest } = req.query;
  if (!path || typeof path !== 'string' || !path.startsWith('/')) {
    return res.status(400).json({ error: 'Parametro path non valido.' });
  }

  // Sicurezza di base: consente solo gli endpoint TMDB usati dall'app
  const allowedPrefixes = [
    '/search/multi',
    '/trending/',
    '/discover/movie',
    '/discover/tv',
    '/movie/',
    '/tv/',
    '/person/',
  ];
  if (!allowedPrefixes.some((p) => path.startsWith(p))) {
    return res.status(403).json({ error: 'Endpoint non consentito.' });
  }

  const url = new URL(`https://api.themoviedb.org/3${path}`);
  url.searchParams.set('api_key', apiKey);
  if (!rest.language) url.searchParams.set('language', 'it-IT');

  Object.entries(rest).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      url.searchParams.set(k, String(v));
    }
  });

  try {
    const upstream = await fetch(url.toString());
    const data = await upstream.json();
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    return res.status(upstream.status).json(data);
  } catch (err) {
    return res.status(502).json({ error: 'Errore di comunicazione con TMDB.' });
  }
}
