import React from 'react';
import type { Metadata } from 'next';
import {
  getActiveCoupons,
  getArticleCategories,
  getProductCategories,
  getProducts,
  getSiteSettings,
} from '@/lib/data';
import { getSiteBaseUrl, safeJsonLd, toAbsoluteUrl } from '@/lib/seo';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { ProductCatalogClient } from '@/components/ProductCatalogClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; color?: string; category?: string }>;
}): Promise<Metadata> {
  const { q, color, category } = await searchParams;
  const hasFilterQuery = Boolean((q && q.trim()) || color || category);

  return {
    title: q?.trim()
      ? `Tìm kiếm "${q.trim()}" — Sản Phẩm Áo Dài`
      : 'Tất Cả Sản Phẩm Áo Dài Cách Tân, Truyền Thống & Phụ Kiện',
    description:
      'Khám phá bộ sưu tập áo dài cách tân, áo dài truyền thống, áo dài mẹ & bé, quần lụa ống suông và phụ kiện đa sắc màu tại Áo Dài An Tâm.',
    alternates: { canonical: '/san-pham' },
    ...(hasFilterQuery ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      type: 'website',
      locale: 'vi_VN',
      url: '/san-pham',
      title: 'Bộ Sưu Tập Sản Phẩm | Áo Dài An Tâm',
      description:
        'Khám phá bộ sưu tập áo dài cách tân, truyền thống, mẹ & bé, quần lụa và phụ kiện với bộ lọc theo màu sắc, kích cỡ và mức giá.',
      images: [{ url: '/images/hero-banner.jpg', alt: 'Sản phẩm Áo Dài An Tâm' }],
    },
    twitter: {
      card: 'summary_large_image',
      title: 'Bộ Sưu Tập Sản Phẩm | Áo Dài An Tâm',
      description:
        'Khám phá bộ sưu tập áo dài cách tân, truyền thống, mẹ & bé, quần lụa và phụ kiện tại Áo Dài An Tâm.',
      images: ['/images/hero-banner.jpg'],
    },
  };
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; color?: string; category?: string }>;
}) {
  const params = await searchParams;
  const [settings, productCategories, products, coupons, articleCategories] =
    await Promise.all([
      getSiteSettings(),
      getProductCategories(),
      getProducts(),
      getActiveCoupons(),
      getArticleCategories(),
    ]);

  const baseUrl = getSiteBaseUrl();
  const catalogJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: 'Tất Cả Sản Phẩm Áo Dài An Tâm',
        description:
          'Bộ sưu tập áo dài cách tân, áo dài truyền thống, áo dài mẹ & bé, quần lụa ống suông và phụ kiện tại Áo Dài An Tâm.',
        url: `${baseUrl}/san-pham`,
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: products.length,
          itemListElement: products.slice(0, 20).map((p, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            url: `${baseUrl}/san-pham/${p.slug}`,
            name: p.name,
            image: toAbsoluteUrl(p.images[0] || '/images/hero-banner.jpg'),
          })),
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: baseUrl },
          { '@type': 'ListItem', position: 2, name: 'Sản phẩm', item: `${baseUrl}/san-pham` },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(catalogJsonLd) }}
      />
      <SiteHeader
        settings={settings}
        productCategories={productCategories}
        articleCategories={articleCategories}
      />
      <main className="flex-1">
        <ProductCatalogClient
          products={products}
          categories={productCategories}
          coupons={coupons}
          filterConfig={settings.filter_config}
          initialCategorySlug={params.category || 'all'}
          initialColor={params.color || 'all'}
          initialQuery={params.q || ''}
        />
      </main>
      <SiteFooter
        settings={settings}
        productCategories={productCategories}
        articleCategories={articleCategories}
      />
    </div>
  );
}
