---
slug: /
title: Judul Kategori Baru
sidebar_position: 1
---

# Judul Kategori Baru

> Halaman ini template kosong untuk kategori divisi/tim baru. Ganti seluruh konten dengan dokumentasi tim-mu — judul, deskripsi, topik, semuanya.

Deskripsi singkat 1-2 paragraf tentang kategori ini. Apa isinya, untuk siapa, kapan harus dibaca. Contoh: "Knowledge base internal untuk tim X. Catatan teknis, panduan, dan troubleshooting yang spesifik buat kerja sehari-hari tim ini."

## Topik 1

Penjelasan singkat tentang topik 1. Bisa berisi:

- Poin penting pertama
- Poin penting kedua
- Link ke halaman terkait

## Topik 2

Penjelasan singkat tentang topik 2. Subbagian kalau perlu:

### Subtopik

Detail lebih spesifik.

## Topik 3

Dst. Bebas tambah/hapus section sesuai kebutuhan tim.

## Cara mengisi kategori ini

1. **Edit halaman ini** (`docs-cadangan/index.md`) jadi landing page kategorimu.
2. **Tambah halaman baru** di folder `docs-cadangan/` sebagai `.md` file. Tiap file = satu halaman di sidebar.
3. **Daftarkan slug** di `sidebars/cadangan.js` supaya muncul di urutan sidebar yang kamu mau.
4. **Push ke `main`** — GitHub Actions otomatis build & deploy.

## Cara bikin kategori baru lagi

Kalau divisi-mu butuh kategori sendiri (bukan numpang di sini), lihat `docusaurus.config.js`. Tambah satu plugin instance baru dengan pola sama seperti `cv` / `umum` / `cadangan`:

```js
[
  '@docusaurus/plugin-content-docs',
  {
    id: 'nama-kategori-baru',
    path: 'docs-nama-kategori-baru',
    routeBasePath: 'nama-kategori-baru',
    sidebarPath: './sidebars/nama-kategori-baru.js',
  },
],
```

Lalu tambah link di navbar `themeConfig.navbar.items`. Tidak perlu refactor.

---

*Halaman ini placeholder template. Ganti seluruh konten sesuai kebutuhan tim, atau pakai sebagai contoh struktur saat bikin kategori baru.*
