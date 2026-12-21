import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  getActiveCoupons,
  getArticleCategories,
  getArticles,
  getProductBySlug,
  getProductCategories,
  getProducts,
  getProductsByIds,
  getSiteSettings,
} from '@/lib/data';
import { COLOR_META } from '@/types/database';
import { formatDateVN } from '@/lib/format';
import {
  getPriceValidUntilDate,
  getSiteBaseUrl,
  safeJsonLd,
  toAbsoluteUrl,
} from '@/lib/seo';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { ProductDetailClient } from '@/components/ProductDetailClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ color?: string }>;
}): Promise<Metadata> {
  const [{ slug }, { color }] = await Promise.all([params, searchParams]);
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
    ...(color ? { robots: { index: false, follow: true } } : {}),
    other: {
      'product:price:amount': String(product.price),
      'product:price:currency': 'VND',
      'product:availability': 'in stock',
    },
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
  const [settings, productCategories, articleCategories, product, allProducts, coupons, allArticles] =
    await Promise.all([
      getSiteSettings(),
      getProductCategories(),
      getArticleCategories(),
      getProductBySlug(slug),
      getProducts(),
      getActiveCoupons(),
      getArticles(),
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

  const relatedArticles = allArticles
    .filter((a) => a.related_product_ids?.includes(product.id))
    .concat(allArticles.filter((a) => !a.related_product_ids?.includes(product.id)))
    .slice(0, 3);

  const colorLabels = product.colors
    .map((key) => {
      const custom = settings.filter_config?.colors?.find((c) => c.key === key);
      return custom?.label || COLOR_META[key]?.label || key;
    })
    .filter(Boolean);

  const isFreeShip = product.price >= settings.free_ship_threshold;
  const shippingFeeValue = isFreeShip ? 0 : settings.shipping_fee;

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
        url: productUrl,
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
        ...(product.fabric ? { material: product.fabric } : {}),
        ...(colorLabels.length > 0 ? { color: colorLabels.join(', ') } : {}),
        offers: {
          '@type': 'Offer',
          url: productUrl,
          priceCurrency: 'VND',
          price: product.price,
          priceValidUntil: getPriceValidUntilDate(),
          availability: 'https://schema.org/InStock',
          itemCondition: 'https://schema.org/NewCondition',
          seller: {
            '@type': 'Organization',
            name: settings.brand_name,
          },
          shippingDetails: {
            '@type': 'OfferShippingDetails',
            shippingRate: {
              '@type': 'MonetaryAmount',
              value: shippingFeeValue,
              currency: 'VND',
            },
            shippingDestination: {
              '@type': 'DefinedRegion',
              addressCountry: 'VN',
            },
            deliveryTime: {
              '@type': 'ShippingDeliveryTime',
              handlingTime: {
                '@type': 'QuantitativeValue',
                minValue: 0,
                maxValue: 1,
                unitCode: 'DAY',
              },
              transitTime: {
                '@type': 'QuantitativeValue',
                minValue: 1,
                maxValue: 4,
                unitCode: 'DAY',
              },
            },
          },
          hasMerchantReturnPolicy: {
            '@type': 'MerchantReturnPolicy',
            applicableCountry: 'VN',
            returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
            merchantReturnDays: 7,
            returnMethod: 'https://schema.org/ReturnByMail',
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

        {relatedArticles.length > 0 && (
          <section className="mx-auto max-w-[1220px] px-5 pb-14">
            <div className="border-t border-[#eee49b] pt-10 space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-[#8c6d00]">
                    Cẩm Nang Phối Đồ
                  </span>
                  <h2 className="mt-1 font-serif-display text-2xl font-bold text-[#1f2414]">
                    Bài Viết Gợi Ý Cho Nàng
                  </h2>
                </div>
                <Link
                  href="/bai-viet"
                  className="text-xs font-bold text-[#8c6d00] hover:underline"
                >
                  Xem tất cả bài viết →
                </Link>
              </div>
              <div className="grid md:grid-cols-3 gap-6">
                {relatedArticles.map((art) => (
                  <Link
                    key={art.id}
                    href={`/bai-viet/${art.slug}`}
                    className="group overflow-hidden rounded-2xl border border-[#eee49b] bg-white flex flex-col hover:-translate-y-1 transition hover:shadow-md"
                  >
                    <div className="aspect-[16/10] overflow-hidden bg-[#fefff5]">
                      <img
                        src={art.cover_image || '/images/hero-banner.jpg'}
                        alt={art.title}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-4 flex-1 flex flex-col">
                      <span className="text-[11px] font-bold text-[#8c6d00]">
                        {art.category?.name || 'Cẩm nang'}
                      </span>
                      <h3 className="mt-1 font-serif-display text-base font-bold text-[#1f2414] group-hover:text-[#8c6d00] line-clamp-2">
                        {art.title}
                      </h3>
                      <span className="mt-auto pt-3 text-xs text-[#7f856f]">
                        {formatDateVN(art.published_at)} • {art.reading_minutes} phút đọc
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
      <SiteFooter
        settings={settings}
        productCategories={productCategories}
        articleCategories={articleCategories}
      />
    </div>
  );
}
