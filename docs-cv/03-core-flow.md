---
title: 03 - Core Flow
sidebar_position: 4
---

# 03 - Core Flow: anatomi node CV

Pola yang dipakai semua node CV-mu. Pahami sekali, ganti isi satu fungsi untuk tiap variant.

:::tip[Mental model]
Setiap node CV di ROS 2 punya 3 komponen yang **selalu sama**: (1) subscribe ke topic image, (2) konversi pesan ROS Image ke numpy array yang bisa di-proses OpenCV/YOLO, (3) publish hasil keputusan ke topic command.

Yang **berbeda antar proyek**: cuma logic processing-nya (deteksi cone? threshold warna? lane detection?). Semua plumbing (subscribe/convert/publish) sama persis. Itu sebabnya kita pakai pola template - kamu fokus ke logic, infrastructure-nya sudah jelas.
:::

## Diagram

```
┌─────────────────┐         ┌──────────────┐         ┌──────────────────────┐
│ /camera/image_  │  Image  │  Subscriber  │ BGR     │ self.custom_process( │
│ raw             │ ──────► │  + cv_bridge │ ──────► │   frame              │
│                 │   msg   │              │         │ ) -> (lin, ang)       │
└─────────────────┘         └──────────────┘         └──────────────────────┘
                                                                │
                                                                ▼ Twist
                                                       ┌────────────────┐
                                                       │ /cmd_vel       │
                                                       └────────────────┘
```

## Kerangka node

```python title="vision_drive.py (template)"
import rclpy
from rclpy.node import Node
from rclpy.qos import QoSProfile, ReliabilityPolicy
from sensor_msgs.msg import Image
from geometry_msgs.msg import Twist
from cv_bridge import CvBridge
import cv2
import numpy as np


class VisionDrive(Node):
    def __init__(self):
        super().__init__('vision_drive')
        self.bridge = CvBridge()

        # Image topic publish BEST_EFFORT, subscriber harus match
        image_qos = QoSProfile(depth=5)
        image_qos.reliability = ReliabilityPolicy.BEST_EFFORT
        self.sub_image = self.create_subscription(
            Image, '/camera/image_raw', self.on_image, image_qos
        )
        self.pub_cmd = self.create_publisher(Twist, '/cmd_vel', 10)

        # === STATE ANTAR-FRAME (pitfall #1!) ===
        # TODO(kamu): state spesifik proyek di sini
        # self.prev_gray = None
        # self.tracker = None

    def on_image(self, msg: Image):
        try:
            frame = self.bridge.imgmsg_to_cv2(msg, desired_encoding='bgr8')
        except Exception as e:
            self.get_logger().warn(f'cv_bridge fail: {e}')
            return

        linear_x, angular_z = self.custom_process(frame)
        cmd = Twist()
        cmd.linear.x = float(linear_x)
        cmd.angular.z = float(angular_z)
        self.pub_cmd.publish(cmd)

    def custom_process(self, frame):
        """Input: BGR (H, W, 3) uint8. Output: (linear_x m/s, angular_z rad/s)."""
        # TODO(kamu): isi sesuai proyek
        return 0.0, 0.0


def main():
    rclpy.init()
    rclpy.spin(VisionDrive())
    rclpy.shutdown()


if __name__ == '__main__':
    main()
```

## Pitfall #1 - State antar-frame di `self.`

Banyak operasi CV butuh **konteks dari frame sebelumnya**, bukan cuma frame saat ini:

- **Optical flow**: butuh `prev_gray` (frame grayscale sebelumnya) untuk hitung pergerakan piksel
- **Tracker**: butuh `last_detections` supaya bisa korelasikan bbox dari frame ke frame
- **YOLO skip-frame**: butuh `last_bbox` cache untuk render saat YOLO tidak jalan setiap frame
- **Rate limiting**: butuh `frame_count` untuk "jalankan inference tiap N frame"

Pemula taruh ini sebagai **variable lokal** di `custom_process`:

```python
def custom_process(self, frame):
    prev_gray = None   # ❌ SALAH - di-reset tiap call!
    # ... logic optical flow ...
```

Variable lokal hilang setelah function return. Frame berikutnya, `prev_gray` jadi `None` lagi. Optical flow gagal terus, tidak ada error explicit - cuma "kenapa kok output-nya selalu nol?". Pitfall klasik.

:::tip[Konsep]
**Aturan emas:** Apa pun yang harus bertahan dari panggilan satu ke berikutnya, **taruh di `self.` dan inisialisasi di `__init__`**.

Cara cek: kalau di langkah pertama logikamu butuh sesuatu yang baru tersedia di frame ke-2 (mis. "frame sebelumnya"), itu state → `self.`. Frame pertama → `self.prev_gray` masih `None`, kamu return early. Frame ke-2 → sudah ada, kamu proses.
:::

## Sim → hardware = topic remap, bukan ganti kode

Kerangka di atas hard-code `/camera/image_raw`. Di hardware mungkin pakai topic beda. Tidak perlu edit kode:

```bash title="Terminal"
# Di sim
ros2 run vision_drive vision_drive

# Di hardware (sumber kamera /image_raw)
ros2 run vision_drive vision_drive --ros-args -r /camera/image_raw:=/image_raw
```

Kode `custom_process` tidak peduli sumber gambarnya rosbag, sim, USB webcam, atau Pi Camera. Asal topic `sensor_msgs/msg/Image`, dia jalan.

## QoS image = BEST_EFFORT

Image volume tinggi (640×480×3 × 30 Hz = ~28 MB/s). RELIABLE QoS bisa numpuk antrian → memory ledak. Publisher kamera default BEST_EFFORT, subscriber harus match.

:::caution[🔍 Explore]
Cari kenapa image topic standardnya BEST_EFFORT, dan apa yang terjadi kalau publisher BEST_EFFORT tapi subscriber RELIABLE.

Dokumentasi: [docs.ros.org/en/humble/Concepts/Intermediate/About-Quality-of-Service-Settings.html](https://docs.ros.org/en/humble/Concepts/Intermediate/About-Quality-of-Service-Settings.html)
:::

Cek QoS dari sisi publisher: `ros2 topic info /camera/image_raw --verbose`. Match di subscriber.

## Batas controller

Dari [`config/f1tenth_controllers.yaml`](https://github.com/Ariqmau/f1tenth_cv/blob/main/src/TutorialF1tenth/config/f1tenth_controllers.yaml):

```yaml title="f1tenth_controllers.yaml"
max_steering_angle: 0.523   # rad (~30°)
max_speed: 5.0              # m/s
wheelbase: 0.33             # m
```

Controller **clip** nilai di atas batas. Mulai dari `linear.x = 0.5` sampai `1.0`, setelah logic benar baru tingkatkan.

`angular.z` = kecepatan yaw (rad/s), bukan sudut setir. Controller ackermann translate ke sudut roda depan.

:::note[Checkpoint]
Kamu paham Core Flow kalau bisa jawab tanpa lihat halaman:

1. **Di mana taruh "ingat frame sebelumnya"?** → atribut `self.`, init di `__init__`
2. **Sim → hardware, apa yang berubah di kode CV?** → idealnya tidak ada, topic remap
3. **Cara cek QoS publisher dari terminal?** → `ros2 topic info <topic> --verbose`
:::

## Lanjut

**[04 - Dasar OpenCV](./04-dasar-opencv.md)**.
