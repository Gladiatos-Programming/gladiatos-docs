---
title: "Step 2: Train model sendiri"
sidebar_position: 3
---

# Step 2 - Train YOLOv8n untuk cone sim

Dataset cone sim sudah kami siapkan & label di Roboflow. Tugasmu: train YOLOv8n di Colab, ambil `best.pt`, pakai di sim.

Dataset: [app.roboflow.com/first-tg3el/sim-cone-detection/2](https://app.roboflow.com/first-tg3el/sim-cone-detection/2)

:::tip[Apa yang akan kamu lakukan]
**YOLOv8n** = "YOLO version 8, nano" - model deteksi objek paling kecil (~6 MB), bisa run real-time di CPU. Kamu train dia mengenali 3 kelas cone (orange/blue/yellow) pakai dataset gambar sim yang sudah punya label bbox.

Output: file `best.pt` (PyTorch weights). Nanti `gate_only_local.py` / `mini_autonomy_local.py` load file ini lewat `ultralytics`, kasih image kamera, dapat list bbox + class.

Kenapa Colab? Training butuh GPU. Kalau pakai CPU di VM-mu, 4-8 jam. Colab T4 free → 10-15 menit.
:::

## Main path: train dataset yang sudah ada (Colab)

### 1. Buka Colab + GPU

[colab.research.google.com](https://colab.research.google.com) → **New notebook** → **Runtime → Change runtime type → T4 GPU**.

Verifikasi:

```python title="Colab cell 1"
!nvidia-smi
```

Harus muncul `Tesla T4`.

### 2. Install dependencies

```python title="Colab cell 2"
!pip install -q ultralytics roboflow
```

### 3. Download dataset

Roboflow SDK akan auto-download dataset YOLOv8 format (gambar + label `.txt` per file) + `data.yaml` (path & nama kelas) ke folder Colab. API key wajib karena dataset di workspace private.

Ambil API key dari Roboflow → Settings → API Keys:

```python title="Colab cell 3"
from roboflow import Roboflow

rf = Roboflow(api_key="YOUR_ROBOFLOW_API_KEY")
project = rf.workspace("first-tg3el").project("sim-cone-detection")
version = project.version(2)
dataset = version.download("yolov8")

DATASET_PATH = dataset.location
print(f'DATASET_PATH = {DATASET_PATH}')
```

Output: `DATASET_PATH = /content/Sim-Cone-Detection-2` (case-sensitive di Linux).

### 4. Cek dataset

```python title="Colab cell 4"
!ls {DATASET_PATH}
!cat {DATASET_PATH}/data.yaml
```

Harus muncul `nc: 3` dan `names: ['blue_cone', 'orange_cone', 'yellow_cone']`. Urutan boleh beda, script baca `model.names` langsung.

### 5. Training

Sekarang yang sebenarnya kerja: model `yolov8n.pt` (pre-trained di COCO 80 classes) di-**fine-tune** ke 3 cone class kita. Bukan training dari nol - kita mulai dari weights yang sudah belajar feature umum (edge, shape, texture), tinggal "ajari" dia kenali cone spesifik.

Parameter penting:
- `epochs=120` - jalankan max 120 putaran dataset. `patience=40` = auto-stop kalau mAP50 tidak naik 40 epoch berturut → biasanya berhenti di ~80.
- `imgsz=640` - resize input ke 640x640. Standard YOLO.
- `batch=16` - 16 image per gradient update.
- `fliplr=0.0`, `mixup=0.0` - lihat box "Konsep" di bawah.

```python title="Colab cell 5"
from ultralytics import YOLO

model = YOLO('yolov8n.pt')

results = model.train(
    data=f'{DATASET_PATH}/data.yaml',
    name='mini_autonomy_v1',
    epochs=120,
    imgsz=640,
    batch=16,
    patience=40,
    fliplr=0.0,          # CRITICAL: jangan flip horizontal
    flipud=0.0,
    mosaic=1.0,
    mixup=0.0,
    hsv_h=0.015,
    hsv_s=0.7,
    hsv_v=0.4,
    degrees=5.0,
    translate=0.1,
    scale=0.4,
)
```

Saat training jalan, terminal print per epoch: `box_loss` (akurasi bbox), `cls_loss` (akurasi class), `mAP50` (mean Average Precision). Yang penting: ketiganya **trend ke arah yang benar** (loss turun, mAP naik), bukan flat atau chaotic.

:::tip[Konsep]
**`fliplr=0.0`**: cone class color-asymmetric (orange kiri, blue kanan). Flip horizontal menukar posisi → model belajar salah. Flag ini bug training paling sering.

`mixup=0.0` sama: mix 2 image bisa kabur batas class orange vs yellow.
:::

:::tip[Apa yang sedang model pelajari]
YOLOv8n internalnya CNN dengan 3 output head (bbox regression, objectness, class probability). Selama training, dia "lihat" gambar sim + label ground truth, lalu adjust weight via backpropagation supaya prediksi makin mendekati label.

Untuk cone sim primitif (tanpa tekstur), model akan belajar **fitur sederhana**: warna body + shape kerucut + posisi di lantai. Itu kenapa training cepat dan mAP tinggi - tidak ada complexity (variasi lighting, occlusion, multi-scale) seperti cone real-world.

Saat kamu nanti pakai `best.pt` di sim, model output: untuk tiap "kandidat cone" di image, dia kasih `(x1, y1, x2, y2, confidence, class_id)`. Script kamu nanti filter berdasarkan class name + threshold confidence, lalu logic Steering/Safety pakai bbox itu.
:::

### 6. Cek hasil

Sebelum download `best.pt`, validate hasilnya. Ultralytics auto-generate beberapa visualisasi di `runs/detect/mini_autonomy_v1/`:

- `results.png` - kurva loss + mAP per epoch. Cek loss turun monoton.
- `confusion_matrix.png` - berapa cone yang ke-confuse antar kelas. Diagonal hijau = benar, off-diagonal = salah klasifikasi.
- `val_batch0_pred.jpg` - prediksi model di valid set. Bandingkan dengan `val_batch0_labels.jpg` (ground truth).

```python title="Colab cell 6"
from IPython.display import Image, display

run_dir = 'runs/detect/mini_autonomy_v1'
display(Image(f'{run_dir}/results.png'))
display(Image(f'{run_dir}/confusion_matrix.png'))
display(Image(f'{run_dir}/val_batch0_pred.jpg'))
```

:::note[Checkpoint]
Training OK kalau:
1. Loss curve turun monoton.
2. `mAP50` ≥ 0.85 di valid (cone sim mudah).
3. Confusion matrix diagonal hijau tebal.
4. Prediksi di `val_batch0_pred.jpg` masuk akal.
:::

### 7. Download `best.pt`

```python title="Colab cell 7"
from google.colab import files
files.download('runs/detect/mini_autonomy_v1/weights/best.pt')
```

File ~6 MB ke Downloads.

### 8. Pindahkan ke VM

Shared folder VMware (rekomendasi): copy `best.pt` ke folder shared, muncul di `/mnt/hgfs/<share_name>/best.pt`.

Atau scp dari host:

```powershell title="PowerShell (host)"
scp $HOME\Downloads\best.pt user@<vm_ip>:~/dev/models/
```

### 9. Run di sim

```bash title="Terminal 1 - sim"
ros2 launch TutorialF1tenth cv_practice.launch.py
```

```bash title="Terminal 2 - controller"
cd ~/dev/f1tenth_cv/sandbox
python mini_autonomy_local.py /mnt/hgfs/simdata/best.pt
```

```bash title="Terminal 3 - debug image"
ros2 run rqt_image_view rqt_image_view /minicv/debug
```

Mobil akan jalan maju + follow gerbang. Logic detail di [Step 3 - Steering layer](./fase-c-steering-layer.md) dan [Step 4 - Safety layer](./fase-d-safety-layer.md).

## Optional: capture & label dataset sendiri

Skip kalau pakai dataset yang sudah ada. Baca kalau mau **tambah data** (world configuration baru) atau belajar workflow labeling.

### Capture frame dari sim

Pakai script di `sandbox/` (tidak butuh `ros-humble-image-view` yang sering tidak terinstall):

```bash title="Terminal 1 - sim"
ros2 launch TutorialF1tenth cv_practice.launch.py
```

```bash title="Terminal 2 - drive mobil"
ros2 topic pub /cmd_vel geometry_msgs/msg/Twist '{linear: {x: 0.2}}' --rate 5
# Ctrl+C, ganti command tambah angular.z untuk variasi
```

```bash title="Terminal 3 - record"
cd ~/dev/f1tenth_cv/sandbox
python record_frames.py frames 10     # save tiap 10 frame ke folder frames/
```

3-5 menit driving variatif (lurus, belok, putar) = ~100-200 frame. Pilih yang variatif.

:::tip[Konsep]
**Variety > volume**: 150 frame variatif > 500 frame seragam. Frame seragam bikin model overfit.
:::

### Label di Roboflow

1. Sign up free, buat workspace baru tipe **Object Detection**.
2. Upload frames.
3. Annotate bbox tiap cone. Pakai nama:
   - `orange_cone`
   - `blue_cone`
   - `yellow_cone`

**Box Prompting** untuk speed: Roboflow punya tool SAM-style auto-suggest bbox. Label 10 manual, lalu enable auto-label sisanya + verifikasi. 5-10x lebih cepat.

### Generate & export

Roboflow **Generate** version dengan setting:

| Setting | Value | Why |
|---|---|---|
| Resize | Stretch 640×640 | YOLO input |
| Brightness | ±20% | Robustness |
| Mosaic | ON | Dataset kecil |
| **Horizontal flip** | **OFF** | Swap orange/blue |
| Rotation | ±5° | Roll sedikit |
| Hue | ±10° | Lebih bisa rusak orange↔yellow |
| Split | 80/20/0 | Skip test untuk data kecil |
| Outputs per train image | 3 | Multiply 3x |

**Export Dataset** → **YOLOv8** → download. Pakai di Cell 3 Colab di atas.

## Optional: coba model orang lain

Lihat output model pre-trained dari orang lain di sim-mu? [Step 1 - Coba model hosted](./fase-a-coba-model.md). Path tanpa training, untuk lihat kenapa training sendiri perlu (model trained di cone real bakal struggle di sim primitif).

## Kunci jawaban

Script training reference: [github.com/Ariqmau/f1tenth_cv-solution/blob/main/src/f1tenth_vision_solution/scripts/train_yolo.py](https://github.com/Ariqmau/f1tenth_cv-solution/blob/main/src/f1tenth_vision_solution/scripts/train_yolo.py)

```bash title="Terminal (lokal dengan GPU)"
git clone https://github.com/Ariqmau/f1tenth_cv-solution.git
cd f1tenth_cv-solution/src/f1tenth_vision_solution/scripts
python train_yolo.py --data /path/to/data.yaml --name mini_autonomy_v1
```

## Lanjut

**[Step 3 - Bangun Steering layer](./fase-c-steering-layer.md)**.
