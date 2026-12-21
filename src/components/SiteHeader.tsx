'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { ChevronDown, Menu, Search, ShieldCheck, ShoppingBag, X } from 'lucide-react';
import type { ArticleCategory, ProductCategory, SiteSettings } from '@/types/database';
import { useCart } from '@/components/CartProvider';

const CartDrawer = dynamic(
  () => import('@/components/CartDrawer').then((m) => m.CartDrawer),
  { ssr: false }
);

interface SiteHeaderProps {
  settings: SiteSettings;
  productCategories: ProductCategory[];
  articleCategories: ArticleCategory[];
}

export function SiteHeader({
  settings,
  productCategories,
  articleCategories,
}: SiteHeaderProps) {
  const { totalCount, setCartOpen } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const router = useRouter();

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    setMobileOpen(false);
    router.push(q ? `/san-pham?q=${encodeURIComponent(q)}` : '/san-pham');
  }

  return (
    <>
      {/* Announcement Bar */}
      <div className="bg-[#fef397] text-[#1f2414] text-xs font-medium py-2 border-b border-[#eee49b] print:hidden">
        <div className="mx-auto max-w-[1220px] px-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
          <span>🍋 {settings.announcement_text}</span>
          <span className="text-[#8c6d00] hidden sm:inline">•</span>
          <a
            href={`tel:${settings.phone}`}
            className="font-semibold hover:text-[#8c6d00] hover:underline"
          >
            📞 Hotline / Zalo: {settings.phone_display}
          </a>
        </div>
      </div>

      {/* Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#eee49b] print:hidden">
        <div className="mx-auto max-w-[1240px] px-5 h-[74px] flex items-center justify-between gap-2.5">
          <Link href="/" className="inline-flex items-center gap-2.5 shrink-0">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f4d618] text-lg font-bold text-[#1f2414] shadow-xs"
            >
              ✿
            </span>
            <div className="flex flex-col leading-tight">
              <span className="font-serif-display text-lg font-bold text-[#1f2414]">
                {settings.brand_name}
              </span>
              <span className="text-[11px] font-medium text-[#5c614d]">
                {settings.brand_tagline}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation + Compact Inline Search next to Liên Hệ */}
          <div className="hidden lg:flex items-center gap-3 min-w-0">
            <nav
              aria-label="Điều hướng chính"
              className="flex items-center gap-3 xl:gap-4 text-[13px] xl:text-sm font-medium text-[#1f2414]"
            >
              <Link href="/" className="hover:text-[#8c6d00] transition whitespace-nowrap">
                Trang Chủ
              </Link>

              {/* Products Dropdown */}
              <div className="relative group py-2">
                <Link
                  href="/san-pham"
                  className="inline-flex items-center gap-1 hover:text-[#8c6d00] transition whitespace-nowrap"
                >
                  Sản Phẩm
                  <ChevronDown className="h-3.5 w-3.5 text-[#8c6d00]" />
                </Link>
                <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 transition-all duration-150 absolute left-0 top-full pt-1.5 w-60 z-50">
                  <div className="rounded-2xl border border-[#eee49b] bg-white p-2 shadow-xl">
                    <Link
                      href="/san-pham"
                      className="block rounded-xl px-3.5 py-2 text-sm font-semibold text-[#8c6d00] hover:bg-[#fffbe0]"
                    >
                      Tất cả sản phẩm
                    </Link>
                    {productCategories.map((cat) => (
                      <Link
                        key={cat.id}
                        href={`/san-pham/chuyen-muc/${cat.slug}`}
                        className="block rounded-xl px-3.5 py-2 text-sm text-[#1f2414] hover:bg-[#fffbe0] hover:text-[#8c6d00]"
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>

              {/* Articles Dropdown */}
              <div className="relative group py-2">
                <Link
                  href="/bai-viet"
                  className="inline-flex items-center gap-1 hover:text-[#8c6d00] transition whitespace-nowrap"
                >
                  Bài Viết
                  <ChevronDown className="h-3.5 w-3.5 text-[#8c6d00]" />
                </Link>
                <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 transition-all duration-150 absolute left-0 top-full pt-1.5 w-64 z-50">
                  <div className="rounded-2xl border border-[#eee49b] bg-white p-2 shadow-xl">
                    <Link
                      href="/bai-viet"
                      className="block rounded-xl px-3.5 py-2 text-sm font-semibold text-[#8c6d00] hover:bg-[#fffbe0]"
                    >
                      Tất cả bài viết
                    </Link>
                    {articleCategories.map((cat) => (
                      <Link
                        key={cat.id}
                        href={`/bai-viet/chuyen-muc/${cat.slug}`}
                        className="block rounded-xl px-3.5 py-2 text-sm text-[#1f2414] hover:bg-[#fffbe0] hover:text-[#8c6d00]"
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>

              <Link
                href="/#gioi-thieu"
                className="hover:text-[#8c6d00] transition whitespace-nowrap"
              >
                Giới Thiệu
              </Link>

              <Link
                href="/don-hang"
                rel="nofollow"
                className="hover:text-[#8c6d00] transition whitespace-nowrap"
              >
                Đơn Hàng
              </Link>

              <Link
                href="/lien-he"
                className="hover:text-[#8c6d00] transition whitespace-nowrap"
              >
                Liên Hệ
              </Link>
            </nav>

            {/* Compact Search Bar right next to Liên Hệ */}
            <form
              onSubmit={handleSearchSubmit}
              className="relative flex items-center w-32 xl:w-44 shrink-0"
            >
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm áo dài, màu sắc..."
                aria-label="Tìm kiếm sản phẩm"
                className="w-full rounded-full border border-[#eee49b] bg-[#fefff5] pl-3.5 pr-9 py-1.5 text-xs text-[#1f2414] placeholder:text-[#5c614d] focus:border-[#8c6d00] focus:bg-white focus:outline-none transition"
              />
              <button
                type="submit"
                aria-label="Tìm kiếm"
                className="absolute right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#f4d618] text-[#1f2414] hover:bg-[#e5c400] transition"
              >
                <Search className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>

          {/* Header Right Actions: Admin + Cart + Mobile Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/quan-tri"
              rel="nofollow"
              className="hidden lg:inline-flex h-9 items-center gap-1.5 rounded-full border border-[#eee49b] bg-white px-3 text-xs font-semibold text-[#535844] hover:bg-[#fffbe0] hover:text-[#8c6d00] transition whitespace-nowrap"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#8c6d00]" />
              <span>Quản trị</span>
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Mở giỏ hàng"
              className="relative flex h-9 items-center gap-1.5 rounded-full border border-[#eee49b] bg-[#fffbe0] px-3 text-xs xl:text-sm font-semibold text-[#1f2414] hover:bg-[#fef397] whitespace-nowrap"
            >
              <ShoppingBag className="h-4.5 w-4.5 text-[#8c6d00]" />
              <span className="hidden sm:inline">Giỏ hàng</span>
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#f4d618] px-1.5 text-xs font-bold text-[#1f2414]">
                {totalCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Mở menu di động"
              className="lg:hidden flex h-10 w-10 items-center justify-center rounded-full border border-[#eee49b] bg-white text-[#1f2414]"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav (includes compact search bar) */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-[#eee49b] bg-white px-5 py-4 space-y-3">
            <form onSubmit={handleSearchSubmit} className="relative flex items-center">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm áo dài, màu sắc..."
                className="w-full rounded-full border border-[#eee49b] bg-[#fefff5] pl-4 pr-10 py-2 text-sm focus:border-[#8c6d00] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Tìm kiếm"
                className="absolute right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#f4d618] text-[#1f2414]"
              >
                <Search className="h-4 w-4" />
              </button>
            </form>

            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="block font-semibold text-[#1f2414]"
            >
              Trang Chủ
            </Link>
            <div>
              <Link
                href="/san-pham"
                onClick={() => setMobileOpen(false)}
                className="block font-semibold text-[#1f2414] mb-1.5"
              >
                Sản Phẩm
              </Link>
              <div className="pl-3 space-y-1 border-l-2 border-[#eee49b]">
                {productCategories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/san-pham/chuyen-muc/${cat.slug}`}
                    onClick={() => setMobileOpen(false)}
                    className="block text-sm text-[#535844] py-0.5"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
            <div>
              <Link
                href="/bai-viet"
                onClick={() => setMobileOpen(false)}
                className="block font-semibold text-[#1f2414] mb-1.5"
              >
                Bài Viết
              </Link>
              <div className="pl-3 space-y-1 border-l-2 border-[#eee49b]">
                {articleCategories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/bai-viet/chuyen-muc/${cat.slug}`}
                    onClick={() => setMobileOpen(false)}
                    className="block text-sm text-[#535844] py-0.5"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
            <Link
              href="/#gioi-thieu"
              onClick={() => setMobileOpen(false)}
              className="block font-semibold text-[#1f2414]"
            >
              Giới Thiệu &amp; Bảng Size
            </Link>
            <Link
              href="/don-hang"
              rel="nofollow"
              onClick={() => setMobileOpen(false)}
              className="block font-semibold text-[#1f2414]"
            >
              Đơn Hàng
            </Link>
            <Link
              href="/lien-he"
              onClick={() => setMobileOpen(false)}
              className="block font-semibold text-[#1f2414]"
            >
              Liên Hệ
            </Link>
            <Link
              href="/quan-tri"
              rel="nofollow"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center gap-1.5 font-semibold text-[#8c6d00]"
            >
              <ShieldCheck className="h-4 w-4" />
              Trang Quản Trị (Đăng nhập)
            </Link>
          </div>
        )}
      </header>

      <CartDrawer
        phoneDisplay={settings.phone_display}
        phone={settings.phone}
        freeShipThreshold={settings.free_ship_threshold}
        defaultShippingFee={settings.shipping_fee}
        bankName={settings.bank_name}
        bankBin={settings.bank_bin}
        bankAccountNumber={settings.bank_account_number}
        bankAccountName={settings.bank_account_name}
      />
    </>
  );
}
