# Panduan Integrasi Fitur Usulan Judul FlipPlay

Fitur ini sudah diintegrasikan pada backend Laravel dan frontend JavaScript.

## 1. Pasang perubahan ke proyek

1. Cadangkan folder proyek dan database yang sedang digunakan.
2. Ekstrak arsip patch ke folder root `flipplay-api` (folder yang berisi `artisan`, `app/`, `routes/`, dan `resources/`).
3. Pilih **Replace/Timpa** ketika sistem meminta konfirmasi untuk file yang berubah.
4. Jangan mengganti file `.env` yang sudah ada. Patch tidak membutuhkan perubahan kredensial atau konfigurasi database.

File utama yang ditambahkan:

- `database/migrations/2026_12_31_000001_create_suggestions_table.php`
- `app/Models/Suggestion.php`
- `app/Http/Controllers/Api/SuggestionController.php`
- `app/Http/Requests/StoreSuggestionRequest.php`
- `app/Http/Resources/SuggestionResource.php`

File utama yang diperbarui:

- `app/Models/User.php`
- `routes/api.php` dan `routes/web.php`
- `resources/js/app.js`
- `tests/Feature/CreatorStudioTest.php`
- `API.md`

## 2. Jalankan migration

Buka terminal pada root proyek, lalu jalankan:

```bash
php artisan optimize:clear
php artisan migrate
```

Migration akan membuat tabel `suggestions` pada database yang dipilih oleh `.env` aktif. Jangan menjalankan `migrate:fresh`, karena perintah tersebut menghapus tabel dan data yang sudah ada.

## 3. Siapkan dan jalankan frontend

Apabila dependensi Node.js belum terpasang atau `node_modules` berasal dari komputer/OS lain, jalankan:

```bash
npm install
npm run dev
```

Di terminal lain jalankan backend:

```bash
php artisan serve --host=127.0.0.1 --port=8000
```

Konfigurasi frontend saat ini menggunakan API default `http://127.0.0.1:8000/api`. Vite dikonfigurasi menggunakan port `3000`; biarkan terminal Vite tetap berjalan selama pengembangan.

Untuk membuat build produksi:

```bash
npm run build
```

## 4. Coba melalui frontend

1. Buka alamat aplikasi Laravel, biasanya `http://127.0.0.1:8000`.
2. Login menggunakan akun dengan role `user` atau `creator`.
3. Klik **Usulan Judul** pada navigasi.
4. Isi judul (maksimal 100 karakter), jenis media, dan alasan (maksimal 200 karakter), lalu klik **Kirim usulan**.
5. Usulan akan muncul di bagian **Usulan saya**.
6. Klik **Hapus** pada usulan milik sendiri untuk menghapusnya dari daftar.

Pengunjung yang belum login akan diarahkan ke halaman login. Pengguna hanya melihat daftar usulan miliknya sendiri.

## 5. Aturan yang diterapkan

- Judul dan alasan wajib diisi.
- Judul maksimal 100 karakter; alasan maksimal 200 karakter.
- Jenis hanya boleh `Anime`, `Drama`, `Manga`, atau `Light Novel`.
- Judul yang sudah ada di tabel `media` ditolak tanpa membedakan huruf besar/kecil.
- Batasnya tiga pengajuan per akun sepanjang waktu.
- Penghapusan menggunakan soft delete: usulan hilang dari daftar, tetapi tetap dihitung dalam kuota. Ini mencegah pengguna menghapus usulan untuk mengirim usulan keempat.
- Endpoint daftar dan hapus hanya mengakses data milik pengguna yang sedang login.

## 6. Endpoint API

Semua endpoint berikut memerlukan header `Authorization: Bearer <JWT>`.

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| `GET` | `/api/suggestions` | Mengambil daftar usulan dan informasi kuota pengguna aktif. |
| `POST` | `/api/suggestions` | Mengirim usulan baru dengan JSON `title`, `type`, dan `reason`. |
| `DELETE` | `/api/suggestions/{id}` | Menghapus usulan milik pengguna aktif. |

## 7. Pengujian

Jalankan pengujian setelah dependensi PHP dan ekstensi yang dibutuhkan PHPUnit tersedia:

```bash
php artisan test
```

Test tambahan pada `tests/Feature/CreatorStudioTest.php` mencakup autentikasi, pembatasan kepemilikan, validasi panjang karakter dan jenis media, pengecekan judul tanpa membedakan kapitalisasi, batas tiga usulan, serta kuota yang tidak kembali setelah penghapusan.
