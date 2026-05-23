---
title: "Step 5: Integrasi ke package ROS"
sidebar_position: 6
---

# Step 5 - Integrasi ke proper ROS package

Sandbox script `mini_autonomy_local.py` sudah jalan (Steering + Safety + CRUISE default). Step 5: pindahkan dari sandbox ke proper ROS package supaya bisa launch lewat `ros2 run` / `ros2 launch`, parameterize, dan jadi production-ready.

:::tip[Apa yang akan kamu lakukan]
Sandbox bagus untuk **iterasi cepat**: edit `.py`, save, jalankan lagi. Tapi tidak punya:
- **Parameter terpusat** - kalau ingin coba `linear_x=1.0` vs `0.5`, harus edit source code.
- **Launch file** - tidak bisa group beberapa node + remap topic + set environment dalam satu command.
- **Install/distribute** - tidak bisa `ros2 run` dari mana saja, harus `cd ke sandbox/`.

ROS package menyelesaikan ketiga ini. Logic dalam script-mu **tidak berubah** - cuma cara invoke-nya saja.
:::

## Mental model: layered architecture

Real autonomy stack:

```
┌────────────────┐
│ Mid-level      │  "bagaimana saya jalan?" (Steering)
│ controller     │
└────────┬───────┘
         │ (cmd_vel target)
         ▼
┌────────────────┐
│ Safety layer   │  "boleh kah saya jalan?" (Brake override)
│ (override)     │
└────────┬───────┘
         │ (final cmd_vel)
         ▼
       Mobil
```

Safety menang. Steering = mid-level controller, Safety = safety override.

:::tip[Konsep]
**Kenapa Safety di-layer terpisah?**

Modular = testable. Bisa test Steering isolated (mute Safety). Bisa swap Steering ke algoritma lain tanpa sentuh Safety. Bukan over-engineering, software engineering minimum di safety-critical systems.
:::

## Step 1 - Bikin package

`ros2 pkg create` generate template package Python (`ament_python` build type) dengan setup.py, package.xml, dan folder source. Argumen `--node-name mini_autonomy` bikin entry point script default. Setelah ini kamu punya folder `src/mini_autonomy_pkg/` siap diisi.

```bash title="Terminal"
cd ~/dev/f1tenth_cv/src
ros2 pkg create --build-type ament_python --node-name mini_autonomy mini_autonomy_pkg
cd ..
```

Di `src/mini_autonomy_pkg/package.xml`, tambah dependencies:

```xml title="src/mini_autonomy_pkg/package.xml"
<exec_depend>rclpy</exec_depend>
<exec_depend>sensor_msgs</exec_depend>
<exec_depend>geometry_msgs</exec_depend>
<exec_depend>cv_bridge</exec_depend>
```

## Step 2 - Copy sandbox script + parameterize

Copy logic dari `sandbox/mini_autonomy_local.py` ke `src/mini_autonomy_pkg/mini_autonomy_pkg/mini_autonomy.py`.

Ide parameterize: nilai yang kamu sering tweak (`KP`, `LINEAR_X`, `BRAKE_Y2_THRESHOLD_RATIO`, path weights) **jangan hard-code** di source. Daftarkan sebagai ROS parameter. Saat launch nanti, kamu kasih value lewat command-line / launch file. Tidak perlu edit-rebuild tiap mau coba setting beda.

```python title="src/mini_autonomy_pkg/mini_autonomy_pkg/mini_autonomy.py (excerpt)"
class MiniAutonomy(Node):
    def __init__(self):
        super().__init__('mini_autonomy')
        
        # Declare parameters
        self.declare_parameter('model_path', '')
        self.declare_parameter('kp', 0.005)
        self.declare_parameter('linear_x', 1.5)
        self.declare_parameter('infer_every_n', 1)
        self.declare_parameter('conf', 0.3)
        self.declare_parameter('brake_y2_ratio', 0.6)
        
        # Read
        model_path = self.get_parameter('model_path').value
        if not model_path:
            self.get_logger().error('model_path param wajib di-set')
            raise SystemExit(1)
        
        self.KP = float(self.get_parameter('kp').value)
        self.LINEAR_X = float(self.get_parameter('linear_x').value)
        self.INFER_EVERY_N = int(self.get_parameter('infer_every_n').value)
        self.CONF = float(self.get_parameter('conf').value)
        self.BRAKE_RATIO = float(self.get_parameter('brake_y2_ratio').value)
        
        # ... rest sama dengan sandbox version
```

Sisa logic (`on_image`, `_combined_control`, `_gate_center`, `_yellow_is_close`) tetap sama.

## Step 3 - Setup.py + entry point

```python title="src/mini_autonomy_pkg/setup.py (relevant)"
entry_points={
    'console_scripts': [
        'mini_autonomy = mini_autonomy_pkg.mini_autonomy:main',
    ],
},
```

## Step 4 - Launch file

Launch file Python yang declare argument + start node dengan parameter. Gunanya: `ros2 launch mini_autonomy_pkg mini_autonomy.launch.py linear_x:=1.0` - satu command, semua parameter terkirim. Lebih bersih dari `ros2 run` dengan banyak `--ros-args -p ...`.

```python title="src/mini_autonomy_pkg/launch/mini_autonomy.launch.py"
from launch import LaunchDescription
from launch_ros.actions import Node
from launch.actions import DeclareLaunchArgument
from launch.substitutions import LaunchConfiguration

def generate_launch_description():
    return LaunchDescription([
        DeclareLaunchArgument('model_path', description='Path ke best.pt'),
        DeclareLaunchArgument('linear_x', default_value='1.5'),
        DeclareLaunchArgument('kp', default_value='0.005'),
        DeclareLaunchArgument('brake_y2_ratio', default_value='0.6'),
        
        Node(
            package='mini_autonomy_pkg',
            executable='mini_autonomy',
            name='mini_autonomy',
            parameters=[{
                'model_path': LaunchConfiguration('model_path'),
                'linear_x': LaunchConfiguration('linear_x'),
                'kp': LaunchConfiguration('kp'),
                'brake_y2_ratio': LaunchConfiguration('brake_y2_ratio'),
            }],
        ),
    ])
```

## Step 5 - Build & run

```bash title="Terminal"
cd ~/dev/f1tenth_cv
colcon build --packages-select mini_autonomy_pkg --symlink-install
source install/setup.bash
```

```bash title="Terminal 1 - sim"
ros2 launch TutorialF1tenth cv_practice.launch.py
```

```bash title="Terminal 2 - node mini autonomy"
ros2 launch mini_autonomy_pkg mini_autonomy.launch.py \
    model_path:=/mnt/hgfs/simdata/best.pt
```

Atau pakai `ros2 run` dengan parameter inline:

```bash title="Terminal 2 - alternative"
ros2 run mini_autonomy_pkg mini_autonomy \
    --ros-args \
    -p model_path:=/mnt/hgfs/simdata/best.pt \
    -p linear_x:=1.5 \
    -p kp:=0.005 \
    -p brake_y2_ratio:=0.6
```

```bash title="Terminal 3 - debug"
ros2 run rqt_image_view rqt_image_view /minicv/debug
```

## Demo lengkap yang harus terlihat

Ini momentnya: gabungan semua Step yang sudah kamu kerjakan, jalan beneran di sim. Timeline yang seharusnya:

1. **t=0s**: Mobil spawn di kiri, sim launch. Status banner `CRUISE` atau langsung `STEER` kalau gerbang pertama sudah terdeteksi dari awal.
2. **t=1-5s**: Mobil melaju maju, debug image tampilkan bbox orange+blue di gerbang depan, titik merah `gate_cx` tracking ke arah tengah gerbang. Status `STEER err=±XX px`.
3. **t=5-20s**: Mobil meliuk lewat 4 gerbang berturut-turut. Saat lewat gerbang, titik merah berpindah ke gerbang berikutnya (efek sort-by-y2 yang kamu implementasi di Step 3).
4. **t=20s**: Gerbang terakhir lewat, yellow obstacle muncul di view tengah frame. Status masih `STEER` atau `CRUISE` karena yellow masih jauh (bbox y2 di atas threshold line).
5. **t=22-23s**: Mobil mendekat, yellow bbox membesar, bottom edge turun lewat threshold line. Status berubah jadi `BRAKE`, mobil berhenti.
6. **t=23s+**: Mobil diam, banner `BRAKE`, debug image masih show bbox yellow di bawah threshold line.

Total demo ~25 detik. Kalau ada yang gagal di salah satu step di atas, debug per layer:
- Mobil tidak jalan dari awal → cek log node, mungkin model_path tidak valid
- Mobil belok ke arah aneh → cek tanda `KP` atau pair gerbang salah
- Mobil tabrak obstacle → threshold `brake_y2_ratio` terlalu tinggi, turunkan

:::note[Checkpoint]
Step 5 selesai kalau:

1. Package build sukses (`colcon build` no error).
2. `ros2 launch mini_autonomy_pkg mini_autonomy.launch.py model_path:=...` jalan.
3. Parameter bisa di-override via launch arg.
4. Mobil sukses lewat ≥ 3 gerbang + brake di obstacle.
5. Tidak ada chatter brake (atau acceptable kalau LINEAR_X tinggi).
:::

## Trade-off yang perlu dipikir

- **Brake terlalu sensitif**: naikkan `brake_y2_ratio` (e.g., 0.6 → 0.8). Brake lebih telat.
- **Brake terlambat**: turunkan threshold (0.6 → 0.45). Brake lebih awal.
- **Brake chattering** (on/off cepat): tambahkan hysteresis (lihat Step 4 section "hysteresis opsional").
- **Steering osilasi saat ngebut**: turunkan `linear_x`, atau turunkan `kp`.

:::tip[Konsep]
**Safety vs performance** = core tension di autonomy real. Konservatif aman tapi pelan. Aggressive cepat tapi rentan crash. Untuk tutorial, paham trade-off-nya yang penting, bukan tuning sempurna.
:::

## Kunci jawaban

<details>
<summary>🔓 Kunci jawaban - buka HANYA jika sudah mentok</summary>

Full package implementation: [github.com/Ariqmau/f1tenth_cv-solution/tree/main/src/f1tenth_vision_solution](https://github.com/Ariqmau/f1tenth_cv-solution/tree/main/src/f1tenth_vision_solution).

Structure:

```
f1tenth_vision_solution/
├── f1tenth_vision_solution/
│   ├── mini_autonomy.py        # main node
│   ├── gate_runner.py          # variant: steering only
│   └── ghost_brake.py          # variant: safety only
├── launch/
│   ├── mini_autonomy.launch.py
│   ├── gate_runner.launch.py
│   └── ghost_brake.launch.py
├── scripts/
│   ├── train_yolo.py
│   └── extract_frames_from_bag.py
├── setup.py
└── package.xml
```

Konsep pemisahan:
- `gate_runner.py` & `ghost_brake.py` = variant untuk test layer terpisah
- `mini_autonomy.py` = combined (yang dipakai di demo final)

</details>

## Lanjut

**[Stretch goal](./stretch.md)** untuk extension, atau selesai. Mini-Autonomy stack jadi.
