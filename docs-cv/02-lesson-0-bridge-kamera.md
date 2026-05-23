---
title: "02 - Lesson 0: Mata Mobil"
sidebar_position: 3
---

# 02 - Lesson 0: Mata Mobil

Sebelum deteksi cone atau apa pun yang keren, **pahami dulu bagaimana kamera mobil di-bridge dari Gazebo ke ROS 2**. Tanpa bridge ini, semua tutorial selanjutnya tidak akan jalan karena topic image tidak ada di sisi ROS 2.

Di repo `f1tenth_cv` ini, **kamera sudah ter-mount + bridge sudah di-setup**. Tugas Lesson 0: baca code, pahami pola-nya, verifikasi semuanya jalan.

:::tip[Apa yang akan kamu pelajari]
Gazebo dan ROS 2 itu **dua sistem berbeda** yang dikembangkan independen. Gazebo punya format pesan sendiri (`gz.msgs.Image`), ROS 2 punya sendiri (`sensor_msgs/msg/Image`). Walau secara konsep sama (gambar dengan width, height, pixel data), byte-layout-nya beda.

Node `ros_gz_bridge` jadi penerjemah: subscribe satu sisi, convert pesan, publish ke sisi lain. Kamu akan lihat cara konfigurasi bridge ini di launch file - polanya sama untuk semua sensor (LiDAR, IMU, GPS, dst.). Memahami konsep ini sekali = mengerti cara bridge di semua proyek robotika hybrid sim/real.
:::

## Dua "dunia" yang dijembatani

Gazebo (Ignition) punya middleware topic terpisah dari ROS 2:

| World | Tool | Topic prefix |
|---|---|---|
| Gazebo | `gz topic` | (e.g., `/camera/image_raw` di GZ) |
| ROS 2 | `ros2 topic` | (e.g., `/camera/image_raw` di ROS 2) |

Node `ros_gz_bridge` (executable `parameter_bridge`) subscribe ke GZ topic, terjemahkan, lalu publish ke ROS 2 topic (atau sebaliknya).

:::tip[Konsep]
**Kenapa dua middleware?**

Gazebo Ignition pakai system DDS-nya sendiri (Gazebo Transport) yang berbeda dari ROS 2 DDS. Bridge node menjembatani message type conversion (e.g., `gz.msgs.Image` → `sensor_msgs/msg/Image`).
:::

## Cek setup sekarang

Launch sim:

```bash title="Terminal"
ros2 launch TutorialF1tenth cv_practice.launch.py
```

Di terminal lain, cek topic di kedua sisi:

```bash title="Terminal"
# Sisi ROS 2
ros2 topic list | grep camera
# Harus muncul: /camera/image_raw

# Sisi Gazebo
gz topic -l | grep camera
# Harus muncul juga
```

Kalau keduanya ada → bridge sukses.

## Baca konfigurasi bridge

Buka [`src/TutorialF1tenth/launch/cv_practice.launch.py`](https://github.com/Ariqmau/f1tenth_cv/blob/main/src/TutorialF1tenth/launch/cv_practice.launch.py). Cari blok `gazebo_bridge`:

```python title="src/TutorialF1tenth/launch/cv_practice.launch.py (excerpt)"
gazebo_bridge = Node(
    package="ros_gz_bridge",
    executable="parameter_bridge",
    arguments=[
        '/clock@rosgraph_msgs/msg/Clock[gz.msgs.Clock',
        '/scan@sensor_msgs/msg/LaserScan[gz.msgs.LaserScan',
        '/odom@nav_msgs/msg/Odometry[gz.msgs.Odometry',
        '/tf@tf2_msgs/msg/TFMessage[gz.msgs.Pose_V',
        '/camera/image_raw@sensor_msgs/msg/Image[gz.msgs.Image',
    ],
    output="screen",
)
```

Tiap baris bridge punya pola:

```
<topic>@<ros_type><direction><gz_type>
```

Dengan direction `[` = GZ → ROS 2, atau `]` = ROS 2 → GZ.

Untuk camera image:
- Topic: `/camera/image_raw`
- ROS 2 type: `sensor_msgs/msg/Image`
- GZ type: `gz.msgs.Image`
- Direction: `[` (kamera = sumber data, sim publish, ROS subscribe)

:::caution[🔍 Explore]
Cek di docs `ros_gz_bridge` mapping types mana yang valid. Kata kunci: "ros_gz_bridge mapping image gz.msgs".

Dokumentasi: [github.com/gazebosim/ros_gz/tree/humble/ros_gz_bridge](https://github.com/gazebosim/ros_gz/tree/humble/ros_gz_bridge#mapping-between-ros-and-gz-types)
:::

## Baca konfigurasi kamera

Buka [`src/TutorialF1tenth/urdf/racecar.xacro`](https://github.com/Ariqmau/f1tenth_cv/blob/main/src/TutorialF1tenth/urdf/racecar.xacro). Cari blok joint kamera:

```xml title="src/TutorialF1tenth/urdf/racecar.xacro (excerpt)"
<joint name="zed_camera_joint" type="fixed">
  <origin xyz="0.20 0 0.15" rpy="0 -0.1 0"/>
  <parent link="chassis"/>
  <child link="zed_camera_link"/>
  <axis xyz="0 0 0" />
</joint>
```

Posisi kamera: 0.20 m di depan chassis center, 0.15 m tinggi, pitch -0.1 rad (sedikit menunduk).

Di blok `<gazebo reference="zed_camera_link">` ada plugin sensor camera yang publish topic `camera/image_raw` ke Gazebo Transport.

## Verifikasi

Beberapa cara:

```bash title="Terminal - rate check"
ros2 topic hz /camera/image_raw
# Output: ~30 Hz
```

```bash title="Terminal - rqt"
ros2 run rqt_image_view rqt_image_view /camera/image_raw
```

```bash title="Terminal - RViz"
rviz2
# Add → By topic → /camera/image_raw → Image
```

Yang harus terlihat: view kamera depan mobil di sim. Lantai abu-abu, dinding merah, cone di kejauhan.

:::note[Checkpoint]
Lesson 0 OK kalau:

1. `ros2 topic list | grep camera` → ada `/camera/image_raw`
2. `ros2 topic hz /camera/image_raw` → ~30 Hz
3. `rqt_image_view` / RViz tunjukkan view kamera mobil
4. Kamu bisa jelaskan: arah bridge `[`, tipe `sensor_msgs/msg/Image`, dan letak konfigurasi-nya
:::

## Apa yang sengaja TIDAK kamu lakukan di Lesson 0

Repo `f1tenth_cv` ini sudah punya camera mounted + bridge ter-setup. Kamu **tidak perlu** add itu sendiri. Tujuan Lesson 0 = familiarisasi dengan pola bridge ROS 2 ↔ Gazebo. Pola yang sama dipakai untuk sensor lain (LiDAR, IMU, GPS).

Kalau penasaran cara add bridge dari awal: clone repo kosong (atau revert commit yang add camera), ulang exercise dari awal. Tapi tidak wajib untuk lanjut ke Step 1.

## Rekam rosbag (opsional)

Saat sim jalan, kamu bisa rekam camera stream untuk replay offline:

```bash title="Terminal"
ros2 bag record /camera/image_raw -o sim_camera_$(date +%Y%m%d)
```

Berguna untuk debugging tanpa harus jalankan sim setiap saat. Bag bisa di-replay dengan `ros2 bag play <bag_dir>` ke topic `/camera/image_raw`.

## Lanjut

**[03 - Core Flow](./03-core-flow.md)** untuk pattern node CV.
