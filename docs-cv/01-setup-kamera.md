---
title: 01 - Setup Kamera
sidebar_position: 2
---

# 01 - Setup Kamera

Sebelum coding apa-apa, kamu harus paham **dari mana stream kamera datang**. Node CV-mu subscribe `/camera/image_raw`, tapi siapa yang publish topic itu? Dua opsi:

Dua sumber kamera untuk tutorial ini:

| Jalur | Sumber | Kapan pakai |
|---|---|---|
| **A** | Sim Gazebo langsung | Test interaksi mobil + kamera + control loop. End-to-end. |
| **B** | `ros2 bag` (rekam sekali, replay) | Iterasi logika CV. Deterministik, tidak perlu restart sim. |

Hardware (USB webcam) di luar scope tutorial. Lihat [Stretch goal](./proyek-mini-autonomy/stretch.md) kalau penasaran.

## Jalur A - Sim Gazebo

Saat sim jalan, kamera virtual di URDF mobil publish frame 30 Hz ke Gazebo. Bridge `ros_gz_bridge` (sudah di-setup di launch file) terjemahkan ke topic ROS `/camera/image_raw`. Node CV-mu subscribe topic itu seperti subscribe dari kamera fisik manapun.

Launch:

```bash title="Terminal"
ros2 launch TutorialF1tenth cv_practice.launch.py
```

Yang sudah include:
- World `cv_practice.world` (4 gerbang cone + 1 yellow obstacle)
- Bridge kamera GZ → ROS 2 (`/camera/image_raw`)
- Bridge `/clock`, `/scan`, `/odom`, `/tf`
- Controller ackermann

Cek:

```bash title="Terminal"
ros2 topic list | grep -E "camera|cmd_vel|scan"
ros2 topic hz /camera/image_raw
# Harus ~30 Hz
```

## Jalur B - rosbag (paling sering kepakai)

`ros2 bag` = perekam topic ROS bawaan. Workflow: rekam sekali saat sim jalan (semua message di topic yang dipilih ter-save ke file `.mcap`), lalu replay kapan saja. Saat replay, topic muncul di ROS persis seperti aslinya - node CV-mu tidak peduli sumbernya rekaman atau sim langsung.

Rekam sekali saat sim jalan:

```bash title="Terminal"
ros2 bag record /camera/image_raw -o sim_camera_$(date +%Y%m%d)
```

Drive mobil 2-3 menit dengan variasi posisi (`ros2 topic pub /cmd_vel ...`). Ctrl+C untuk stop.

Replay sebanyak yang kamu mau:

```bash title="Terminal"
ros2 bag play sim_camera_20260519 --loop
```

Selama play, topic `/camera/image_raw` ada di ROS persis seperti aslinya. Node CV-mu tidak peduli sumbernya bag atau sim.

:::tip[Konsep]
**Kenapa rosbag favorit?** Hapus dua sumber noise sekaligus: variabilitas lingkungan sim + reliability sim. Kalau hari ini hasilmu beda dengan kemarin, pasti karena kode, bukan dunianya berubah. Superpower untuk debugging.
:::

:::note[Checkpoint]
Saat `ros2 bag play --loop` jalan, di terminal lain:

```bash title="Terminal"
ros2 topic hz /camera/image_raw                                # ~30 Hz
ros2 run rqt_image_view rqt_image_view /camera/image_raw       # visual
```

Kalau loop smooth, kamu siap kerja offline.
:::

## Workflow efisien

Kombinasi A + B:

1. **Sekali**: launch sim, drive mobil ke berbagai posisi, rekam rosbag 2-3 menit cover semua skenario (gerbang dari berbagai jarak, obstacle, dst.).
2. **Iterasi cepat**: matikan sim, `ros2 bag play --loop`, coding node CV sambil bag terus replay.
3. **Test final**: balik ke sim untuk verify full loop kamera → CV → kontrol → mobil bergerak.

Iterasi #2 jauh lebih cepat (~2 detik replay vs ~30 detik restart sim).

## Lanjut

**[02 - Lesson 0: Mata Mobil](./02-lesson-0-bridge-kamera.md)**.
