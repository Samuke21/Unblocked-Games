import './index.css';

const STORAGE_FAVORITES_KEY = 'gridline_arcade_favorites';
const STORAGE_CUSTOM_GAMES_KEY = 'gridline_arcade_custom_games';

const CATEGORIES = ['All Games', 'Arcade', 'Puzzle', 'Action', 'Strategy', 'Favorites'];

const state = {
  games: [],
  loading: true,
  error: null,
  activeGameId: null,
  category: 'All Games',
  searchQuery: '',
  favorites: loadFavorites(),
  theaterMode: false,
  modal: null,
  copiedJson: false,
};

function loadFavorites() {
  try {
    const raw = localStorage.getItem(STORAGE_FAVORITES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveFavorites() {
  localStorage.setItem(STORAGE_FAVORITES_KEY, JSON.stringify(state.favorites));
}

function loadCustomGames() {
  try {
    const raw = localStorage.getItem(STORAGE_CUSTOM_GAMES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveCustomGames(customGames) {
  localStorage.setItem(STORAGE_CUSTOM_GAMES_KEY, JSON.stringify(customGames));
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeIframeSrc(rawSrc) {
  const trimmed = String(rawSrc || '').trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    return null;
  }
  return null;
}

function normalizeEmbedUrl(src) {
  try {
    const url = new URL(src);
    if (url.hostname === 'youtu.be' && url.pathname.length > 1) {
      const id = url.pathname.slice(1).split('/')[0];
      return `https://www.youtube.com/embed/${id}`;
    }
    if (
      url.hostname === 'www.youtube.com' ||
      url.hostname === 'youtube.com' ||
      url.hostname === 'm.youtube.com'
    ) {
      if (url.pathname === '/watch') {
        const id = url.searchParams.get('v');
        if (id) return `https://www.youtube.com/embed/${id}`;
      }
      if (url.pathname === '/playlist') {
        const list = url.searchParams.get('list');
        if (list) return `https://www.youtube.com/embed/videoseries?list=${list}`;
      }
      if (url.pathname.startsWith('/shorts/')) {
        const id = url.pathname.split('/')[2];
        if (id) return `https://www.youtube.com/embed/${id}`;
      }
    }
    if (
      (url.hostname === 'archive.org' || url.hostname === 'www.archive.org') &&
      url.pathname.startsWith('/details/')
    ) {
      const id = url.pathname.split('/')[2];
      if (id) return `https://archive.org/embed/${id}`;
    }
  } catch {
    return src;
  }
  return src;
}

function parseIframeInput(input, fallbackTitle) {
  const text = String(input || '').trim();
  if (!text) return null;

  if (text.toLowerCase().includes('<iframe')) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(text, 'text/html');
    const iframeEl = doc.querySelector('iframe');
    if (!iframeEl) return null;
    const rawSrc = sanitizeIframeSrc(iframeEl.getAttribute('src'));
    if (!rawSrc) return null;
    const src = normalizeEmbedUrl(rawSrc);
    const title = iframeEl.getAttribute('title') || fallbackTitle || 'Custom Game';
    const allow = iframeEl.getAttribute('allow') || 'fullscreen; autoplay; gamepad';
    const sandbox = iframeEl.getAttribute('sandbox') || 'allow-scripts allow-same-origin allow-presentation';
    return {
      src,
      title,
      width: '100%',
      height: '100%',
      allow,
      sandbox,
      html: `<iframe src="${escapeHtml(src)}" title="${escapeHtml(title)}" width="100%" height="100%" allow="${escapeHtml(allow)}" sandbox="${escapeHtml(sandbox)}" loading="eager"></iframe>`,
    };
  }

  const rawSrc = sanitizeIframeSrc(text);
  if (!rawSrc) return null;
  const src = normalizeEmbedUrl(rawSrc);
  const title = fallbackTitle || 'Custom Game';
  return {
    src,
    title,
    width: '100%',
    height: '100%',
    allow: 'fullscreen; autoplay; gamepad',
    sandbox: 'allow-scripts allow-same-origin allow-presentation',
    html: `<iframe src="${escapeHtml(src)}" title="${escapeHtml(title)}" width="100%" height="100%" allow="fullscreen; autoplay; gamepad" sandbox="allow-scripts allow-same-origin allow-presentation" loading="eager"></iframe>`,
  };
}

function buildCustomSvgThumbnail(kind, title) {
  if (kind === 'svg:glider') {
    return `
      <svg viewBox="0 0 300 400" class="w-full h-full block bg-[#070812]" aria-hidden="true">
        <defs>
          <linearGradient id="gliderPosterBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#191138" />
            <stop offset="60%" stop-color="#0b132b" />
            <stop offset="100%" stop-color="#06070e" />
          </linearGradient>
          <linearGradient id="gliderTitle" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#22d3ee" />
            <stop offset="100%" stop-color="#e879f9" />
          </linearGradient>
        </defs>
        <rect width="300" height="400" fill="url(#gliderPosterBg)" />
        <rect x="10" y="10" width="280" height="380" fill="none" stroke="rgba(34,211,238,0.4)" stroke-width="2" />
        <circle cx="150" cy="215" r="70" fill="rgba(232,121,249,0.18)" />
        <g stroke="rgba(34,211,238,0.12)" stroke-width="1">
          <line x1="0" y1="120" x2="300" y2="120" />
          <line x1="0" y1="200" x2="300" y2="200" />
          <line x1="0" y1="280" x2="300" y2="280" />
          <line x1="75" y1="0" x2="75" y2="400" />
          <line x1="150" y1="0" x2="150" y2="400" />
          <line x1="225" y1="0" x2="225" y2="400" />
        </g>
        <text x="150" y="64" text-anchor="middle" fill="url(#gliderTitle)" font-family="Bricolage Grotesque, sans-serif" font-size="32" font-weight="800" letter-spacing="1">SKY GLIDER</text>
        <text x="150" y="84" text-anchor="middle" fill="#a5f3fc" font-family="Plus Jakarta Sans, sans-serif" font-size="10" font-weight="600" letter-spacing="2">NEON REFLEX FLIGHT</text>
        <rect x="182" y="102" width="46" height="106" fill="#131936" stroke="#22d3ee" stroke-width="2" />
        <rect x="177" y="200" width="56" height="10" fill="#e879f9" />
        <rect x="182" y="286" width="46" height="104" fill="#131936" stroke="#22d3ee" stroke-width="2" />
        <rect x="177" y="282" width="56" height="10" fill="#e879f9" />
        <path d="M52 248 L122 228 L104 248 L122 268 Z" fill="#22d3ee" transform="rotate(-10 92 248)" />
        <rect x="36" y="243" width="24" height="8" rx="3" fill="#e879f9" transform="rotate(-10 92 248)" />
        <text x="150" y="372" text-anchor="middle" fill="#67e8f9" font-family="JetBrains Mono, monospace" font-size="10">ARCADE EDITION · 2013</text>
      </svg>
    `;
  }

  if (kind === 'svg:pong') {
    return `
      <svg viewBox="0 0 300 400" class="w-full h-full block bg-[#06070e]" aria-hidden="true">
        <defs>
          <linearGradient id="pongTitle" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#22d3ee" />
            <stop offset="100%" stop-color="#e879f9" />
          </linearGradient>
        </defs>
        <rect width="300" height="400" fill="#090c1a" />
        <rect x="10" y="10" width="280" height="380" fill="none" stroke="rgba(232,121,249,0.5)" stroke-width="2" />
        <text x="150" y="68" text-anchor="middle" fill="url(#pongTitle)" font-family="Bricolage Grotesque, sans-serif" font-size="44" font-weight="800" letter-spacing="3">PONG</text>
        <text x="150" y="88" text-anchor="middle" fill="#f0abfc" font-family="Plus Jakarta Sans, sans-serif" font-size="10" font-weight="600" letter-spacing="2">LASER COURT DUEL · 1972</text>
        <rect x="28" y="114" width="244" height="222" rx="6" fill="#06070e" stroke="rgba(34,211,238,0.3)" stroke-width="2" />
        <line x1="150" y1="124" x2="150" y2="326" stroke="rgba(34,211,238,0.28)" stroke-width="3" stroke-dasharray="9 9" />
        <text x="116" y="156" text-anchor="middle" fill="#22d3ee" font-family="JetBrains Mono, monospace" font-size="24" font-weight="700">06</text>
        <text x="184" y="156" text-anchor="middle" fill="#e879f9" font-family="JetBrains Mono, monospace" font-size="24" font-weight="700">05</text>
        <rect x="48" y="182" width="12" height="72" rx="4" fill="#22d3ee" />
        <rect x="240" y="218" width="12" height="72" rx="4" fill="#e879f9" />
        <line x1="94" y1="264" x2="196" y2="212" stroke="rgba(34,211,238,0.5)" stroke-width="3" stroke-dasharray="5 5" />
        <circle cx="196" cy="212" r="9" fill="#fde047" />
        <text x="150" y="372" text-anchor="middle" fill="#a5f3fc" font-family="JetBrains Mono, monospace" font-size="10">1P BOT &amp; 2P LOCAL VERSUS</text>
      </svg>
    `;
  }

  return `
    <div class="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#141932] to-[#06070e] p-6 text-center">
      <svg viewBox="0 0 48 48" class="w-10 h-10 text-cyan-400 mb-2" fill="none" stroke="currentColor" stroke-width="2">
        <rect x="6" y="12" width="36" height="24" rx="4" />
        <path d="M16 24h6M19 21v6M29 22h.01M33 26h.01" stroke-linecap="round" />
      </svg>
      <span class="text-xs font-medium text-slate-200 truncate max-w-full">${escapeHtml(title)}</span>
    </div>
  `;
}

function renderThumbnailMarkup(game) {
  if (!game.thumbnail || game.thumbnail.startsWith('svg:')) {
    return buildCustomSvgThumbnail(game.thumbnail, game.title);
  }
  return `
    <img
      src="${escapeHtml(game.thumbnail)}"
      alt="${escapeHtml(game.title)} poster art"
      referrerpolicy="no-referrer"
      class="w-full h-full object-cover"
      data-fallback-title="${escapeHtml(game.title)}"
    />
  `;
}

function getFilteredGames() {
  const q = state.searchQuery.trim().toLowerCase();
  return state.games.filter((game) => {
    const matchesCat =
      state.category === 'All Games'
        ? true
        : state.category === 'Favorites'
          ? state.favorites.includes(game.id)
          : game.category === state.category;

    if (!matchesCat) return false;
    if (!q) return true;

    return (
      game.title.toLowerCase().includes(q) ||
      game.category.toLowerCase().includes(q) ||
      game.controls.toLowerCase().includes(q) ||
      game.description.toLowerCase().includes(q)
    );
  });
}

function getFeaturedGame() {
  return state.games.find((g) => g.featured) || state.games[0] || null;
}

function getActiveGame() {
  if (!state.activeGameId) return null;
  return state.games.find((g) => g.id === state.activeGameId) || null;
}

function renderTopBar() {
  const navItems = [
    { label: 'Catalog', cat: 'All Games' },
    { label: 'Arcade', cat: 'Arcade' },
    { label: 'Puzzle', cat: 'Puzzle' },
    { label: 'Favorites', cat: 'Favorites' },
  ];

  return `
    <header class="sticky top-0 z-30 border-b border-cyan-400/20 bg-[#06070e]/90 backdrop-blur-md">
      <div class="max-w-[1360px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <a href="#top" data-action="go-home" class="font-display text-lg font-bold tracking-tight text-white neon-title-glow whitespace-nowrap shrink-0">
          Samuke's Games of Whatever
        </a>

        <nav class="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300" aria-label="Primary navigation">
          ${navItems
            .map((item) => {
              const isCurrent = state.category === item.cat;
              return `<a href="#catalog" data-nav-category="${escapeHtml(item.cat)}" class="${
                isCurrent
                  ? 'text-cyan-300 underline underline-offset-4'
                  : 'hover:text-cyan-300 hover:underline underline-offset-4'
              } transition-colors whitespace-nowrap shrink-0">${escapeHtml(item.label)}</a>`;
            })
            .join('')}
        </nav>

        <div class="flex items-center shrink-0">
          <button
            type="button"
            data-action="random-game"
            class="px-4 py-2 rounded-lg neon-btn-primary text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
          >
            Random Game
          </button>
        </div>
      </div>
    </header>
  `;
}

function renderHero() {
  const featured = getFeaturedGame();
  if (!featured) return '';

  return `
    <section class="border-b border-cyan-400/15">
      <div class="max-w-[1360px] mx-auto px-6 py-10 lg:py-12">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div class="lg:col-span-7 flex flex-col justify-between gap-6">
            <div class="space-y-4">
              <p class="text-xs font-medium text-cyan-300 tracking-wide">
                Featured Classic · ${escapeHtml(featured.category)}
              </p>
              <h1 class="font-display text-[clamp(2.25rem,3.6vw,3.35rem)] font-bold leading-[1.08] tracking-tight text-white neon-title-glow [text-wrap:balance]">
                Instant unblocked games, loaded cleanly in-browser.
              </h1>
            </div>

            <div class="space-y-4">
              <div class="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  data-play-id="${escapeHtml(featured.id)}"
                  class="px-5 py-2.5 rounded-lg neon-btn-primary text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
                >
                  Play ${escapeHtml(featured.title)}
                </button>
                <a
                  href="#catalog"
                  class="px-5 py-2.5 rounded-lg border border-fuchsia-400/30 bg-[#0c0f1d] hover:bg-[#141932] hover:border-fuchsia-400/60 text-slate-100 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  Browse Catalog
                </a>
              </div>
              <p class="text-xs text-slate-400 tabular-nums">
                ${state.games.length} playable titles · Self-hosted HTML5 &amp; custom iframe embeds · Keyboard &amp; mouse ready
              </p>
            </div>
          </div>

          <div class="lg:col-span-5 flex justify-center lg:justify-end">
            <button
              type="button"
              data-play-id="${escapeHtml(featured.id)}"
              class="group relative w-full max-w-[330px] aspect-[3/4] rounded-xl overflow-hidden border border-cyan-400/35 bg-[#0c0f1d] shadow-[0_0_32px_rgba(34,211,238,0.18)] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
              aria-label="Play ${escapeHtml(featured.title)}"
            >
              <img
                src="${escapeHtml(featured.thumbnail)}"
                alt="${escapeHtml(featured.title)} poster art"
                referrerpolicy="no-referrer"
                class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                data-fallback-title="${escapeHtml(featured.title)}"
              />
              <div class="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#06070e]/95 via-[#06070e]/65 to-transparent"></div>
              <div class="absolute bottom-0 inset-x-0 p-4 flex items-end justify-between gap-3">
                <div>
                  <div class="text-xs text-cyan-200/90">
                    ${escapeHtml(featured.category)} · ${escapeHtml(featured.controls)}
                  </div>
                  <div class="font-display text-lg font-bold text-white">
                    ${escapeHtml(featured.title)}
                  </div>
                </div>
                <span class="px-3.5 py-1.5 rounded-lg neon-btn-primary text-xs font-semibold whitespace-nowrap shrink-0">
                  Play Now
                </span>
              </div>
            </button>
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderActiveStage(game) {
  const isFav = state.favorites.includes(game.id);
  const related = state.games.filter((g) => g.id !== game.id).slice(0, 4);
  const containerWidth = state.theaterMode ? 'max-w-[1440px]' : 'max-w-[1160px]';

  return `
    <section class="border-b border-cyan-400/20 bg-[#05060c]">
      <div class="${containerWidth} mx-auto px-6 py-6 space-y-4 transition-all">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center gap-4 min-w-0">
            <button
              type="button"
              data-action="close-stage"
              class="px-3.5 py-2 rounded-lg border border-cyan-400/25 bg-[#0c0f1d] hover:bg-[#141932] text-slate-100 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              &larr; Back to Catalog
            </button>
            <div class="min-w-0">
              <h1 class="font-display text-xl sm:text-2xl font-bold text-white neon-title-glow truncate">
                ${escapeHtml(game.title)}
              </h1>
              <p class="text-xs text-slate-400 truncate">
                ${escapeHtml(game.category)} · ${escapeHtml(game.controls)} · Iframe Source: <span class="font-mono text-cyan-300">${escapeHtml(game.iframe.src)}</span>
              </p>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              data-action="toggle-favorite"
              data-game-id="${escapeHtml(game.id)}"
              aria-pressed="${isFav}"
              class="px-3.5 py-2 rounded-lg border ${isFav ? 'border-fuchsia-400/70 bg-fuchsia-500/20 text-fuchsia-200' : 'border-cyan-400/20 bg-[#0c0f1d] text-slate-200 hover:bg-[#141932]'} text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              ${isFav ? 'Saved in Favorites' : 'Save Favorite'}
            </button>
            <button
              type="button"
              data-action="inspect-json"
              data-game-id="${escapeHtml(game.id)}"
              class="px-3.5 py-2 rounded-lg border border-cyan-400/20 bg-[#0c0f1d] hover:bg-[#141932] text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Iframe JSON
            </button>
            <button
              type="button"
              data-action="reload-iframe"
              class="px-3.5 py-2 rounded-lg border border-cyan-400/20 bg-[#0c0f1d] hover:bg-[#141932] text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reload
            </button>
            <button
              type="button"
              data-action="toggle-theater"
              class="hidden sm:inline-flex px-3.5 py-2 rounded-lg border border-cyan-400/20 bg-[#0c0f1d] hover:bg-[#141932] text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              ${state.theaterMode ? 'Standard Width' : 'Theater Width'}
            </button>
            <button
              type="button"
              data-action="fullscreen-iframe"
              class="px-3.5 py-2 rounded-lg neon-btn-primary text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Fullscreen
            </button>
          </div>
        </div>

        <div id="iframeStageBox" class="iframe-stage-container rounded-xl overflow-hidden border border-cyan-400/35 bg-[#06070e] shadow-[0_0_40px_rgba(34,211,238,0.14)]">
          <div id="iframeMount" class="w-full h-[68vh] min-h-[480px] max-h-[760px]"></div>
        </div>

        <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2">
          <p class="text-sm text-slate-300 max-w-2xl">
            ${escapeHtml(game.description)}
          </p>
          <div class="flex items-center gap-2 overflow-x-auto pb-1">
            <span class="text-xs text-slate-400 whitespace-nowrap shrink-0">Switch game:</span>
            ${related
              .map(
                (r) => `
                  <button
                    type="button"
                    data-play-id="${escapeHtml(r.id)}"
                    class="px-3 py-1.5 rounded-md border border-cyan-400/20 bg-[#0c0f1d] hover:bg-[#141932] hover:border-cyan-400/50 text-xs text-slate-200 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    ${escapeHtml(r.title)}
                  </button>
                `
              )
              .join('')}
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderCatalogToolbar(filteredCount) {
  return `
    <div id="catalog" class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-cyan-400/15">
      <div class="flex items-center gap-1.5 p-1 rounded-lg bg-[#0c0f1d] border border-cyan-400/20 overflow-x-auto" role="tablist" aria-label="Game categories">
        ${CATEGORIES.map((cat) => {
          const active = state.category === cat;
          return `
            <button
              type="button"
              role="tab"
              aria-selected="${active}"
              data-category="${escapeHtml(cat)}"
              class="px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-cyan-400 text-[#041016] shadow-[0_0_16px_rgba(34,211,238,0.35)]'
                  : 'text-slate-300 hover:text-cyan-200 hover:bg-white/5'
              }"
            >
              ${escapeHtml(cat)}
            </button>
          `;
        }).join('')}
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <div class="relative flex-1 sm:w-64 sm:flex-none">
          <input
            id="searchInput"
            type="search"
            value="${escapeHtml(state.searchQuery)}"
            placeholder="Search games or controls..."
            aria-label="Search games"
            class="w-full h-10 pl-3.5 pr-3 rounded-lg bg-[#0c0f1d] border border-cyan-400/20 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-400"
          />
        </div>

        <button
          type="button"
          data-action="inspect-json"
          class="h-10 px-3.5 rounded-lg border border-cyan-400/20 bg-[#0c0f1d] hover:bg-[#141932] hover:border-cyan-400/45 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          View games.json
        </button>

        <button
          type="button"
          data-action="open-add-modal"
          class="h-10 px-4 rounded-lg border border-fuchsia-400/40 bg-fuchsia-500/15 hover:bg-fuchsia-500/25 text-fuchsia-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          + Add Custom Game
        </button>
      </div>
    </div>

    <div class="flex items-center justify-between py-4 text-xs text-slate-400 tabular-nums">
      <span>Showing ${filteredCount} of ${state.games.length} games</span>
      <span>${state.favorites.length} saved in favorites</span>
    </div>
  `;
}

function renderGameGrid(filteredGames) {
  if (state.loading) {
    return `
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        ${Array.from({ length: 8 })
          .map(
            () => `
            <div class="rounded-xl border border-cyan-400/15 bg-[#0c0f1d] overflow-hidden animate-pulse">
              <div class="aspect-[3/4] bg-[#141932]"></div>
              <div class="p-4 space-y-3">
                <div class="h-5 w-2/3 bg-[#141932] rounded"></div>
                <div class="h-3 w-1/2 bg-[#141932] rounded"></div>
                <div class="h-8 w-full bg-[#141932] rounded"></div>
              </div>
            </div>
          `
          )
          .join('')}
      </div>
    `;
  }

  if (state.error) {
    return `
      <div class="rounded-xl border border-rose-500/35 bg-rose-950/25 p-8 text-center space-y-3">
        <p class="text-sm font-semibold text-rose-200">Unable to load the JSON game catalog.</p>
        <p class="text-xs text-rose-300/80">${escapeHtml(state.error)}</p>
        <button type="button" data-action="retry-load" class="px-4 py-2 rounded-lg neon-btn-primary text-xs font-semibold cursor-pointer">
          Retry Loading
        </button>
      </div>
    `;
  }

  if (filteredGames.length === 0) {
    return `
      <div class="rounded-xl border border-cyan-400/15 bg-[#0c0f1d] p-12 text-center space-y-3">
        <h2 class="font-display text-lg font-semibold text-white">No matching games found</h2>
        <p class="text-sm text-slate-400 max-w-md mx-auto">
          ${state.category === 'Favorites' ? 'Save any game card to Favorites to keep quick access here.' : 'Try clearing your search filter or switching back to All Games.'}
        </p>
        <button
          type="button"
          data-action="reset-filters"
          class="px-4 py-2 rounded-lg neon-btn-primary text-xs font-semibold cursor-pointer"
        >
          Show All Games
        </button>
      </div>
    `;
  }

  return `
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      ${filteredGames
        .map((game) => {
          const isFav = state.favorites.includes(game.id);
          const isPlaying = state.activeGameId === game.id;
          return `
            <article class="game-card flex flex-col rounded-xl border ${isPlaying ? 'border-cyan-400 shadow-[0_0_24px_rgba(34,211,238,0.28)]' : 'border-cyan-400/18'} bg-[#0c0f1d] overflow-hidden">
              <button
                type="button"
                data-play-id="${escapeHtml(game.id)}"
                class="relative aspect-[3/4] w-full overflow-hidden bg-[#06070e] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
                aria-label="Play ${escapeHtml(game.title)}"
              >
                ${renderThumbnailMarkup(game)}
              </button>

              <div class="flex flex-col flex-1 p-4 gap-3">
                <div class="space-y-1">
                  <div class="flex items-start justify-between gap-2">
                    <h2 class="font-display text-lg font-bold text-white leading-snug truncate">
                      ${escapeHtml(game.title)}
                    </h2>
                    ${
                      game.custom
                        ? `<button type="button" data-action="remove-custom" data-game-id="${escapeHtml(game.id)}" class="text-xs text-slate-400 hover:text-rose-400 cursor-pointer shrink-0" aria-label="Remove custom game ${escapeHtml(game.title)}">Remove</button>`
                        : ''
                    }
                  </div>
                  <p class="text-xs text-cyan-200/70 truncate">
                    ${escapeHtml(game.category)} · ${escapeHtml(game.controls)} · ${escapeHtml(game.year || 'Iframe')}
                  </p>
                </div>

                <p class="text-sm text-slate-300 leading-relaxed line-clamp-2 flex-1">
                  ${escapeHtml(game.description)}
                </p>

                <div class="flex items-center justify-between gap-2 pt-2 border-t border-white/8">
                  <button
                    type="button"
                    data-play-id="${escapeHtml(game.id)}"
                    class="flex-1 h-10 px-4 rounded-lg ${isPlaying ? 'neon-btn-primary' : 'bg-[#141932] hover:bg-cyan-400 hover:text-[#041016] text-slate-100'} text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    ${isPlaying ? 'Playing Now' : 'Play Game'}
                  </button>

                  <button
                    type="button"
                    data-action="toggle-favorite"
                    data-game-id="${escapeHtml(game.id)}"
                    aria-pressed="${isFav}"
                    aria-label="${isFav ? 'Remove from favorites' : 'Save to favorites'}"
                    class="h-10 w-10 flex items-center justify-center rounded-lg border ${
                      isFav
                        ? 'border-fuchsia-400/60 bg-fuchsia-500/20 text-fuchsia-300'
                        : 'border-cyan-400/20 bg-[#141932] text-slate-300 hover:text-white hover:border-cyan-400/45'
                    } transition-colors shrink-0 cursor-pointer"
                  >
                    <svg viewBox="0 0 24 24" class="w-4 h-4" fill="${isFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M12 20.5s-7.5-4.7-9.5-9C1 8.2 3 5 6.4 5c2 0 3.6 1 4.6 2.4C12 6 13.6 5 15.6 5 19 5 21 8.2 19.5 11.5c-2 4.3-7.5 9-7.5 9z" />
                    </svg>
                  </button>
                </div>
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderModal() {
  if (!state.modal) return '';

  if (state.modal === 'add') {
    return `
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="addModalTitle">
        <div class="w-full max-w-lg rounded-xl border border-cyan-400/30 bg-[#0c0f1d] p-6 space-y-5 shadow-[0_0_40px_rgba(34,211,238,0.18)]">
          <div class="flex items-center justify-between gap-4">
            <h2 id="addModalTitle" class="font-display text-xl font-bold text-white">Add Custom Game</h2>
            <button type="button" data-action="close-modal" class="px-2.5 py-1 rounded-md text-xs text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer">
              Close
            </button>
          </div>

          <form id="addGameForm" class="space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label class="block space-y-1.5">
                <span class="text-xs font-medium text-slate-300">Game Title</span>
                <input name="title" required placeholder="e.g. Hex Runner" class="w-full h-10 px-3 rounded-lg bg-[#06070e] border border-cyan-400/20 text-sm text-white focus:outline-none focus:border-cyan-400" />
              </label>

              <label class="block space-y-1.5">
                <span class="text-xs font-medium text-slate-300">Category</span>
                <select name="category" class="w-full h-10 px-3 rounded-lg bg-[#06070e] border border-cyan-400/20 text-sm text-white focus:outline-none focus:border-cyan-400">
                  <option value="Arcade">Arcade</option>
                  <option value="Puzzle">Puzzle</option>
                  <option value="Action">Action</option>
                  <option value="Strategy">Strategy</option>
                </select>
              </label>
            </div>

            <label class="block space-y-1.5">
              <span class="text-xs font-medium text-slate-300">Controls Summary</span>
              <input name="controls" placeholder="e.g. WASD / Mouse" class="w-full h-10 px-3 rounded-lg bg-[#06070e] border border-cyan-400/20 text-sm text-white focus:outline-none focus:border-cyan-400" />
            </label>

            <label class="block space-y-1.5">
              <span class="text-xs font-medium text-slate-300">Iframe URL or &lt;iframe&gt; HTML Embed Code</span>
              <textarea name="iframeInput" required rows="3" placeholder='https://example.com/game.html  or  <iframe src="https://..."></iframe>' class="w-full p-3 rounded-lg bg-[#06070e] border border-cyan-400/20 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"></textarea>
            </label>

            <label class="block space-y-1.5">
              <span class="text-xs font-medium text-slate-300">Description</span>
              <input name="description" placeholder="Short summary shown on the game card" class="w-full h-10 px-3 rounded-lg bg-[#06070e] border border-cyan-400/20 text-sm text-white focus:outline-none focus:border-cyan-400" />
            </label>

            <p id="addFormError" class="hidden text-xs text-rose-400"></p>

            <div class="flex items-center justify-end gap-3 pt-2">
              <button type="button" data-action="close-modal" class="px-4 py-2 rounded-lg border border-cyan-400/20 text-xs font-medium text-slate-300 hover:text-white cursor-pointer">
                Cancel
              </button>
              <button type="submit" class="px-5 py-2 rounded-lg neon-btn-primary text-xs font-semibold cursor-pointer">
                Save to Catalog
              </button>
            </div>
          </form>
        </div>
      </div>
    `;
  }

  if (state.modal.type === 'json') {
    const targetGame = state.modal.gameId
      ? state.games.find((g) => g.id === state.modal.gameId)
      : null;
    const payload = targetGame ? targetGame : state.games;
    const formatted = JSON.stringify(payload, null, 2);

    return `
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="jsonModalTitle">
        <div class="w-full max-w-3xl rounded-xl border border-cyan-400/30 bg-[#0c0f1d] p-6 space-y-4 shadow-[0_0_40px_rgba(34,211,238,0.18)]">
          <div class="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 id="jsonModalTitle" class="font-display text-xl font-bold text-white">
                ${targetGame ? `${escapeHtml(targetGame.title)} — JSON Entry` : 'games.json Catalog Manifest'}
              </h2>
              <p class="text-xs text-slate-400 mt-0.5">
                Each game entry stores its embeddable iframe configuration in JSON.
              </p>
            </div>
            <div class="flex items-center gap-2">
              <button type="button" data-action="copy-json" class="px-3.5 py-2 rounded-lg border border-cyan-400/25 bg-[#141932] hover:bg-[#1c2345] text-xs font-medium text-white cursor-pointer">
                ${state.copiedJson ? 'Copied' : 'Copy JSON'}
              </button>
              <button type="button" data-action="download-json" class="px-3.5 py-2 rounded-lg neon-btn-primary text-xs font-semibold cursor-pointer">
                Download games.json
              </button>
              <button type="button" data-action="close-modal" class="px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-white cursor-pointer">
                Close
              </button>
            </div>
          </div>

          <pre id="jsonCodeBlock" class="max-h-[60vh] overflow-auto rounded-lg bg-[#06070e] border border-cyan-400/15 p-4 text-xs font-mono text-cyan-100 leading-relaxed">${escapeHtml(formatted)}</pre>
        </div>
      </div>
    `;
  }

  return '';
}

function renderFooter() {
  return `
    <footer class="border-t border-cyan-400/15 bg-[#06070e] mt-16">
      <div class="max-w-[1360px] mx-auto px-6 py-8 space-y-6 text-xs text-slate-400">
        <div
          role="note"
          aria-label="Site Disclaimer"
          class="rounded-xl border-2 border-fuchsia-400/65 bg-gradient-to-r from-[#170c2e] via-[#10132b] to-[#081b2e] p-5 sm:p-6 shadow-[0_0_28px_rgba(232,121,249,0.22)]"
        >
          <div class="flex items-center gap-2.5 mb-2">
            <svg viewBox="0 0 24 24" class="w-5 h-5 text-fuchsia-300 shrink-0" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <circle cx="12" cy="12" r="9.5" />
              <path d="M12 8v5M12 16h.01" stroke-linecap="round" />
            </svg>
            <span class="font-display text-xs sm:text-sm font-bold uppercase tracking-widest text-fuchsia-300">
              Site Disclaimer
            </span>
          </div>
          <p class="text-sm sm:text-base font-medium text-white leading-relaxed">
            This whole site was made using Google Gemini and is meant to be used as a last resort site. This site was not made with any malice or intent other then to find ways to pass the time during class hours.
          </p>
        </div>

        <div class="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2 border-t border-cyan-400/10">
          <span>Samuke's Games of Whatever · Self-hosted HTML, JS, CSS &amp; JSON Iframe Portal</span>
          <div class="flex items-center gap-6">
            <button type="button" data-action="inspect-json" class="hover:text-cyan-300 transition-colors cursor-pointer">Inspect games.json</button>
            <button type="button" data-action="open-add-modal" class="hover:text-cyan-300 transition-colors cursor-pointer">Add Custom Game</button>
            <a href="#top" class="hover:text-cyan-300 transition-colors">Back to top</a>
          </div>
        </div>
      </div>
    </footer>
  `;
}

function mountIframeForActiveGame() {
  const activeGame = getActiveGame();
  const mount = document.getElementById('iframeMount');
  if (!activeGame || !mount) return;

  mount.innerHTML = '';
  const iframe = document.createElement('iframe');
  iframe.src = activeGame.iframe.src;
  iframe.title = activeGame.iframe.title || activeGame.title;
  iframe.width = activeGame.iframe.width || '100%';
  iframe.height = activeGame.iframe.height || '100%';
  iframe.allow = activeGame.iframe.allow || 'fullscreen; autoplay';
  iframe.allowFullscreen = true;
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  if (activeGame.iframe.sandbox) {
    iframe.setAttribute('sandbox', activeGame.iframe.sandbox);
  }
  iframe.setAttribute('loading', 'eager');
  iframe.className = 'w-full h-full border-0 block bg-[#06070e]';
  mount.appendChild(iframe);
}

function attachImageFallbacks() {
  document.querySelectorAll('img[data-fallback-title]').forEach((img) => {
    img.addEventListener('error', () => {
      const parent = img.parentElement;
      if (!parent) return;
      const title = img.getAttribute('data-fallback-title') || 'Game';
      img.remove();
      parent.insertAdjacentHTML('afterbegin', buildCustomSvgThumbnail('fallback', title));
    });
  });
}

function render() {
  const root = document.getElementById('app');
  if (!root) return;

  const activeSearchId = document.activeElement?.id === 'searchInput';
  const selectionStart = activeSearchId ? document.activeElement.selectionStart : null;

  const activeGame = getActiveGame();
  const filteredGames = getFilteredGames();

  root.innerHTML = `
    <div id="top" class="min-h-screen flex flex-col bg-[#06070e] neon-ambient text-slate-100">
      ${renderTopBar()}
      <main class="flex-1">
        ${activeGame ? renderActiveStage(activeGame) : renderHero()}
        <section class="max-w-[1360px] mx-auto px-6 py-10">
          ${renderCatalogToolbar(filteredGames.length)}
          ${renderGameGrid(filteredGames)}
        </section>
      </main>
      ${renderFooter()}
      ${renderModal()}
    </div>
  `;

  attachImageFallbacks();

  if (activeGame) {
    mountIframeForActiveGame();
  }

  if (activeSearchId) {
    const nextInput = document.getElementById('searchInput');
    if (nextInput) {
      nextInput.focus();
      if (selectionStart !== null) {
        nextInput.setSelectionRange(selectionStart, selectionStart);
      }
    }
  }
}

function launchGame(gameId) {
  state.activeGameId = gameId;
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function bindEvents() {
  const root = document.getElementById('app');
  if (!root) return;

  root.addEventListener('click', (e) => {
    const playTarget = e.target.closest('[data-play-id]');
    if (playTarget) {
      launchGame(playTarget.getAttribute('data-play-id'));
      return;
    }

    const catTarget = e.target.closest('[data-category]');
    if (catTarget) {
      state.category = catTarget.getAttribute('data-category');
      render();
      return;
    }

    const navCatTarget = e.target.closest('[data-nav-category]');
    if (navCatTarget) {
      state.category = navCatTarget.getAttribute('data-nav-category');
      state.activeGameId = null;
      render();
      return;
    }

    const actionTarget = e.target.closest('[data-action]');
    if (!actionTarget) return;
    const action = actionTarget.getAttribute('data-action');

    if (action === 'go-home') {
      e.preventDefault();
      state.activeGameId = null;
      state.category = 'All Games';
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (action === 'close-stage') {
      state.activeGameId = null;
      render();
    } else if (action === 'random-game') {
      if (state.games.length === 0) return;
      const pool = state.games.filter((g) => g.id !== state.activeGameId);
      const list = pool.length ? pool : state.games;
      const pick = list[Math.floor(Math.random() * list.length)];
      launchGame(pick.id);
    } else if (action === 'toggle-favorite') {
      const id = actionTarget.getAttribute('data-game-id');
      if (!id) return;
      if (state.favorites.includes(id)) {
        state.favorites = state.favorites.filter((x) => x !== id);
      } else {
        state.favorites = [...state.favorites, id];
      }
      saveFavorites();
      render();
    } else if (action === 'toggle-theater') {
      state.theaterMode = !state.theaterMode;
      render();
    } else if (action === 'reload-iframe') {
      mountIframeForActiveGame();
    } else if (action === 'fullscreen-iframe') {
      const box = document.getElementById('iframeStageBox');
      if (box && box.requestFullscreen) {
        box.requestFullscreen().catch(() => {});
      }
    } else if (action === 'open-add-modal') {
      state.modal = 'add';
      render();
    } else if (action === 'inspect-json') {
      const gameId = actionTarget.getAttribute('data-game-id') || undefined;
      state.copiedJson = false;
      state.modal = { type: 'json', gameId };
      render();
    } else if (action === 'close-modal') {
      state.modal = null;
      render();
    } else if (action === 'copy-json') {
      const code = document.getElementById('jsonCodeBlock')?.textContent || '';
      navigator.clipboard?.writeText(code).then(() => {
        state.copiedJson = true;
        render();
      });
    } else if (action === 'download-json') {
      const blob = new Blob([JSON.stringify(state.games, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'games.json';
      a.click();
      URL.revokeObjectURL(url);
    } else if (action === 'reset-filters') {
      state.category = 'All Games';
      state.searchQuery = '';
      render();
    } else if (action === 'retry-load') {
      loadGames();
    } else if (action === 'remove-custom') {
      const id = actionTarget.getAttribute('data-game-id');
      const custom = loadCustomGames().filter((g) => g.id !== id);
      saveCustomGames(custom);
      state.games = state.games.filter((g) => g.id !== id);
      if (state.activeGameId === id) state.activeGameId = null;
      render();
    }
  });

  root.addEventListener('input', (e) => {
    if (e.target && e.target.id === 'searchInput') {
      state.searchQuery = e.target.value;
      render();
    }
  });

  root.addEventListener('submit', (e) => {
    if (e.target && e.target.id === 'addGameForm') {
      e.preventDefault();
      const form = e.target;
      const fd = new FormData(form);
      const title = String(fd.get('title') || '').trim();
      const category = String(fd.get('category') || 'Arcade');
      const controls = String(fd.get('controls') || 'Keyboard / Mouse').trim() || 'Keyboard / Mouse';
      const description =
        String(fd.get('description') || '').trim() ||
        'Custom unblocked iframe game added to your local catalog.';
      const iframeRaw = String(fd.get('iframeInput') || '');

      const parsedIframe = parseIframeInput(iframeRaw, title);
      const errEl = document.getElementById('addFormError');
      if (!parsedIframe) {
        if (errEl) {
          errEl.textContent = 'Enter a valid http(s) URL, /games/ path, or <iframe> embed tag.';
          errEl.classList.remove('hidden');
        }
        return;
      }

      const newGame = {
        id: 'custom-' + Date.now(),
        title,
        category,
        controls,
        year: 'Custom',
        featured: false,
        custom: true,
        description,
        thumbnail: 'svg:custom',
        iframe: parsedIframe,
      };

      const custom = loadCustomGames();
      custom.unshift(newGame);
      saveCustomGames(custom);
      state.games = [newGame, ...state.games];
      state.modal = null;
      launchGame(newGame.id);
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.modal) {
      state.modal = null;
      render();
    }
  });
}

async function loadGames() {
  state.loading = true;
  state.error = null;
  render();

  try {
    const res = await fetch('/data/games.json');
    if (!res.ok) throw new Error(`HTTP ${res.status} while loading /data/games.json`);
    const manifestGames = await res.json();
    const customGames = loadCustomGames();
    state.games = [...customGames, ...manifestGames];
    state.loading = false;
  } catch (err) {
    state.loading = false;
    state.error = err instanceof Error ? err.message : 'Unknown error';
  }
  render();
}

bindEvents();
loadGames();
