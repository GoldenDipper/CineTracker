// Vercel serverless function: forwards requests to TMDB and adds the key on the server,
// so TMDB_API_KEY (set in Vercel → Project → Settings → Environment Variables) never reaches the browser.
// Called as /api/tmdb?path=/search/movie&query=joker
module.exports = async (req, res) => {
  const { path = '', ...params } = req.query;
  if (!/^\/(trending|search|movie|genre)\//.test(path)) {
    return res.status(400).json({ error: 'Path not allowed' });
  }
  const key = process.env.TMDB_API_KEY;
  if (!key) return res.status(500).json({ error: 'TMDB_API_KEY is not set on the server' });

  const url = new URL('https://api.themoviedb.org/3' + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  const headers = { accept: 'application/json' };
  if (key.startsWith('eyJ')) headers.Authorization = 'Bearer ' + key;
  else url.searchParams.set('api_key', key);

  try {
    const r = await fetch(url, { headers });
    res.status(r.status);
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=3600');
    res.send(await r.text());
  } catch {
    res.status(502).json({ error: 'Could not reach TMDB' });
  }
};
