# Website Yayasan Husainy Maryam

Website ini menggunakan React, TypeScript, dan Vite. Konten sekolah dipisah menjadi fragmen HTML agar mudah diedit tanpa mencari semuanya di satu file panjang.

## Hosting gratis di GitHub Pages

Proyek ini adalah situs **statis** (frontend only). Karena itu tidak ada backend Node.js; panel admin menyimpan perubahan **langsung ke repositori GitHub** lewat GitHub API (commit), sehingga situs publik otomatis berubah setelah GitHub Pages membangun ulang.

1. Push proyek ini ke GitHub (repo **public**, karena GitHub Pages gratis untuk repo publik).
2. GitHub → **Settings → Pages** → **Source: GitHub Actions**.
3. Setiap perubahan dari panel admin membuat commit ke `main`, lalu workflow otomatis build & deploy (sekitar 1 menit).

Panel admin punya dua lapis:
1. **Login admin** — username + kata sandi yang Anda atur sendiri di `src/pages/AdminPage.tsx` (variabel `ADMIN_USERNAME` dan `ADMIN_PASSWORD`). Ganti nilainya sebelum deploy.
2. **Koneksi GitHub** — untuk benar-benar menyimpan/mempublish, masukkan token GitHub (Personal Access Token, scope `repo`), username GitHub (owner), repositori, dan branch. Token disimpan di browser Anda (sessionStorage) dan tidak dipublikasikan.

Alur: buka `/#admin` → login username/kata sandi → "Hubungkan GitHub" (token) → ubah teks/foto → "Simpan perubahan" (commit) → tunggu GitHub Pages rebuild (~1 menit) → perubahan tampil semua orang.

## Menjalankan lokal

1. Pasang Node.js 20 atau lebih baru.
2. Jalankan `npm install`.
3. Jalankan `npm run dev`, lalu buka alamat lokal yang ditampilkan Vite. Pilih **Login Admin** di menu (`#admin`).

## Data dan penyimpanan

- Konten situs disimpan di `public/data/content.json` (ikut commit ke repo).
- Foto/video yang diunggah disimpan di `public/uploads/` (ikut commit ke repo).
- Karena statis, ada batas ukuran file per unggahan (foto 4 MB, video 20 MB) dan GitHub Pages hanya melayani file statis.

## Lokasi file yang sering diubah

- `src/markup/HomePage.html` — halaman beranda.
- `src/markup/ProfilePage.html` — profil yayasan.
- `src/markup/InstitutionsPage.html` — informasi RA, MTs, PAUD, dan TPQ, termasuk guru serta struktur pengurus.
- `src/markup/VirtualTourPage.html` — virtual tour.
- `src/markup/NewsPage.html` — berita dan galeri.
- `src/markup/AdmissionPage.html` — pendaftaran PPDB.
- `src/markup/ContactPage.html` — informasi kontak.
- `src/markup/header.html` dan `src/markup/footer.html` — navigasi dan bagian bawah website.
- `src/index.css` — gaya khusus website.
- `tailwind.config.ts` — warna dan font Tailwind.
- `public/js/site.js` — navigasi, formulir, slider, galeri, dan virtual tour.
- `public/data/content.json` — data konten yang diolah panel admin.
- `src/pages/AdminPage.tsx` — halaman login dan pengelolaan konten (GitHub API).
- `public/images/` — logo Yayasan, RA, dan MTs. Pertahankan nama file yang digunakan di sini saat mengganti gambar.
