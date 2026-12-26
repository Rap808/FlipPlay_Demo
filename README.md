# FlipPlay

FlipPlay adalah aplikasi katalog hiburan untuk menjelajahi anime, drama, manga, dan light novel. Aplikasi ini dibangun dengan Laravel sebagai REST API dan shell halaman web, serta JavaScript, Vite, dan Tailwind CSS untuk antarmuka. Pengguna dapat mencari dan melihat katalog, sementara creator dapat mengelola konten melalui Creator Studio.

## Teknologi

- PHP 8.3+ dan Laravel
- JWT untuk autentikasi API
- SQLite (default) atau MySQL
- JavaScript ESM, Vite, dan Tailwind CSS

## Instalasi dan konfigurasi

Pastikan PHP beserta ekstensi Sodium, Composer, dan Node.js/npm sudah tersedia. Dari direktori proyek, jalankan:

```powershell
Copy-Item .env.example .env
composer install
npm install
php artisan key:generate
php artisan jwt:secret
```

Konfigurasi lokal terdapat di `.env`. Nilai utama untuk development:

```env
APP_URL=http://localhost:8000
VITE_API_BASE_URL=http://localhost:8000/api
CORS_ALLOWED_ORIGINS=http://localhost:8000,http://127.0.0.1:8000
DB_CONNECTION=sqlite
```

Untuk SQLite, siapkan database, jalankan migrasi dan data contoh, lalu buat link storage:

```powershell
if (-not (Test-Path database/database.sqlite)) {
    New-Item database/database.sqlite -ItemType File
}
php artisan migrate --seed
php artisan storage:link
```

Jika menggunakan MySQL, ubah `DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, dan `DB_PASSWORD` di `.env`, kemudian jalankan `php artisan migrate --seed`.

`VITE_API_BASE_URL` menentukan base URL API yang digunakan frontend. Jika URL atau port Laravel diubah, sesuaikan `APP_URL`, `VITE_API_BASE_URL`, dan origin yang diizinkan di `CORS_ALLOWED_ORIGINS`. Restart Vite setelah mengubah variabel `VITE_`.

## Menjalankan aplikasi

Jalankan backend dan Vite di dua terminal terpisah:

```powershell
php artisan serve
```

```powershell
npm run dev
```

Buka **http://127.0.0.1:8000** untuk menggunakan web. Port **8000** adalah server Laravel yang menyajikan halaman dan API; Vite berjalan di port **8000** untuk aset dan hot reload selama development. Port Vite dikonfigurasi di `vite.config.js` dan harus tersedia.

Untuk membangun aset frontend:

```powershell
npm run build
```

## Fitur dan cara penggunaan

- **Jelajah katalog:** buka halaman utama untuk melihat media. Gunakan navigasi kategori untuk memfilter katalog, tombol Search untuk mencari judul, dan pilih kartu media untuk melihat detail serta sinopsis.
- **Registrasi dan login:** pilih **Daftar** untuk membuat akun dengan nama, email valid yang belum terdaftar, dan password minimal 8 karakter. Registrasi publik membuat akun dengan role `user`. Gunakan **Login** untuk masuk; ikon mata di field password menampilkan atau menyembunyikan password. Pilih **Logout** untuk mengakhiri sesi.
- **Creator Studio:** login menggunakan akun dengan role `creator`, lalu buka **Creator Studio**. Form studio dapat menambah media, mengubah media yang sudah ada, mencari media di studio, dan menghapus media. Isi kode, judul unik, tipe, sinopsis, serta detail sesuai tipe; thumbnail bersifat opsional dan menerima JPG, JPEG, PNG, atau WebP hingga 10 MB.
- **API autentikasi dan koleksi:** API menyediakan endpoint untuk profil dan logout berbasis JWT serta untuk melihat, menambah, dan menghapus media dari koleksi pengguna. Endpoint koleksi memerlukan autentikasi dan hanya pemilik akun yang dapat mengakses koleksinya. Rincian request dan endpoint ada di [API.md](./API.md); koleksi Postman ada di `postman/FlipPlay.postman_collection.json`.

### Akun demo

Perintah `php artisan migrate --seed` membuat data katalog dan akun demo berikut:

| Role | Email | Password |
| --- | --- | --- |
| user | `reyhan@flipplay.test` | `password123` |
| creator | `creator@flipplay.test` | `password123` |

Akun demo hanya untuk development lokal. Akun yang dibuat melalui form registrasi mendapat role `user`; Creator Studio hanya dapat digunakan oleh akun creator.

## Endpoint API

Base URL default: `http://127.0.0.1:8000/api`

Daftar endpoint, role yang diperlukan, format respons, dan status error tersedia di [API.md](./API.md). Prefix `/api` otomatis ditambahkan oleh Laravel ke route yang didefinisikan di `routes/api.php`.

## Pengujian

```powershell
php artisan test
npm run build
```
