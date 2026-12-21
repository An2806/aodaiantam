import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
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

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const articleCategories = await getArticleCategories();
  const matched = articleCategories.find((c) => c.slug === slug);
  if (!matched) {
    return { title: 'Chuyên mục bài viết không tồn tại' };
  }
  const description =
    matched.description ||
    `Tổng hợp bài viết chuyên mục ${matched.name} tại Tạp Chí Áo Dài An Tâm.`;
  const canonicalPath = `/bai-viet/chuyen-muc/${matched.slug}`;

  return {
    title: `${matched.name} — Cẩm Nang Áo Dài`,
    description,
    alternates: { canonical: canonicalPath },
    openGraph: {
      type: 'website',
      locale: 'vi_VN',
      url: canonicalPath,
      title: `${matched.name} | Áo Dài An Tâm`,
      description,
      images: [{ url: '/images/blog-phoi-do.jpg', alt: matched.name }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${matched.name} | Áo Dài An Tâm`,
      description,
      images: ['/images/blog-phoi-do.jpg'],
    },
  };
}

export default async function ArticleCategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [settings, productCategories, articleCategories, articles] = await Promise.all([
    getSiteSettings(),
    getProductCategories(),
    getArticleCategories(),
    getArticles(),
  ]);

  const matched = articleCategories.find((c) => c.slug === slug);
  if (!matched) {
    notFound();
  }

  const baseUrl = getSiteBaseUrl();
  const categoryArticles = articles.filter((a) => a.category_id === matched.id);
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: `${matched.name} — Cẩm Nang Áo Dài`,
        description: matched.description || undefined,
        url: `${baseUrl}/bai-viet/chuyen-muc/${matched.slug}`,
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: categoryArticles.length,
          itemListElement: categoryArticles.slice(0, 20).map((a, idx) => ({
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
          {
            '@type': 'ListItem',
            position: 3,
            name: matched.name,
            item: `${baseUrl}/bai-viet/chuyen-muc/${matched.slug}`,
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
        <ArticlesListClient
          articles={articles}
          categories={articleCategories}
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
