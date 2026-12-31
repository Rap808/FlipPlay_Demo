import '../css/app.css';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const main = $('#main-content');
const toast = $('#toast');

let mediaCache = [];
let editingMediaId = null;
let pendingDeleteId = null;
let activeFilter = 'Semua'; // 'Semua' | 'Anime' | 'Drama' | 'Manga' | 'Light Novel'
let searchQuery = '';
let creatorSearch = '';
let suggestionQuota = { used: 0, limit: 3, remaining: 3 };

const getToken = () => localStorage.getItem('token');
const getRole = () => localStorage.getItem('userRole');
const getUser = () => {
    try {
        return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
        return null;
    }
};

function escapeHtml(value) {
    const div = document.createElement('div');
    div.textContent = value ?? '';
    return div.innerHTML;
}

function showToast(message, type = 'error') {
    const colors =
        type === 'error'
            ? 'border-rose-500/40 bg-rose-950/95 text-rose-100'
            : type === 'info'
                ? 'border-sky-500/40 bg-[#111827] text-slate-100'
                : 'border-emerald-500/40 bg-emerald-950/95 text-emerald-100';

    toast.textContent = message;
    toast.className = `pointer-events-auto fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-[60] max-w-md rounded-lg border px-4 py-3 text-sm font-semibold shadow-2xl transition duration-200 translate-y-0 opacity-100 ${colors}`;

    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => {
        toast.classList.add('translate-y-4', 'opacity-0', 'pointer-events-none');
    }, 4500);
}

function clearSession() {
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    localStorage.removeItem('user');
}

function handleExpiredSession(message = 'Sesi berakhir atau token tidak valid. Silakan login kembali.') {
    clearSession();
    window.history.replaceState({}, '', '/login');
    renderNavigation();
    renderLogin(message);
}

async function apiFetch(endpoint, options = {}) {
    const headers = new Headers(options.headers || {});
    const token = getToken();

    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (!(options.body instanceof FormData) && options.body) {
        headers.set('Content-Type', 'application/json');
    }

    let response;
    try {
        response = await fetch(`${API_BASE_URL}${endpoint}`, { ...options, headers });
    } catch {
        throw { status: 0, message: 'Tidak dapat terhubung ke API. Periksa backend dan CORS.', errors: {} };
    }

    const contentType = response.headers.get('content-type') || '';
    let body = {};
    if (contentType.includes('application/json')) {
        body = await response.json().catch(() => ({}));
    }

    if (response.status === 401) {
        handleExpiredSession(body.message === 'Token is invalid'
            ? 'Token kedaluwarsa atau tidak valid.'
            : 'Sesi berakhir. Silakan login kembali.');
        throw { status: 401, message: 'Sesi berakhir. Silakan login kembali.', errors: {} };
    }

    if (!response.ok) {
        throw {
            status: response.status,
            message: body.message || 'Permintaan gagal diproses.',
            errors: body.errors || {},
            quota: body.quota || null,
        };
    }
    return body;
}

function absoluteMediaUrl(url) {
    if (!url) return null;
    if (/^https?:\/\//i.test(url) || url.startsWith('data:')) return url;
    return new URL(url, `${API_BASE_URL.replace(/\/api\/?$/, '')}/`).href;
}

function formatMediaDetail(item) {
    if (item.episodes != null) return `${item.episodes} ep · ${item.studio || '-'}`;
    if (item.seasons != null) return `${item.seasons} musim · ${item.genre || '-'}`;
    if (item.chapters != null) return `${item.chapters} ch · ${item.author || '-'}`;
    return `${item.volumes ?? '-'} vol · ${item.author || '-'}`;
}

function getTypeColor(type) {
    switch (type) {
        case 'Anime': return 'bg-sky-600/85 text-white';
        case 'Drama': return 'bg-purple-600/85 text-white';
        case 'Manga': return 'bg-emerald-600/85 text-white';
        case 'Light Novel': return 'bg-amber-600/85 text-white';
        default: return 'bg-slate-700/90 text-white';
    }
}

// ---------- NAVIGATION ----------
function setMobileMenu(open) {
    $('#mobile-nav')?.classList.toggle('hidden', !open);
    $('#icon-hamburger')?.classList.toggle('hidden', open);
    $('#icon-close')?.classList.toggle('hidden', !open);
    $('#mobile-menu-btn')?.setAttribute('aria-expanded', String(open));
}

function toggleSearchBar(forceOpen = null) {
    const bar = $('#header-search-bar');
    if (!bar) return;
    const isHidden = bar.classList.contains('hidden');
    const shouldOpen = forceOpen !== null ? forceOpen : isHidden;
    bar.classList.toggle('hidden', !shouldOpen);
    if (shouldOpen) {
        $('#global-search-input')?.focus();
    }
}

function renderNavigation() {
    const desktopLinks = $('#desktop-nav-links');
    const desktopAuth = $('#desktop-nav-auth');
    const mobileNav = $('#mobile-nav');
    if (!desktopLinks || !desktopAuth || !mobileNav) return;

    const token = getToken();
    const role = getRole();
    const user = getUser();
    const currentPath = window.location.pathname;

    const isHome = currentPath === '/';
    const navCls = (active) =>
        `inline-flex items-center gap-1.5 text-sm font-medium transition ${
            active ? 'text-white' : 'text-slate-400 hover:text-white'
        }`;

    desktopLinks.innerHTML = `
        <a href="/" data-link data-nav-filter="Semua" class="${navCls(isHome && activeFilter === 'Semua')}">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
            Home
        </a>
        <a href="/" data-nav-filter="Anime" class="${navCls(isHome && activeFilter === 'Anime')}">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/></svg>
            Anime
        </a>
        <a href="/" data-nav-filter="Drama" class="${navCls(isHome && activeFilter === 'Drama')}">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="15" rx="2" ry="2"/><polyline points="17 2 12 7 7 2"/></svg>
            Drama
        </a>
        <a href="/" data-nav-filter="Manga" class="${navCls(isHome && activeFilter === 'Manga')}">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
            Manga
        </a>
        <button type="button" data-action="toggle-search" class="cursor-pointer ${navCls(false)}">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            Search
        </button>
    `;

    desktopAuth.innerHTML = token
        ? `
            <a href="/suggestions" data-link class="rounded-md border border-white/15 bg-[#131b2e] px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-[#0284c7] hover:text-white">Usulan Judul</a>
            ${role === 'creator'
                ? `<a href="/creator" data-link class="rounded-md bg-[#0284c7] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#0369a1]">Creator Studio</a>`
                : ''}
            <span class="text-xs font-medium text-slate-300 max-w-[140px] truncate">${escapeHtml(user?.name || 'Pengguna')}</span>
            <button type="button" data-action="logout" class="cursor-pointer rounded-md border border-white/15 bg-[#131b2e] px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:text-white">
                Logout
            </button>
        `
        : `
            <a href="/login" data-link class="rounded-md border border-white/15 bg-[#131b2e] px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-white/30 hover:text-white">Login</a>
            <a href="/register" data-link class="rounded-md bg-[#0284c7] px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-[#0369a1]">Daftar</a>
        `;

    mobileNav.innerHTML = `
        <div class="flex flex-col gap-2.5">
            <a href="/" data-link data-nav-filter="Semua" class="py-1.5 text-sm font-medium ${isHome && activeFilter === 'Semua' ? 'text-white' : 'text-slate-300'}">Home</a>
            <a href="/" data-nav-filter="Anime" class="py-1.5 text-sm font-medium ${isHome && activeFilter === 'Anime' ? 'text-white' : 'text-slate-300'}">Anime</a>
            <a href="/" data-nav-filter="Drama" class="py-1.5 text-sm font-medium ${isHome && activeFilter === 'Drama' ? 'text-white' : 'text-slate-300'}">Drama</a>
            <a href="/" data-nav-filter="Manga" class="py-1.5 text-sm font-medium ${isHome && activeFilter === 'Manga' ? 'text-white' : 'text-slate-300'}">Manga</a>
            <a href="/" data-nav-filter="Light Novel" class="py-1.5 text-sm font-medium ${isHome && activeFilter === 'Light Novel' ? 'text-white' : 'text-slate-300'}">Light Novel</a>
            <button type="button" data-action="toggle-search" class="cursor-pointer py-1.5 text-left text-sm font-medium text-slate-300">Search</button>
            <hr class="border-white/10 my-1" />
            ${token
                ? `
                    <a href="/suggestions" data-link class="rounded-md border border-white/15 bg-[#131b2e] px-3 py-2 text-center text-xs font-semibold text-white">Usulan Judul</a>
                    ${role === 'creator' ? `<a href="/creator" data-link class="rounded-md bg-[#0284c7] px-3 py-2 text-center text-xs font-bold text-white">Creator Studio</a>` : ''}
                    <div class="flex items-center justify-between text-xs text-slate-300 py-1">
                        <span>${escapeHtml(user?.name || 'Pengguna')}</span>
                        <span class="uppercase text-slate-400">${escapeHtml(role || 'user')}</span>
                    </div>
                    <button type="button" data-action="logout" class="cursor-pointer rounded-md border border-white/15 bg-[#131b2e] px-3 py-2 text-xs font-semibold text-white">Logout</button>
                `
                : `
                    <div class="grid grid-cols-2 gap-2.5">
                        <a href="/login" data-link class="rounded-md border border-white/15 bg-[#131b2e] py-2 text-center text-xs font-semibold text-white">Login</a>
                        <a href="/register" data-link class="rounded-md bg-[#0284c7] py-2 text-center text-xs font-bold text-white">Daftar</a>
                    </div>
                `}
        </div>
    `;

    $$('[data-action="logout"]').forEach((btn) => {
        btn.addEventListener('click', () => logout(btn));
    });
    $$('[data-action="toggle-search"]').forEach((btn) => {
        btn.addEventListener('click', () => {
            setMobileMenu(false);
            toggleSearchBar();
        });
    });
}

// ---------- BERANDA (2-COLUMN FILM-STYLE LAYOUT) ----------
async function renderHome() {
    main.innerHTML = `
        <section class="mx-auto max-w-[1320px] px-4 py-6 sm:px-6 sm:py-8">
            <div class="grid gap-6 lg:grid-cols-[1fr_320px] items-start">
                <!-- LEFT MAIN COLUMN: LATEST CONTENT -->
                <div>
                    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div class="flex items-center gap-3">
                            <h1 id="catalog-heading" class="text-lg sm:text-xl font-bold text-white">
                                ${activeFilter === 'Semua' ? 'Latest Content' : escapeHtml(activeFilter)}
                            </h1>
                            ${searchQuery ? `<span class="rounded bg-[#1e293b] px-2 py-0.5 text-xs text-slate-300">Cari: "${escapeHtml(searchQuery)}"</span>` : ''}
                        </div>

                        <div class="flex flex-wrap items-center gap-1.5">
                            ${['Semua', 'Anime', 'Drama', 'Manga', 'Light Novel'].map((t) => `
                                <button
                                    type="button"
                                    data-filter-pill="${escapeHtml(t)}"
                                    class="cursor-pointer rounded px-2.5 py-1 text-xs font-medium transition ${
                                        activeFilter === t
                                            ? 'bg-[#0284c7] text-white'
                                            : 'text-slate-400 hover:bg-[#131b2e] hover:text-white'
                                    }"
                                >
                                    ${escapeHtml(t)}
                                </button>
                            `).join('')}
                        </div>
                    </div>

                    <!-- 5-Column Poster Grid -->
                    <div id="catalog-grid" class="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5"></div>
                </div>

                <!-- RIGHT SIDEBAR: HOT CONTENT -->
                <aside class="overflow-hidden rounded-lg border border-white/10 bg-[#0f1626]">
                    <div class="bg-[#0284c7] px-4 py-2.5 text-center text-sm font-bold text-white">
                        Hot Content
                    </div>
                    <div id="hot-sidebar-list" class="divide-y divide-white/5"></div>
                </aside>
            </div>
        </section>
    `;

    $$('[data-filter-pill]').forEach((btn) => {
        btn.addEventListener('click', () => {
            activeFilter = btn.dataset.filterPill;
            renderNavigation();
            renderHomeGridAndSidebar();
        });
    });

    await loadCatalogFromApi();
}

function renderLoadingSkeleton() {
    const grid = $('#catalog-grid');
    const sidebar = $('#hot-sidebar-list');
    if (grid) {
        grid.innerHTML = Array.from({ length: 10 }).map(() => `
            <div class="overflow-hidden rounded-lg border border-white/5 bg-[#111827]">
                <div class="aspect-[2/3] shimmer"></div>
                <div class="p-2.5 space-y-2">
                    <div class="h-4 w-4/5 mx-auto rounded shimmer"></div>
                    <div class="h-3 w-1/2 mx-auto rounded shimmer"></div>
                </div>
            </div>
        `).join('');
    }
    if (sidebar) {
        sidebar.innerHTML = Array.from({ length: 6 }).map(() => `
            <div class="flex items-center gap-3 p-2.5">
                <div class="h-14 w-10 shrink-0 rounded shimmer"></div>
                <div class="flex-1 space-y-2">
                    <div class="h-3.5 w-3/4 rounded shimmer"></div>
                    <div class="h-3 w-1/2 rounded shimmer"></div>
                </div>
            </div>
        `).join('');
    }
}

async function loadCatalogFromApi() {
    renderLoadingSkeleton();
    try {
        const result = await apiFetch('/media');
        mediaCache = result.data || [];
        renderHomeGridAndSidebar();
    } catch (error) {
        const grid = $('#catalog-grid');
        const sidebar = $('#hot-sidebar-list');
        if (grid) {
            grid.innerHTML = `<div class="col-span-full rounded-lg border border-rose-500/30 bg-rose-500/10 p-6 text-center text-sm text-rose-200">${escapeHtml(error.message)}</div>`;
        }
        if (sidebar) {
            sidebar.innerHTML = `<div class="p-4 text-center text-xs text-slate-400">Gagal memuat daftar.</div>`;
        }
    }
}

function renderHomeGridAndSidebar() {
    const grid = $('#catalog-grid');
    const sidebar = $('#hot-sidebar-list');
    const heading = $('#catalog-heading');
    if (!grid || !sidebar) return;

    if (heading) {
        heading.textContent = activeFilter === 'Semua' ? 'Latest Content' : activeFilter;
    }

    $$('[data-filter-pill]').forEach((btn) => {
        const isActive = btn.dataset.filterPill === activeFilter;
        btn.className = `cursor-pointer rounded px-2.5 py-1 text-xs font-medium transition ${
            isActive ? 'bg-[#0284c7] text-white' : 'text-slate-400 hover:bg-[#131b2e] hover:text-white'
        }`;
    });

    const q = searchQuery.trim().toLowerCase();
    const filtered = mediaCache.filter((item) => {
        if (activeFilter !== 'Semua' && item.type !== activeFilter) return false;
        if (q) {
            const hay = `${item.title} ${item.code} ${item.type} ${item.synopsis} ${item.studio || ''} ${item.genre || ''} ${item.author || ''}`.toLowerCase();
            if (!hay.includes(q)) return false;
        }
        return true;
    });

    if (filtered.length === 0) {
        grid.innerHTML = `
            <div class="col-span-full rounded-lg border border-white/10 bg-[#111827] px-6 py-14 text-center">
                <p class="text-sm font-bold text-white">${mediaCache.length === 0 ? 'Belum ada konten tersedia.' : 'Tidak ada konten yang cocok.'}</p>
                <p class="mt-1 text-xs text-slate-400">${mediaCache.length === 0 ? 'Tambahkan konten melalui Creator Studio.' : 'Coba ubah kata kunci pencarian atau pilih filter Semua.'}</p>
            </div>
        `;
    } else {
        grid.innerHTML = filtered.map((item) => {
            const image = absoluteMediaUrl(item.thumbnail_url);
            return `
                <article
                    data-media-id="${item.id}"
                    class="media-card group flex cursor-pointer flex-col overflow-hidden rounded-lg border border-white/5 bg-[#111827] transition duration-200 hover:-translate-y-1 hover:border-[#0284c7]/60"
                >
                    <div class="relative aspect-[2/3] w-full overflow-hidden bg-[#090d16]">
                        ${image
                            ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(item.title)}" class="h-full w-full object-cover transition duration-300 group-hover:scale-105" />`
                            : `<div class="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0284c7]/40 to-[#0f172a] text-3xl font-extrabold text-white">F</div>`}

                        <!-- Top-left code badge (like ★ 7.4) -->
                        <span class="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded bg-black/80 px-1.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-xs">
                            <span class="text-amber-400">★</span> ${escapeHtml(item.code)}
                        </span>

                        <!-- Bottom-right type badge (like WEBRip) -->
                        <span class="absolute bottom-1.5 right-1.5 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-100 backdrop-blur-xs">
                            ${escapeHtml(item.type)}
                        </span>
                    </div>

                    <div class="flex flex-1 flex-col justify-center px-2.5 py-3 text-center">
                        <h3 class="line-clamp-2 text-xs sm:text-sm font-semibold text-slate-100 leading-snug group-hover:text-[#38bdf8]">
                            ${escapeHtml(item.title)}
                        </h3>
                        <p class="mt-1 truncate text-[11px] text-slate-400">
                            ${escapeHtml(formatMediaDetail(item))}
                        </p>
                    </div>
                </article>
            `;
        }).join('');
    }

    const hotItems = mediaCache.slice(0, 8);
    if (hotItems.length === 0) {
        sidebar.innerHTML = `<div class="p-6 text-center text-xs text-slate-400">Belum ada konten.</div>`;
    } else {
        sidebar.innerHTML = hotItems.map((item) => {
            const image = absoluteMediaUrl(item.thumbnail_url);
            return `
                <article
                    data-media-id="${item.id}"
                    class="media-card flex cursor-pointer items-center gap-3 p-2.5 transition hover:bg-[#1a243b]"
                >
                    ${image
                        ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(item.title)}" class="h-16 w-11 shrink-0 rounded object-cover bg-[#090d16]" />`
                        : `<div class="flex h-16 w-11 shrink-0 items-center justify-center rounded bg-[#1e293b] text-xs font-extrabold text-white">F</div>`}
                    <div class="min-w-0 flex-1">
                        <h4 class="line-clamp-2 text-xs sm:text-sm font-medium text-slate-100 leading-snug">
                            ${escapeHtml(item.title)}
                        </h4>
                        <p class="mt-1 text-[11px] text-slate-400 truncate">
                            ${escapeHtml(item.type)} · ${escapeHtml(item.code)}
                        </p>
                    </div>
                </article>
            `;
        }).join('');
    }

    $$('.media-card').forEach((card) => {
        card.addEventListener('click', () => openDetailModal(Number(card.dataset.mediaId)));
    });
}

// ---------- DETAIL MODAL ----------
function openDetailModal(id) {
    const item = mediaCache.find((m) => Number(m.id) === Number(id));
    if (!item) return;

    const image = absoluteMediaUrl(item.thumbnail_url);
    const isCreator = getToken() && getRole() === 'creator';

    $('#detail-modal-body').innerHTML = `
        <div class="relative h-56 sm:h-64 overflow-hidden bg-[#090d16]">
            ${image
                ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(item.title)}" class="h-full w-full object-cover" />`
                : `<div class="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0284c7]/40 to-[#0f172a] text-5xl font-extrabold text-white">F</div>`}
            <div class="absolute inset-0 bg-gradient-to-t from-[#111827] via-[#111827]/40 to-transparent"></div>
            <div class="absolute bottom-4 left-5 right-12">
                <span class="inline-block rounded px-2.5 py-0.5 text-[11px] font-bold ${getTypeColor(item.type)}">${escapeHtml(item.type)}</span>
                <h2 id="detail-modal-title" class="mt-2 text-xl sm:text-2xl font-extrabold text-white">${escapeHtml(item.title)}</h2>
            </div>
        </div>
        <div class="p-5 sm:p-6 space-y-4">
            <div class="flex flex-wrap gap-2.5 text-xs">
                <span class="rounded border border-white/10 bg-[#0b0f19] px-3 py-1.5 font-semibold text-white">Kode: ${escapeHtml(item.code)}</span>
                <span class="rounded border border-white/10 bg-[#0b0f19] px-3 py-1.5 text-slate-300">${escapeHtml(formatMediaDetail(item))}</span>
            </div>
            <div>
                <p class="text-xs font-bold uppercase tracking-wider text-slate-400">Sinopsis</p>
                <p class="mt-1.5 text-sm leading-relaxed text-slate-200">${escapeHtml(item.synopsis)}</p>
            </div>
            <div class="flex flex-wrap items-center justify-end gap-3 border-t border-white/10 pt-4">
                ${isCreator ? `
                    <button type="button" id="modal-edit-creator-btn" class="cursor-pointer rounded-lg bg-[#0284c7] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0369a1]">
                        Edit di Creator Studio
                    </button>` : ''}
                <button type="button" id="modal-close-secondary" class="cursor-pointer rounded-lg border border-white/15 bg-[#0b0f19] px-4 py-2 text-xs font-semibold text-slate-300 transition hover:text-white">
                    Tutup
                </button>
            </div>
        </div>
    `;

    $('#modal-close-secondary')?.addEventListener('click', closeDetailModal);
    $('#modal-edit-creator-btn')?.addEventListener('click', async () => {
        closeDetailModal();
        window.history.pushState({}, '', '/creator');
        renderNavigation();
        await renderCreator();
        editMedia(item);
    });

    const modal = $('#detail-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function closeDetailModal() {
    const modal = $('#detail-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

// ---------- LOGIN ----------
function renderLogin(message = '') {
    const params = new URLSearchParams(window.location.search);
    const sessionMessage = params.get('session') === 'expired'
        ? 'Sesi berakhir atau token tidak valid. Silakan login kembali.'
        : message;

    main.innerHTML = `
        <section class="mx-auto flex min-h-[calc(100vh-150px)] max-w-md items-center px-4 py-10">
            <div class="w-full rounded-xl border border-white/10 bg-[#111827] p-6 sm:p-8 shadow-2xl">
                <p class="text-xs font-bold uppercase tracking-widest text-[#38bdf8]">Selamat datang kembali</p>
                <h1 class="mt-1.5 text-2xl sm:text-3xl font-extrabold text-white">Login</h1>

                ${sessionMessage ? `<div class="mt-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-200">${escapeHtml(sessionMessage)}</div>` : ''}
                <div id="login-general-error" class="mt-4 hidden rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-200"></div>

                <form id="login-form" class="mt-6 space-y-4" novalidate>
                    <div>
                        <label for="login-email" class="mb-1.5 block text-xs font-semibold text-slate-200">Email</label>
                        <input id="login-email" name="email" type="email" autocomplete="email" placeholder="nama@email.com" class="w-full rounded-lg border border-white/10 bg-[#0b0f19] px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-[#0284c7]" />
                        <small class="field-error mt-1 block text-xs text-rose-400" data-error="email"></small>
                    </div>

                    <div>
                        <label for="login-password" class="mb-1.5 block text-xs font-semibold text-slate-200">Password</label>
                        <div class="relative">
                            <input id="login-password" name="password" type="password" autocomplete="current-password" placeholder="Masukkan password" class="w-full rounded-lg border border-white/10 bg-[#0b0f19] py-2.5 pl-3.5 pr-12 text-sm text-white outline-none placeholder:text-slate-500 focus:border-[#0284c7]" />
                            <button
                                id="toggle-login-password"
                                type="button"
                                aria-label="Tampilkan password"
                                aria-pressed="false"
                                aria-controls="login-password"
                                class="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-slate-400 transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
                            >${passwordVisibilityIcon(false)}</button>
                        </div>
                        <small class="field-error mt-1 block text-xs text-rose-400" data-error="password"></small>
                    </div>

                    <button type="submit" class="w-full cursor-pointer rounded-lg bg-[#0284c7] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#0369a1] disabled:cursor-not-allowed disabled:opacity-60">
                        Login
                    </button>
                </form>

                <p class="mt-5 text-center text-xs text-slate-400">
                    Belum punya akun?
                    <a href="/register" data-link class="font-bold text-[#38bdf8] hover:underline">Daftar</a>
                </p>
            </div>
        </section>
    `;

    $('#login-form').addEventListener('submit', login);
    attachPasswordToggle('toggle-login-password', 'login-password');
}

function passwordVisibilityIcon(isVisible) {
    return isVisible
        ? '<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.2A10.8 10.8 0 0112 5c5.5 0 9 7 9 7a15.8 15.8 0 01-3.1 3.8M6.2 6.2C3.9 7.7 3 12 3 12s3.5 7 9 7a10.8 10.8 0 004-.8"/></svg>'
        : '<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M3 12s3.5-7 9-7 9 7 9 7-3.5 7-9 7-9-7-9-7z"/><circle cx="12" cy="12" r="2.5"/></svg>';
}

function attachPasswordToggle(buttonId, inputId) {
    $(`#${buttonId}`).addEventListener('click', (event) => {
        const button = event.currentTarget;
        const password = $(`#${inputId}`);
        const isVisible = password.type === 'password';

        password.type = isVisible ? 'text' : 'password';
        button.setAttribute('aria-label', `${isVisible ? 'Sembunyikan' : 'Tampilkan'} password`);
        button.setAttribute('aria-pressed', String(isVisible));
        button.innerHTML = passwordVisibilityIcon(isVisible);
    });
}

function clearFieldErrors(form) {
    form.querySelectorAll('.field-error').forEach((el) => {
        el.textContent = '';
    });
}

function showFieldErrors(form, errors) {
    Object.entries(errors || {}).forEach(([field, messages]) => {
        const el = form.querySelector(`[data-error="${field}"]`);
        if (el) el.textContent = Array.isArray(messages) ? messages.join(' ') : String(messages);
    });
}

async function login(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('[type="submit"]');
    const generalError = $('#login-general-error');
    clearFieldErrors(form);
    generalError.classList.add('hidden');
    submit.disabled = true;
    submit.textContent = 'Memproses...';

    try {
        const body = new FormData(form);
        const result = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(Object.fromEntries(body)),
        }).then(async (response) => {
            const data = await response.json().catch(() => ({}));
            if (!response.ok) throw { status: response.status, message: data.message || 'Login gagal.', errors: data.errors || {} };
            return data;
        });

        localStorage.setItem('token', result.token);
        localStorage.setItem('userRole', result.user.role);
        localStorage.setItem('user', JSON.stringify(result.user));
        window.history.pushState({}, '', result.user.role === 'creator' ? '/creator' : '/');
        renderNavigation();
        await router();
        showToast('Login berhasil.', 'success');
    } catch (error) {
        showFieldErrors(form, error.errors);
        generalError.textContent = error.message;
        generalError.classList.remove('hidden');
    } finally {
        submit.disabled = false;
        submit.textContent = 'Login';
    }
}

// ---------- REGISTER ----------
function renderRegister() {
    main.innerHTML = `
        <section class="mx-auto flex min-h-[calc(100vh-150px)] max-w-md items-center px-4 py-10">
            <div class="w-full rounded-xl border border-white/10 bg-[#111827] p-6 sm:p-8 shadow-2xl">
                <p class="text-xs font-bold uppercase tracking-widest text-[#38bdf8]">Mulai menjelajah</p>
                <h1 class="mt-1.5 text-2xl sm:text-3xl font-extrabold text-white">Daftar Akun</h1>
                <div id="register-general-error" class="mt-4 hidden rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-200"></div>

                <form id="register-form" class="mt-6 space-y-4" novalidate>
                    <div>
                        <label for="reg-name" class="mb-1.5 block text-xs font-semibold text-slate-200">Nama</label>
                        <input id="reg-name" name="name" type="text" placeholder="Nama lengkap" class="w-full rounded-lg border border-white/10 bg-[#0b0f19] px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-[#0284c7]" />
                        <small class="field-error mt-1 block text-xs text-rose-400" data-error="name"></small>
                    </div>
                    <div>
                        <label for="reg-email" class="mb-1.5 block text-xs font-semibold text-slate-200">Email</label>
                        <input id="reg-email" name="email" type="email" placeholder="nama@email.com" class="w-full rounded-lg border border-white/10 bg-[#0b0f19] px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-[#0284c7]" />
                        <small class="field-error mt-1 block text-xs text-rose-400" data-error="email"></small>
                    </div>
                    <div>
                        <label for="reg-password" class="mb-1.5 block text-xs font-semibold text-slate-200">Password</label>
                        <div class="relative">
                            <input id="reg-password" name="password" type="password" autocomplete="new-password" placeholder="Minimal 8 karakter" class="w-full rounded-lg border border-white/10 bg-[#0b0f19] py-2.5 pl-3.5 pr-12 text-sm text-white outline-none placeholder:text-slate-500 focus:border-[#0284c7]" />
                            <button
                                id="toggle-register-password"
                                type="button"
                                aria-label="Tampilkan password"
                                aria-pressed="false"
                                aria-controls="reg-password"
                                class="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-slate-400 transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
                            >${passwordVisibilityIcon(false)}</button>
                        </div>
                        <small class="field-error mt-1 block text-xs text-rose-400" data-error="password"></small>
                    </div>

                    <button type="submit" class="w-full cursor-pointer rounded-lg bg-[#0284c7] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#0369a1] disabled:cursor-not-allowed disabled:opacity-60">
                        Daftar
                    </button>
                </form>

                <p class="mt-5 text-center text-xs text-slate-400">
                    Sudah punya akun?
                    <a href="/login" data-link class="font-bold text-[#38bdf8] hover:underline">Login</a>
                </p>
            </div>
        </section>
    `;
    $('#register-form').addEventListener('submit', register);
    attachPasswordToggle('toggle-register-password', 'reg-password');
}

async function register(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('[type="submit"]');
    const generalError = $('#register-general-error');
    clearFieldErrors(form);
    generalError.classList.add('hidden');
    submit.disabled = true;
    submit.textContent = 'Memproses...';

    try {
        const body = Object.fromEntries(new FormData(form));
        const result = await fetch(`${API_BASE_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        }).then(async (response) => {
            const data = await response.json().catch(() => ({}));
            if (!response.ok) throw { status: response.status, message: data.message || 'Registrasi gagal.', errors: data.errors || {} };
            return data;
        });

        window.history.pushState({}, '', '/login');
        renderNavigation();
        renderLogin(result.message || 'Akun berhasil dibuat. Silakan login.');
        showToast('Akun berhasil dibuat! Silakan login.', 'success');
    } catch (error) {
        showFieldErrors(form, error.errors);
        generalError.textContent = error.message;
        generalError.classList.remove('hidden');
    } finally {
        submit.disabled = false;
        submit.textContent = 'Daftar';
    }
}

async function logout(button) {
    if (button) {
        button.disabled = true;
        button.textContent = 'Keluar...';
    }
    try {
        await apiFetch('/auth/logout', { method: 'POST' });
    } catch (error) {
        if (error.status !== 401) showToast(error.message, 'error');
    } finally {
        clearSession();
        window.history.pushState({}, '', '/');
        renderNavigation();
        await router();
        showToast('Berhasil logout.', 'info');
    }
}

// ---------- USULAN JUDUL ----------
async function renderSuggestions() {
    if (!getToken()) {
        window.history.replaceState({}, '', '/login');
        renderNavigation();
        renderLogin('Silakan login terlebih dahulu untuk mengusulkan judul dan melihat usulan Anda.');
        return;
    }

    main.innerHTML = `
        <section class="mx-auto max-w-[1180px] px-4 py-8 sm:px-6">
            <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p class="text-xs font-bold uppercase tracking-widest text-[#38bdf8]">Kontribusi Pengguna</p>
                    <h1 class="mt-1 text-2xl font-extrabold text-white sm:text-3xl">Usulkan judul baru</h1>
                    <p class="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Tidak menemukan Anime, Drama, Manga, atau Light Novel yang Anda cari? Kirim usulan agar judul tersebut dapat dipertimbangkan untuk katalog FlipPlay.</p>
                </div>
                <a href="/" data-link class="text-xs font-semibold text-[#38bdf8] hover:underline">← Kembali ke katalog</a>
            </div>

            <div class="mb-6 rounded-xl border border-sky-500/20 bg-sky-500/5 p-4">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <p class="text-sm font-bold text-white">Kuota usulan Anda</p>
                        <p id="suggestion-quota-help" class="mt-1 text-xs text-slate-400">Setiap akun mendapat maksimal 3 usulan.</p>
                    </div>
                    <div id="suggestion-quota" class="rounded-lg border border-white/10 bg-[#0b0f19] px-4 py-2 text-sm font-bold text-white">Memuat kuota...</div>
                </div>
            </div>

            <div class="grid items-start gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
                <form id="suggestion-form" class="rounded-xl border border-white/10 bg-[#111827] p-5 shadow-xl" novalidate>
                    <h2 class="text-base font-bold text-white">Form usulan judul</h2>
                    <p class="mt-1 text-xs leading-5 text-slate-400">Isi judul, jenis media, dan alasan pengusulan.</p>
                    <div id="suggestion-general-error" class="mt-4 hidden rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-xs font-semibold text-rose-200" role="alert"></div>

                    <div class="mt-5 space-y-4">
                        <div>
                            <div class="mb-1 flex items-center justify-between gap-2">
                                <label for="suggestion-title" class="text-xs font-semibold text-slate-200">Judul</label>
                                <span id="suggestion-title-count" class="text-[11px] text-slate-500">0/100</span>
                            </div>
                            <input id="suggestion-title" name="title" type="text" maxlength="100" required placeholder="Masukkan judul yang diusulkan" class="w-full rounded-lg border border-white/10 bg-[#0b0f19] px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-[#0284c7]" />
                            <small class="field-error mt-1 block text-xs text-rose-400" data-error="title"></small>
                        </div>

                        <div>
                            <label for="suggestion-type" class="mb-1 block text-xs font-semibold text-slate-200">Jenis media</label>
                            <select id="suggestion-type" name="type" required class="w-full rounded-lg border border-white/10 bg-[#0b0f19] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#0284c7]">
                                <option value="">Pilih jenis media</option>
                                <option value="Anime">Anime</option>
                                <option value="Drama">Drama</option>
                                <option value="Manga">Manga</option>
                                <option value="Light Novel">Light Novel</option>
                            </select>
                            <small class="field-error mt-1 block text-xs text-rose-400" data-error="type"></small>
                        </div>

                        <div>
                            <div class="mb-1 flex items-center justify-between gap-2">
                                <label for="suggestion-reason" class="text-xs font-semibold text-slate-200">Alasan pengusulan</label>
                                <span id="suggestion-reason-count" class="text-[11px] text-slate-500">0/200</span>
                            </div>
                            <textarea id="suggestion-reason" name="reason" rows="4" maxlength="200" required placeholder="Mengapa judul ini layak ditambahkan?" class="w-full resize-y rounded-lg border border-white/10 bg-[#0b0f19] px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-[#0284c7]"></textarea>
                            <small class="field-error mt-1 block text-xs text-rose-400" data-error="reason"></small>
                        </div>
                    </div>

                    <button id="suggestion-submit" type="submit" class="mt-5 w-full cursor-pointer rounded-lg bg-[#0284c7] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#0369a1] disabled:cursor-not-allowed disabled:opacity-50">Kirim usulan</button>
                    <p class="mt-3 text-[11px] leading-5 text-slate-500">Judul yang sudah ada di katalog akan ditolak. Penghapusan usulan tidak mengembalikan kuota yang telah digunakan.</p>
                </form>

                <section class="rounded-xl border border-white/10 bg-[#111827] p-5 shadow-xl">
                    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 class="text-base font-bold text-white">Usulan saya</h2>
                            <p class="mt-1 text-xs text-slate-400">Daftar hanya menampilkan usulan yang pernah Anda kirim.</p>
                        </div>
                        <button id="refresh-suggestions" type="button" class="cursor-pointer rounded-lg border border-white/15 bg-[#0b0f19] px-3 py-2 text-xs font-semibold text-slate-300 transition hover:text-white">Muat ulang</button>
                    </div>
                    <div id="suggestion-list" class="space-y-3" aria-live="polite">
                        <p class="py-8 text-center text-sm text-slate-400">Memuat usulan...</p>
                    </div>
                </section>
            </div>
        </section>
    `;

    const form = $('#suggestion-form');
    const updateCounters = () => {
        $('#suggestion-title-count').textContent = `${$('#suggestion-title').value.length}/100`;
        $('#suggestion-reason-count').textContent = `${$('#suggestion-reason').value.length}/200`;
    };

    $('#suggestion-title').addEventListener('input', updateCounters);
    $('#suggestion-reason').addEventListener('input', updateCounters);
    form.addEventListener('submit', submitSuggestion);
    $('#refresh-suggestions').addEventListener('click', loadSuggestions);
    $('#suggestion-list').addEventListener('click', (event) => {
        const button = event.target.closest('[data-delete-suggestion]');
        if (button) deleteSuggestion(button.dataset.deleteSuggestion, button);
    });

    await loadSuggestions();
}

function renderSuggestionQuota() {
    const quota = $('#suggestion-quota');
    const help = $('#suggestion-quota-help');
    const submit = $('#suggestion-submit');
    if (!quota || !submit) return;

    const reachedLimit = suggestionQuota.used >= suggestionQuota.limit;
    quota.textContent = `${suggestionQuota.used} / ${suggestionQuota.limit} digunakan`;
    quota.className = `rounded-lg border px-4 py-2 text-sm font-bold ${reachedLimit ? 'border-amber-500/30 bg-amber-500/10 text-amber-200' : 'border-white/10 bg-[#0b0f19] text-white'}`;
    help.textContent = reachedLimit
        ? 'Kuota Anda sudah habis. Menghapus usulan tidak mengembalikan kuota.'
        : `Anda masih dapat mengirim ${suggestionQuota.remaining} usulan.`;
    submit.disabled = reachedLimit;
    submit.textContent = reachedLimit ? 'Kuota usulan habis' : 'Kirim usulan';
}

function renderSuggestionList(items) {
    const list = $('#suggestion-list');
    if (!list) return;

    if (!items.length) {
        list.innerHTML = `
            <div class="rounded-lg border border-dashed border-white/10 px-4 py-10 text-center">
                <p class="text-sm font-semibold text-slate-300">Belum ada usulan</p>
                <p class="mt-1 text-xs text-slate-500">Usulan yang Anda kirim akan muncul di sini.</p>
            </div>
        `;
        return;
    }

    list.innerHTML = items.map((item) => {
        const date = item.created_at ? new Date(item.created_at) : null;
        const dateLabel = date && !Number.isNaN(date.getTime())
            ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
            : 'Tanggal tidak tersedia';

        return `
            <article class="rounded-lg border border-white/10 bg-[#0b0f19] p-4">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex flex-wrap items-center gap-2">
                        <span class="rounded-md bg-sky-500/15 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-sky-200">${escapeHtml(item.type)}</span>
                        <span class="text-[11px] text-slate-500">${escapeHtml(dateLabel)}</span>
                    </div>
                    <button type="button" data-delete-suggestion="${Number(item.id)}" class="cursor-pointer rounded-md border border-rose-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300 transition hover:bg-rose-500/10">Hapus</button>
                </div>
                <h3 class="mt-3 text-sm font-bold text-white">${escapeHtml(item.title)}</h3>
                <p class="mt-1.5 whitespace-pre-wrap break-words text-xs leading-5 text-slate-400">${escapeHtml(item.reason)}</p>
            </article>
        `;
    }).join('');
}

async function loadSuggestions() {
    const list = $('#suggestion-list');
    if (!list) return;
    list.innerHTML = '<p class="py-8 text-center text-sm text-slate-400">Memuat usulan...</p>';

    try {
        const result = await apiFetch('/suggestions');
        suggestionQuota = result.quota || { used: 0, limit: 3, remaining: 3 };
        renderSuggestionQuota();
        renderSuggestionList(result.data || []);
    } catch (error) {
        if (error.status !== 401) {
            list.innerHTML = `<p class="rounded-lg border border-rose-500/20 bg-rose-500/5 px-4 py-6 text-center text-xs text-rose-200">${escapeHtml(error.message)}</p>`;
            showToast(error.message, 'error');
        }
    }
}

async function submitSuggestion(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = $('#suggestion-submit');
    const generalError = $('#suggestion-general-error');
    clearFieldErrors(form);
    generalError.classList.add('hidden');
    submit.disabled = true;
    submit.textContent = 'Mengirim...';

    const formData = Object.fromEntries(new FormData(form));
    try {
        const result = await apiFetch('/suggestions', {
            method: 'POST',
            body: JSON.stringify(formData),
        });
        form.reset();
        $('#suggestion-title-count').textContent = '0/100';
        $('#suggestion-reason-count').textContent = '0/200';
        await loadSuggestions();
        showToast(result.message || 'Usulan berhasil dikirim.', 'success');
    } catch (error) {
        if (error.quota) {
            suggestionQuota = error.quota;
            renderSuggestionQuota();
        }
        showFieldErrors(form, error.errors);
        generalError.textContent = error.message;
        generalError.classList.remove('hidden');
    } finally {
        submit.disabled = suggestionQuota.used >= suggestionQuota.limit;
        submit.textContent = suggestionQuota.used >= suggestionQuota.limit ? 'Kuota usulan habis' : 'Kirim usulan';
    }
}

async function deleteSuggestion(id, button) {
    if (!window.confirm('Hapus usulan ini dari daftar Anda? Kuota usulan tidak akan kembali.')) return;

    button.disabled = true;
    button.textContent = 'Menghapus...';
    try {
        const result = await apiFetch(`/suggestions/${id}`, { method: 'DELETE' });
        await loadSuggestions();
        showToast(result.message || 'Usulan berhasil dihapus.', 'success');
    } catch (error) {
        button.disabled = false;
        button.textContent = 'Hapus';
        showToast(error.message, 'error');
    }
}

// ---------- CREATOR STUDIO ----------
async function renderCreator() {
    if (!getToken()) {
        window.history.replaceState({}, '', '/login');
        renderNavigation();
        renderLogin('Silakan login terlebih dahulu untuk membuka Creator Studio.');
        return;
    }
    if (getRole() !== 'creator') {
        window.history.replaceState({}, '', '/');
        renderNavigation();
        await renderHome();
        showToast('Akses ditolak. Creator Studio hanya untuk role creator.', 'error');
        return;
    }

    main.innerHTML = `
        <section class="mx-auto max-w-[1320px] px-4 py-8 sm:px-6">
            <div class="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                    <p class="text-xs font-bold uppercase tracking-widest text-[#38bdf8]">Creator Studio</p>
                    <h1 class="mt-1 text-2xl sm:text-3xl font-extrabold text-white">Kelola konten FlipPlay</h1>
                </div>
                <div id="creator-counters" class="grid grid-cols-2 gap-3 sm:grid-cols-4"></div>
            </div>

            <div id="creator-error" class="mb-6 hidden rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-200"></div>

            <div class="grid gap-6 lg:grid-cols-[380px_1fr] items-start">
                <form id="media-form" class="lg:sticky lg:top-20 rounded-xl border border-white/10 bg-[#111827] p-5 shadow-xl space-y-4" novalidate>
                    <h2 id="media-form-heading" class="text-base font-bold text-white">Tambah konten baru</h2>

                    <div>
                        <label for="f-code" class="mb-1 block text-xs font-semibold text-slate-200">Kode (contoh: AN003)</label>
                        <input id="f-code" name="code" type="text" required placeholder="AN003" class="w-full rounded-lg border border-white/10 bg-[#0b0f19] px-3.5 py-2 text-sm text-white outline-none focus:border-[#0284c7]" />
                        <small class="field-error mt-1 block text-xs text-rose-400" data-error="code"></small>
                    </div>

                    <div>
                        <label for="f-title" class="mb-1 block text-xs font-semibold text-slate-200">Judul</label>
                        <input id="f-title" name="title" type="text" required placeholder="Judul konten" class="w-full rounded-lg border border-white/10 bg-[#0b0f19] px-3.5 py-2 text-sm text-white outline-none focus:border-[#0284c7]" />
                        <small class="field-error mt-1 block text-xs text-rose-400" data-error="title"></small>
                    </div>

                    <div>
                        <label for="media-type" class="mb-1 block text-xs font-semibold text-slate-200">Tipe</label>
                        <select id="media-type" name="type" required class="w-full rounded-lg border border-white/10 bg-[#0b0f19] px-3.5 py-2 text-sm text-white outline-none focus:border-[#0284c7]">
                            <option value="">Pilih tipe</option>
                            <option value="Anime">Anime</option>
                            <option value="Drama">Drama</option>
                            <option value="Manga">Manga</option>
                            <option value="Light Novel">Light Novel</option>
                        </select>
                        <small class="field-error mt-1 block text-xs text-rose-400" data-error="type"></small>
                    </div>

                    <div id="type-fields" class="space-y-3"></div>

                    <div>
                        <label for="f-synopsis" class="mb-1 block text-xs font-semibold text-slate-200">Sinopsis</label>
                        <textarea id="f-synopsis" name="synopsis" rows="3" required placeholder="Ringkasan cerita..." class="w-full resize-none rounded-lg border border-white/10 bg-[#0b0f19] px-3.5 py-2 text-sm text-white outline-none focus:border-[#0284c7]"></textarea>
                        <small class="field-error mt-1 block text-xs text-rose-400" data-error="synopsis"></small>
                    </div>

                    <div>
                        <label for="f-thumbnail" class="mb-1 block text-xs font-semibold text-slate-200">Thumbnail / cover</label>
                        <input id="f-thumbnail" name="thumbnail" type="file" accept="image/jpeg,image/png,image/webp" class="w-full cursor-pointer rounded-lg border border-white/10 bg-[#0b0f19] px-3 py-2 text-xs text-slate-300 file:mr-3 file:cursor-pointer file:rounded file:border-0 file:bg-[#0284c7] file:px-3 file:py-1 file:text-xs file:font-bold file:text-white" />
                        <small class="field-error mt-1 block text-xs text-rose-400" data-error="thumbnail"></small>
                    </div>

                    <div id="current-thumbnail" class="hidden">
                        <p class="mb-1.5 text-xs text-slate-400">Pratinjau cover:</p>
                        <img id="current-thumbnail-img" src="" alt="Preview cover" class="h-28 w-20 rounded border border-white/10 object-cover" />
                    </div>

                    <div class="flex gap-2.5 pt-1">
                        <button id="media-submit-btn" type="submit" class="flex-1 cursor-pointer rounded-lg bg-[#0284c7] px-4 py-2.5 text-xs sm:text-sm font-bold text-white transition hover:bg-[#0369a1] disabled:cursor-not-allowed disabled:opacity-60">
                            Tambah konten
                        </button>
                        <button id="cancel-media-edit" type="button" class="hidden cursor-pointer rounded-lg border border-white/15 bg-[#0b0f19] px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-300 transition hover:text-white">
                            Batal
                        </button>
                    </div>
                </form>

                <div class="rounded-xl border border-white/10 bg-[#111827] p-5 shadow-xl">
                    <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <h2 class="text-base font-bold text-white">Daftar konten</h2>
                        <input
                            id="creator-search"
                            type="text"
                            value="${escapeHtml(creatorSearch)}"
                            placeholder="Cari di studio..."
                            class="w-full sm:w-60 rounded-lg border border-white/10 bg-[#0b0f19] px-3.5 py-2 text-xs text-white outline-none placeholder:text-slate-500 focus:border-[#0284c7]"
                        />
                    </div>
                    <div id="creator-media-list" class="divide-y divide-white/5"></div>
                </div>
            </div>
        </section>
    `;

    $('#media-type').addEventListener('change', renderTypeFields);
    $('#f-thumbnail').addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            $('#current-thumbnail-img').src = reader.result;
            $('#current-thumbnail').classList.remove('hidden');
        };
        reader.readAsDataURL(file);
    });
    $('#media-form').addEventListener('submit', saveMedia);
    $('#cancel-media-edit').addEventListener('click', () => resetMediaForm());
    $('#creator-search').addEventListener('input', (e) => {
        creatorSearch = e.target.value;
        renderCreatorList();
    });

    await loadCreatorMedia();
}

function renderTypeFields() {
    const type = $('#media-type')?.value;
    const fields = $('#type-fields');
    if (!fields) return;

    const inputCls = 'w-full rounded-lg border border-white/10 bg-[#0b0f19] px-3.5 py-2 text-sm text-white outline-none focus:border-[#0284c7]';
    const fieldMap = {
        Anime: `
            <div class="grid grid-cols-2 gap-3">
                <div><label class="mb-1 block text-xs font-semibold text-slate-200">Episode</label><input name="episodes" type="number" min="0" class="${inputCls}"><small class="field-error mt-1 block text-xs text-rose-400" data-error="episodes"></small></div>
                <div><label class="mb-1 block text-xs font-semibold text-slate-200">Studio</label><input name="studio" type="text" class="${inputCls}"><small class="field-error mt-1 block text-xs text-rose-400" data-error="studio"></small></div>
            </div>`,
        Drama: `
            <div class="grid grid-cols-2 gap-3">
                <div><label class="mb-1 block text-xs font-semibold text-slate-200">Musim</label><input name="seasons" type="number" min="0" class="${inputCls}"><small class="field-error mt-1 block text-xs text-rose-400" data-error="seasons"></small></div>
                <div><label class="mb-1 block text-xs font-semibold text-slate-200">Genre</label><input name="genre" type="text" class="${inputCls}"><small class="field-error mt-1 block text-xs text-rose-400" data-error="genre"></small></div>
            </div>`,
        Manga: `
            <div class="grid grid-cols-2 gap-3">
                <div><label class="mb-1 block text-xs font-semibold text-slate-200">Chapter</label><input name="chapters" type="number" min="0" class="${inputCls}"><small class="field-error mt-1 block text-xs text-rose-400" data-error="chapters"></small></div>
                <div><label class="mb-1 block text-xs font-semibold text-slate-200">Penulis</label><input name="author" type="text" class="${inputCls}"><small class="field-error mt-1 block text-xs text-rose-400" data-error="author"></small></div>
            </div>`,
        'Light Novel': `
            <div class="grid grid-cols-2 gap-3">
                <div><label class="mb-1 block text-xs font-semibold text-slate-200">Volume</label><input name="volumes" type="number" min="0" class="${inputCls}"><small class="field-error mt-1 block text-xs text-rose-400" data-error="volumes"></small></div>
                <div><label class="mb-1 block text-xs font-semibold text-slate-200">Penulis</label><input name="author" type="text" class="${inputCls}"><small class="field-error mt-1 block text-xs text-rose-400" data-error="author"></small></div>
            </div>`,
    };
    fields.innerHTML = fieldMap[type] || '';
}

function renderCreatorCounters() {
    const el = $('#creator-counters');
    if (!el) return;
    const animeCount = mediaCache.filter((m) => m.type === 'Anime').length;
    const dramaCount = mediaCache.filter((m) => m.type === 'Drama').length;
    const readCount = mediaCache.filter((m) => m.type === 'Manga' || m.type === 'Light Novel').length;

    const box = (label, val) => `
        <div class="rounded-lg border border-white/10 bg-[#111827] px-4 py-2.5 text-center">
            <p class="text-lg font-extrabold text-white">${val}</p>
            <p class="text-[11px] text-slate-400">${label}</p>
        </div>`;

    el.innerHTML =
        box('Total Konten', mediaCache.length) +
        box('Anime', animeCount) +
        box('Drama', dramaCount) +
        box('Manga & Novel', readCount);
}

async function saveMedia(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = $('#media-submit-btn');
    const generalError = $('#creator-error');
    const isUpdate = editingMediaId !== null;
    clearFieldErrors(form);
    generalError.classList.add('hidden');
    submit.disabled = true;
    submit.textContent = isUpdate ? 'Menyimpan...' : 'Mengirim...';

    try {
        const formData = new FormData(form);
        if (isUpdate) {
            for (const field of ['episodes', 'studio', 'seasons', 'genre', 'chapters', 'volumes', 'author']) {
                if (!formData.has(field)) formData.append(field, '');
            }
            const thumbnail = formData.get('thumbnail');
            if (thumbnail instanceof File && !thumbnail.name) formData.delete('thumbnail');
            formData.append('_method', 'PATCH');
        } else {
            for (const [key, value] of [...formData.entries()]) {
                if (value === '' && key !== 'thumbnail') formData.delete(key);
            }
        }
        const result = await apiFetch(isUpdate ? `/media/${editingMediaId}` : '/media', {
            method: 'POST',
            body: formData,
        });
        resetMediaForm();
        await loadCreatorMedia();
        showToast(result.message || (isUpdate ? 'Konten berhasil diperbarui.' : 'Konten berhasil ditambahkan.'), 'success');
    } catch (error) {
        showFieldErrors(form, error.errors);
        if (error.status === 403) {
            generalError.textContent = isUpdate
                ? 'Anda tidak memiliki hak untuk mengubah konten.'
                : 'Anda tidak memiliki hak untuk menambah konten.';
        } else {
            generalError.textContent = error.message;
        }
        generalError.classList.remove('hidden');
    } finally {
        submit.disabled = false;
        updateMediaFormMode();
    }
}

function updateMediaFormMode() {
    const form = $('#media-form');
    if (!form) return;
    const isUpdate = editingMediaId !== null;
    $('#media-form-heading').textContent = isUpdate ? 'Update konten' : 'Tambah konten baru';
    $('#media-submit-btn').textContent = isUpdate ? 'Simpan perubahan' : 'Tambah konten';
    $('#cancel-media-edit').classList.toggle('hidden', !isUpdate);
}

function resetMediaForm() {
    const form = $('#media-form');
    if (!form) return;
    form.reset();
    editingMediaId = null;
    renderTypeFields();
    clearFieldErrors(form);
    $('#creator-error')?.classList.add('hidden');
    $('#current-thumbnail')?.classList.add('hidden');
    const preview = $('#current-thumbnail-img');
    if (preview) preview.src = '';
    updateMediaFormMode();
}

function editMedia(media) {
    const form = $('#media-form');
    if (!form) return;
    editingMediaId = media.id;
    form.reset();
    for (const field of ['code', 'title', 'synopsis']) {
        form.elements.namedItem(field).value = media[field] ?? '';
    }
    $('#media-type').value = media.type;
    renderTypeFields();
    for (const field of ['episodes', 'studio', 'seasons', 'genre', 'chapters', 'volumes', 'author']) {
        const input = form.elements.namedItem(field);
        if (input) input.value = media[field] ?? '';
    }
    clearFieldErrors(form);
    $('#creator-error')?.classList.add('hidden');

    const imgUrl = absoluteMediaUrl(media.thumbnail_url);
    if (imgUrl) {
        $('#current-thumbnail-img').src = imgUrl;
        $('#current-thumbnail').classList.remove('hidden');
    } else {
        $('#current-thumbnail').classList.add('hidden');
    }

    updateMediaFormMode();
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function loadCreatorMedia() {
    const list = $('#creator-media-list');
    if (!list) return;
    list.innerHTML = `<div class="py-10 text-center text-sm text-slate-400">Memuat konten...</div>`;
    try {
        const result = await apiFetch('/media');
        mediaCache = result.data || [];
        renderCreatorCounters();
        renderCreatorList();
    } catch (error) {
        list.innerHTML = `<div class="py-10 text-center text-sm text-rose-300">${escapeHtml(error.message)}</div>`;
    }
}

function renderCreatorList() {
    const listEl = $('#creator-media-list');
    if (!listEl) return;

    const q = creatorSearch.trim().toLowerCase();
    const items = mediaCache.filter((m) =>
        !q || `${m.title} ${m.code} ${m.type}`.toLowerCase().includes(q)
    );

    if (items.length === 0) {
        listEl.innerHTML = `<div class="py-10 text-center text-sm text-slate-400">Belum ada konten yang cocok.</div>`;
        return;
    }

    listEl.innerHTML = items.map((item) => {
        const image = absoluteMediaUrl(item.thumbnail_url);
        return `
            <article class="creator-media-row flex flex-col gap-3 py-3 sm:flex-row sm:items-center">
                <div class="flex min-w-0 flex-1 items-center gap-3.5">
                    ${image
                        ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(item.title)}" class="h-16 w-12 shrink-0 rounded object-cover bg-[#090d16]" />`
                        : `<div class="flex h-16 w-12 shrink-0 items-center justify-center rounded bg-[#1e293b] text-sm font-extrabold text-white">F</div>`}
                    <div class="min-w-0">
                        <div class="flex flex-wrap items-center gap-2">
                            <strong class="truncate text-sm font-bold text-white">${escapeHtml(item.title)}</strong>
                            <span class="rounded px-2 py-0.5 text-[10px] font-bold ${getTypeColor(item.type)}">${escapeHtml(item.type)}</span>
                        </div>
                        <p class="mt-0.5 truncate text-xs text-slate-400">${escapeHtml(item.code)} · ${escapeHtml(formatMediaDetail(item))}</p>
                    </div>
                </div>
                <div class="flex shrink-0 items-center gap-2 sm:pl-2">
                    <button type="button" data-update="${item.id}" class="cursor-pointer rounded border border-white/15 bg-[#0b0f19] px-3 py-1.5 text-xs font-semibold text-white transition hover:border-[#0284c7]">
                        Update
                    </button>
                    <button type="button" data-delete="${item.id}" class="cursor-pointer rounded border border-rose-500/30 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/30">
                        Hapus
                    </button>
                </div>
            </article>
        `;
    }).join('');

    $$('[data-update]', listEl).forEach((button) => {
        button.addEventListener('click', () => {
            const selectedMedia = mediaCache.find((item) => String(item.id) === button.dataset.update);
            if (selectedMedia) editMedia(selectedMedia);
        });
    });

    $$('[data-delete]', listEl).forEach((button) => {
        button.addEventListener('click', () => openConfirmDelete(button.dataset.delete));
    });
}

// ---------- CONFIRM DELETE MODAL ----------
function openConfirmDelete(id) {
    const item = mediaCache.find((m) => String(m.id) === String(id));
    if (!item) return;
    pendingDeleteId = item.id;
    $('#confirm-modal-text').textContent = `Apakah Anda yakin ingin menghapus "${item.title}" (${item.code}) dari katalog FlipPlay?`;
    const modal = $('#confirm-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function closeConfirmDelete() {
    pendingDeleteId = null;
    const modal = $('#confirm-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

async function confirmDeleteMedia() {
    if (pendingDeleteId === null) return;
    const id = pendingDeleteId;
    const okBtn = $('#confirm-ok-btn');
    okBtn.disabled = true;
    okBtn.textContent = 'Menghapus...';

    try {
        await apiFetch(`/media/${id}`, { method: 'DELETE' });
        if (String(editingMediaId) === String(id)) resetMediaForm();
        closeConfirmDelete();
        await loadCreatorMedia();
        showToast('Konten berhasil dihapus.', 'success');
    } catch (error) {
        closeConfirmDelete();
        showToast(error.status === 403 ? 'Akses ditolak: role Anda tidak memiliki hak menghapus konten.' : error.message, 'error');
    } finally {
        okBtn.disabled = false;
        okBtn.textContent = 'Ya, Hapus';
    }
}

// ---------- ROUTER & GLOBAL EVENTS ----------
async function router() {
    setMobileMenu(false);
    renderNavigation();
    const path = window.location.pathname;
    if (getToken() && (path === '/login' || path === '/register')) {
        window.history.replaceState({}, '', '/');
        await renderHome();
    } else if (path === '/login') {
        renderLogin();
    } else if (path === '/register') {
        renderRegister();
    } else if (path === '/creator') {
        await renderCreator();
    } else if (path === '/suggestions') {
        await renderSuggestions();
    } else {
        await renderHome();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.addEventListener('click', (event) => {
    const filterLink = event.target.closest('[data-nav-filter]');
    if (filterLink) {
        event.preventDefault();
        activeFilter = filterLink.dataset.navFilter;
        setMobileMenu(false);
        if (window.location.pathname === '/') {
            renderNavigation();
            renderHomeGridAndSidebar();
        } else {
            window.history.pushState({}, '', '/');
            router();
        }
        return;
    }

    const link = event.target.closest('[data-link]');
    if (!link || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    window.history.pushState({}, '', link.getAttribute('href'));
    router();
});

$('#global-search-input')?.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    if (window.location.pathname === '/') {
        renderHomeGridAndSidebar();
    } else {
        window.history.pushState({}, '', '/');
        router();
    }
});

$('#close-search-btn')?.addEventListener('click', () => {
    toggleSearchBar(false);
});

$('#mobile-menu-btn')?.addEventListener('click', () => {
    setMobileMenu($('#mobile-nav').classList.contains('hidden'));
});

$('#detail-modal-close')?.addEventListener('click', closeDetailModal);
$('#detail-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'detail-modal') closeDetailModal();
});

$('#confirm-cancel-btn')?.addEventListener('click', closeConfirmDelete);
$('#confirm-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'confirm-modal') closeConfirmDelete();
});
$('#confirm-ok-btn')?.addEventListener('click', confirmDeleteMedia);

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeDetailModal();
        closeConfirmDelete();
        setMobileMenu(false);
        toggleSearchBar(false);
    }
});

window.addEventListener('popstate', () => router());

router();
