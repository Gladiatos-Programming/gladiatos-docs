---
title: 00 - Pengantar
sidebar_position: 1
---

# 00 - Pengantar

Selamat datang. Tutorial CV ini akan bawa kamu dari nol sampai mobil F1TENTH bisa **navigasi otomatis lewat gerbang + brake darurat di obstacle** - semua di sim Gazebo.

Beginilah tampilan sim yang akan kamu kerjakan:

![Tampilan sim Gazebo cv_practice saat pertama launch - lantai abu-abu, dinding merah, 4 pasang cone gerbang orange+blue, 1 cone yellow obstacle, mobil F1TENTH di tengah lintasan](/img/cv/gazebo-first-launch.png)

Mobil spawn di kiri menghadap +X. Misi: lewati 4 gerbang (orange = kiri, blue = kanan), lalu rem otomatis saat ketemu cone yellow di ujung lintasan.

## Sudah setup workspace?

Belum? Langsung ke **[0 - Setup awal workspace](./0-setup-workspace.md)** dulu.

## Yang akan kamu kerjakan: F1TENTH Mini-Autonomy

Satu proyek unified, dua modul yang akhirnya jadi satu node:

1. **Steering** (GATE-RUNNER): detect orange (kiri) + blue (kanan) cone, hitung titik tengah, kontrol angular_z → mobil meliuk lewat gerbang.
2. **Safety** (BRAKE): detect yellow cone obstacle, brake total kalau cone sudah cukup dekat → override `linear_x = 0`.

**Demo akhir**: mobil drive otomatis lewat 4 gerbang, lalu rem di obstacle.

```
   [Steering: orange + blue → angular]
                  +
   [Safety: yellow + bbox threshold → brake override]
                  ↓
              [Final cmd_vel]
```

:::tip[Konsep]
**Kenapa unified, bukan 2 proyek terpisah?**

Real autonomy stack selalu **layered**: planner di atas, safety di bawah. Tutorial ini ngajar pattern itu sejak awal.
:::

## Yang sudah siap di repo

Workspace `f1tenth_cv` ini sudah punya:

- Sim Gazebo + ROS 2 Humble (launch via `ros2 launch TutorialF1tenth cv_practice.launch.py`).
- LiDAR di topic `/scan`.
- Controller ackermann (publish `Twist` ke `/cmd_vel`).
- Kamera ZED ter-mount di URDF, sudah di-bridge ke ROS 2 (`/camera/image_raw`).
- World `cv_practice.world` dengan 4 pasang cone orange+blue (gerbang) + 1 yellow (obstacle).

Yang kamu kerjakan: bikin script Python di `sandbox/` atau package baru di `src/` untuk node mini-autonomy-mu. Jangan modify `TutorialF1tenth` (kecuali untuk eksperimen di Lesson 0).

## Struktur repo

```
f1tenth_cv/
├── src/
│   └── TutorialF1tenth/         # Sim infrastructure (jangan modify, untuk pelajaran saja)
│       ├── launch/cv_practice.launch.py
│       ├── urdf/racecar.xacro
│       ├── worlds/cv_practice.world
│       └── config/f1tenth_controllers.yaml
├── sandbox/                      # Script eksperimen Python (kamu pakai ini)
│   ├── record_frames.py         # capture frame untuk dataset
│   └── ...
└── ...
```

Kunci jawaban (solution package + script final) di repo terpisah: [github.com/Ariqmau/f1tenth_cv-solution](https://github.com/Ariqmau/f1tenth_cv-solution).

## F1TENTH resmi vs repo ini

[F1TENTH resmi](https://f1tenth.org) (UPenn) punya simulator gratis [f1tenth_gym](https://github.com/f1tenth/f1tenth_gym) - bagus untuk SLAM/motion planning berbasis LiDAR, tapi **2D dan LiDAR-only, tidak ada kamera**.

Tim kamu fokus Computer Vision, jadi pakai repo custom ini yang punya Gazebo 3D + kamera. Konvensi warna cone (orange/blue/yellow) mengikuti F1TENTH racing & Formula Student Driverless real. Skill transferable.

Materi F1TENTH resmi tetap berguna untuk LiDAR-based racing (pure pursuit, gap follow). Pelengkap, bukan pengganti.

## Peta belajar

| Halaman | Yang kamu dapat |
|---|---|
| **0 - Setup workspace** | Clone, install ROS, build, venv. Wajib pertama. |
| **00** (kamu di sini) | Konteks, peta, alasan. |
| **01 - Setup kamera** | Dua jalur testing: sim langsung + rosbag. |
| **02 - Lesson 0: Mata mobil** | Baca + pahami camera bridge GZ ↔ ROS 2. |
| **03 - Core Flow** | Anatomi node CV. Pitfall: state antar-frame. |
| **04 - Dasar OpenCV** | Grayscale, ROI, kontur, optical flow. |
| **05 - Dasar YOLO** | Coba model orang + train sendiri. |
| **Konsep & Tujuan** | Framing Mini-Autonomy. |
| **Step 1: Coba model** (opsional) | Roboflow workflow di sim. |
| **Step 2: Latih model** | Colab + dataset Roboflow yang sudah disiapkan. |
| **Step 3: Steering layer** | Pair gerbang, proportional control. |
| **Step 4: Safety layer** | Threshold y2 yellow → brake. |
| **Step 5: Integrasi package ROS** | Sandbox → proper package. |
| **Stretch** | Extensions opsional (PID, optical flow, LiDAR fusion). |
| **99 - Troubleshooting** | Error & solusi. |

## Apa yang TIDAK diajarkan

- **SLAM & motion planning**: domain LiDAR, lihat [courses.f1tenth.org](https://courses.f1tenth.org).
- **Hardware setup mobil**: tim mekanik & elektronik.
- **Deep learning dari nol**: pakai YOLO siap pakai.
- **Deploy ke hardware** detail: di luar scope, lihat [Stretch goal](./proyek-mini-autonomy/stretch.md).

## Mulai

Lanjut ke **[01 - Setup Kamera](./01-setup-kamera.md)**.
