import React from 'react';
import Link from 'next/link';
import {
  getArticleCategories,
  getProductCategories,
  getSiteSettings,
} from '@/lib/data';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';

export default async function NotFound() {
  const [settings, productCategories, articleCategories] = await Promise.all([
    getSiteSettings(),
    getProductCategories(),
    getArticleCategories(),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <SiteHeader
        settings={settings}
        productCategories={productCategories}
        articleCategories={articleCategories}
      />

      <main className="flex-1 bg-gradient-to-b from-[#fefff5] to-white flex items-center justify-center px-5 py-20">
        <div className="max-w-lg w-full rounded-3xl border border-[#eee49b] bg-white p-8 sm:p-10 text-center space-y-5 shadow-xs">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#fffbe0] border border-[#eee49b] font-serif-display text-2xl font-bold text-[#8c6d00]">
            404
          </span>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#1f2414]">
            Không Tìm Thấy Trang Này
          </h1>
          <p className="text-sm text-[#535844] leading-relaxed">
            Đường dẫn bạn truy cập có thể đã thay đổi hoặc sản phẩm/bài viết hiện đang tạm ẩn.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/"
              className="rounded-full bg-[#f4d618] px-6 py-2.5 text-xs font-bold text-[#1f2414] hover:bg-[#e5c400] transition"
            >
              Về Trang Chủ
            </Link>
            <Link
              href="/san-pham"
              className="rounded-full border border-[#eee49b] bg-[#fefff5] px-6 py-2.5 text-xs font-bold text-[#1f2414] hover:bg-[#fffbe0] transition"
            >
              Xem Sản Phẩm
            </Link>
            <Link
              href="/don-hang"
              className="rounded-full border border-[#eee49b] bg-white px-5 py-2.5 text-xs font-semibold text-[#535844] hover:bg-[#fffbe0] transition"
            >
              Tra Cứu Đơn
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter
        settings={settings}
        productCategories={productCategories}
        articleCategories={articleCategories}
      />
    </div>
  );
}
