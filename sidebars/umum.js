// Sidebar untuk kategori "Umum / Onboarding".
// Halaman indeks situs (/) juga tinggal di sini - sengaja supaya buka situs
// langsung dapet daftar isi.

/** @type {import('@docusaurus/plugin-content-docs').SidebarsConfig} */
const sidebars = {
  umumSidebar: [
    'index',
    {
      type: 'category',
      label: 'Onboarding',
      collapsed: false,
      items: ['cara-pakai-docs', 'konvensi-callout'],
    },
  ],
};

export default sidebars;
