# Gladiatos Docs

Knowledge base internal Tim Gladiatos. Bukan dokumentasi publik, bukan situs marketing, catatan teknis, panduan onboarding, dan tutorial yang ditulis oleh anggota tim untuk anggota tim.

**Live**: https://gladiatos-programming.github.io/gladiatos-docs/

Stack: [Docusaurus 3](https://docusaurus.io/) static site generator, di-deploy otomatis ke GitHub Pages via Actions.

## Kategori

- **Umum / Onboarding**: cara navigasi docs, konvensi penulisan.
- **Computer Vision F1TENTH**: tutorial bertahap CV dengan studi kasus mobil F1TENTH (ROS 2 Humble + Gazebo + YOLO + VLM(Future work)).
- **Contoh Kategori**: placeholder untuk divisi lain (mekanik, elektronik, dll). Berisi struktur contoh yang bisa langsung dipakai.

Tambah halaman: drop `.md` di `docs-umum/`, `docs-cv/`, atau `docs-cadangan/`, lalu daftarkan slug di `sidebars/<kategori>.js`. Tidak perlu refactor untuk tambah kategori baru.

## Development

```bash
npm install
npm start              # http://localhost:3000, hot-reload
```

Verifikasi build production sebelum push:

```bash
npm run build
npm run serve
```

`npm run build` akan **gagal** kalau ada broken link atau MDX syntax error, itu fitur, biarkan workflow CI yang verify final, tapi lebih cepat kalau diketahui dini di lokal.

## Deploy

Push ke `main` → GitHub Actions (`.github/workflows/deploy.yml`) otomatis build & deploy ke GitHub Pages. Tidak perlu deploy manual.

Setup sekali (saat pertama kali repo dibuat):

1. Settings → Pages → Source: **GitHub Actions** (bukan "Deploy from a branch").
2. Push ke `main`, workflow akan jalan otomatis.
