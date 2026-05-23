---
title: "0 - Setup awal workspace"
sidebar_position: 0
---

# 0 - Setup awal workspace

Setup sekali. Setelah ini, tiap buka terminal cuma satu `source` dan kamu siap kerja.

Yang akan kamu siapkan di halaman ini: **(1)** Ubuntu environment (native atau VM), **(2)** ROS 2 Humble untuk komunikasi node, **(3)** Gazebo Ignition untuk simulasi mobil, **(4)** workspace `f1tenth_cv` (folder berisi sim + sandbox code), **(5)** Python venv terpisah untuk library CV (`ultralytics`, `opencv-python`) supaya tidak campur dengan Python sistem. Empat layer ini yang bikin pipeline kamera → CV → kontrol mobil bisa jalan.

## Asumsi sistem

- **Ubuntu 22.04 LTS** native (rekomendasi)
- **VMware Workstation + Ubuntu 22.04 guest** (rekomendasi untuk Windows)
- **WSL2 Ubuntu 22.04** (jalan, tapi Gazebo lambat)

VMware Workstation Pro gratis untuk personal use. WSL2 ada issue OpenGL dengan Gazebo.

## Step 1 - Clone repo

Repo `f1tenth_cv` berisi simulator (`src/TutorialF1tenth/`) + folder `sandbox/` untuk script eksperimen-mu. Belum ada solusi - kamu akan coding sendiri ikut docs. Kunci jawaban (reference) di repo terpisah `f1tenth_cv-solution`.

```bash title="Terminal"
mkdir -p ~/dev && cd ~/dev
git clone https://github.com/Ariqmau/f1tenth_cv.git
cd f1tenth_cv
```

:::tip[Konsep]
Workspace ROS 2 = folder berisi `src/` dengan package. Setelah `colcon build`, muncul `build/`, `install/`, `log/`. Kamu kerja di `src/`, hasil di `install/` yang kamu source.
:::

## Step 2 - Install ROS 2 Humble

ROS 2 = framework komunikasi antar-node. Sim Gazebo publish topic kamera/LiDAR, node CV-mu subscribe, lalu publish `/cmd_vel` ke controller mobil. Tanpa ROS 2, semua ini tidak terhubung. Humble = LTS version yang stable (Ubuntu 22.04).

```bash title="Terminal"
sudo apt update && sudo apt install -y curl gnupg lsb-release
sudo curl -sSL https://raw.githubusercontent.com/ros/rosdistro/master/ros.key \
    -o /usr/share/keyrings/ros-archive-keyring.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/ros-archive-keyring.gpg] \
    http://packages.ros.org/ros2/ubuntu $(. /etc/os-release && echo $UBUNTU_CODENAME) main" \
    | sudo tee /etc/apt/sources.list.d/ros2.list > /dev/null

sudo apt update
sudo apt install -y ros-humble-desktop python3-colcon-common-extensions
```

Detail: [docs.ros.org/en/humble/Installation](https://docs.ros.org/en/humble/Installation/Ubuntu-Install-Debs.html).

## Step 3 - Install dependencies sim

Beberapa hal yang perlu diinstall:
- **Ackermann controller** = jenis steering yang dipakai mobil F1TENTH (roda depan belok, bukan tank-style).
- **ros-gz bridge** = jembatan antar Gazebo (sim 3D) dan ROS 2 - dua middleware berbeda yang harus diterjemahkan.
- **cv-bridge** = konversi pesan ROS Image ↔ numpy array OpenCV.
- **rqt_image_view + rviz2** = tool visualisasi untuk lihat output kamera & debug.

```bash title="Terminal"
sudo apt install -y \
    ros-humble-ackermann-steering-controller \
    ros-humble-ros2-control \
    ros-humble-ros2-controllers \
    ros-humble-controller-manager \
    ros-humble-ign-ros2-control \
    ros-humble-ros-gz \
    ros-humble-ros-gz-sim \
    ros-humble-ros-gz-bridge \
    ros-humble-ros-gz-interfaces \
    ros-humble-topic-tools \
    ros-humble-xacro \
    ros-humble-cv-bridge \
    ros-humble-image-transport \
    ros-humble-rqt-image-view \
    ros-humble-rviz2
```

## Step 4 - Build workspace

`colcon` = build system ROS 2. Dia compile semua package di `src/`, generate `install/` yang nanti kamu source. Setiap kali kamu tambah file C++ baru atau ubah `setup.py` Python package, perlu build ulang.

```bash title="Terminal"
cd ~/dev/f1tenth_cv
colcon build --symlink-install
source install/setup.bash
```

`--symlink-install` artinya: edit file Python di `src/`, perubahan **langsung kepakai** tanpa rebuild. Tanpa flag ini, setiap edit Python harus `colcon build` ulang - lambat saat iterasi. Untuk file C++ atau `setup.py`, tetap harus rebuild.

## Step 5 - Python venv

ROS 2 Humble dibangun di atas Python 3.10 sistem (dari `apt`). Tapi `ultralytics`, `opencv-python` versi terbaru sering pull dependencies (NumPy 2.x) yang **tidak compatible** dengan `cv_bridge` Humble. Solusi: venv terpisah dengan flag `--system-site-packages` supaya tetap bisa akses module ROS dari apt, tapi pakai versi library CV sendiri.

```bash title="Terminal"
python3 -m venv ~/venvs/cv --system-site-packages
source ~/venvs/cv/bin/activate
pip install --upgrade pip
pip install "numpy<2" ultralytics opencv-python requests inference-sdk
```

**`--system-site-packages` wajib** supaya venv bisa akses `rclpy`, `cv_bridge`, dll dari apt.

**`numpy<2` wajib** - `cv_bridge` Humble dibangun melawan NumPy 1.x. NumPy 2.x bikin segfault saat konversi image.

## Step 6 - Auto-source di `~/.bashrc`

Tanpa source, command `ros2`, `colcon`, dan executable di `install/` tidak ada di PATH. Setiap terminal baru harus source ulang. Capek. `~/.bashrc` jalan otomatis tiap shell baru - taruh semua source di sana sekali, beres.

```bash title="~/.bashrc (append)"
# --- F1TENTH CV ---
source /opt/ros/humble/setup.bash
[ -f ~/dev/f1tenth_cv/install/setup.bash ] && source ~/dev/f1tenth_cv/install/setup.bash
[ -d ~/venvs/cv ] && source ~/venvs/cv/bin/activate

# Untuk VM (aman di native juga)
export QT_QPA_PLATFORM=xcb
export LIBGL_ALWAYS_SOFTWARE=1
```

Apply ke shell sekarang:

```bash title="Terminal"
source ~/.bashrc
```

## Step 7 - Smoke test

Verifikasi semua layer (ROS + Gazebo + workspace + venv) saling terhubung. Kalau salah satu rusak, sim tidak akan launch dengan benar.

```bash title="Terminal"
ros2 launch TutorialF1tenth cv_practice.launch.py
```

Yang harus terlihat:

1. Gazebo terbuka dengan trek (lantai abu-abu, dinding merah, cone gerbang).
2. Mobil F1TENTH spawn di tengah.
3. Log terminal bersih (warning OK, error tidak).

Di terminal baru, drive mobil:

```bash title="Terminal"
ros2 topic pub --once /cmd_vel geometry_msgs/msg/Twist \
    '{linear: {x: 0.5}, angular: {z: 0.0}}'
```

Mobil harus bergerak.

### Lihat kamera mobil

Dua cara:

```bash title="Terminal - rqt"
ros2 run rqt_image_view rqt_image_view /camera/image_raw
```

```bash title="Terminal - RViz"
rviz2
# Add → By topic → /camera/image_raw → Image
```

:::note[Checkpoint]
Setup OK kalau:

1. `cv_practice.launch.py` jalan tanpa fatal error.
2. `ros2 topic list` ada `/cmd_vel`, `/scan`, `/odom`, `/camera/image_raw`.
3. Mobil bergerak saat publish `/cmd_vel`.
4. `python -c "import ultralytics; import cv2"` di venv jalan.
:::

Kalau ada error, lihat **[99 - Troubleshooting](./99-deploy-troubleshooting.md)**.

## Struktur workspace

```
f1tenth_cv/
├── src/
│   └── TutorialF1tenth/    # Sim, URDF, world, controller
├── sandbox/                # Script eksperimen (kamu pakai ini)
├── build/, install/, log/  # Hasil colcon
```

Kunci jawaban (solution package + script final) di repo terpisah: [github.com/Ariqmau/f1tenth_cv-solution](https://github.com/Ariqmau/f1tenth_cv-solution). Buka cuma kalau benar-benar mentok.

## Lanjut

Lanjut ke **[00 - Pengantar & Peta Belajar](./00-pengantar.md)**.
