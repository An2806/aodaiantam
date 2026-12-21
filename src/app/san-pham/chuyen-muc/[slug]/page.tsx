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
import { getSiteBaseUrl, safeJsonLd, toAbsoluteUrl } from '@/lib/seo';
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
  const [productCategories, products] = await Promise.all([
    getProductCategories(),
    getProducts(),
  ]);
  const matched = productCategories.find((c) => c.slug === slug);
  if (!matched) {
    return { title: 'Chuyên mục không tồn tại' };
  }
  const description =
    matched.description ||
    `Khám phá bộ sưu tập ${matched.name} thiết kế tinh tế, đa dạng màu sắc và kích cỡ tại Áo Dài An Tâm.`;
  const canonicalPath = `/san-pham/chuyen-muc/${matched.slug}`;
  const firstProductImg =
    products.find((p) => p.category_id === matched.id && p.images.length > 0)?.images[0] ||
    '/images/hero-banner.jpg';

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
      images: [{ url: firstProductImg, alt: matched.name }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${matched.name} | Áo Dài An Tâm`,
      description,
      images: [firstProductImg],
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
  const categoryProducts = products.filter((p) => p.category_id === matched.id);
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: matched.name,
        description: matched.description || undefined,
        url: `${baseUrl}/san-pham/chuyen-muc/${matched.slug}`,
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: categoryProducts.length,
          itemListElement: categoryProducts.slice(0, 20).map((p, idx) => ({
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
          {
            '@type': 'ListItem',
            position: 3,
            name: matched.name,
            item: `${baseUrl}/san-pham/chuyen-muc/${matched.slug}`,
          },
        ],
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
