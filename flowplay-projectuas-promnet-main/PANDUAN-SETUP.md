# Panduan Menjalankan FlowPlay

## 1. Persiapan database
1. Jalankan MySQL melalui XAMPP.
2. Buka phpMyAdmin dan buat database bernama `flowplay_db`.
3. Pastikan username/password MySQL sesuai konfigurasi di `Backend-Golang/.env`.

## 2. Konfigurasi Backend
1. Masuk ke folder `Backend-Golang`.
2. Salin `.env.example` menjadi `.env`.
3. Pastikan `JWT_SECRET` berisi string acak minimal 32 karakter. Jangan membagikan atau mengunggah file `.env`.
4. Jalankan terminal pada folder `Backend-Golang`, lalu jalankan:
   ```bash
   go run main.go
   ```
5. Backend berjalan pada `http://localhost:8080`. Tabel baru untuk profil, badge latihan, dan evaluasi akan dibuat otomatis oleh GORM saat server terhubung ke database.

## 3. Menjalankan Frontend
1. Buka terminal baru di folder `Frontend-ReactTS`.
2. Jalankan:
   ```bash
   npm install
   npm run dev
   ```
3. Buka alamat Vite yang muncul, biasanya `http://localhost:5173`.

## 4. Aturan XP, level, dan badge
- **Susun Flowchart**: satu studi kasus benar = **+20 EXP** (hanya sekali per studi kasus); setiap pemeriksaan yang salah = **-10 EXP** (EXP tidak turun di bawah 0).
- **Evaluasi akhir**: selesai = **+50 XP** (hanya sekali per akun).
- **Subbab materi**: selesai = +50 XP. Total maksimum = 650 + 300 + 50 = 1000 XP.
- **Level** (berdasarkan total XP): Level 1 Beginner 0-200 · Level 2 Intermediate 201-400 · Level 3 Advanced 401-600 · Level 4 Expert 601-800 · Level 5 Master 801-1000.
- **Badge**: Quiz Master, Perfect Score, Ahli Algoritma (selesai Bab 1), Ahli Flowchart (selesai Bab 2), Master Logika (13 subbab), Penjelajah/Master per materi flowchart. Bila beberapa badge didapat sekaligus, semuanya tampil dalam satu pop-up.

## 5. Lupa password
Di halaman login klik **Lupa password?**, isi username + email yang terdaftar pada akun yang sama, lalu buat password baru (minimal 8 karakter). Fitur ini tidak membutuhkan server email.

## 6. Catatan lain
- Susun Flowchart berisi 5 materi dan 3 studi kasus per materi dengan tingkat Easy, Medium, dan Hard yang berbeda jelas (jumlah langkah, blok terkunci, penanda posisi benar, dan nama simbol).
- Evaluasi akhir menyimpan 15 jawaban per akun di database. Setelah selesai, pengguna hanya dapat melihat hasil dan pembahasan, tidak dapat mengerjakan ulang.
- Profil mendukung perubahan nama, email, username, password, bio, dan foto profil (maks. 4 MB).

---

## Perubahan struktur database (sesuai proposal)

Database kini memakai 6 tabel sesuai ERD proposal: `user`, `materi`, `soal`, `progress`, `achievement`, `user_achievement`.
Skema berubah total, jadi **database lama harus dibuat ulang** sebelum menjalankan backend:

```sql
DROP DATABASE flowplay_db;
CREATE DATABASE flowplay_db CHARACTER SET utf8mb4;
```

Saat `go run main.go` dijalankan, backend otomatis membuat tabel dan mengisi data bawaan dari `database/seed/*.json`
(13 subbab beserta kuis dan latihan drag and drop, 15 soal evaluasi, 15 studi kasus susun flowchart, dan daftar achievement).
Seed hanya berjalan ketika tabelnya masih kosong, jadi perubahan guru/admin tidak pernah tertimpa.
Akun lama tidak ikut terbawa; daftar ulang akun siswa dan guru.

| Tabel | Isi |
|---|---|
| `user` | akun, level, xp (level dan xp dihitung backend) |
| `materi` | subbab: isi, poin, contoh, langkah latihan drag and drop, gambar |
| `soal` | `pilihan_ganda` (kuis subbab bila `id_materi` terisi, evaluasi akhir bila NULL) dan `flowchart` (urutan benar + tingkat) |
| `progress` | aktivitas selesai per pengguna: `materi`, `flowchart`, `evaluasi` |
| `achievement` | nama, deskripsi, dan kriteria badge |
| `user_achievement` | badge yang diperoleh pengguna + `tanggal_diperoleh` (PK gabungan) |

Tabel lama (`users`, `materis`, `user_progresses`, `quiz_attempts`, `quiz_questions`, `topic_contents`) tidak dipakai lagi.

## Validasi di backend

Frontend tidak lagi menghitung XP, skor, atau badge, dan tidak pernah menerima kunci jawaban.

| Aktivitas | Endpoint | Aturan di backend |
|---|---|---|
| Jawab kuis subbab | `POST /api/materi/:id/jawab` | benar/salah dicek di server |
| Latihan drag and drop subbab | `POST /api/materi/:id/latihan` | urutan dibandingkan dengan database |
| Selesaikan subbab | `POST /api/materi/:id/selesai` | semua kuis dan urutan diperiksa ulang, subbab sebelumnya harus selesai, +50 XP sekali |
| Susun flowchart | `POST /api/challenges/:id/check` | benar +20 XP (sekali), salah −10 XP (minimal 0) |
| Evaluasi akhir | `GET/POST /api/evaluasi` | dinilai server, sekali per akun, +50 XP |
| Peringkat | `GET /api/leaderboard` | hanya nama, username, avatar, XP, level (tanpa email) |

## Dashboard guru/admin

- **Kelola Materi**: buka menu Materi, lalu edit isi subbab, kuis subbab, dan latihan drag and drop langsung di halaman. Perubahan disimpan ke tabel `materi` dan `soal`. Tersedia tombol tambah subbab, tambah bab, dan hapus subbab.
- **Kelola Kuis**: dua tab. *Latihan Susun Flowchart* (tambah/edit/hapus studi kasus, kategori, tingkat, dan urutan langkah benar) dan *Evaluasi Akhir* (soal pilihan ganda).

## Perbaikan konten untuk database yang sudah ada

Saat backend dijalankan, `PatchKonten()` (file `database/patch.go`, data di `database/seed/patch_v1.json`) memperbaiki
isi materi, kuis subbab, dan studi kasus flowchart bawaan yang sudah terlanjur tersimpan di database.
Sebuah baris hanya diubah jika isinya masih sama persis dengan data bawaan lama, jadi hasil edit lewat dashboard
tidak ditimpa dan menjalankan backend berulang kali aman. Ringkasan di log: `Patch konten: N bagian ... diperbarui`.

## Membuka website dari HP

HP dan laptop harus terhubung ke **Wi-Fi yang sama**.

1. Nyalakan MySQL di XAMPP, lalu jalankan backend (`go run main.go`) dan frontend (`npm run dev`).
   Terminal Vite akan menampilkan alamat jaringan, misalnya `Network: http://192.168.1.5:5173/`.
2. Jika alamatnya tidak muncul, cari IP laptop: buka CMD lalu ketik `ipconfig`, ambil **IPv4 Address** pada adapter Wi-Fi.
3. Izinkan port di Windows Firewall (PowerShell **Run as administrator**, cukup sekali):
   ```powershell
   New-NetFirewallRule -DisplayName "FlowPlay Frontend" -Direction Inbound -LocalPort 5173 -Protocol TCP -Action Allow
   New-NetFirewallRule -DisplayName "FlowPlay Backend"  -Direction Inbound -LocalPort 8080 -Protocol TCP -Action Allow
   ```
   Pastikan jaringan Wi-Fi bertipe **Private** (Settings > Network & internet > Wi-Fi > properti jaringan).
4. Di browser HP, buka `http://IP-LAPTOP:5173` (contoh `http://192.168.1.5:5173`).

Alamat API otomatis mengikuti alamat yang dipakai membuka website, jadi tidak ada yang perlu diubah di kode.
Kalau `Frontend-ReactTS/.env` berisi `VITE_API_URL=http://localhost:8080/api`, nilai itu diabaikan otomatis saat website dibuka dari HP,
tetapi sebaiknya baris itu dikosongkan (lihat `.env.example`).

Backend mengizinkan akses dari `localhost` dan alamat jaringan lokal (192.168.x.x, 10.x.x.x, 172.16-31.x.x).
Untuk domain publik, isi `CORS_ORIGIN` di `Backend-Golang/.env` dengan alamat lengkap frontend.
Agar bisa dibuka dari luar Wi-Fi yang sama (data seluler), website harus di-hosting atau memakai tunnel (misalnya Cloudflare Tunnel atau ngrok).

## Tabel lama

Saat backend dijalankan, tabel versi lama (`users`, `materis`, `user_progresses`, `quiz_attempts`, `quiz_questions`, `topic_contents`)
dihapus otomatis bila masih ada. Hanya 6 tabel pada ERD proposal yang dipakai. Untuk menghapus manual lewat phpMyAdmin,
jalankan `Backend-Golang/database/hapus_tabel_lama.sql`.
