import React from 'react';
import type { Metadata } from 'next';
import {
  getArticleCategories,
  getArticles,
  getProductCategories,
  getSiteSettings,
} from '@/lib/data';
import { getSiteBaseUrl, safeJsonLd, toAbsoluteUrl } from '@/lib/seo';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { ArticlesListClient } from '@/components/ArticlesListClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Tạp Chí & Cẩm Nang Phối Đồ Áo Dài',
  description:
    'Bí quyết chọn phom áo dài tôn dáng, gợi ý phối màu và phụ kiện, tin tức ưu đãi hàng tháng và câu chuyện áo dài Việt tại Áo Dài An Tâm.',
  alternates: { canonical: '/bai-viet' },
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    url: '/bai-viet',
    title: 'Tạp Chí & Cẩm Nang Áo Dài | Áo Dài An Tâm',
    description:
      'Tổng hợp bí quyết chọn phom áo dài, gợi ý phối màu & phụ kiện và tin tức ưu đãi hàng tháng.',
    images: [{ url: '/images/blog-phoi-do.jpg', alt: 'Tạp Chí Áo Dài An Tâm' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Tạp Chí & Cẩm Nang Áo Dài | Áo Dài An Tâm',
    description:
      'Tổng hợp bí quyết chọn phom áo dài, gợi ý phối màu & phụ kiện và tin tức ưu đãi hàng tháng.',
    images: ['/images/blog-phoi-do.jpg'],
  },
};

export default async function ArticlesPage() {
  const [settings, productCategories, articleCategories, articles] = await Promise.all([
    getSiteSettings(),
    getProductCategories(),
    getArticleCategories(),
    getArticles(),
  ]);

  const baseUrl = getSiteBaseUrl();
  const blogJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Blog',
        name: 'Tạp Chí & Cẩm Nang Phối Đồ Áo Dài | Áo Dài An Tâm',
        description:
          'Bí quyết chọn phom áo dài tôn dáng, gợi ý phối màu và phụ kiện, tin tức ưu đãi hàng tháng tại Áo Dài An Tâm.',
        url: `${baseUrl}/bai-viet`,
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: articles.length,
          itemListElement: articles.slice(0, 20).map((a, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            url: `${baseUrl}/bai-viet/${a.slug}`,
            name: a.title,
            image: toAbsoluteUrl(a.cover_image || '/images/hero-banner.jpg'),
          })),
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: baseUrl },
          { '@type': 'ListItem', position: 2, name: 'Bài viết', item: `${baseUrl}/bai-viet` },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(blogJsonLd) }}
      />
      <SiteHeader
        settings={settings}
        productCategories={productCategories}
        articleCategories={articleCategories}
      />
      <main className="flex-1">
        <ArticlesListClient articles={articles} categories={articleCategories} />
      </main>
      <SiteFooter
        settings={settings}
        productCategories={productCategories}
        articleCategories={articleCategories}
      />
    </div>
  );
}
