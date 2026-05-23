// Sidebar untuk kategori "Computer Vision F1TENTH".
// Struktur: setup (0) -> fondasi (00-05) -> proyek aktif -> deploy & troubleshooting (99).
//
// CATATAN: tutorial saat ini fokus pada SATU proyek unified "Mini-Autonomy"
// yang menggabungkan gate-follow (Steering) + emergency brake (Safety) dalam 1 node.
// Versi sebelumnya punya 4 proyek terpisah; lihat git history.

/** @type {import('@docusaurus/plugin-content-docs').SidebarsConfig} */
const sidebars = {
  cvSidebar: [
    '0-setup-workspace',
    {
      type: 'category',
      label: 'Fondasi',
      collapsed: false,
      items: [
        '00-pengantar',
        '01-setup-kamera',
        '02-lesson-0-bridge-kamera',
        '03-core-flow',
        '04-dasar-opencv',
        '05-dasar-yolo',
      ],
    },
    {
      type: 'category',
      label: 'Proyek - F1TENTH Mini-Autonomy',
      collapsed: false,
      items: [
        'proyek-mini-autonomy/konsep',
        'proyek-mini-autonomy/fase-a-coba-model',
        'proyek-mini-autonomy/fase-b-latih-model',
        'proyek-mini-autonomy/fase-c-steering-layer',
        'proyek-mini-autonomy/fase-d-safety-layer',
        'proyek-mini-autonomy/fase-e-integrasi-sim',
        'proyek-mini-autonomy/stretch',
      ],
    },
    '99-deploy-troubleshooting',
  ],
};

export default sidebars;
