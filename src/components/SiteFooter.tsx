import React from 'react';
import Link from 'next/link';
import type { ArticleCategory, ProductCategory, SiteSettings } from '@/types/database';

interface SiteFooterProps {
  settings: SiteSettings;
  productCategories: ProductCategory[];
  articleCategories: ArticleCategory[];
}

export function SiteFooter({
  settings,
  productCategories,
  articleCategories,
}: SiteFooterProps) {
  return (
    <footer className="mt-auto border-t border-[#eee49b] bg-[#fefff5] text-[#1f2414] print:hidden">
      <div className="mx-auto max-w-[1220px] px-5 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <div className="inline-flex items-center gap-2.5 mb-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f4d618] font-bold">
              ✿
            </span>
            <span className="font-serif-display text-lg font-bold">
              {settings.brand_name}
            </span>
          </div>
          <p className="text-sm text-[#535844] leading-relaxed">
            Chuyên áo dài cách tân, áo dài truyền thống, áo dài mẹ &amp; bé, quần áo dài và
            phụ kiện đa sắc màu đặt hàng online toàn quốc.
          </p>
        </div>

        <div>
          <p className="font-bold text-sm uppercase tracking-wide text-[#8c6d00] mb-3">
            Chuyên Mục Sản Phẩm
          </p>
          <ul className="space-y-2 text-sm text-[#535844]">
            {productCategories.map((cat) => (
              <li key={cat.id}>
                <Link
                  href={`/san-pham/chuyen-muc/${cat.slug}`}
                  className="hover:text-[#8c6d00]"
                >
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="font-bold text-sm uppercase tracking-wide text-[#8c6d00] mb-3">
            Chuyên Mục Bài Viết
          </p>
          <ul className="space-y-2 text-sm text-[#535844]">
            {articleCategories.map((cat) => (
              <li key={cat.id}>
                <Link
                  href={`/bai-viet/chuyen-muc/${cat.slug}`}
                  className="hover:text-[#8c6d00]"
                >
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="font-bold text-sm uppercase tracking-wide text-[#8c6d00] mb-3">
            Thông Tin Liên Hệ
          </p>
          <ul className="space-y-2 text-sm text-[#535844]">
            <li>📍 {settings.address}</li>
            <li>
              📞{' '}
              <a href={`tel:${settings.phone}`} className="font-semibold hover:text-[#8c6d00]">
                {settings.phone_display}
              </a>
            </li>
            <li>🕒 {settings.opening_hours}</li>
            <li className="pt-1 flex flex-col gap-1.5">
              <Link href="/don-hang" className="font-semibold text-[#8c6d00] underline">
                Tra cứu đơn hàng →
              </Link>
              <Link href="/lien-he" className="font-semibold text-[#8c6d00] underline">
                Gửi tin nhắn tư vấn →
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#eee49b] bg-[#fffbe0] py-4">
        <div className="mx-auto max-w-[1220px] px-5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#535844]">
          <p>
            © 2026 {settings.brand_name} • {settings.address} • SĐT: {settings.phone}
          </p>
          <Link href="/quan-tri" rel="nofollow" className="text-[#7f856f] hover:text-[#8c6d00]">
            Quản trị CMS &amp; Đăng nhập
          </Link>
        </div>
      </div>
    </footer>
  );
}
