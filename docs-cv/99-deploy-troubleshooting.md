---
title: 99 - Troubleshooting
sidebar_position: 99
---

# 99 - Troubleshooting

Error & solusi yang sering muncul di sim & training. Cari berdasarkan symptom.

## Setup & build

### `colcon: command not found`

Dua kemungkinan:

1. ROS belum di-source. Cek `~/.bashrc` punya `source /opt/ros/humble/setup.bash`.
2. `colcon` belum terinstall:

```bash title="Terminal"
sudo apt install -y python3-colcon-common-extensions
```

### `ModuleNotFoundError: No module named 'xacro'` (atau `rclpy`, `cv_bridge`)

Venv dibuat tanpa `--system-site-packages`. Recreate:

```bash title="Terminal"
deactivate
rm -rf ~/venvs/cv
python3 -m venv ~/venvs/cv --system-site-packages
source ~/venvs/cv/bin/activate
pip install "numpy<2" ultralytics opencv-python requests inference-sdk
```

### `_ARRAY_API not found` / segfault saat konversi image

Venv punya NumPy 2.x, `cv_bridge` Humble dibangun melawan NumPy 1.x. Downgrade:

```bash title="Terminal"
pip install "numpy<2"
python -c "import numpy; print(numpy.__version__)"   # harus < 2.0
```

### `externally-managed-environment` saat pip install

Ubuntu 22.04+ tidak allow pip ke system Python. Pakai venv (lihat Setup Step 5).

## Sim & ROS

### Gazebo GUI putih / blank di VM

Force X11 (xcb) untuk Qt:

```bash title="Terminal"
export QT_QPA_PLATFORM=xcb
export LIBGL_ALWAYS_SOFTWARE=1
ros2 launch TutorialF1tenth cv_practice.launch.py
```

Pencegahan: env var ini sudah ada di `~/.bashrc` snippet (lihat Setup Step 6).

Workaround: kamera mobil tetap publish ke `/camera/image_raw` walau GUI Gazebo blank. Buka rqt_image_view, lanjut development.

### `rqt_image_view: command not found`

Bare command kadang tidak ke-PATH. Pakai `ros2 run`:

```bash title="Terminal"
ros2 run rqt_image_view rqt_image_view /camera/image_raw
```

Kalau package belum terinstall: `sudo apt install -y ros-humble-rqt-image-view`.

### Mobil tidak bergerak di sim padahal `/cmd_vel` publish

QoS mismatch. Publisher `/cmd_vel` di node-mu pakai `VOLATILE`, tapi `cmd_vel_relay` subscribe dengan `TRANSIENT_LOCAL`. Message di-drop.

Fix: publisher pakai `TRANSIENT_LOCAL`:

```python title="node Python"
from rclpy.qos import QoSProfile, ReliabilityPolicy, DurabilityPolicy

cmd_qos = QoSProfile(
    depth=10,
    reliability=ReliabilityPolicy.RELIABLE,
    durability=DurabilityPolicy.TRANSIENT_LOCAL,
)
self.pub_cmd = self.create_publisher(Twist, '/cmd_vel', cmd_qos)
```

Verifikasi: `ros2 topic info /cmd_vel --verbose`. Publisher dan subscriber harus match.

### Callback image tidak pernah dipanggil

Camera publish dengan `BEST_EFFORT`. Subscriber default `RELIABLE` → incompatible.

Fix di subscriber:

```python title="node Python"
from rclpy.qos import QoSProfile, ReliabilityPolicy

img_qos = QoSProfile(depth=5)
img_qos.reliability = ReliabilityPolicy.BEST_EFFORT
self.sub = self.create_subscription(Image, '/camera/image_raw', self.on_image, img_qos)
```

### Gazebo lambat / FPS rendah

WSL2 + software OpenGL memang lambat (rendering CPU-only). Mitigation:

- Pakai VMware (rekomendasi) bukan WSL2
- Headless: `ros2 launch TutorialF1tenth cv_practice.launch.py gui:=false`
- Tutup window lain (RViz, multiple rqt)

## Network (VMware)

### `VMware NAT/DHCP Service` gagal start

Hyper-V/Virtualization Platform Windows konflik dengan VMware. Di PowerShell admin:

```powershell title="PowerShell (run as Admin)"
Disable-WindowsOptionalFeature -Online -FeatureName VirtualMachinePlatform -NoRestart
Disable-WindowsOptionalFeature -Online -FeatureName HypervisorPlatform -NoRestart
```

Restart Windows. Catatan: ini juga matikan WSL2 & Docker Desktop.

### VM tidak dapat IP / `dhclient` timeout

DHCP server VMware mati. Di PowerShell admin:

```powershell title="PowerShell"
Restart-Service "VMware DHCP Service" -Force
Restart-Service "VMware NAT Service" -Force
```

Lalu di VM: `sudo dhclient -v ens33`.

### `ping serverless.roboflow.com` gagal

DNS rusak. Quick fix:

```bash title="Terminal (VM)"
sudo bash -c 'echo "nameserver 8.8.8.8" > /etc/resolv.conf'
sudo bash -c 'echo "nameserver 1.1.1.1" >> /etc/resolv.conf'
```

## Training (Colab/lokal)

### CUDA out of memory saat training

Kurangi batch:

```python title="Colab cell"
results = model.train(..., batch=8)   # atau 4
```

Atau kurangi `imgsz=416`.

### mAP rendah (< 0.7) meski training selesai

Checklist:

1. Dataset terlalu kecil? Tambah frame variatif.
2. Augmentation `fliplr=0.0`? Class color-asymmetric harus off (lihat Step 2).
3. Label salah? Buka `val_batch0_labels.jpg` vs `val_batch0_pred.jpg`.

### Roboflow API call timeout di Colab

Network throttle. Tunggu beberapa menit atau ganti workspace/version. Atau upload zip dataset manual ke Colab.

## Docs (untuk kontributor)

### Build error `Unexpected closing slash`

Pakai `<` di prosa yang di-parse MDX sebagai JSX. Escape: ``` `<20 px` ``` atau `&lt;`.

### Admonition jadi plain text

Pakai Docusaurus 2 syntax `:::tip Konsep`. Ganti ke Docusaurus 3: `:::tip[Konsep]` (kurung siku).
