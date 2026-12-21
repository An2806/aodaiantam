import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Calendar, Clock, ListOrdered, User } from 'lucide-react';
import {
  getArticleBySlug,
  getArticleCategories,
  getArticles,
  getProductCategories,
  getProductsByIds,
  getSiteSettings,
} from '@/lib/data';
import { formatDateVN, processArticleHtml } from '@/lib/format';
import {
  countWordsFromHtml,
  getSiteBaseUrl,
  safeJsonLd,
  toAbsoluteUrl,
} from '@/lib/seo';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { ProductCard } from '@/components/ProductCard';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) {
    return { title: 'Bài viết không tồn tại' };
  }
  const seoTitle = (article.seo_title || article.title).trim();
  const seoDesc = (article.seo_description || article.excerpt || article.title).slice(0, 160);
  const canonicalPath = `/bai-viet/${article.slug}`;
  const coverImg = article.cover_image || '/images/hero-banner.jpg';

  return {
    title: seoTitle,
    description: seoDesc,
    keywords: article.focus_keyword ? [article.focus_keyword] : undefined,
    alternates: { canonical: canonicalPath },
    openGraph: {
      type: 'article',
      locale: 'vi_VN',
      url: canonicalPath,
      title: seoTitle,
      description: seoDesc,
      publishedTime: article.published_at,
      modifiedTime: article.updated_at || article.published_at,
      authors: [article.author_name || 'Áo Dài An Tâm'],
      images: [{ url: coverImg, alt: article.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: seoTitle,
      description: seoDesc,
      images: [coverImg],
    },
  };
}

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [settings, productCategories, articleCategories, article, allArticles] =
    await Promise.all([
      getSiteSettings(),
      getProductCategories(),
      getArticleCategories(),
      getArticleBySlug(slug),
      getArticles(),
    ]);

  if (!article) {
    notFound();
  }

  const { html: formattedHtml, headings } = processArticleHtml(article.content_html || '');
  const taggedProducts = await getProductsByIds(article.related_product_ids || []);
  const relatedArticles = allArticles
    .filter((a) => a.id !== article.id)
    .sort((a, b) =>
      a.category_id === article.category_id ? -1 : b.category_id === article.category_id ? 1 : 0
    )
    .slice(0, 3);

  const baseUrl = getSiteBaseUrl();
  const articleUrl = `${baseUrl}/bai-viet/${article.slug}`;
  const breadcrumbItems = [
    { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: baseUrl },
    { '@type': 'ListItem', position: 2, name: 'Bài viết', item: `${baseUrl}/bai-viet` },
    ...(article.category
      ? [
          {
            '@type': 'ListItem',
            position: 3,
            name: article.category.name,
            item: `${baseUrl}/bai-viet/chuyen-muc/${article.category.slug}`,
          },
          { '@type': 'ListItem', position: 4, name: article.title, item: articleUrl },
        ]
      : [{ '@type': 'ListItem', position: 3, name: article.title, item: articleUrl }]),
  ];

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        headline: article.seo_title || article.title,
        description: article.seo_description || article.excerpt,
        image: [toAbsoluteUrl(article.cover_image || '/images/hero-banner.jpg')],
        datePublished: article.published_at,
        dateModified: article.updated_at || article.published_at,
        inLanguage: 'vi-VN',
        isAccessibleForFree: true,
        ...(article.category?.name ? { articleSection: article.category.name } : {}),
        ...(article.focus_keyword ? { keywords: article.focus_keyword } : {}),
        wordCount: countWordsFromHtml(article.content_html || ''),
        author: {
          '@type': 'Person',
          name: article.author_name || settings.brand_name,
        },
        publisher: {
          '@type': 'Organization',
          name: settings.brand_name,
          url: baseUrl,
          logo: {
            '@type': 'ImageObject',
            url: toAbsoluteUrl('/images/hero-banner.jpg'),
          },
        },
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': articleUrl,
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
        dangerouslySetInnerHTML={{ __html: safeJsonLd(articleJsonLd) }}
      />
      <SiteHeader
        settings={settings}
        productCategories={productCategories}
        articleCategories={articleCategories}
      />

      <main className="flex-1">
        <article className="mx-auto max-w-[1120px] px-5 py-8 space-y-10">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="text-xs text-[#7f856f] flex flex-wrap items-center gap-1.5">
            <Link href="/" className="hover:text-[#8c6d00]">
              Trang chủ
            </Link>
            <span>/</span>
            <Link href="/bai-viet" className="hover:text-[#8c6d00]">
              Bài viết
            </Link>
            {article.category && (
              <>
                <span>/</span>
                <Link
                  href={`/bai-viet/chuyen-muc/${article.category.slug}`}
                  className="hover:text-[#8c6d00]"
                >
                  {article.category.name}
                </Link>
              </>
            )}
            <span>/</span>
            <span className="font-semibold text-[#1f2414] line-clamp-1">{article.title}</span>
          </nav>

          {/* Magazine Hero Header */}
          <header className="max-w-3xl mx-auto text-center space-y-4">
            {article.category && (
              <Link
                href={`/bai-viet/chuyen-muc/${article.category.slug}`}
                className="inline-block rounded-full border border-[#eee49b] bg-[#fffbe0] px-4 py-1 text-xs font-bold text-[#8c6d00]"
              >
                {article.category.name}
              </Link>
            )}
            <h1 className="font-serif-display text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-[#1f2414]">
              {article.title}
            </h1>
            {article.excerpt && (
              <p className="text-base sm:text-lg text-[#535844] leading-relaxed">
                {article.excerpt}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-center gap-5 pt-2 text-xs text-[#7f856f]">
              <span className="inline-flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-[#8c6d00]" /> {article.author_name}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-[#8c6d00]" />{' '}
                {formatDateVN(article.published_at)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#8c6d00]" />{' '}
                {article.reading_minutes} phút đọc
              </span>
            </div>
          </header>

          {/* Cover Image */}
          <div className="overflow-hidden rounded-3xl border border-[#eee49b] bg-[#fefff5] shadow-sm">
            <img
              src={article.cover_image || '/images/hero-banner.jpg'}
              alt={article.title}
              fetchPriority="high"
              decoding="async"
              className="max-h-[520px] w-full object-cover object-top"
            />
          </div>

          {/* Reading Body + Auto Table of Contents */}
          <div className="grid lg:grid-cols-12 gap-10 items-start">
            {/* Sticky Table of Contents on Desktop */}
            {headings.length > 0 && (
              <aside className="lg:col-span-4 lg:sticky lg:top-24 rounded-2xl border border-[#eee49b] bg-[#fefff5] p-5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8c6d00]">
                  <ListOrdered className="h-4 w-4" />
                  Mục Lục Bài Viết
                </div>
                <ul className="space-y-2 text-sm">
                  {headings.map((h) => (
                    <li key={h.id} className={h.level === 3 ? 'pl-4 text-xs' : 'font-medium'}>
                      <a
                        href={`#${h.id}`}
                        className="block text-[#535844] hover:text-[#8c6d00] transition"
                      >
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </aside>
            )}

            {/* Main Prose */}
            <div className={headings.length > 0 ? 'lg:col-span-8 space-y-8' : 'lg:col-span-10 lg:col-start-2 space-y-8'}>
              <div
                className="article-prose"
                dangerouslySetInnerHTML={{ __html: formattedHtml }}
              />

              {/* E-E-A-T Author & Brand Expertise Box */}
              <aside className="rounded-2xl border border-[#eee49b] bg-[#fefff5] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#8c6d00]">
                    Biên tập &amp; Tư vấn chuyên môn
                  </span>
                  <p className="font-serif-display text-lg font-bold text-[#1f2414]">
                    {article.author_name || settings.brand_name}
                  </p>
                  <p className="text-xs text-[#535844] leading-relaxed">
                    Đội ngũ {settings.brand_name} ({settings.address}) — chuyên tư vấn chọn phom,
                    chất liệu lụa và phối phụ kiện áo dài chuẩn dáng.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <Link
                    href="/san-pham"
                    className="rounded-full bg-[#f4d618] px-4 py-2 text-xs font-bold text-[#1f2414] hover:bg-[#e5c400] transition"
                  >
                    Xem Bộ Sưu Tập
                  </Link>
                  <Link
                    href="/lien-he"
                    className="rounded-full border border-[#eee49b] bg-white px-4 py-2 text-xs font-semibold text-[#1f2414] hover:bg-[#fffbe0] transition"
                  >
                    Tư Vấn Số Đo
                  </Link>
                </div>
              </aside>
            </div>
          </div>

          {/* Tagged Related Products inside/at bottom of article */}
          {taggedProducts.length > 0 && (
            <section className="rounded-3xl border border-[#eee49b] bg-[#fffbe0]/70 p-6 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-[#8c6d00]">
                    Sản Phẩm Xuất Hiện Trong Bài
                  </span>
                  <h2 className="mt-1 font-serif-display text-2xl font-bold text-[#1f2414]">
                    Chọn Mua Ngay Các Mẫu Áo Dài Gợi Ý
                  </h2>
                </div>
                <Link
                  href="/san-pham"
                  className="text-xs font-bold text-[#8c6d00] underline"
                >
                  Xem thêm sản phẩm →
                </Link>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {taggedProducts.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    colorOptions={settings.filter_config?.colors}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Related Articles */}
          {relatedArticles.length > 0 && (
            <section className="pt-4 border-t border-[#eee49b] space-y-5">
              <h2 className="font-serif-display text-2xl font-bold text-[#1f2414]">
                Bài Viết Liên Quan
              </h2>
              <div className="grid md:grid-cols-3 gap-6">
                {relatedArticles.map((rel) => (
                  <Link
                    key={rel.id}
                    href={`/bai-viet/${rel.slug}`}
                    className="group overflow-hidden rounded-2xl border border-[#eee49b] bg-white hover:shadow-md transition"
                  >
                    <div className="aspect-[16/10] overflow-hidden bg-[#fefff5]">
                      <img
                        src={rel.cover_image || '/images/hero-banner.jpg'}
                        alt={rel.title}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-4">
                      <span className="text-[11px] font-bold text-[#8c6d00]">
                        {rel.category?.name || 'Cẩm nang'}
                      </span>
                      <h3 className="mt-1 font-serif-display text-base font-bold text-[#1f2414] group-hover:text-[#8c6d00] line-clamp-2">
                        {rel.title}
                      </h3>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </article>
      </main>

      <SiteFooter
        settings={settings}
        productCategories={productCategories}
        articleCategories={articleCategories}
      />
    </div>
  );
}
