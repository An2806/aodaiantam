import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Áo Dài An Tâm — Tinh Khôi Nét Việt',
    short_name: 'Áo Dài An Tâm',
    description:
      'Chuyên áo dài cách tân, áo dài truyền thống, áo dài mẹ & bé, quần lụa và phụ kiện đa sắc màu.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#f4d618',
    lang: 'vi',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
