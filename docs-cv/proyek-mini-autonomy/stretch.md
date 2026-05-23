---
title: Stretch goal
sidebar_position: 7
---

# Stretch goal

Selesai Step 5 lebih cepat? Berikut extension yang bisa kamu coba. Opsional, bagus untuk portfolio.

## 1. PID, bukan P-only

Proportional saja jalan, tapi:

- Belokan panjang → mobil "ngintil" di sisi luar.
- Kecepatan tinggi → osilasi.

Tambahkan D (derivative):

```python
angular_z = -KP * error - KD * (error - prev_error) / dt
```

I (integral) jarang berguna di gate-follow (error tidak punya bias konsisten).

## 2. Brake pakai sparse optical flow (Lucas-Kanade)

Versi simple di Step 4 pakai threshold y2 bbox - bagus untuk sim primitif tapi tidak portable (tuning per speed). Versi lebih canggih: sparse optical flow + looming detection.

Konsep: seed `goodFeaturesToTrack` di bbox yellow, track titik feature dengan `cv2.calcOpticalFlowPyrLK` antar frame, hitung `growth = median(d_now / d_init)` dari pusat bbox awal. Growth > 1.20 = obstacle memuai cepat = brake.

Trade-off:
- Plus: time-to-collision proxy, robust ke bbox flicker, threshold lebih portable
- Minus: butuh cone bertekstur (sim polos sering gagal seed), implementasi lebih kompleks

Reference implementation: [github.com/Ariqmau/f1tenth_cv-solution/blob/main/src/f1tenth_vision_solution/f1tenth_vision_solution/ghost_brake.py](https://github.com/Ariqmau/f1tenth_cv-solution/blob/main/src/f1tenth_vision_solution/f1tenth_vision_solution/ghost_brake.py).

## 3. Speed adaptif

`LINEAR_X` konstan tidak realistis. Tambahkan logic:

- Error gerbang besar → perlambat
- Yellow obstacle mulai dekat (sebelum brake threshold) → perlambat
- Clear & lurus → ngebut

```python title="contoh logic"
linear_x = LIN_MAX
linear_x -= SPEED_K_ERROR * abs(error)
linear_x -= SPEED_K_YELLOW * yellow_y2_ratio
linear_x = max(0.0, min(LIN_MAX, linear_x))
```

Lebih halus, mirip real driving.

## 4. Graceful brake (bukan binary)

Sekarang brake binary: `linear_x = 0` atau `LINEAR_X`. Lebih halus:

```python title="contoh logic"
brake_factor = max(0, (yellow_y2_ratio - 0.5) / 0.3)   # 0.5-0.8 mapped 0-1
linear_x = LINEAR_X * (1.0 - min(1.0, brake_factor))
```

Mobil melambat proporsional, bukan rem mendadak.

## 5. Multi-obstacle tracking

Track multiple yellow cone sekaligus. Pakai tracker proper (`SORT`, `ByteTrack`, atau Ultralytics `.track()` instead of `.predict()`) untuk asosiasi ID antar-frame. Brake berdasarkan obstacle paling threat (yang growth-nya naik paling cepat).

## 6. Cross-check dengan LiDAR

Subscribe `/scan`, ambil ranges di front sector. Cross-check:

- Visual dekat + LiDAR dekat → confirm brake
- Visual dekat + LiDAR jauh → kemungkinan false positive visual
- Visual jauh + LiDAR dekat → low-profile obstacle yang YOLO miss → tetap brake

Sensor fusion = gerbang awal robotika serius.

## 7. Tracker antar-inferensi

Saat ini, antara dua inferensi YOLO, kita pakai bbox lama (stale). Pakai LK pada centroid bbox untuk interpolasi posisi → bbox terasa real-time meski YOLO 10 Hz.

## 8. Hardware deploy

**Out of scope tutorial CV** tapi kalau mau coba:

- Export YOLO ke NCNN untuk inference cepat di ARM:
  ```python
  from ultralytics import YOLO
  YOLO('best.pt').export(format='ncnn', imgsz=640)
  ```
- Setup venv di RasPi/Jetson dengan `--system-site-packages` (sama dengan sim).
- Re-tune threshold (jarak kamera fisik beda dengan sim).
- Test di trolley dulu (mobil diangkat) sebelum lapang terbuka.
- Topic remap: `/camera/image_raw → /image_raw` kalau pakai `v4l2_camera_node`.

:::danger
F1TENTH bisa 5 m/s (~18 km/h). Test di lapang terbuka dengan kill switch terjangkau. Bug CV → mobil ngebut nabrak.
:::

## 9. Logging untuk dataset analysis

Setiap brake trigger, simpan: frame, bbox, mode, threshold values. Analisa seminggu run untuk hitung false-positive rate dan tune threshold optimal dari data.

## 10. Visualisasi yang lebih kaya

Debug image tambahan:
- Trail bbox (history posisi gerbang)
- Plot threshold time-series real-time di pojok
- Indicator confidence YOLO per kelas
- Waktu sejak last brake / last gate

Bagus untuk debugging dan demo.

---

Kalau selesaikan ≥3 dari list ini, kamu sudah jauh di luar scope minimum. Bagus untuk highlight di presentasi atau portfolio.

Kembali ke [Konsep](./konsep.md) atau [Troubleshooting](../99-deploy-troubleshooting.md).
