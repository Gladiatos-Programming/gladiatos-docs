---
title: Konsep & Tujuan
sidebar_position: 1
---

# Proyek - F1TENTH Mini-Autonomy

## Premise

Mobil F1TENTH di lintasan. Sepanjang jalur ada **pasangan cone** (orange kiri + blue kanan) yang membentuk gerbang, dan kadang ada **obstacle yellow** di tengah lintasan. Tugas mobil: navigasi lewat gerbang otomatis, rem darurat saat obstacle muncul.

Autonomy stack mini: ada **steering** (planner) dan **safety** (brake yang override planner).

:::tip[Apa yang akan kamu bangun]
Akhir proyek: mobil otomatis lewati 4 gerbang lalu rem di depan obstacle, **tanpa input manusia**. Cuma kamera yang dipakai untuk decision (LiDAR & odometry ada di sim tapi tidak kita gunakan di tutorial ini).

Pipeline: **Kamera frame → YOLO detect cone → logic Steering + Safety → /cmd_vel → controller ackermann → mobil bergerak**. Tiap step ada Step di tutorial yang melatih kamu bangun sendiri.

Yang non-trivial:
1. **Bagaimana tahu "ini gerbang ke-1 vs gerbang ke-2"?** Banyak cone visible berbarengan. Trik sort-by-y2 di Step 3.
2. **Bagaimana brake tanpa LiDAR?** Cuma kamera RGB. Threshold y2 bbox di Step 4.
3. **Bagaimana gabungkan tanpa conflict?** Priority decision tree, Safety menang. Step 5.
:::

## Dua modul, satu mobil

```
┌─────────────────────────────────────┐
│           Frame kamera               │
└──────────────┬──────────────────────┘
               │
       ┌───────┴────────┐
       ▼                ▼
┌──────────────┐  ┌─────────────────┐
│ Steering     │  │ Safety          │
│ (orange+blue │  │ (yellow cone,   │
│  cone gate)  │  │  brake bbox)    │
└──────┬───────┘  └────────┬────────┘
       │                   │
       │ (lin_x, ang_z)    │ brake_active?
       │                   │
       ▼                   ▼
   ┌─────────────────────────────┐
   │ Final decision:             │
   │  if brake → linear_x = 0    │
   │  else → pass through        │
   └──────────────┬──────────────┘
                  │
                  ▼ Twist
              /cmd_vel
```

**Steering**: detect orange+blue cone, pair gerbang, hitung titik tengah, proportional control → mobil meliuk lewat gerbang.

**Safety**: detect yellow cone, kalau bbox bottom (y2) sudah melewati threshold tinggi frame → brake total. Threshold y2 simple, robust di sim primitif.

**Combine**: Safety menang. Kalau brake aktif `linear_x = 0`; selain itu pakai output Steering.

## Konvensi warna cone

```
Orange (kiri) ← gerbang → Blue (kanan)
                │
                │ jalan ke depan
                ▼
              Yellow ← obstacle (brake)
```

Sama dengan F1TENTH racing & Formula Student Driverless. Skill transferable ke kompetisi nyata.

:::tip[Konsep]
**Kenapa satu YOLO multi-class, bukan dua model terpisah?**

1 inference per frame, 3 kelas keluar bareng. Filter `class == 'orange'` untuk gerbang kiri, `'blue'` untuk kanan, `'yellow'` untuk obstacle. Lebih cepat, lebih sederhana.
:::

## Sim

```bash title="Terminal"
ros2 launch TutorialF1tenth cv_practice.launch.py
```

World `cv_practice.world` isinya:

| Object | Class | Posisi | Fungsi |
|---|---|---|---|
| 4 cone orange | `orange_cone` | x=2,3.5,5,6.5 (y > 0) | Gerbang kiri |
| 4 cone blue | `blue_cone` | x=2,3.5,5,6.5 (y < 0) | Gerbang kanan |
| 1 cone yellow | `yellow_cone` | x=8, y=0 | Obstacle |

Mobil spawn di (0, 0), menghadap +X. Drive maju → lewat 4 gerbang → ketemu obstacle → rem.

## Yang kamu bangun

Sebuah **node Python** dengan dua layer + decision tree:

```python
def custom_process(self, frame):
    # 1. YOLO 3-class inference (cached every N frames)
    detections = self.detect_cones(frame)
    orange_bbs = [d for d in detections if d.cls == 'orange_cone']
    blue_bbs   = [d for d in detections if d.cls == 'blue_cone']
    yellow_bbs = [d for d in detections if d.cls == 'yellow_cone']

    # 2. Decision tree: BRAKE > STEER > CRUISE
    if self.yellow_is_close(yellow_bbs):
        return 0.0, 0.0   # BRAKE
    gate_cx = self.gate_center(orange_bbs, blue_bbs)
    if gate_cx is not None:
        return LINEAR_X, self.steering_from(gate_cx)   # STEER
    return LINEAR_X, 0.0   # CRUISE (default jalan terus)
```

State antar-frame disimpan di `self.` (cache YOLO antar inference, dst.). Lihat [Core Flow](../03-core-flow.md) untuk pattern.

## Apa yang BUKAN tujuan

- **Bukan**: lap racing dengan optimization racing line (itu LiDAR + motion planner)
- **Bukan**: deteksi cone tak terbatas warna / model multi-shape
- **Bukan**: avoidance (steering around obstacle). Cukup **stop**
- **Bukan**: hardware deploy. Fokus sim

## Alur belajar

| Step | Halaman | Apa yang kamu lakukan |
|---|---|---|
| 1 (opsional) | [Coba model orang lain](./fase-a-coba-model.md) | Test YOLO pretrained / Roboflow workflow di sim. Rasakan domain gap. |
| 2 | [Latih model](./fase-b-latih-model.md) | Train YOLOv8n di Colab pakai dataset Roboflow yang sudah disiapkan. |
| 3 | [Steering layer](./fase-c-steering-layer.md) | Pair orange+blue, hitung gate_cx, proportional control. |
| 4 | [Safety layer](./fase-d-safety-layer.md) | Threshold y2 yellow → brake. |
| 5 | [Integrasi ke package ROS](./fase-e-integrasi-sim.md) | Pindahkan dari sandbox ke proper ROS package. |
| Stretch | [Extension](./stretch.md) | Hardware path, optical flow, dll. Opsional. |

## Resource

- Dataset Roboflow: [app.roboflow.com/first-tg3el/sim-cone-detection/2](https://app.roboflow.com/first-tg3el/sim-cone-detection/2)
- Ultralytics YOLOv8 docs: [docs.ultralytics.com](https://docs.ultralytics.com)
- Kunci jawaban: [github.com/Ariqmau/f1tenth_cv-solution](https://github.com/Ariqmau/f1tenth_cv-solution)

Mulai → [Step 1: Coba model orang lain](./fase-a-coba-model.md) atau langsung ke [Step 2: Latih model](./fase-b-latih-model.md).
