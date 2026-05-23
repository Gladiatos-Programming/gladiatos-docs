---
title: "Step 3: Bangun Steering layer (GATE)"
sidebar_position: 4
---

# Step 3 - Bangun modul Steering

Tujuan: detect gerbang (orange kiri + blue kanan), hitung titik tengah, keluarkan `angular_z`. Tes isolated dulu di sandbox (sebelum digabung Safety di Step 4).

:::tip[Apa yang akan kamu lakukan]
Mobil F1TENTH pakai **ackermann steering** (roda depan belok, bukan tank). Controller subscribe `/cmd_vel` (`Twist` message) dengan dua nilai penting: `linear.x` (maju, m/s) dan `angular.z` (yaw rate, rad/s).

Tugas modul Steering: lihat frame kamera, identifikasi titik tengah gerbang terdekat (orange kiri + blue kanan), hitung **error** = jarak titik tengah dari center frame, lalu translate ke `angular.z` pakai proportional control: `angular_z = -KP * error`. Sederhana tapi efektif.

Kenapa pakai "titik tengah gerbang", bukan "ikuti satu cone"? Karena dengan dua cone, kamu punya **definisi geometrik** ke mana mobil harus pergi (tengah gerbang). Dengan satu cone, ambigu (lewat kiri atau kanan cone?).
:::

## Output yang diharapkan

```python
def steering_layer(orange_bboxes, blue_bboxes, frame_shape) -> tuple[float, float]:
    """
    Input:  list bbox orange (kiri) dan blue (kanan).
    Output: (linear_x [m/s], angular_z [rad/s]).
    """
```

## Setup sandbox

Kerja di [sandbox/](https://github.com/Ariqmau/f1tenth_cv/tree/main/sandbox) - script Python langsung jalan, tanpa `colcon build`. Infra (ROS subscribers, cv_bridge, debug image) sudah dibuat. Kamu fokus ke logic `steering_layer`.

```bash title="Terminal"
cd ~/dev/f1tenth_cv/sandbox
ls
# mini_autonomy_local.py  ← edit ini
# record_frames.py
# ...
```

## Step 1 - Pair gerbang terdepan

Bayangkan view kamera kamu saat sim jalan:

```
       (frame teratas, langit, jauh)
   . . . . . . . . . . . . . . . . . . .
   .                                   .
   .   o (orange jauh)  b (blue jauh)  .   ← gerbang ke-2
   .                                   .
   .     O (orange      B (blue        .   ← gerbang ke-1 (DEKAT)
   .      dekat)         dekat)        .
   .                                   .
   . . . . . . . . . . . . . . . . . . .
        (frame paling bawah = lantai)
```

Cone gerbang ke-1 (dekat ke mobil) ada di **bawah frame** karena perspektif - semakin dekat objek di depan mobil, semakin rendah posisinya di image. Cone gerbang ke-2 (jauh) ada di atas, lebih kecil.

Insight kunci: dua cone di gerbang yang **sama** punya y2 (bottom bbox) yang **mirip** karena jarak mereka ke mobil sama. Beda dengan cone gerbang berbeda yang y2-nya berbeda jelas.

Strategi paling sederhana:

1. Dari semua orange yang terdeteksi YOLO, ambil yang **y2 paling besar** = orange terdekat ke mobil = orange gerbang depan.
2. Dari semua blue, ambil yang y2 paling besar = blue gerbang depan.
3. Pair → titik tengah `gate_cx = (orange_cx + blue_cx) / 2`.

Saat mobil lewat gerbang 1, kedua cone gerbang 1 keluar frame bareng (orange ke kiri-bawah, blue ke kanan-bawah, lalu hilang). Otomatis cone gerbang 2 yang tadinya kecil di atas jadi `max(y2)` baru → mobil belok ke gerbang 2. **Tidak butuh state machine** "sekarang gerbang ke berapa".

:::tip[Konsep]
**Kenapa bukan euclidean distance?**

Heuristik naive "ambil blue paling dekat (pixel-wise) ke orange terdekat" kelihatan masuk akal tapi punya bug halus. Saat banyak gerbang visible, blue gerbang ke-2 yang **convergence ke center frame** karena perspektif (titik vanishing) bisa terlihat lebih dekat ke orange gerbang ke-1 daripada blue gerbang ke-1 yang melebar ke sisi.

Akibatnya: gate_cx jadi rata-rata antara orange gerbang 1 + blue gerbang 2 = titik aneh, mobil belok ke arah aneh. Sort-by-y2 hindari trap ini karena y2 langsung mengukur "jarak ke mobil" via geometri.
:::

## Step 2 - Implementasi steering_layer

Sekarang implementasi konkret. Di student repo, file `sandbox/mini_autonomy_local.py` belum ada - kamu yang akan bikin. Ambil pola dari [Core Flow](../03-core-flow.md) untuk skeleton (subscribe + publish), lalu fokus ke logic `_gate_center` + `_combined_control` di bawah.

Logic flow yang akan kamu implementasi:

```
on_image(frame)
  ├─ YOLO detect → orange_bbs, blue_bbs (list bbox)
  └─ _combined_control(orange_bbs, blue_bbs, ...)
       ├─ _gate_center(orange_bbs, blue_bbs)  ← bagian utama
       │    ├─ pair orange + blue terdekat (max y2)
       │    └─ return gate_cx (atau None)
       ├─ kalau gate_cx ada:
       │    ├─ error = gate_cx - frame_w/2
       │    ├─ angular_z = -KP * error
       │    └─ return (LINEAR_X, angular_z)
       └─ kalau tidak ada gate: return (LINEAR_X, 0)  ← cruise lurus
  └─ publish /cmd_vel
```

Skeleton yang harus kamu lengkapi:

```python title="sandbox/mini_autonomy_local.py (skeleton)"
KP = 0.005
LINEAR_X = 1.5
ANGULAR_MAX = 0.523

def _gate_center(self, orange_bboxes, blue_bboxes):
    """Return gate_cx (titik tengah pixel) atau None kalau gerbang tidak ditemukan."""
    if not orange_bboxes or not blue_bboxes:
        return None
    
    # TODO(kamu): pair orange & blue terdepan
    # Hint: pakai max(bboxes, key=lambda c: c[3]) untuk y2 terbesar
    orange_chosen = None   # TODO
    blue_chosen = None     # TODO
    
    # TODO(kamu): hitung center x masing-masing, lalu rata-rata
    orange_cx = None       # TODO: (x1 + x2) / 2
    blue_cx = None         # TODO
    gate_cx = None         # TODO: rata-rata
    
    return gate_cx

def _combined_control(self, orange_bboxes, blue_bboxes, yellow_bboxes, frame_w, frame_h):
    """Priority: BRAKE > STEER > CRUISE."""
    # Safety nanti di Step 4. Sekarang skip.
    # if self._yellow_is_close(...): return 0.0, 0.0
    
    gate_cx = self._gate_center(orange_bboxes, blue_bboxes)
    if gate_cx is not None:
        # TODO(kamu): proportional control
        # error = gate_cx - frame_w/2
        # angular_z = -KP * error
        # clip ke ANGULAR_MAX
        angular_z = 0.0   # TODO
        return LINEAR_X, angular_z
    
    # No gate: default cruise lurus
    return LINEAR_X, 0.0
```

Bagian `TODO(kamu)` yang melatih pemahaman. Yang harus kamu pikirkan:

1. **Format bbox**: di sandbox kita pakai tuple `(x1, y1, x2, y2)`. Jadi `c[3]` = y2, `c[0]` = x1, `c[2]` = x2. Verifikasi format di dokumentasi Ultralytics atau print bbox pertama untuk konfirmasi.

2. **Sign convention `angular_z`**: gate_cx di kanan center frame (error positif) → mobil harus belok ke kanan (`angular_z < 0` di ROS yaw convention). Itu kenapa `-KP * error`, bukan `+KP`. Kalau lupa minus, mobil belok ke arah berlawanan dari gerbang.

3. **Clip ke ANGULAR_MAX**: controller ackermann max 0.523 rad/s. Tanpa clip eksplisit, controller akan clip diam-diam - debugging lebih sulit kalau kamu tidak tahu sedang saturated.

Resist langsung buka kunci jawaban - coba 30+ menit dulu sambil baca hint.

## Step 3 - Jalankan

```bash title="Terminal 1 - sim"
ros2 launch TutorialF1tenth cv_practice.launch.py
```

```bash title="Terminal 2 - script"
cd ~/dev/f1tenth_cv/sandbox
python mini_autonomy_local.py /path/to/best.pt
```

```bash title="Terminal 3 - debug"
ros2 run rqt_image_view rqt_image_view /minicv/debug
```

Yang harus terlihat di debug image (publish di `/minicv/debug`):

- **Bbox warna sesuai kelas**: orange (oranye), blue (biru) di tiap cone yang terdeteksi
- **Garis vertikal putih** di tengah frame = center kamera = target ke arah mana mobil harus mengarah
- **Titik merah di bawah** = `gate_cx` (titik tengah gerbang yang dihitung)
- **Garis merah horizontal** dari center frame ke titik merah = visualisasi error pixel

Bayangkan output saat mobil di tengah gerbang dengan sempurna: titik merah tepat di garis putih, garis horizontal hilang (error 0). Saat mobil offset kiri, titik merah ada di kanan garis putih (gerbang terlihat di kanan dari sudut pandang mobil) → mobil harus belok kanan. Sebaliknya.

Sambil mobil jalan, kamu akan lihat titik merah **berpindah halus** dari satu gerbang ke gerbang berikutnya saat mobil lewat gerbang pertama. Itu validasi sort-by-y2 berhasil.

## Step 4 - Tuning KP

`KP = 0.005` tebakan awal. Tune manual:

| Symptom | Fix |
|---|---|
| Mobil belok lambat / tidak nyampe gerbang | Naikkan KP (0.005 → 0.008) |
| Mobil osilasi liar | Turunkan KP (0.005 → 0.003) |
| Mobil putar di tempat | LINEAR_X kelewat kecil atau pair salah |

:::note[Checkpoint]
Step 3 selesai kalau:

1. Debug image tunjukkan bbox + titik gate_cx + garis error.
2. Mobil meliuk kearah gerbang.
3. Mobil berhasil lewati **3 gerbang berturut-turut**.
4. `linear_x` masih konstan (Safety belum aktif).
:::

## Kunci jawaban

<details>
<summary>🔓 Kunci jawaban - buka HANYA jika sudah mentok atau untuk verifikasi</summary>

Full implementasi: [sandbox/mini_autonomy_local.py di solution repo](https://github.com/Ariqmau/f1tenth_cv-solution/blob/main/sandbox/mini_autonomy_local.py).

Excerpt:

```python title="sandbox/mini_autonomy_local.py"
def _gate_center(self, orange_bboxes, blue_bboxes):
    if not orange_bboxes or not blue_bboxes:
        return None
    orange_chosen = max(orange_bboxes, key=lambda c: c[3])
    blue_chosen = max(blue_bboxes, key=lambda c: c[3])
    orange_cx = (orange_chosen[0] + orange_chosen[2]) / 2.0
    blue_cx = (blue_chosen[0] + blue_chosen[2]) / 2.0
    return (orange_cx + blue_cx) / 2.0

def _combined_control(self, orange_bboxes, blue_bboxes, yellow_bboxes, frame_w, frame_h):
    # BRAKE check di Step 4
    gate_cx = self._gate_center(orange_bboxes, blue_bboxes)
    if gate_cx is not None:
        error = gate_cx - frame_w / 2.0
        ang_z = -KP * error
        ang_z = max(-ANGULAR_MAX, min(ANGULAR_MAX, ang_z))
        return LINEAR_X, ang_z
    return LINEAR_X, 0.0
```

**Kenapa begini:**

- `max(bboxes, key=lambda c: c[3])` ambil bbox dengan y2 (index 3) terbesar = paling bawah di frame = terdekat dengan mobil.
- Saat mobil sudah lewat gerbang, kedua cone keluar frame; gerbang berikutnya otomatis jadi `max(y2)` baru. **Tidak butuh state tracking** gerbang ke-berapa.
- Clip `angular_z` ke ±ANGULAR_MAX (0.523 rad/s = batas ackermann). Debugging-friendly.
- Default cruise saat no gate: `return LINEAR_X, 0.0`. Mobil tetap maju lurus, tidak berhenti. Beda dengan pendekatan "stop kalau no gate".

**Edge case**: salah satu cone gerbang occluded → akan pair dengan cone gerbang berikutnya. Gate_cx jadi salah sedikit tapi mobil tetap steer ke arah masuk akal. Acceptable trade-off.

</details>

## Lanjut

**[Step 4: Bangun Safety layer (BRAKE)](./fase-d-safety-layer.md)**.
