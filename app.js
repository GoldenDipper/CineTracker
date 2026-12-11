/* CineTrack prototype — plain JS, no backend.
   Movies come from the TMDB API when a key is set (config.js or the in-app "Add key" button);
   otherwise the built-in sample movies are used. Login, watchlist and activity live in localStorage. */
{
  // ---------- Storage ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem('ct_' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('ct_' + k, JSON.stringify(v)); } catch {} },
  };

  // ---------- TMDB API ----------
  const API = 'https://api.themoviedb.org/3';
  const IMG = 'https://image.tmdb.org/t/p/';
  const CFG = window.CINETRACK_CONFIG || {};
  let apiKey = (CFG.TMDB_KEY || store.get('key', '') || '').trim();
  let proxy = false;   // true on Vercel: /api/tmdb adds the key on the server
  const live = () => !!apiKey || proxy;

  async function tmdb(path, params = {}) {
    let url;
    const headers = { accept: 'application/json' };
    if (!apiKey && proxy) {
      url = new URL('/api/tmdb', location.href);
      url.searchParams.set('path', path);
    } else {
      url = new URL(API + path);
      // The long "Read Access Token" is a JWT (starts with eyJ); the short v3 key goes in the URL.
      if (apiKey.startsWith('eyJ')) headers.Authorization = 'Bearer ' + apiKey;
      else url.searchParams.set('api_key', apiKey);
    }
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    let res;
    try { res = await fetch(url, { headers }); }
    catch { throw Object.assign(new Error('Network'), { code: 'Network' }); }
    if (!res.ok) throw Object.assign(new Error('HTTP ' + res.status), { code: res.status });
    return res.json();
  }

  let genreMap = null;
  async function genres() {
    if (!genreMap) {
      const d = await tmdb('/genre/movie/list');
      genreMap = Object.fromEntries(d.genres.map(g => [g.id, g.name]));
    }
    return genreMap;
  }

  // Turn a TMDB movie into the shape the UI uses
  const COLORS = [['#3a506b', '#0b132b'], ['#8e1b1b', '#111'], ['#2d6a4f', '#081c15'], ['#4a4e69', '#22223b'], ['#d4a373', '#5c3d1e'], ['#1d3557', '#000']];
  function normalize(t, gmap = {}) {
    const credits = t.credits || {};
    const director = (credits.crew || []).find(c => c.job === 'Director');
    return {
      id: String(t.id),
      title: t.title || t.name || 'Untitled',
      year: (t.release_date || '').slice(0, 4),
      genres: t.genres ? t.genres.map(g => g.name) : (t.genre_ids || []).map(id => gmap[id]).filter(Boolean),
      poster: t.poster_path ? IMG + 'w342' + t.poster_path : null,
      desc: t.overview || 'No description available.',
      rating: t.vote_average ? t.vote_average.toFixed(1) : null,
      runtime: t.runtime || null,
      staff: [
        ...(director ? [director.name + ' (Director)'] : []),
        ...(credits.cast || []).slice(0, 4).map(c => c.name + (c.character ? ' as ' + c.character : '')),
      ],
      c: COLORS[t.id % COLORS.length],
      full: !!t.credits,
    };
  }

  // ---------- Sample data (same ids as TMDB, used when there is no key) ----------
  const SAMPLE = [
    { id: '475557', title: 'Joker', year: '2019', genres: ['Drama', 'Thriller'], c: ['#c0392b', '#2c1a0e'], rating: '8.1',
      desc: 'A struggling comedian in Gotham slowly unravels, and the city reacts to what he becomes.',
      staff: ['Todd Phillips (Director)', 'Joaquin Phoenix', 'Robert De Niro'] },
    { id: '458723', title: 'Us', year: '2019', genres: ['Horror', 'Thriller'], c: ['#8e1b1b', '#111'], rating: '6.9',
      desc: 'A family beach trip turns into a nightmare when strangers who look exactly like them appear.',
      staff: ['Jordan Peele (Director)', 'Lupita Nyong\'o', 'Winston Duke'] },
    { id: '419430', title: 'Get Out', year: '2017', genres: ['Horror', 'Mystery'], c: ['#2d6a4f', '#081c15'], rating: '7.6',
      desc: 'A weekend visit to meet his girlfriend\'s parents reveals something deeply wrong.',
      staff: ['Jordan Peele (Director)', 'Daniel Kaluuya', 'Allison Williams'] },
    { id: '496243', title: 'Parasite', year: '2019', genres: ['Drama', 'Thriller'], c: ['#4a4e69', '#22223b'], rating: '8.5',
      desc: 'A poor family schemes its way into working for a wealthy household, with unexpected results.',
      staff: ['Bong Joon-ho (Director)', 'Song Kang-ho', 'Cho Yeo-jeong'] },
    { id: '438631', title: 'Dune', year: '2021', genres: ['Sci-Fi', 'Adventure'], c: ['#d4a373', '#5c3d1e'], rating: '7.8',
      desc: 'A young heir is sent to the most dangerous planet in the universe to protect his family.',
      staff: ['Denis Villeneuve (Director)', 'Timothée Chalamet', 'Zendaya'] },
    { id: '27205', title: 'Inception', year: '2010', genres: ['Sci-Fi', 'Action'], c: ['#3a506b', '#0b132b'], rating: '8.4',
      desc: 'A thief who steals secrets through dreams is asked to plant an idea instead.',
      staff: ['Christopher Nolan (Director)', 'Leonardo DiCaprio', 'Elliot Page'] },
    { id: '157336', title: 'Interstellar', year: '2014', genres: ['Sci-Fi', 'Drama'], c: ['#1d3557', '#000'], rating: '8.4',
      desc: 'Explorers travel through a wormhole to find a new home for humanity.',
      staff: ['Christopher Nolan (Director)', 'Matthew McConaughey', 'Anne Hathaway'] },
    { id: '244786', title: 'Whiplash', year: '2014', genres: ['Drama', 'Music'], c: ['#e09f3e', '#540b0e'], rating: '8.4',
      desc: 'A young drummer is pushed to his limits by a ruthless music instructor.',
      staff: ['Damien Chazelle (Director)', 'Miles Teller', 'J.K. Simmons'] },
    { id: '354912', title: 'Coco', year: '2017', genres: ['Animation', 'Family'], c: ['#f72585', '#3a0ca3'], rating: '8.2',
      desc: 'A boy who dreams of music finds himself in the Land of the Dead.',
      staff: ['Lee Unkrich (Director)', 'Anthony Gonzalez', 'Gael García Bernal'] },
  ].map(m => ({ ...m, poster: null, full: true }));

  // ---------- Data layer: same functions for live and sample mode ----------
  const cache = new Map();          // id -> movie
  const remember = list => { list.forEach(m => { const old = cache.get(m.id); if (!old || !old.full) cache.set(m.id, m); }); return list; };
  const wait = ms => new Promise(r => setTimeout(r, ms));

  const data = {
    async popular() {
      if (!live()) return SAMPLE;
      const [d, g] = await Promise.all([tmdb('/trending/movie/week'), genres()]);
      return remember(d.results.slice(0, 18).map(t => normalize(t, g)));
    },
    async search(q) {
      if (!live()) {
        await wait(600); // pretend to be a network call so the loading state shows
        const s = q.toLowerCase();
        return SAMPLE.filter(m => m.title.toLowerCase().includes(s) || m.genres.some(g => g.toLowerCase().includes(s)));
      }
      const [d, g] = await Promise.all([tmdb('/search/movie', { query: q, include_adult: 'false' }), genres()]);
      return remember(d.results.map(t => normalize(t, g)));
    },
    async movie(id) {
      const hit = cache.get(id);
      if (hit && hit.full) return hit;
      if (!live()) return SAMPLE.find(m => m.id === id) || null;
      const m = normalize(await tmdb('/movie/' + encodeURIComponent(id), { append_to_response: 'credits' }));
      cache.set(id, m);
      return m;
    },
    // Fetch several movies, skipping ones that fail
    async many(ids) {
      const out = await Promise.all([...new Set(ids)].map(id => data.movie(id).catch(() => null)));
      return out.filter(Boolean);
    },
  };

  // ---------- App state ----------
  const FRIENDS = ['Leon', 'Sara', 'Aram', 'Dilan'];
  const SEED_FEED = [
    { user: 'Leon', verb: 'has watched', movie: '458723', ago: '5m ago' },
    { user: 'Sara', verb: 'added to watchlist', movie: '438631', ago: '20m ago' },
    { user: 'Leon', verb: 'has watched', movie: '419430', ago: '1h ago' },
    { user: 'Mira', verb: 'rated ★★★★★', movie: '496243', ago: '2h ago', global: true },
    { user: 'Aram', verb: 'has watched', movie: '475557', ago: '3h ago' },
    { user: 'Kai', verb: 'has watched', movie: '27205', ago: '4h ago', global: true },
    { user: 'Dilan', verb: 'added to watchlist', movie: '354912', ago: 'Yesterday' },
    { user: 'Noor', verb: 'rated ★★★★', movie: '244786', ago: 'Yesterday', global: true },
  ];

  const state = {
    user: store.get('user', null),
    watchlist: store.get('watchlist', []).filter(w => w && w.title),  // [{ id, title, year, genres, poster, c, note, at }]
    mine: store.get('mine', []).filter(a => a && a.title),            // [{ verb, movie, title, poster, c, at }]
    feedMode: 'friends',
    profileTab: 'recent',
    query: '',
  };
  const save = () => { store.set('user', state.user); store.set('watchlist', state.watchlist); store.set('mine', state.mine); };
  const snapshot = m => ({ id: m.id, title: m.title, year: m.year, genres: m.genres, poster: m.poster, c: m.c });

  // ---------- Helpers ----------
  const $ = s => document.querySelector(s);
  const view = $('#view');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const poster = (m, size = '') => {
    const c = m.c || COLORS[0];
    return `<div class="poster ${size}" style="background:linear-gradient(160deg,${c[0]},${c[1]})">
      <span>${esc(m.title)}</span>
      ${m.poster ? `<img src="${esc(m.poster)}" alt="${esc(m.title)} poster" loading="lazy" onerror="this.remove()">` : ''}
    </div>`;
  };
  const inList = id => state.watchlist.some(w => w.id === id);
  const spinner = `<div class="state"><div class="spinner" aria-label="Loading"></div></div>`;
  const errorBox = (err, extra = '') => {
    const code = err && err.code ? err.code : '404';
    const why = code === 401 ? 'The TMDB key was rejected. Check it and try again.'
      : code === 'Network' ? 'Could not reach TMDB. Check your internet connection.'
      : code === 404 ? 'That movie could not be found.' : 'Something went wrong.';
    return `<div class="state"><div><div style="font-size:20px">Error: ${esc(code)}</div>
      <p class="err-sub">${why}</p>${extra}</div></div>`;
  };

  const toast = msg => {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 1800);
  };
  const go = hash => { location.hash = hash; };

  const timeAgo = at => {
    const s = Math.round((Date.now() - at) / 1000);
    if (s < 60) return 'Just now';
    if (s < 3600) return Math.floor(s / 60) + 'm ago';
    if (s < 86400) return Math.floor(s / 3600) + 'h ago';
    return Math.floor(s / 86400) + 'd ago';
  };

  const activityCard = (a, m) => `<a class="item" href="#movie-${esc(m.id)}">
      ${poster(m, 'sm')}
      <div class="txt"><b>${esc(a.user)}</b><small>${esc(a.verb)} "${esc(m.title)}"</small><span class="when">${esc(a.ago)}</span></div>
    </a>`;

  const movieRow = m => `<a class="item" href="#movie-${esc(m.id)}">${poster(m, 'sm')}
      <div class="txt"><b>${esc(m.title)}</b><small>${[m.year, m.genres.slice(0, 3).join(', ')].filter(Boolean).map(esc).join(' · ')}</small>
      ${m.rating ? `<span class="when">★ ${esc(m.rating)}</span>` : ''}</div></a>`;

  const sourceBanner = () => live()
    ? ''
    : `<div class="banner"><span>Showing sample movies. Add a free TMDB key for real posters and search.</span>
        <button class="pill" data-act="key">Add key</button></div>`;

  // ---------- Screens (may return a string or a Promise of one) ----------
  const screens = {
    async home() {
      const name = state.user ? esc(state.user.name) : null;
      let grid;
      try {
        const list = await data.popular();
        grid = `<div class="grid">${list.map(m => `<a href="#movie-${esc(m.id)}">${poster(m)}<div class="cap">${esc(m.title)}</div></a>`).join('')}</div>`;
      } catch (e) { grid = errorBox(e, `<button class="btn" style="margin-top:12px" data-act="key">Change key</button>`); }
      return `<section class="home">
        <h1>${name ? 'Hi, ' + name : live() ? 'Trending this week' : 'Discover movies'}</h1>
        ${name ? `<p class="welcome">${live() ? 'Trending this week.' : 'Pick something to watch tonight.'}</p>` : ''}
        ${sourceBanner()}
        ${grid}
        ${state.user ? '' : `<div class="auth">
          <button class="btn primary" data-act="login">Login</button>
          <button class="btn" data-act="signup">Sign up</button>
        </div>`}
      </section>`;
    },

    async movie(id) {
      let m;
      try { m = await data.movie(id); } catch (e) { return `<button class="back" data-act="back">‹ Back</button>` + errorBox(e); }
      if (!m) return `<button class="back" data-act="back">‹ Back</button>` + errorBox({ code: 404 });
      const added = inList(m.id);
      const meta = [m.year, m.runtime ? m.runtime + ' min' : ''].filter(Boolean).join(' · ');
      return `<button class="back" data-act="back">‹ Back</button>
        <div class="head-card">
          ${poster(m, 'lg')}
          <div class="info">
            <div class="top">
              <div><div class="title">${esc(m.title)}</div><div class="meta">${esc(meta)}</div>
                ${m.rating ? `<div class="meta"><span class="rating">★ ${esc(m.rating)}</span> / 10</div>` : ''}</div>
              <button class="pill ${added ? 'off' : ''}" data-act="${added ? 'remove' : 'add'}" data-id="${esc(m.id)}">${added ? 'Added ✓' : 'Add'}</button>
            </div>
            <div class="tags">${m.genres.map(g => `<span class="tag">${esc(g)}</span>`).join('')}</div>
          </div>
        </div>
        <h2>Description</h2>
        <div class="box">${esc(m.desc)}</div>
        <h2>Staff</h2>
        <div class="box">${m.staff.length ? `<ul class="staff">${m.staff.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : 'No cast or crew listed.'}</div>`;
    },

    async feed() {
      if (!state.user) return needLogin('see what your friends are watching');
      const seeds = SEED_FEED.filter(a => state.feedMode === 'global' || !a.global);
      const movies = await data.many(seeds.map(a => a.movie));
      const find = id => movies.find(m => m.id === id) || SAMPLE.find(m => m.id === id);
      const mine = state.mine.map(a => activityCard({ user: 'You', verb: a.verb, ago: timeAgo(a.at) }, { id: a.movie, title: a.title, poster: a.poster, c: a.c }));
      const others = seeds.map(a => { const m = find(a.movie); return m ? activityCard(a, m) : ''; });
      return `<div class="toggle">
          <button class="pill ${state.feedMode === 'global' ? '' : 'off'}" data-act="mode" data-mode="global">Global</button>
          <button class="pill ${state.feedMode === 'friends' ? '' : 'off'}" data-act="mode" data-mode="friends">Friends</button>
        </div>
        <div class="list">${[...mine, ...others].join('')}</div>`;
    },

    profile() {
      if (!state.user) return needLogin('view your profile');
      const tabs = [
        ['recent', 'Recent', '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'],
        ['fav', 'Watchlist', '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>'],
        ['stats', 'Stats', '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'],
        ['friends', 'Friends', '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.6c2.4.6 4 2.4 4 5.4"/>'],
      ];
      return `<button class="back" data-act="back">‹ Back</button>
        <div class="prof">
          <div class="avatar">${esc(state.user.name[0].toUpperCase())}</div>
          <div><b>${esc(state.user.name)}</b><small>${esc(state.user.bio)}</small></div>
        </div>
        <div class="ptabs" role="tablist">
          ${tabs.map(([k, label, icon]) => `<button role="tab" class="${state.profileTab === k ? 'active' : ''}" data-act="ptab" data-tab="${k}">
            <svg viewBox="0 0 24 24">${icon}</svg>${label}</button>`).join('')}
        </div>
        <div id="ptab">${profileTab()}</div>
        <button class="btn logout" data-act="logout">Log out</button>
        <button class="link" data-act="key">${live() ? 'Change TMDB key' : 'Add TMDB key'}</button>`;
    },

    search() {
      return `<div class="searchbar">
          <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
          <input id="q" type="search" placeholder="Search movies..." autocomplete="off" value="${esc(state.query)}" aria-label="Search movies">
        </div>
        <div id="results">${state.query.trim() ? spinner : emptySearch()}</div>`;
    },
  };

  const emptySearch = () => `<p class="hint">${live()
    ? 'Search any movie by title.'
    : 'Sample mode: try a title or genre like <code>horror</code>. Add a TMDB key to search every movie.'}</p>`;

  function needLogin(why) {
    return `<div class="state"><div>
      <p>Log in to ${why}.</p>
      <button class="btn primary" data-act="login">Login</button>
      <p class="hint">Demo only, no password needed.</p>
    </div></div>`;
  }

  function profileTab() {
    const t = state.profileTab;
    if (t === 'recent') {
      if (!state.mine.length) return `<div class="empty">No activity yet. Add a movie to your watchlist to see it here.</div>`;
      return `<div class="list">${state.mine.map(a => activityCard({ user: 'You', verb: a.verb, ago: timeAgo(a.at) }, { id: a.movie, title: a.title, poster: a.poster, c: a.c })).join('')}</div>`;
    }
    if (t === 'fav') {
      if (!state.watchlist.length) return `<div class="empty">Your watchlist is empty.</div>`;
      return `<div class="list">${state.watchlist.map(w => `<a class="item" href="#movie-${esc(w.id)}">${poster(w, 'sm')}
          <div class="txt"><b>${esc(w.title)}</b><small>${esc(w.note || w.genres.join(' · '))}</small>
          <span class="when">Added ${timeAgo(w.at)}</span></div></a>`).join('')}</div>`;
    }
    if (t === 'stats') {
      const counts = {};
      state.watchlist.forEach(w => w.genres.forEach(g => counts[g] = (counts[g] || 0) + 1));
      const rows = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6);
      const max = Math.max(1, ...rows.map(r => r[1]));
      return `<div class="stats">
          <div class="stat"><b>${state.watchlist.length}</b><small>Watchlist</small></div>
          <div class="stat"><b>${Object.keys(counts).length}</b><small>Genres</small></div>
          <div class="stat"><b>${FRIENDS.length}</b><small>Friends</small></div>
        </div>
        ${rows.length ? '<h2>Top genres</h2>' + rows.map(([g, n]) =>
          `<div class="bar"><span>${esc(g)}</span><div><i style="width:${(n / max) * 100}%"></i></div><span>${n}</span></div>`).join('')
          : '<div class="empty">Add movies to see your genre stats.</div>'}`;
    }
    return `<div class="list">${FRIENDS.map(f => {
      const last = SEED_FEED.find(a => a.user === f);
      const m = last && (cache.get(last.movie) || SAMPLE.find(s => s.id === last.movie));
      return `<div class="item"><div class="avatar" style="width:40px;height:40px;font-size:16px">${f[0]}</div>
        <div class="txt"><b>${f}</b><small>${m ? `${esc(last.verb)} "${esc(m.title)}"` : 'No recent activity'}</small></div></div>`;
    }).join('')}</div>`;
  }

  // ---------- Search: debounce → Loading → results / NoResults / Error ----------
  let searchTimer, searchId = 0;
  function runSearch() {
    const q = state.query.trim();
    const box = $('#results');
    if (!box) return;
    clearTimeout(searchTimer);
    if (!q) { box.innerHTML = emptySearch(); return; }
    box.innerHTML = spinner;
    const my = ++searchId;
    searchTimer = setTimeout(async () => {
      let html;
      try {
        const hits = await data.search(q);
        html = hits.length ? `<div class="list">${hits.map(movieRow).join('')}</div>` : `<div class="state top">No results found :(</div>`;
      } catch (e) { html = errorBox(e); }
      if (my === searchId && $('#results')) $('#results').innerHTML = html;
    }, 400);
  }

  // ---------- Modals ----------
  const modal = $('#modal');
  const openModal = html => { modal.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`; modal.hidden = false; modal.querySelector('input,textarea,button')?.focus(); };
  const closeModal = () => { modal.hidden = true; modal.innerHTML = ''; };

  function confirmAdd(m) {
    openModal(`<h3>Add to watchlist?</h3>
      <div class="confirm-head">${poster(m, 'md')}
        <div><b>${esc(m.title)}</b>
          <div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">${m.genres.slice(0, 3).map(g => `<span class="tag">${esc(g)}</span>`).join('')}</div>
          <p>${esc(m.desc.length > 160 ? m.desc.slice(0, 157) + '…' : m.desc)}</p></div>
      </div>
      <label for="note">Note (optional)</label>
      <input id="note" maxlength="60" placeholder="e.g. Watch with Leon">
      <div class="row">
        <button class="btn" data-act="close">Cancel</button>
        <button class="btn primary" data-act="confirm-add" data-id="${esc(m.id)}">Add</button>
      </div>`);
  }

  function signupModal() {
    openModal(`<h3>Create an account</h3>
      <form id="signup">
        <label for="su-name">Username</label>
        <input id="su-name" required maxlength="20" placeholder="Your name">
        <label for="su-bio">Bio</label>
        <input id="su-bio" maxlength="60" placeholder="Horror fan, popcorn critic">
        <div class="row">
          <button type="button" class="btn" data-act="close">Cancel</button>
          <button class="btn primary">Sign up</button>
        </div>
      </form>`);
  }

  function keyModal() {
    openModal(`<h3>TMDB API key</h3>
      <form id="keyform">
        <p class="hint" style="margin:0">Get a free key at themoviedb.org → Settings → API. The v3 key or the Read Access Token both work. It is saved in this browser only.</p>
        <label for="key-in">Key</label>
        <input id="key-in" autocomplete="off" value="${esc(apiKey)}" placeholder="Paste your key">
        <div class="row">
          ${apiKey ? '<button type="button" class="btn" data-act="clear-key">Use sample data</button>' : '<button type="button" class="btn" data-act="close">Cancel</button>'}
          <button class="btn primary">Save</button>
        </div>
      </form>`);
  }

  function setKey(k) {
    apiKey = k; store.set('key', k); genreMap = null; cache.clear();
    closeModal(); render();
  }

  // ---------- Actions ----------
  const actions = {
    login() { state.user = { name: 'Leon', bio: 'Watching everything, one movie at a time' }; save(); toast('Logged in (demo)'); go('#feed'); },
    signup: signupModal,
    logout() { state.user = null; save(); toast('Logged out'); go('#home'); },
    back() { history.length > 1 ? history.back() : go('#home'); },
    home() { go('#home'); },
    key: keyModal,
    'clear-key'() { setKey(''); toast('Using sample data'); },
    async add(el) { const m = await data.movie(el.dataset.id); if (m) confirmAdd(m); },
    remove(el) {
      state.watchlist = state.watchlist.filter(w => w.id !== el.dataset.id);
      save(); toast('Removed from watchlist'); render();
    },
    async 'confirm-add'(el) {
      const m = await data.movie(el.dataset.id);
      const note = $('#note').value.trim();
      if (!inList(m.id)) state.watchlist.unshift({ ...snapshot(m), note, at: Date.now() });
      state.mine.unshift({ verb: 'added to watchlist', movie: m.id, title: m.title, poster: m.poster, c: m.c, at: Date.now() });
      save(); closeModal(); toast('Added to watchlist'); render();
    },
    close: closeModal,
    mode(el) { state.feedMode = el.dataset.mode; render(); },
    ptab(el) { state.profileTab = el.dataset.tab; render(); },
  };

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (el && actions[el.dataset.act]) { e.preventDefault(); actions[el.dataset.act](el); }
    else if (e.target === modal) closeModal();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });
  document.addEventListener('submit', e => {
    e.preventDefault();
    if (e.target.id === 'signup') {
      const name = $('#su-name').value.trim() || 'Guest';
      state.user = { name, bio: $('#su-bio').value.trim() || 'New to CineTrack' };
      save(); closeModal(); toast('Welcome, ' + name + '!'); go('#feed');
    }
    if (e.target.id === 'keyform') {
      const k = $('#key-in').value.trim();
      setKey(k); toast(k ? 'Key saved, loading real movies' : 'Using sample data');
    }
  });

  // ---------- Router (#home, #movie-123, #feed, #profile, #search) ----------
  let renderId = 0;
  async function render() {
    const my = ++renderId;
    const hash = location.hash.slice(1) || 'home';
    let out, tab = hash;
    if (hash.startsWith('movie-')) { out = screens.movie(hash.slice(6)); tab = ''; }
    else if (['home', 'feed', 'profile', 'search'].includes(hash)) out = screens[hash]();
    else { out = errorBox({ code: 404 }); tab = ''; }

    document.querySelectorAll('.tabbar a').forEach(a => a.classList.toggle('active', a.dataset.tab === tab));
    if (out instanceof Promise) {
      if (!view.innerHTML || view.dataset.hash !== hash) view.innerHTML = spinner;
      out = await out;
      if (my !== renderId) return;   // user moved on while loading
    }
    view.innerHTML = out;
    view.dataset.hash = hash;
    const q = $('#q');
    if (q) {
      q.addEventListener('input', e => { state.query = e.target.value; runSearch(); });
      if (state.query.trim()) runSearch();
    }
  }
  window.addEventListener('hashchange', () => { closeModal(); render(); view.scrollTop = 0; });

  // Read TMDB_API_KEY from .env when no key is set elsewhere.
  // Browsers can only fetch .env when the site is served (e.g. VS Code Live Server), not from file://.
  async function loadEnvKey() {
    if (apiKey) return;
    // On Vercel, use the server-side proxy so the key never reaches the browser
    try {
      const r = await fetch('/api/tmdb?path=/genre/movie/list');
      if (r.ok && (r.headers.get('content-type') || '').includes('json')) { proxy = true; return; }
    } catch { /* no proxy here */ }
    try {
      const res = await fetch('.env', { cache: 'no-store' });
      if (!res.ok) return;
      const line = (await res.text()).split(/\r?\n/).find(l => l.trim().startsWith('TMDB_API_KEY='));
      if (line) apiKey = line.split('=').slice(1).join('=').trim().replace(/^["']|["']$/g, '');
    } catch { /* opened from file:// or .env missing: fall back to sample data */ }
  }
  loadEnvKey().then(render);
}
