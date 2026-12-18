import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getActiveCoupons,
  getArticleCategories,
  getProductCategories,
  getProducts,
  getSiteSettings,
} from '@/lib/data';
import { getSiteBaseUrl, safeJsonLd } from '@/lib/seo';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { ProductCatalogClient } from '@/components/ProductCatalogClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const productCategories = await getProductCategories();
  const matched = productCategories.find((c) => c.slug === slug);
  if (!matched) {
    return { title: 'Chuyên mục không tồn tại' };
  }
  const description =
    matched.description ||
    `Khám phá bộ sưu tập ${matched.name} thiết kế tinh tế, đa dạng màu sắc và kích cỡ tại Áo Dài An Tâm.`;
  const canonicalPath = `/san-pham/chuyen-muc/${matched.slug}`;

  return {
    title: matched.name,
    description,
    alternates: { canonical: canonicalPath },
    openGraph: {
      type: 'website',
      locale: 'vi_VN',
      url: canonicalPath,
      title: `${matched.name} | Áo Dài An Tâm`,
      description,
      images: [{ url: '/images/hero-banner.jpg', alt: matched.name }],
    },
  };
}

export default async function ProductCategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [settings, productCategories, products, coupons, articleCategories] =
    await Promise.all([
      getSiteSettings(),
      getProductCategories(),
      getProducts(),
      getActiveCoupons(),
      getArticleCategories(),
    ]);

  const matched = productCategories.find((c) => c.slug === slug);
  if (!matched) {
    notFound();
  }

  const baseUrl = getSiteBaseUrl();
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: baseUrl },
      { '@type': 'ListItem', position: 2, name: 'Sản phẩm', item: `${baseUrl}/san-pham` },
      {
        '@type': 'ListItem',
        position: 3,
        name: matched.name,
        item: `${baseUrl}/san-pham/chuyen-muc/${matched.slug}`,
      },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }}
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
          initialCategorySlug={slug}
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
