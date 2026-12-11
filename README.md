# CineTrack prototype

Plain HTML, CSS and JS. No build step, no backend.

## Run it
1. Get a free API key: create an account at https://www.themoviedb.org, then go to Settings → API.
2. Put it in `.env` as `TMDB_API_KEY=...` (already done in this copy).
3. Serve the folder, for example with the VS Code **Live Server** extension (right-click `index.html` → Open with Live Server),
   or run `npx serve .` / `python -m http.server` and open the address it prints.

Browsers can't read `.env` when you double-click `index.html` (file://). In that case paste the key into
`config.js` instead, or press **Add key** inside the app.

Key lookup order: `config.js` → key saved with **Add key** → `.env` → sample data.
`.env` is listed in `.gitignore` so the key isn't pushed to GitHub.

Without a key the app runs on built-in sample movies, so it still works offline.

## Deploy to Vercel
The `api/tmdb.js` function keeps the key on the server, so the live site never shows it.

**Option A, from the terminal**
1. In this folder run `npx vercel` and log in when it asks. Accept the defaults (no framework, no build command).
2. Add the key: `npx vercel env add TMDB_API_KEY` and paste the token. Pick all environments.
3. Deploy for real: `npx vercel --prod`. It prints your link.

**Option B, from GitHub**
1. Push this folder to a GitHub repo (`.env` stays out because of `.gitignore`).
2. On vercel.com: Add New → Project → import the repo. Leave Framework as "Other".
3. Under Environment Variables add `TMDB_API_KEY` with your token, then press Deploy.

If you add or change the variable after deploying, redeploy so it takes effect.

## Files
- `index.html` – page shell and bottom navigation
- `styles.css` – design tokens (#0B132B, #1C2541, #3A506B, #5BC0BE) and all screen styles
- `app.js` – TMDB calls, hash router, screens, fake login, watchlist (saved in localStorage)
- `config.js` – optional key for local use
- `api/tmdb.js` – Vercel serverless proxy that adds the key
- `.env` – your key for local testing (not uploaded)

## What uses the API
- Home: trending movies this week (`/trending/movie/week`)
- Search: any movie by title (`/search/movie`), with loading, no-results and error states
- Movie details: genres, runtime, rating, overview, director and cast (`/movie/{id}?append_to_response=credits`)
- Posters: `https://image.tmdb.org/t/p/w342/...`

This product uses the TMDB API but is not endorsed or certified by TMDB.
