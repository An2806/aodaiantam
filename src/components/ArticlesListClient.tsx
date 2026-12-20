'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Clock, Pin, Search, X } from 'lucide-react';
import type { Article, ArticleCategory } from '@/types/database';
import { formatDateVN } from '@/lib/format';

interface ArticlesListClientProps {
  articles: Article[];
  categories: ArticleCategory[];
  initialCategorySlug?: string;
}

export function ArticlesListClient({
  articles,
  categories,
  initialCategorySlug = 'all',
}: ArticlesListClientProps) {
  const [selectedCategory, setSelectedCategory] = useState(initialCategorySlug);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    setSelectedCategory(initialCategorySlug);
  }, [initialCategorySlug]);

  const activeCategoryObj = categories.find((c) => c.slug === selectedCategory);
  const pinnedArticle = articles.find(
    (a) =>
      a.is_pinned &&
      (selectedCategory === 'all' || a.category?.slug === selectedCategory)
  );

  const filteredArticles = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return articles.filter((a) => {
      const matchCat =
        selectedCategory === 'all' || a.category?.slug === selectedCategory;
      const matchSearch =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q) ||
        (a.category?.name || '').toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [articles, selectedCategory, searchTerm]);

  const listToRender =
    !searchTerm && pinnedArticle
      ? filteredArticles.filter((a) => a.id !== pinnedArticle.id)
      : filteredArticles;

  return (
    <div className="mx-auto max-w-[1220px] px-5 py-8 space-y-8">
      {/* Breadcrumb & Header */}
      <div className="space-y-2">
        <nav aria-label="Breadcrumb" className="text-xs text-[#7f856f] flex items-center gap-1.5">
          <Link href="/" className="hover:text-[#8c6d00]">
            Trang chủ
          </Link>
          <span>/</span>
          <Link href="/bai-viet" className="hover:text-[#8c6d00]">
            Bài viết
          </Link>
          {activeCategoryObj && (
            <>
              <span>/</span>
              <span className="font-semibold text-[#1f2414]">{activeCategoryObj.name}</span>
            </>
          )}
        </nav>

        <h1 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#1f2414]">
          {activeCategoryObj ? activeCategoryObj.name : 'Tạp Chí & Cẩm Nang Áo Dài'}
        </h1>
        <p className="text-sm text-[#535844] max-w-2xl">
          {activeCategoryObj?.description ||
            'Tổng hợp bí quyết chọn phom áo dài, gợi ý phối màu & phụ kiện, tin tức ưu đãi hàng tháng và câu chuyện vẻ đẹp áo dài Việt.'}
        </p>
      </div>

      {/* Category Filter Pills & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-[#eee49b] bg-[#fefff5] p-4">
        <div className="flex flex-wrap gap-2">
          <Link
            href="/bai-viet"
            className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
              selectedCategory === 'all'
                ? 'border-[#1f2414] bg-[#f4d618] text-[#1f2414]'
                : 'border-[#eee49b] bg-white text-[#535844] hover:bg-[#fffbe0]'
            }`}
          >
            Tất cả ({articles.length})
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/bai-viet/chuyen-muc/${cat.slug}`}
              className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                selectedCategory === cat.slug
                  ? 'border-[#1f2414] bg-[#f4d618] text-[#1f2414]'
                  : 'border-[#eee49b] bg-white text-[#535844] hover:bg-[#fffbe0]'
              }`}
            >
              {cat.name}
            </Link>
          ))}
        </div>

        <div className="relative w-full md:w-72 shrink-0">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#7f856f]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm bài viết..."
            className="w-full rounded-full border border-[#eee49b] bg-white pl-9 pr-8 py-1.5 text-sm focus:border-[#8c6d00] focus:outline-none"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute right-2.5 top-2 text-[#7f856f]"
              aria-label="Xóa tìm kiếm"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Pinned Featured Article */}
      {!searchTerm && pinnedArticle && (
        <Link
          href={`/bai-viet/${pinnedArticle.slug}`}
          className="group grid lg:grid-cols-12 overflow-hidden rounded-3xl border border-[#eee49b] bg-[#fffbe0] shadow-xs hover:shadow-md transition"
        >
          <div className="lg:col-span-6 aspect-[16/10] lg:aspect-auto overflow-hidden bg-white">
            <img
              src={pinnedArticle.cover_image || '/images/hero-banner.jpg'}
              alt={pinnedArticle.title}
              fetchPriority="high"
              decoding="async"
              className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
            />
          </div>
          <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-center space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#f4d618] px-3 py-1 text-[11px] font-bold text-[#1f2414]">
                <Pin className="h-3 w-3" /> Bài Viết Nổi Bật
              </span>
              {pinnedArticle.category && (
                <span className="rounded-full border border-[#eee49b] bg-white px-3 py-1 text-[11px] font-semibold text-[#8c6d00]">
                  {pinnedArticle.category.name}
                </span>
              )}
            </div>
            <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#1f2414] group-hover:text-[#8c6d00]">
              {pinnedArticle.title}
            </h2>
            <p className="text-sm text-[#535844] leading-relaxed">
              {pinnedArticle.excerpt}
            </p>
            <div className="flex items-center gap-4 text-xs text-[#7f856f] pt-2">
              <span>{formatDateVN(pinnedArticle.published_at)}</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" /> {pinnedArticle.reading_minutes} phút đọc
              </span>
              <span className="font-bold text-[#8c6d00]">Đọc bài viết →</span>
            </div>
          </div>
        </Link>
      )}

      {/* Articles Grid */}
      {filteredArticles.length === 0 ? (
        <div className="rounded-3xl border border-[#eee49b] bg-[#fefff5] py-16 text-center space-y-3">
          <p className="text-[#535844]">Không tìm thấy bài viết nào phù hợp.</p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setSearchTerm('');
            }}
            className="rounded-full bg-[#f4d618] px-5 py-2 text-xs font-bold text-[#1f2414]"
          >
            Xem Tất Cả Bài Viết
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {listToRender.map((art) => (
            <Link
              key={art.id}
              href={`/bai-viet/${art.slug}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#eee49b] bg-white transition hover:-translate-y-1 hover:shadow-md"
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
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-[#8c6d00]">
                    {art.category?.name || 'Cẩm nang'}
                  </span>
                  <span className="text-[#7f856f] inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {art.reading_minutes} phút đọc
                  </span>
                </div>
                <h2 className="mt-2 font-serif-display text-xl font-bold text-[#1f2414] group-hover:text-[#8c6d00] line-clamp-2">
                  {art.title}
                </h2>
                <p className="mt-2 text-sm text-[#535844] line-clamp-3">{art.excerpt}</p>
                <div className="mt-auto pt-4 flex items-center justify-between text-xs text-[#7f856f]">
                  <span>{formatDateVN(art.published_at)}</span>
                  <span className="font-bold text-[#8c6d00]">Đọc tiếp →</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
