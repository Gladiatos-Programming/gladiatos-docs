---
title: Cara pakai docs ini
sidebar_position: 1
---

# Cara pakai docs ini

Sebelum melompat ke tutorial, dua menit baca yang ini dulu. Banyak konvensi yang kalau kamu lewatkan akan bikin halaman-halaman selanjutnya terasa aneh.

## Docs ini bukan referensi solusi

Kebanyakan dokumentasi teknis ditulis dengan asumsi "pembaca tahu apa yang dia cari, dia tinggal salin." Docs ini tidak begitu. Khususnya di kategori CV, jalur baca utama **sengaja tidak lengkap kodenya**. Kamu akan menemukan kalimat seperti:

> `# TODO(kamu): tentukan threshold di sini, pikirkan kenapa nilai terlalu kecil bikin false positive`

Itu bukan kelupaan dari penulis. Itu memang bagian kamu. Kalau kamu hanya menyalin kunci jawaban (yang ada, di balik gerbang), kamu akan kelihatan kelar tapi tidak benar-benar belajar, dan begitu hardware kompetisi behave beda dari sim, kamu mentok.

## Tiga "kotak" yang akan sering kamu temui

Di tengah teks, kadang muncul kotak berwarna. Tiap warna punya arti:

:::tip[Konsep]
**Penjelasan inti.** Baca pelan, ini biasanya "aha moment" untuk topik. Kalau kamu skip kotak ini, sisa halaman akan terasa seperti rangkaian perintah tanpa alasan.
:::

:::caution[🔍 Explore]
**Kamu harus riset mandiri.** Penulis sengaja tidak memberi jawaban, tapi memberi kata kunci pencarian dan link ke dokumentasi resmi. Tujuannya melatih kamu menemukan jawaban dari sumber primer, bukan dari blog acak.
:::

:::note[Checkpoint]
**Verifikasi diri.** "Kalau langkahmu benar, kamu akan lihat X." Kalau X tidak muncul, kamu tahu langkahnya belum benar, tanpa perlu mengintip kunci jawaban.
:::

Selain ketiganya, sesekali ada `:::danger` untuk hal yang bisa merusak hardware atau bikin kerjaan orang lain hilang. Jangan diabaikan.

## Soal "kunci jawaban"

Di akhir Step yang menantang, ada blok lipat:

> 🔓 **Kunci jawaban, buka HANYA jika sudah benar-benar mentok (≥30 menit) atau untuk verifikasi setelah mencoba**

Ini default tertutup. Niatnya:

1. **Penyelamat terakhir** kalau kamu sudah betul-betul stuck dan senior tim lagi tidak available.
2. **Cek mandiri** setelah kamu sudah punya jawaban sendiri, buka, bandingkan, lihat di mana beda.

Kalau kamu membuka itu di menit pertama dan menyalin, satu-satunya yang kamu latih adalah Ctrl-C / Ctrl-V. Jangan begitu, kerugiannya kamu sendiri, dan senior tim pasti tahu pas review.

## Selain itu, masih ada package solusi penuh

Untuk verifikasi end-to-end yang lebih dari satu file, ada package terpisah `src/f1tenth_vision_solution/` di workspace. Itu **bukan untuk kamu buka selama tim**, itu untuk senior tim (memastikan tutorial bisa dijalankan benaran) dan untuk last-resort.

## Navigasi

- **Sidebar kiri**: daftar halaman dalam kategori yang sedang kamu buka.
- **Navbar atas**: pindah antar kategori (Umum, Computer Vision, Contoh Kategori).
- **Search box (atas-kanan)**: belum dipasang Algolia / Lunr; sementara pakai Ctrl-F per halaman saja.

## Kalau ada yang salah

Docs ini hidup di repo. Kalau kamu menemukan tipo, link mati, atau langkah yang tidak jalan, jangan diam, buka PR atau lapor ke channel internal. Knowledge base hanya berguna kalau tetap akurat.
