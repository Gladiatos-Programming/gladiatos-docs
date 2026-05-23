---
title: 05 - Dasar YOLO
sidebar_position: 6
---

# 05 - Dasar YOLO

Proyek Mini-Autonomy pakai YOLO untuk deteksi cone. Halaman ini bagi dua: **coba model orang lain** (Roboflow Universe) dulu, lalu **train sendiri** (Ultralytics) kalau tidak cocok.

:::tip[Kenapa YOLO, bukan threshold warna]
Cone orange di sim Gazebo polos - secara teoritis bisa di-deteksi pakai threshold HSV warna saja (lihat 04). Tapi ada beberapa alasan YOLO lebih bagus untuk proyek ini:

1. **Multi-class out-of-the-box**: 1 inference YOLO = 3 class output (orange/blue/yellow). Threshold warna butuh 3 HSV range terpisah + tuning manual.
2. **Robust ke lighting variasi**: kalau eventually pindah ke kamera fisik dengan lighting outdoor, threshold HSV bakal patah. YOLO yang ditraining di data variatif lebih tahan.
3. **Bbox langsung**: YOLO output sudah bbox `(x1, y1, x2, y2) + class + confidence`. Threshold warna butuh `findContours` + `boundingRect` + filter area.
4. **Pattern industry**: 99% mobil otonom & robotika modern pakai DL detection, bukan threshold klasik. Skill transferable.

Trade-off: YOLO butuh training data + GPU. Threshold tidak. Untuk sim kita yang punya 1 dataset siap pakai + Colab free, YOLO menang.
:::

## Kenapa pakai model orang lain dulu

Pemula loncat langsung ke "train sendiri" = boros waktu (label 500 gambar, training, baru sadar idenya tidak jalan). Lebih sehat:

1. **Cari model siap pakai** di Roboflow Universe. Coba di rosbag-mu.
2. Kalau hasilnya OK → stop. Tidak perlu train.
3. Kalau tidak OK (kelas tidak cocok, akurasi rendah) → train sendiri.

Aturan praktis: model orang sudah cukup untuk 60-70% kasus.

## Coba model Roboflow Universe

[Roboflow Universe](https://universe.roboflow.com) host model + dataset gratis. Tiap punya halaman dengan instruksi inferensi.

Pakai SDK:

```python title="snippet test"
from inference_sdk import InferenceHTTPClient

CLIENT = InferenceHTTPClient(
    api_url="https://detect.roboflow.com",
    api_key="API_KEY_KAMU"
)

result = CLIENT.infer(frame, model_id="<workspace>/<model-id>")
for det in result['predictions']:
    cls = det['class']
    conf = det['confidence']
    x, y, w, h = det['x'], det['y'], det['width'], det['height']
    # bbox di format CENTER (x, y), bukan top-left
```

:::caution[🔍 Explore]
Hosted Inference API: tiap frame **dikirim ke server Roboflow** lewat internet. Konsekuensi:

1. Butuh internet (sim aman; hardware lapangan, internet mobile lambat).
2. Latency tinggi (~200-1000 ms per request).
3. Tidak cocok untuk loop kontrol real-time.

Cari cara **inference local** dari weights Roboflow (download `.pt` atau export ke ONNX/NCNN). Wajib untuk control loop real-time.

Dokumentasi: [docs.roboflow.com](https://docs.roboflow.com)
:::

## Train sendiri pakai Ultralytics

Saat model Roboflow tidak cukup:

```bash title="Terminal"
pip install ultralytics
```

### Siapkan dataset

Roboflow juga punya tool labeling. Workflow:

1. Upload frame dari rosbag-mu ke Roboflow.
2. Label box tiap frame (manual, atau auto-prelabel dengan model existing).
3. Generate version → export sebagai **YOLOv8 format**.
4. Download zip, ekstrak. Dapat folder `train/`, `valid/`, `data.yaml`.

Detail lengkap untuk Mini-Autonomy: [Step 2 - Latih model](./proyek-mini-autonomy/fase-b-latih-model.md).

### Training

```python title="train.py"
from ultralytics import YOLO

model = YOLO('yolov8n.pt')   # model kecil, cepat di edge

results = model.train(
    data='path/ke/data.yaml',
    epochs=80,
    imgsz=640,
    batch=16,
    name='my_run_v1',
)
```

Hasil di `runs/detect/my_run_v1/weights/best.pt`.

### Inference local

```python title="snippet inference"
from ultralytics import YOLO

model = YOLO('best.pt')
results = model(frame, verbose=False)

for r in results:
    for box in r.boxes:
        x1, y1, x2, y2 = box.xyxy[0].cpu().numpy()   # top-left, bottom-right
        conf = box.conf[0].item()
        cls_name = model.names[int(box.cls[0].item())]
```

Format `box.xyxy` (top-left + bottom-right) lebih ramah dibanding format Roboflow (center + size).

## Pilih model size

| Model | mAP COCO | Speed | Kapan pakai |
|---|---|---|---|
| `yolov8n` | ~37 | Tercepat | **Default**. Edge & sim. |
| `yolov8s` | ~45 | ~2x lambat | Kalau nano underfitting konsisten. |
| `yolov8m`+ | >50 | Lambat | Jarang untuk edge. |

Untuk tutorial ini, **yolov8n cukup**.

## Trik speed

Resize input saat inference:

```python title="snippet"
results = model(frame, imgsz=320, verbose=False)   # 4x lebih cepat
```

Default `imgsz=640`. Resize ke 320 = inference ~4x cepat, trade-off recall objek kecil. Untuk cone dekat (Mini-Autonomy) aman; objek kecil/jauh perlu tetap 640.

:::caution[🔍 Explore]
Teknik lain: **inference setiap N frame, bukan tiap frame**. Antar inference, pakai cached bbox atau tracker (ByteTrack, optical flow).

Kalau YOLO 10 Hz dan kamera 30 Hz, di 2 frame antar inference, bagaimana tahu posisi cone? (Hint: pakai cached + assume motion smooth.)

Ini pattern yang dipakai di mini_autonomy_local.py (lihat Step 3).
:::

:::note[Checkpoint]
Kamu siap kalau bisa jelaskan:

1. **Kapan pakai Roboflow vs train sendiri?** → coba Roboflow dulu; train kalau tidak cocok.
2. **Beda hosted API vs local inference?** → hosted = via internet lambat; local = di mesin sendiri cepat.
3. **Default model size untuk edge?** → yolov8n.
:::

## Lanjut

Fondasi selesai. Ke **Proyek - F1TENTH Mini-Autonomy**: [Konsep & Tujuan →](./proyek-mini-autonomy/konsep.md).
