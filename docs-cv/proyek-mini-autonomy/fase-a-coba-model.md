---
title: "Step 1 (opsional): Coba model orang lain"
sidebar_position: 2
---

# Step 1 - Coba model orang lain (opsional)

**Opsional**. Skip kalau langsung ke Step 2 (training). Baca kalau mau rasakan **domain gap** antara model pretrained di cone real-world vs cone primitif di sim.

:::tip[Apa yang akan kamu pelajari]
Ada model deteksi cone yang sudah dilatih oleh tim Formula Student Driverless di **cone real-world**. Kelihatannya cocok untuk sim kita (sama-sama 3 warna orange/blue/yellow). Tapi belum tentu. Cone real punya texture, stripe, lighting outdoor; cone sim Gazebo polos dan lighting konstan.

Step 1 = jalankan model itu di stream kamera sim kita, lihat berapa banyak yang ke-deteksi dengan benar. **Hampir pasti recall-nya jelek** - itu yang disebut "domain gap". Setelah rasakan, kamu paham kenapa Step 2 (train sendiri di gambar sim) perlu. Bukan paranoia, ada bukti.
:::

## Dataset yang dipakai

[**cone-detector-zruok**](https://universe.roboflow.com/fsbdriverless/cone-detector-zruok) - dataset Formula Student Driverless 5 kelas. Kita pakai 3 saja: `orange_cone`, `blue_cone`, `yellow_cone`.

| Class | Maknanya | Ada di sim? |
|---|---|---|
| `orange_cone` | Cone oranye standar | ✅ gerbang kiri |
| `blue_cone` | Cone biru standar | ✅ gerbang kanan |
| `yellow_cone` | Cone kuning | ✅ obstacle |
| `large_orange_cone` | Cone besar | ❌ (kadang model salah klasifikasi) |
| `unknown_cone` | Unklasifikasi | ❌ |

## Konvensi warna FSAE

Dataset ini dilatih di cone real-world FSAE:

| Class | Body | Stripe |
|---|---|---|
| `blue_cone` | Biru | Putih |
| `yellow_cone` | Kuning | **Hitam** |
| `orange_cone` | Red-orange | Putih |

Sim `cv_practice.world` mengikuti konvensi: orange/blue stripe putih, yellow stripe hitam. Kalau kamu modifikasi world ganti warna stripe ke yang berbeda → recall model drop drastis (out-of-distribution).

## Setup API key

[Roboflow](https://roboflow.com) → Settings → API Keys → copy. Set env var supaya tidak commit ke git:

```bash title="Terminal"
export ROBOFLOW_API_KEY="your_key_here"
```

Atau tambahkan di `~/.bashrc`.

## Cara cepat: pakai script sandbox

Ada script siap pakai: [`sandbox/test_roboflow_workflow.py`](https://github.com/Ariqmau/f1tenth_cv-solution/blob/main/sandbox/test_roboflow_workflow.py). Subscribe `/camera/image_raw`, panggil Roboflow workflow setiap 10 frame, publish `/minicv/debug` dengan bbox cached (bbox tetap terlihat antara inference frame).

```bash title="Terminal"
source ~/venvs/cv/bin/activate
pip install inference-sdk
```

```bash title="Terminal 1 - sim"
ros2 launch TutorialF1tenth cv_practice.launch.py
```

```bash title="Terminal 2 - drive mobil pelan"
ros2 topic pub /cmd_vel geometry_msgs/msg/Twist '{linear: {x: 0.3}}' --rate 10
```

```bash title="Terminal 3 - workflow test"
cd ~/dev/f1tenth_cv/sandbox
python test_roboflow_workflow.py
```

```bash title="Terminal 4 - debug image"
ros2 run rqt_image_view rqt_image_view /minicv/debug
```

Tunggu beberapa detik, bbox per kelas (dengan warna berbeda) akan muncul di debug image. Log terminal:

```
frame=10 det=12 classes={'blue_cone': 3, 'large_orange_cone': 6, 'unknown_cone': 3} infer=990ms
```

## Yang harus kamu observasi

1. **Recall**: berapa cone yang terdeteksi vs yang visible?
2. **Class confusion**: orange di sim → dideteksi sebagai `orange_cone` atau `large_orange_cone`?
3. **False positive**: ada yang dideteksi cone padahal bukan?
4. **Confidence**: rata-rata berapa? (kalau < 0.5, retrain perlu)

:::tip[Konsep]
**Domain gap**: model dilatih di cone real-world (textured, varied lighting outdoor), ditest di cone primitif sim (polos, lighting konstan). Recall drop karena out-of-distribution. Bukan bug, kenyataan ML. Solusi: retrain di domain target → [Step 2](./fase-b-latih-model.md).
:::

:::tip[Konsep]
**Debugging visibility**: render & log SEMUA kelas dulu, jangan langsung filter. Kalau cuma filter ke 3 kelas yang kamu mau, kamu tidak tahu kenapa orange tidak terdeteksi (mungkin dideteksi sebagai `large_orange_cone` semua).
:::

## Latency Roboflow hosted

Hosted API ~1 detik per call. Tidak workable untuk control loop real-time. Untuk Step 3-5 nanti kita pindah ke inference local. Step 1 ini cuma untuk eksperimen / lihat output, bukan untuk kontrol.

## Decision point

Setelah lihat hasil:

- **Model cukup?** → langsung pakai, skip Step 2. (Jarang untuk sim primitif kita.)
- **Model kurang?** → Lanjut [Step 2: Train sendiri](./fase-b-latih-model.md). 90% kasus.

:::note[Checkpoint]
Step 1 selesai kalau kamu:
1. Sudah jalankan workflow di sim ≥ 10 frame.
2. Tulis observasi recall/class-confusion.
3. Decision: retrain atau pakai apa adanya.
:::

## Lanjut

**[Step 2: Latih model sendiri](./fase-b-latih-model.md)**.
