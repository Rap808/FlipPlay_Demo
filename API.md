# Dokumentasi Endpoint FlipPlay

Base URL development: `http://127.0.0.1:8000/api`

| Method | Endpoint | Auth | Role | Deskripsi |
| --- | --- | --- | --- | --- |
| POST | `/auth/register` | Tidak | - | Mendaftarkan user baru. Role selalu `user`. |
| POST | `/auth/login` | Tidak | - | Login dan mengembalikan JWT. |
| GET | `/auth/me` | Bearer | Semua user login | Menampilkan profil pengguna aktif. |
| POST | `/auth/logout` | Bearer | Semua user login | Mengakhiri sesi JWT aktif. |
| GET | `/media` | Tidak | - | Menampilkan seluruh media. Mendukung query `search`, `title`, dan `type`. |
| GET | `/media/{media}` | Tidak | - | Menampilkan detail satu media. |
| POST | `/media` | Bearer | creator | Menambah media dan thumbnail via `multipart/form-data`. |
| PATCH | `/media/{media}` | Bearer | creator | Mengubah media. Untuk file, gunakan POST + `_method=PATCH`. |
| DELETE | `/media/{media}` | Bearer | creator | Menghapus media beserta thumbnail. |
| GET | `/users/{user}/collection` | Bearer | Pemilik koleksi | Menampilkan koleksi milik user. |
| POST | `/users/{user}/collection` | Bearer | Pemilik koleksi | Menambah media ke koleksi. |
| DELETE | `/users/{user}/collection/{media}` | Bearer | Pemilik koleksi | Menghapus media dari koleksi. |

## Format respons

Respons sukses umum:

```json
{
  "status": "success",
  "message": "Pesan",
  "data": {}
}
```

Respons validasi menggunakan HTTP `422`:

```json
{
  "message": "Pesan ringkas",
  "errors": {
    "title": ["Judul media wajib diisi."]
  }
}
```

## Status penting

- `401 Unauthorized`: token tidak ada, kedaluwarsa, atau tidak valid.
- `403 Forbidden`: role user mencoba mengakses endpoint creator.
- `422 Unprocessable Content`: data atau upload tidak lolos validasi.

## Usulan judul

Semua endpoint usulan membutuhkan JWT (`Authorization: Bearer <token>`) dan hanya bekerja untuk pengguna yang sedang login.

| Method | Endpoint | Auth | Deskripsi |
| --- | --- | --- | --- |
| GET | `/suggestions` | Bearer | Menampilkan usulan milik pengguna aktif beserta kuota. |
| POST | `/suggestions` | Bearer | Mengirim usulan judul baru. |
| DELETE | `/suggestions/{suggestion}` | Bearer | Menghapus usulan milik pengguna aktif. |

Body `POST /suggestions` menggunakan JSON:

```json
{
  "title": "Contoh Judul Baru",
  "type": "Anime",
  "reason": "Judul ini banyak diminta dan belum tersedia di katalog."
}
```

Aturan validasi: `title` wajib (maksimal 100 karakter), `reason` wajib (maksimal 200 karakter), dan `type` harus `Anime`, `Drama`, `Manga`, atau `Light Novel`. Judul yang telah tersedia di katalog ditolak tanpa membedakan kapitalisasi. Setiap akun memiliki kuota maksimal tiga usulan sepanjang waktu; usulan yang dihapus tetap dihitung dalam kuota.

Contoh respons `GET /suggestions`:

```json
{
  "status": "success",
  "message": "Daftar usulan berhasil diambil.",
  "quota": { "used": 1, "limit": 3, "remaining": 2 },
  "data": [
    {
      "id": 1,
      "title": "Contoh Judul Baru",
      "type": "Anime",
      "reason": "Judul ini banyak diminta.",
      "created_at": "2026-12-31T10:00:00.000000Z"
    }
  ]
}
```

Usulan pengguna lain tidak dapat dilihat atau dihapus. Permintaan untuk menghapus ID milik pengguna lain menghasilkan `404 Not Found`.
