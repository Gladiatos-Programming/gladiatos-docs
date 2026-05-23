---
title: 04 - Dasar OpenCV
sidebar_position: 5
---

# 04 - Dasar OpenCV

Subset OpenCV yang akan kamu pakai di proyek Mini-Autonomy. Kalau sudah familiar, skim. Kalau belum, baca pelan + coba snippet di jupyter atau script kecil.

:::tip[Apa yang OpenCV lakukan untuk kamu]
Saat YOLO output `(x1, y1, x2, y2)` bbox, kamu masih perlu OpenCV untuk:
- **Crop ROI** dari bbox untuk analisis lebih lanjut
- **Render debug overlay** (bbox, label, garis center, titik gate_cx) di image
- **Convert pesan ROS Image** ke array numpy (lewat `cv_bridge`)
- **Resize image** sebelum kirim ke YOLO (speed-up)
- **Grayscale conversion** untuk optical flow (stretch goal)

OpenCV jadi "lem" antara YOLO (deteksi level objek) dan render/control (apa yang dilakukan dengan deteksi). Kamu tidak akan tulis algoritma OpenCV from scratch - cuma compose function yang sudah ada.
:::

## Konvensi yang sering bikin bingung

Sebelum apa-apa, dua hal:

1. **OpenCV pakai BGR, bukan RGB.** Saat kamu `cv2.imread(...)` atau `cv_bridge.imgmsg_to_cv2(msg, 'bgr8')`, channel-nya **Biru-Hijau-Merah**. Kalau lupa, plot via matplotlib akan terlihat warnanya tukar, biru jadi merah dan sebaliknya. Bukan bug, fitur (warisan sejarah).
2. **Koordinat: `(y, x)` saat slicing, `(x, y)` saat draw.** Array numpy `frame[100:200, 50:150]` artinya baris 100–200, kolom 50–150. Tapi `cv2.circle(frame, (50, 100), ...)` artinya x=50, y=100. Tukar urutan. Awal-awal bikin pusing, lama-lama biasa.

```python
import cv2
import numpy as np

frame.shape   # (H, W, 3), height dulu, baru width
h, w = frame.shape[:2]   # standard cara ambil dimensi
```

## Grayscale, kapan dan kenapa

Banyak operasi CV (edge detection, optical flow, template matching) **hanya butuh intensitas, bukan warna**. Grayscale → 1 channel → 3× lebih cepat di-proses. Aturan praktis: kalau yang mau kamu cari adalah **bentuk** (bukan **warna**), grayscale dulu.

```python
gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)   # (H, W) uint8
```

Stretch goal optical flow brake pakai ini di setiap frame.

## ROI (Region of Interest), crop sebelum proses

Salah satu trik termurah untuk speed-up & robustness: jangan proses seluruh frame, proses bagian yang relevan saja.

Contoh: untuk lane following kamera depan mobil, **langit di atas tidak relevan**, bagian bawah frame yang penting (jalan). Crop dulu.

```python
h, w = frame.shape[:2]
# Ambil setengah bawah frame
roi = frame[h//2:, :]
# Ambil kotak persegi tengah-bawah
roi = frame[h//2:h, w//4:3*w//4]
```

Selain lebih cepat, ROI juga **mengurangi false positive** (langit cerah mirip rambu putih bisa bikin YOLO halusinasi).

:::caution[🔍 Explore]
Kalau kamu pakai ROI lalu mendeteksi sesuatu di dalamnya (cone, rambu), **koordinat hasil deteksi dalam ROI bukan koordinat dalam frame asli**. Kamu harus tambahkan offset.

Coba pikirkan dulu: kalau ROI `frame[h//2:, :]`, dan dalam ROI kamu temukan cone di (cx_roi=300, cy_roi=50), berapa koordinat di frame aslinya? Tulis rumusnya sebelum cari konfirmasi.
:::

## Kontur, outline dari mask biner

Workflow klasik untuk "deteksi cone tanpa YOLO" (alternatif kalau YOLO tidak tersedia):

1. Threshold warna → mask biner (cone oranye = putih, sisanya = hitam).
2. `cv2.findContours` → daftar outline.
3. Filter outline (area, aspek ratio) → kandidat cone.

```python
import cv2
import numpy as np

hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
# Threshold cone oranye (range nilai tergantung pencahayaan!)
mask = cv2.inRange(hsv, (5, 100, 100), (25, 255, 255))

contours, _ = cv2.findContours(
    mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE
)

cones = []
for c in contours:
    area = cv2.contourArea(c)
    if area < 200:   # buang noise kecil
        continue
    x, y, w_box, h_box = cv2.boundingRect(c)
    cones.append((x, y, w_box, h_box))
```

Hasil `cones` daftar bounding box. Centroid bawah (`y + h_box`) bisa kamu pakai sebagai proxy "seberapa dekat", bawah frame = dekat, atas frame = jauh (asumsi kamera mendongak dikit).

:::tip[Konsep]
**Kenapa pakai HSV, bukan BGR, untuk threshold warna?** Karena di HSV, channel **Hue** (warna) terpisah dari **Value** (kecerahan). Cone oranye di siang cerah dan di shaded shading punya **H** mirip, tapi **B/G/R** sangat beda. Threshold di HSV lebih tahan terhadap perubahan pencahayaan.
:::

## Matriks, matriks kecil yang mengubah koordinat

Banyak transformasi gambar (rotasi, perspective, warp) bisa diekspresikan sebagai **perkalian matriks** terhadap koordinat piksel.

**Topik lanjutan** (di luar Mini-Autonomy current scope): perspective transform pakai **homography matrix**, matriks 3×3 yang mengubah view kamera depan jadi view top-down (bird's eye).

```python
# Empat titik di frame asli (yang kamu kalibrasi, sudut jalan / cone marker)
src = np.float32([
    [x1, y1],  # kiri-atas
    [x2, y2],  # kanan-atas
    [x3, y3],  # kanan-bawah
    [x4, y4],  # kiri-bawah
])

# Empat titik tujuan di top-down (biasanya bujur sangkar)
dst = np.float32([
    [0,     0],
    [w_out, 0],
    [w_out, h_out],
    [0,     h_out],
])

M = cv2.getPerspectiveTransform(src, dst)        # matriks 3×3
warped = cv2.warpPerspective(frame, M, (w_out, h_out))
```

:::tip[Konsep]
`M` hanya bergantung pada **geometri kamera** (sudut pasang, tinggi). Selama kamera tidak digeser, `M` sama untuk semua frame. Jadi hitung **sekali** di `__init__` lalu pakai di tiap call, jangan hitung ulang per-frame, mahal sia-sia.
:::

## Optical flow (opsional, stretch goal)

Untuk versi advanced Safety layer (lihat [Stretch goal](./proyek-mini-autonomy/stretch.md)), kamu butuh tahu **kemana piksel bergerak antar frame**. Itu optical flow.

OpenCV punya dua varian:

- **Dense** (`cv2.calcOpticalFlowFarneback`): flow untuk semua piksel. Mahal, untuk visualisasi.
- **Sparse** (`cv2.calcOpticalFlowPyrLK`, Lucas-Kanade): flow hanya untuk titik yang kamu seed. Murah, real-time.

Workflow sparse:

```python
# Sekali di awal (atau saat YOLO trigger): seed titik di bbox obstacle
roi_gray = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY)
p0 = cv2.goodFeaturesToTrack(
    roi_gray, maxCorners=50, qualityLevel=0.3, minDistance=7
)
# Konversi koordinat lokal ROI ke koordinat frame penuh
p0_full = p0 + np.array([roi_x_offset, roi_y_offset], dtype=np.float32)

# Setiap frame berikutnya:
gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
p1, status, err = cv2.calcOpticalFlowPyrLK(
    self.prev_gray, gray, p0_full, None
)
# p1: posisi baru titik. status: 1 kalau lacak berhasil, 0 kalau hilang.

self.prev_gray = gray   # simpan untuk frame berikutnya
```

:::caution[🔍 Explore]
`p0` dari `goodFeaturesToTrack` punya shape `(N, 1, 2)`. Itu bukan typo, ada dimensi tengah `1`. Pas kamu mau plot atau analisis, kamu perlu reshape atau squeeze.

Kata kunci: "goodFeaturesToTrack output shape" + "numpy squeeze".

Pikirkan: kenapa OpenCV pilih shape itu, dan apa konsekuensinya saat broadcasting? (Hint: konvensi C++ legacy.)
:::

## Threshold, blur, morphology, sanitasi mask

Mask biner dari `inRange` biasanya kotor, ada bintik kecil, lubang di tengah, edge zigzag. Tiga operasi standar untuk membersihkannya:

```python
# Blur ringan supaya threshold tidak kena noise
blurred = cv2.GaussianBlur(frame, (5, 5), 0)

# Setelah inRange, "buka" lalu "tutup" mask
mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
```

- `MORPH_OPEN` = erosi → dilasi. Hapus bintik kecil.
- `MORPH_CLOSE` = dilasi → erosi. Tutup lubang kecil.

Belajarnya cepat: coba di image test, atur ukuran kernel sampai mask terlihat bersih.

## Draw / debug visualization

Selama development, **selalu render debug visualization**. Cara cepat lihat "apakah deteksiku masuk akal":

```python
debug = frame.copy()
for (x, y, w_box, h_box) in cones:
    cv2.rectangle(debug, (x, y), (x+w_box, y+h_box), (0, 255, 0), 2)
cv2.circle(debug, (gate_cx, gate_cy), 8, (0, 0, 255), -1)
cv2.putText(debug, f'err={error:.1f}', (10, 30),
            cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)

# Publish sebagai topic image kedua, biar bisa dilihat di rqt_image_view
debug_msg = self.bridge.cv2_to_imgmsg(debug, encoding='bgr8')
self.pub_debug.publish(debug_msg)
```

:::tip[Konsep]
Jangan pakai `cv2.imshow` di node ROS 2. Itu butuh GUI server (X11), tidak jalan di Pi/Jetson headless, dan bikin debug di hardware menyebalkan. **Publish debug sebagai topic image**, lihat di laptop via `rqt_image_view`. Sekali setup, jalan di mana-mana.
:::

:::note[Checkpoint]
Kamu siap kalau:

1. Tahu BGR vs RGB.
2. Bisa crop ROI + konversi koordinat.
3. Paham workflow threshold HSV → mask → kontur → bounding box.
4. Tahu publish debug image ke topic untuk dilihat di rqt_image_view.
:::

## Lanjut

**[05 - Dasar YOLO](./05-dasar-yolo.md)** untuk deteksi level objek (lebih praktis dari threshold warna untuk cone).
