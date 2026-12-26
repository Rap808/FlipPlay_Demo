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
