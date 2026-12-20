import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getActiveCoupons,
  getArticleCategories,
  getProductBySlug,
  getProductCategories,
  getProducts,
  getProductsByIds,
  getSiteSettings,
} from '@/lib/data';
import { getSiteBaseUrl, safeJsonLd, toAbsoluteUrl } from '@/lib/seo';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { ProductDetailClient } from '@/components/ProductDetailClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) {
    return { title: 'Sản phẩm không tồn tại' };
  }
  const description = (product.description || product.fabric || product.name).slice(0, 160);
  const canonicalPath = `/san-pham/${product.slug}`;
  const primaryImage = product.images[0] || '/images/hero-banner.jpg';

  return {
    title: product.name,
    description,
    alternates: { canonical: canonicalPath },
    openGraph: {
      type: 'website',
      locale: 'vi_VN',
      url: canonicalPath,
      title: `${product.name} | Áo Dài An Tâm`,
      description,
      images: product.images.length
        ? product.images.slice(0, 4).map((img) => ({ url: img, alt: product.name }))
        : [{ url: primaryImage, alt: product.name }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${product.name} | Áo Dài An Tâm`,
      description,
      images: [primaryImage],
    },
  };
}

export default async function ProductDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ color?: string }>;
}) {
  const [{ slug }, { color }] = await Promise.all([params, searchParams]);
  const [settings, productCategories, articleCategories, product, allProducts, coupons] =
    await Promise.all([
      getSiteSettings(),
      getProductCategories(),
      getArticleCategories(),
      getProductBySlug(slug),
      getProducts(),
      getActiveCoupons(),
    ]);

  if (!product) {
    notFound();
  }

  const pairedProducts =
    product.paired_product_ids.length > 0
      ? await getProductsByIds(product.paired_product_ids)
      : allProducts
          .filter(
            (p) =>
              p.id !== product.id &&
              (p.category?.slug === 'quan-ao-dai' || p.category?.slug === 'phu-kien')
          )
          .slice(0, 3);

  const relatedProducts = allProducts
    .filter((p) => p.id !== product.id && p.category_id === product.category_id)
    .slice(0, 4);

  const baseUrl = getSiteBaseUrl();
  const productUrl = `${baseUrl}/san-pham/${product.slug}`;
  const breadcrumbItems = [
    { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: baseUrl },
    { '@type': 'ListItem', position: 2, name: 'Sản phẩm', item: `${baseUrl}/san-pham` },
    ...(product.category
      ? [
          {
            '@type': 'ListItem',
            position: 3,
            name: product.category.name,
            item: `${baseUrl}/san-pham/chuyen-muc/${product.category.slug}`,
          },
          { '@type': 'ListItem', position: 4, name: product.name, item: productUrl },
        ]
      : [{ '@type': 'ListItem', position: 3, name: product.name, item: productUrl }]),
  ];

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        name: product.name,
        description: product.description || product.fabric,
        sku: product.slug,
        image: (product.images.length ? product.images : ['/images/hero-banner.jpg']).map(
          toAbsoluteUrl
        ),
        brand: {
          '@type': 'Brand',
          name: settings.brand_name,
        },
        ...(product.category ? { category: product.category.name } : {}),
        offers: {
          '@type': 'Offer',
          url: productUrl,
          priceCurrency: 'VND',
          price: product.price,
          availability: 'https://schema.org/InStock',
          itemCondition: 'https://schema.org/NewCondition',
          seller: {
            '@type': 'Organization',
            name: settings.brand_name,
          },
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbItems,
      },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(productJsonLd) }}
      />
      <SiteHeader
        settings={settings}
        productCategories={productCategories}
        articleCategories={articleCategories}
      />
      <main className="flex-1">
        <ProductDetailClient
          product={product}
          pairedProducts={pairedProducts}
          relatedProducts={relatedProducts}
          sizeGuide={settings.size_guide}
          coupons={coupons}
          colorOptions={settings.filter_config?.colors}
          initialColor={color}
          phone={settings.phone}
          phoneDisplay={settings.phone_display}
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
