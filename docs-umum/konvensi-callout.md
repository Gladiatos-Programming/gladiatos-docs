---
title: Konvensi callout
sidebar_position: 2
---

# Konvensi callout

Halaman ini referensi cepat: kapan callout dipakai, kapan tidak. Tiap jenis ditampilkan **dua kali** di bawah — sekali sebagai kode (cara nulisnya), sekali sebagai live demo (hasil render). Kalau kamu menulis halaman baru, ikuti konvensi ini supaya pembaca tidak harus belajar ulang setiap halaman.

## Empat jenis utama

### `:::tip[Konsep]`

Untuk **menjelaskan ide inti** sebelum kode muncul. Bahasa naratif, sering pakai analogi. Tidak untuk perintah teknis.

**Cara nulisnya:**

```
:::tip[Konsep]
Optical flow itu intinya: bandingkan dua frame berurutan, lalu tanya
"piksel ini, kira-kira pindah ke mana?" Kalau kamu menatap awan
yang bergerak, otakmu melakukan hal yang sama.
:::
```

**Hasil render:**

:::tip[Konsep]
Optical flow itu intinya: bandingkan dua frame berurutan, lalu tanya "piksel ini, kira-kira pindah ke mana?" Kalau kamu menatap awan yang bergerak, otakmu melakukan hal yang sama.
:::

---

### `:::caution[🔍 Explore]`

Untuk **menyuruh staf riset mandiri.** WAJIB sertakan kata kunci pencarian dan link ke dokumentasi resmi. JANGAN tulis jawabannya.

**Cara nulisnya:**

```
:::caution[🔍 Explore]
Cari di dokumentasi `ros_gz_bridge` bagaimana format argumen
parameter_bridge untuk tipe `sensor_msgs/msg/Image`.

Petunjuk: lihat baris `/scan` di `gazebo.launch.py` sebagai pola.
Kata kunci: "ros_gz_bridge image message types".
Dokumentasi: https://github.com/gazebosim/ros_gz/tree/humble/ros_gz_bridge
:::
```

**Hasil render:**

:::caution[🔍 Explore]
Cari di dokumentasi `ros_gz_bridge` bagaimana format argumen parameter_bridge untuk tipe `sensor_msgs/msg/Image`.

Petunjuk: lihat baris `/scan` di `gazebo.launch.py` sebagai pola.
Kata kunci: "ros_gz_bridge image message types".
Dokumentasi: https://github.com/gazebosim/ros_gz/tree/humble/ros_gz_bridge
:::

Yang TIDAK boleh:

- Tulis langsung jawabannya, itu mematikan tujuan latihan.
- Cuma bilang "google saja" tanpa kata kunci spesifik, itu malas.

---

### `:::note[Checkpoint]`

Untuk **kriteria "berhasil kalau…"**. Memungkinkan staf verifikasi diri tanpa kunci jawaban.

**Cara nulisnya:**

```
:::note[Checkpoint]
Kalau langkahmu benar, `ros2 topic echo /camera/image_raw` akan
menampilkan banjir data biner (bukan tulisan "no messages received").
Frekuensi `ros2 topic hz /camera/image_raw` ≈ 30 Hz.
:::
```

**Hasil render:**

:::note[Checkpoint]
Kalau langkahmu benar, `ros2 topic echo /camera/image_raw` akan menampilkan banjir data biner (bukan tulisan "no messages received"). Frekuensi `ros2 topic hz /camera/image_raw` ≈ 30 Hz.
:::

Pola yang bagus: **observable + measurable**. "Sesuatu yang bisa kamu lihat atau hitung di terminal." Hindari kalimat seperti "kalau kamu sudah paham", itu tidak bisa diverifikasi.

---

### `:::danger`

Untuk **peringatan yang bisa merusak hardware, bikin kerjaan orang lain hilang, atau memicu kebakaran (literal).** Pakai hemat. Kalau ditebar di mana-mana, pembaca akan mati rasa.

**Cara nulisnya:**

```
:::danger
Jangan hapus folder `runs/` saat training masih jalan.
Checkpoint terakhir bisa corrupt dan kamu akan kehilangan progress.
Tunggu epoch selesai, lalu Ctrl-C dulu.
:::
```

**Hasil render:**

:::danger
Jangan hapus folder `runs/` saat training masih jalan. Checkpoint terakhir bisa corrupt dan kamu akan kehilangan progress. Tunggu epoch selesai, lalu Ctrl-C dulu.
:::

---

## Kunci jawaban (bukan callout, pakai `<details>`)

Karena admonition Docusaurus default tertutup susah, kunci jawaban pakai HTML `<details>`:

**Cara nulisnya:**

````markdown
<details>
<summary>🔓 Kunci jawaban, buka HANYA jika sudah benar-benar mentok (≥30 menit) atau untuk verifikasi setelah mencoba</summary>

```python
# kode lengkap & jalan
print("contoh kode")
```

**Kenapa begini:** 1-2 kalimat penjelasan.

</details>
````

**Hasil render:**

<details>
<summary>🔓 Kunci jawaban, buka HANYA jika sudah benar-benar mentok (≥30 menit) atau untuk verifikasi setelah mencoba</summary>

```python
# kode lengkap & jalan
print("contoh kode")
```

**Kenapa begini:** 1-2 kalimat penjelasan.

</details>

Default tertutup, dibuka sadar oleh pembaca, dan tetap dirender rapi.

## Yang TIDAK termasuk callout

- **Komentar penulis ke diri sendiri** ("nanti perbaiki bagian ini") → pakai TODO dalam komentar source, bukan callout di docs.
- **Disclaimer panjang** → tulis biasa di paragraf, jangan dibungkus callout.
- **Setiap dua baris kasih callout** → terbukti bikin pembaca jenuh dan akhirnya skip semua.

Aturan praktis: kalau halaman penuh callout berwarna-warni, mungkin kamu menulis paragraf biasa dengan kostum. Lepas dulu kostumnya, baru pilih satu-dua yang benar-benar perlu disorot.
