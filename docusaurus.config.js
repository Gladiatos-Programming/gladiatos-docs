// @ts-check
// Konfigurasi situs internal Tim Gladiatos. Bukan situs marketing — tidak ada
// landing/hero; pembuka situs langsung memuat indeks dokumentasi.

import {themes as prismThemes} from 'prism-react-renderer';

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'Gladiatos Docs',
  tagline: 'Knowledge base internal Tim Gladiatos',
  favicon: 'img/favicon.ico',

  future: {
    v4: true,
  },

  // Deploy: GitHub Pages project page.
  // URL akhir: https://gladiatos-programming.github.io/gladiatos-docs/
  url: 'https://gladiatos-programming.github.io',
  baseUrl: '/gladiatos-docs/',

  organizationName: 'Gladiatos-Programming',
  projectName: 'gladiatos-docs',
  deploymentBranch: 'gh-pages',
  trailingSlash: false,

  onBrokenLinks: 'throw',
  markdown: {
    hooks: {
      onBrokenMarkdownLinks: 'warn',
    },
  },

  i18n: {
    defaultLocale: 'id',
    locales: ['id'],
  },

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          // Plugin docs default = kategori "Umum / Onboarding" + halaman indeks situs.
          id: 'umum',
          path: 'docs-umum',
          routeBasePath: '/',
          sidebarPath: './sidebars/umum.js',
          // Jangan strip prefix angka dari nama file — kita pakai prefix untuk ordering.
          numberPrefixParser: false,
        },
        // Tidak pakai blog — ini knowledge base, bukan publikasi.
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      }),
    ],
  ],

  plugins: [
    [
      '@docusaurus/plugin-content-docs',
      {
        id: 'cv',
        path: 'docs-cv',
        routeBasePath: 'cv',
        sidebarPath: './sidebars/cv.js',
        numberPrefixParser: false,
      },
    ],
    [
      '@docusaurus/plugin-content-docs',
      {
        id: 'cadangan',
        path: 'docs-cadangan',
        routeBasePath: 'cadangan',
        sidebarPath: './sidebars/cadangan.js',
        numberPrefixParser: false,
      },
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      colorMode: {
        respectPrefersColorScheme: true,
      },
      navbar: {
        title: 'Gladiatos Docs',
        items: [
          {
            type: 'docSidebar',
            sidebarId: 'umumSidebar',
            docsPluginId: 'umum',
            position: 'left',
            label: 'Umum',
          },
          {
            type: 'docSidebar',
            sidebarId: 'cvSidebar',
            docsPluginId: 'cv',
            position: 'left',
            label: 'Computer Vision F1TENTH',
          },
          {
            type: 'docSidebar',
            sidebarId: 'cadanganSidebar',
            docsPluginId: 'cadangan',
            position: 'left',
            label: 'Contoh Kategori',
          },
        ],
      },
      footer: {
        style: 'dark',
        links: [
          {
            label: 'Situs Tim →',
            href: 'https://www.gladiatosui.com',
          },
        ],
        copyright: `© ${new Date().getFullYear()} Tim Gladiatos · Knowledge base internal`,
      },
      prism: {
        theme: prismThemes.github,
        darkTheme: prismThemes.dracula,
        additionalLanguages: ['bash', 'python', 'yaml', 'json'],
      },
    }),
};

export default config;
