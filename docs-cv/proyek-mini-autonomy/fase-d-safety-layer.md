---
title: "Step 4: Bangun Safety layer (BRAKE)"
sidebar_position: 5
---

# Step 4 - Bangun modul Safety (brake)

Tujuan: deteksi cone yellow di depan, brake total kalau sudah cukup dekat. Modul ini layer kedua di node yang sama dengan Steering.

:::tip[Apa yang akan kamu lakukan]
Mobil otonom real punya **safety layer** yang bisa override planner. Misal: planner bilang "belok kanan dengan kecepatan 1.5 m/s", safety bilang "ada obstacle di depan, brake!". Safety menang.

Di proyek kita: Steering (Step 3) terus-menerus output `angular_z` untuk follow gerbang. Safety check apakah ada yellow obstacle yang **sudah cukup dekat**. Kalau ya, override `linear_x = 0` (mobil berhenti). Steering tetap jalan, tapi tidak ada gunanya - mobil sudah diam.

Bagaimana ukur "cukup dekat" tanpa LiDAR/depth sensor? Pakai posisi bbox di image: cone yang dekat ke mobil punya y2 (bottom edge) **mendekati tinggi frame** (cone "merangsek" ke kaki kamera). Threshold `y2 > 60% tinggi frame` jadi sinyal brake yang sederhana tapi reliable.
:::

## Output yang diharapkan

```python
def safety_layer(yellow_bboxes, frame_h) -> bool:
    """
    Input:  list bbox yellow cone + tinggi frame.
    Output: True kalau perlu BRAKE, False kalau aman.
    """
```

Di node final, output ini override `linear_x = 0` saat True.

## Pendekatan: threshold y2 bbox

Geometri kamera dasar: cone yang dekat ke mobil punya proyeksi pixel besar dan posisi **di bawah** image (cone seolah-olah "merangsek" ke kaki kamera). Cone jauh kebalikan - kecil dan di atas frame.

Visualisasi:

```
        (atas frame = far field)
   . . . . . . . . . . . . . . . . . . .
   .                                   .
   .            (yellow jauh,          .
   .             y2 ~ 30%)             .
   .                                   .
   .                                   .
   . . . . . . . . . . . . . . . . . . .  ← line y = 60% (BRAKE threshold)
   .                                   .
   .       Y                           .   ← yellow dekat, y2 ~ 75%
   .       Y                           .       (BRAKE trigger!)
   .       YY                          .
   .       YY                          .
   . . . . . . . . . . . . . . . . . . .
        (bawah frame = near field)
```

Yang kamu lakukan: track `y2` (koordinat bawah bbox yellow) tiap frame. Saat `y2 > 60% × frame_height`, bottom cone sudah melewati garis threshold → trigger brake.

Logic:

```python title="pseudocode"
y2_max = max y2 dari semua yellow_bboxes
y2_ratio = y2_max / frame_height
brake = y2_ratio > THRESHOLD
```

THRESHOLD typical:
- `0.6-0.7` untuk mobil pelan (LINEAR_X ~0.3-0.5)
- `0.5-0.55` untuk mobil ngebut (LINEAR_X ~1.0-1.5) - brake lebih awal karena momentum tinggi

Kenapa beda? Pikirkan stopping distance: mobil bergerak 1.5 m/s, dari command brake sampai benar-benar berhenti tidak instan (ackermann controller butuh deceleration time). Threshold lebih kecil = brake lebih awal di image = mobil sudah berhenti sebelum sempat tabrak cone fisik.

:::tip[Konsep]
**Kenapa bukan optical flow looming?**

Looming (rate of expansion via optical flow) lebih elegant dan memberi sinyal "time-to-collision" yang independent dari speed. Tapi di sim primitif kita, cone polos tanpa tekstur bikin `goodFeaturesToTrack` sering gagal seed atau LK points lompat ke posisi random → growth ratio meledak ke nilai aneh (>2 atau bahkan >5).

Threshold y2 sederhana lebih robust di sim ini. Untuk cone real-world dengan tekstur kompetisi, optical flow akan jauh lebih baik. Trade-off pragmatis untuk Step 4.
:::

## Implementasi simple

```python title="bagian dari mini_autonomy_local.py"
BRAKE_Y2_THRESHOLD_RATIO = 0.6   # tune sesuai LINEAR_X

def _yellow_is_close(self, yellow_bboxes, frame_h):
    if not yellow_bboxes:
        return False
    y2_max = max(bb[3] for bb in yellow_bboxes)
    return y2_max > BRAKE_Y2_THRESHOLD_RATIO * frame_h
```

Yang harus kamu pahami:

- **`bb[3]`** = y2 (asumsi format tuple `(x1, y1, x2, y2)`). Index 0=x1, 1=y1, 2=x2, 3=y2.
- **`max(bb[3] for bb in yellow_bboxes)`** = ambil y2 paling besar dari semua yellow yang terdeteksi. Kalau ada multiple yellow visible, fokus ke yang paling dekat (y2 paling besar = paling bawah di frame).
- **`if not yellow_bboxes: return False`** = guard clause. Tidak ada yellow → tidak alasan brake.
- **Multiply oleh `frame_h`**: threshold disimpan sebagai ratio (0.0-1.0) supaya portable ke resolusi kamera berbeda.

Pakai di decision tree:

```python title="bagian dari mini_autonomy_local.py"
def _combined_control(self, orange_bboxes, blue_bboxes, yellow_bboxes, frame_w, frame_h):
    # Priority: BRAKE > STEER > CRUISE
    if self._yellow_is_close(yellow_bboxes, frame_h):
        return 0.0, 0.0
    
    gate_cx = self._gate_center(orange_bboxes, blue_bboxes)
    if gate_cx is not None:
        error = gate_cx - frame_w / 2.0
        angular_z = max(-ANGULAR_MAX, min(ANGULAR_MAX, -KP * error))
        return LINEAR_X, angular_z
    
    # No gate, no obstacle: cruise lurus
    return LINEAR_X, 0.0
```

:::caution[🔍 Explore]
Logic ini bisa brake di yellow yang **di pinggir lintasan** (bukan menghalangi mobil). Tambah filter posisi x: hanya trigger brake kalau yellow center x dekat tengah frame.

Hint: `xc_yellow = (bb[0] + bb[2]) / 2` dan cek `abs(xc_yellow - frame_w/2) < frame_w * 0.3` (yellow di 30% area tengah).
:::

## Step 1 - Test threshold

Sebelum gabung dengan Steering, test threshold sendiri. Set `LINEAR_X = 0.3` dulu, threshold 0.6, jalan ke yellow:

```bash title="Terminal"
cd ~/dev/f1tenth_cv/sandbox
python mini_autonomy_local.py /path/to/best.pt
```

Lihat log saat dekat yellow. Mobil harus berhenti tepat sebelum tabrak.

## Step 2 - Tuning sesuai speed

| LINEAR_X | THRESHOLD recommended |
|---|---|
| 0.3 m/s | 0.7-0.8 (brake telat OK, mobil pelan) |
| 0.8 m/s | 0.6 |
| 1.5 m/s | 0.5-0.55 (brake awal, mobil cepat) |

Logic: makin cepat mobil, makin awal harus brake → makin kecil threshold.

## Step 3 - Hysteresis (opsional, untuk kurangi chattering)

YOLO bbox kadang flicker → y2 turun naik di sekitar threshold → brake on/off cepat. Fix:

```python title="bagian dari node Python"
BRAKE_ON_RATIO = 0.6
BRAKE_OFF_RATIO = 0.5    # release di threshold lebih longgar
BRAKE_HOLD_S = 0.5       # minimum tahan brake

def __init__(self, ...):
    ...
    self.brake_active = False
    self.last_brake_t = 0.0

def _yellow_is_close(self, yellow_bboxes, frame_h):
    now = time.time()
    y2_max = max((bb[3] for bb in yellow_bboxes), default=0)
    y2_ratio = y2_max / frame_h if frame_h > 0 else 0.0
    
    if self.brake_active:
        if now - self.last_brake_t < BRAKE_HOLD_S:
            return True
        if y2_ratio < BRAKE_OFF_RATIO:
            self.brake_active = False
            return False
        return True
    else:
        if y2_ratio > BRAKE_ON_RATIO:
            self.brake_active = True
            self.last_brake_t = now
            return True
        return False
```

Kalau brake masih chatter, naikkan `BRAKE_HOLD_S` ke 1.0.

## Debug visualisasi

Tuning threshold tanpa visualisasi = guess-and-check yang menyiksa. Render garis threshold di debug image:

```python title="bagian dari _publish_debug"
brake_line_y = int(BRAKE_Y2_THRESHOLD_RATIO * h)
cv2.line(debug, (0, brake_line_y), (w, brake_line_y), (0, 255, 255), 1)
```

Yang akan kamu lihat di `/minicv/debug`:

```
        (atas frame)
   . . . . . . . . . . . . . . . . . . .
   .                                   .
   .                                   .
   .          (yellow jauh,            .
   .           bbox kecil di atas)     .
   .  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  ← garis kuning (BRAKE_ON line)
   .                                   .
   .         ┌────────┐                .
   .         │   Y    │   ← bbox       .
   .         │        │     yellow     .
   .         │   ↓    │   dekat,       .
   .         └────────┘   bottom       .
   .                      lewati garis .
   . . . . . . . . . . . . . . . . . . .
        (bawah frame)
```

Saat bbox yellow **bottom edge-nya turun lewat garis kuning** → trigger brake. Visual cue sangat membantu saat tuning - kamu bisa lihat persisnya bagaimana threshold relate ke posisi cone fisik di sim.

Pas drive mobil mendekati yellow obstacle:
1. Mobil masih jauh → bbox yellow ada di atas garis → status `CRUISE/STEER`, mobil jalan.
2. Mobil mendekat → bbox bergerak ke bawah, masih di atas garis → tetap jalan.
3. Mobil sangat dekat → bbox bottom **menyentuh garis** → status `BRAKE`, mobil berhenti.

Kalau di sim mobil masih nabrak sebelum brake → garis kuning terlalu rendah (threshold terlalu tinggi). Naikkan garis (kecilkan threshold). Sebaliknya kalau brake terlalu jauh dari obstacle.

:::note[Checkpoint]
Step 4 selesai kalau:

1. Tidak ada yellow di view → mobil jalan terus (CRUISE/STEER).
2. Yellow jauh terlihat → mobil tetap jalan.
3. Yellow mendekat → mobil brake **tepat sebelum tabrak**.
4. Setelah brake, kalau yellow tetap di view, mobil tetap diam (atau chatter ringan kalau tanpa hysteresis).
:::

## Kunci jawaban

<details>
<summary>🔓 Kunci jawaban - buka HANYA jika sudah mentok atau untuk verifikasi</summary>

Full implementasi gabungan Steering + Safety ada di:

[github.com/Ariqmau/f1tenth_cv-solution/blob/main/sandbox/mini_autonomy_local.py](https://github.com/Ariqmau/f1tenth_cv-solution/blob/main/sandbox/mini_autonomy_local.py)

Versi minimal (tanpa hysteresis):

```python title="sandbox/mini_autonomy_local.py (excerpt)"
BRAKE_Y2_THRESHOLD_RATIO = 0.6

def _yellow_is_close(self, yellow_bboxes, frame_h):
    if not yellow_bboxes:
        return False
    y2_max = max(bb[3] for bb in yellow_bboxes)
    return y2_max > BRAKE_Y2_THRESHOLD_RATIO * frame_h

def _combined_control(self, orange_bboxes, blue_bboxes, yellow_bboxes, frame_w, frame_h):
    if self._yellow_is_close(yellow_bboxes, frame_h):
        self.last_mode = 'BRAKE'
        return 0.0, 0.0
    
    gate_cx = self._gate_center(orange_bboxes, blue_bboxes)
    if gate_cx is not None:
        self.last_mode = 'STEER'
        error = gate_cx - frame_w / 2.0
        ang_z = max(-ANGULAR_MAX, min(ANGULAR_MAX, -KP * error))
        return LINEAR_X, ang_z
    
    self.last_mode = 'CRUISE'
    return LINEAR_X, 0.0
```

**Kenapa simple bukan optical flow**: cone polos sim primitif tidak punya cukup tekstur untuk `goodFeaturesToTrack`. LK points lompat → growth ratio meledak. Threshold y2 langsung mengukur sinyal yang reliable (cone dekat = bbox bottom di bawah frame).

Trade-off: threshold harus di-tune per speed. Tidak ada notion "time-to-collision" yang elegan.

</details>

## Lanjut

**[Step 5: Integrasi keduanya jadi 1 node ROS](./fase-e-integrasi-sim.md)**.
