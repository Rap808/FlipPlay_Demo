<!doctype html>
<html lang="id" class="scroll-smooth">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>FlipPlay — Nonton & Baca Hiburan Digital</title>

    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">

    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="bg-[#0b0f19] text-slate-100 selection:bg-[#0284c7] selection:text-white overflow-x-hidden antialiased min-h-screen flex flex-col">

    <!-- ================= TOPBAR ================= -->
    <header class="sticky top-0 z-40 border-b border-white/10 bg-[#0b0f19]/95 backdrop-blur-md">
        <nav class="mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-4 py-3 sm:px-6" aria-label="Navigasi Utama">
            <div class="flex items-center gap-8">
                <a href="/" data-link class="flex items-center gap-2 shrink-0 text-xl font-extrabold tracking-tight text-white">
                    <span>FlipPlay</span>
                </a>

                <div id="desktop-nav-links" class="hidden md:flex items-center gap-6"></div>
            </div>

            <div id="desktop-nav-auth" class="hidden md:flex items-center gap-3"></div>

            <button
                type="button"
                id="mobile-menu-btn"
                class="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#131b2e] text-slate-100 cursor-pointer transition hover:border-[#0284c7]"
                aria-label="Buka menu navigasi"
                aria-expanded="false"
            >
                <svg id="icon-hamburger" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                    <path d="M4 6h16M4 12h16M4 18h16" />
                </svg>
                <svg id="icon-close" class="hidden h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                    <path d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
        </nav>

        <!-- Expandable Search Bar -->
        <div id="header-search-bar" class="hidden border-t border-white/10 bg-[#0f1626] px-4 py-3 sm:px-6">
            <div class="mx-auto flex max-w-[1320px] items-center gap-3">
                <div class="relative flex-1">
                    <svg class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
                    <input
                        id="global-search-input"
                        type="text"
                        placeholder="Cari judul, kode, studio, atau penulis..."
                        class="w-full rounded-lg border border-white/10 bg-[#0b0f19] py-2 pl-10 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-[#0284c7]"
                    />
                </div>
                <button type="button" id="close-search-btn" class="cursor-pointer rounded-lg border border-white/10 bg-[#131b2e] px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white">
                    Tutup
                </button>
            </div>
        </div>

        <div id="mobile-nav" class="hidden border-t border-white/10 bg-[#0f1626] px-4 py-4 shadow-2xl md:hidden"></div>
    </header>

    <!-- ================= MAIN SPA CONTAINER ================= -->
    <main id="main-content" class="flex-1">
        <div class="mx-auto max-w-[1320px] px-4 py-16 text-center text-sm text-slate-400">Memuat...</div>
    </main>

    <!-- ================= FOOTER ================= -->
    <footer class="border-t border-white/10 bg-[#090d16]">
        <div class="mx-auto flex max-w-[1320px] flex-col gap-2 px-4 py-6 text-center sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:text-left">
            <p class="text-sm font-bold text-white">FlipPlay</p>
            <p class="text-xs text-slate-500">&copy; 2026 FlipPlay. Anime, Drama, Manga &amp; Light Novel.</p>
        </div>
    </footer>

    <!-- ================= DETAIL MODAL ================= -->
    <div id="detail-modal" class="fixed inset-0 z-50 hidden items-center justify-center bg-black/80 p-3 sm:p-5 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="detail-modal-title">
        <div class="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-white/10 bg-[#111827] shadow-2xl">
            <button
                type="button"
                id="detail-modal-close"
                class="absolute right-3 top-3 z-10 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/70 text-white transition hover:bg-[#0284c7]"
                aria-label="Tutup detail konten"
            >
                <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
                    <path d="M18 6L6 18M6 6l12 12" />
                </svg>
            </button>
            <div id="detail-modal-body" class="overflow-y-auto"></div>
        </div>
    </div>

    <!-- ================= CONFIRM DELETE MODAL ================= -->
    <div id="confirm-modal" class="fixed inset-0 z-50 hidden items-center justify-center bg-black/80 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="confirm-modal-title">
        <div class="w-full max-w-sm rounded-xl border border-white/10 bg-[#111827] p-6 shadow-2xl">
            <h3 id="confirm-modal-title" class="text-lg font-bold text-white">Hapus Konten?</h3>
            <p id="confirm-modal-text" class="mt-2 text-sm text-slate-300">Apakah Anda yakin ingin menghapus konten ini dari katalog FlipPlay?</p>
            <div class="mt-6 flex items-center justify-end gap-3">
                <button type="button" id="confirm-cancel-btn" class="cursor-pointer rounded-lg border border-white/15 bg-[#0b0f19] px-4 py-2 text-xs font-semibold text-slate-300 transition hover:text-white">
                    Batal
                </button>
                <button type="button" id="confirm-ok-btn" class="cursor-pointer rounded-lg bg-rose-600 px-5 py-2 text-xs font-bold text-white transition hover:bg-rose-700">
                    Ya, Hapus
                </button>
            </div>
        </div>
    </div>

    <!-- ================= TOAST NOTIFICATION ================= -->
    <div id="toast" role="alert" aria-live="polite" class="pointer-events-none fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-[60] max-w-md translate-y-4 opacity-0 rounded-lg border px-4 py-3 text-sm font-semibold shadow-2xl transition duration-200"></div>

</body>
</html>
