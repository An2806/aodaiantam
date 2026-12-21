'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Filter, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  DEFAULT_FILTER_CONFIG,
  type Coupon,
  type FilterConfig,
  type Product,
  type ProductCategory,
} from '@/types/database';
import { ProductCard } from '@/components/ProductCard';
import { CouponStrip } from '@/components/CouponStrip';

interface ProductCatalogClientProps {
  products: Product[];
  categories: ProductCategory[];
  coupons: Coupon[];
  filterConfig?: FilterConfig;
  initialCategorySlug?: string;
  initialColor?: string;
  initialQuery?: string;
}

export function ProductCatalogClient({
  products,
  categories,
  coupons,
  filterConfig = DEFAULT_FILTER_CONFIG,
  initialCategorySlug = 'all',
  initialColor = 'all',
  initialQuery = '',
}: ProductCatalogClientProps) {
  const [selectedCategory, setSelectedCategory] = useState(initialCategorySlug);
  const [selectedColor, setSelectedColor] = useState(initialColor);
  const [selectedSize, setSelectedSize] = useState('all');
  const [priceRangeId, setPriceRangeId] = useState('all');
  const [sortBy, setSortBy] = useState('featured');
  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  useEffect(() => {
    setSelectedCategory(initialCategorySlug);
  }, [initialCategorySlug]);

  useEffect(() => {
    setSelectedColor(initialColor);
  }, [initialColor]);

  useEffect(() => {
    setSearchTerm(initialQuery);
  }, [initialQuery]);

  // Keep URL query params synced when on /san-pham so filtered views are shareable & preserved on refresh
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.location.pathname !== '/san-pham') return;
    const params = new URLSearchParams();
    if (selectedCategory !== 'all') params.set('category', selectedCategory);
    if (selectedColor !== 'all') params.set('color', selectedColor);
    if (searchTerm.trim()) params.set('q', searchTerm.trim());
    const nextUrl = params.toString() ? `/san-pham?${params.toString()}` : '/san-pham';
    window.history.replaceState(null, '', nextUrl);
  }, [selectedCategory, selectedColor, searchTerm]);

  const activeCategoryObj = categories.find((c) => c.slug === selectedCategory);

  const hasSidebarBlocks =
    filterConfig.show_search ||
    filterConfig.show_categories ||
    filterConfig.show_colors ||
    filterConfig.show_price_ranges ||
    filterConfig.show_sizes;

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const range =
      priceRangeId === 'all'
        ? null
        : filterConfig.price_ranges.find((r) => r.id === priceRangeId) || null;

    let result = products.filter((p) => {
      const catSlug = p.category?.slug || '';
      const matchCat = selectedCategory === 'all' || catSlug === selectedCategory;
      const matchColor = selectedColor === 'all' || p.colors.includes(selectedColor);
      const matchSize = selectedSize === 'all' || p.sizes.includes(selectedSize);
      const matchPrice =
        !range ||
        (p.price >= range.min && (range.max === null || p.price <= range.max));

      const colorNames = p.colors
        .map(
          (c) =>
            filterConfig.colors.find((fc) => fc.key === c)?.label.toLowerCase() || ''
        )
        .join(' ');
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.fabric.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.category?.name || '').toLowerCase().includes(q) ||
        colorNames.includes(q);

      return matchCat && matchColor && matchSize && matchPrice && matchSearch;
    });

    if (sortBy === 'price-asc') {
      result = [...result].sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      result = [...result].sort((a, b) => b.price - a.price);
    } else if (sortBy === 'newest') {
      result = [...result].sort(
        (a, b) =>
          new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
      );
    }
    return result;
  }, [
    products,
    selectedCategory,
    selectedColor,
    selectedSize,
    priceRangeId,
    sortBy,
    searchTerm,
    filterConfig,
  ]);

  function resetAllFilters() {
    setSelectedCategory('all');
    setSelectedColor('all');
    setSelectedSize('all');
    setPriceRangeId('all');
    setSortBy('featured');
    setSearchTerm('');
  }

  const renderFilterSidebar = (scope: 'desktop' | 'mobile') => (
    <div className="space-y-6">
      {filterConfig.show_search && (
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#8c6d00] mb-2.5">
            Tìm kiếm từ khóa
          </h3>
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#7f856f]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tên áo, chất liệu, màu..."
              className="w-full rounded-xl border border-[#eee49b] bg-white pl-9 pr-8 py-2 text-sm focus:border-[#8c6d00] focus:outline-none"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-2.5 text-[#7f856f] hover:text-[#1f2414]"
                aria-label="Xóa từ khóa"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {filterConfig.show_categories && (
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#8c6d00] mb-2.5">
            Chuyên mục
          </h3>
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition ${
                selectedCategory === 'all'
                  ? 'bg-[#f4d618] font-bold text-[#1f2414]'
                  : 'text-[#535844] hover:bg-[#fffbe0]'
              }`}
            >
              <span>Tất cả sản phẩm</span>
              <span className="text-xs opacity-75">{products.length}</span>
            </button>
            {categories.map((cat) => {
              const count = products.filter((p) => p.category?.slug === cat.slug).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition ${
                    selectedCategory === cat.slug
                      ? 'bg-[#f4d618] font-bold text-[#1f2414]'
                      : 'text-[#535844] hover:bg-[#fffbe0]'
                  }`}
                >
                  <span>{cat.name}</span>
                  <span className="text-xs opacity-75">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {filterConfig.show_colors && filterConfig.colors.length > 0 && (
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#8c6d00] mb-2.5">
            Màu sắc
          </h3>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedColor('all')}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                selectedColor === 'all'
                  ? 'border-[#1f2414] bg-[#f4d618] font-bold text-[#1f2414]'
                  : 'border-[#eee49b] bg-white text-[#535844] hover:bg-[#fffbe0]'
              }`}
            >
              Tất cả
            </button>
            {filterConfig.colors.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setSelectedColor(c.key)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                  selectedColor === c.key
                    ? 'border-[#1f2414] bg-[#fffbe0] font-bold text-[#1f2414] ring-1 ring-[#f4d618]'
                    : 'border-[#eee49b] bg-white text-[#535844] hover:bg-[#fffbe0]'
                }`}
              >
                <span
                  className="h-3 w-3 rounded-full border border-[#d8d3b8]"
                  style={{ backgroundColor: c.hex }}
                />
                {c.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {filterConfig.show_price_ranges && filterConfig.price_ranges.length > 0 && (
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#8c6d00] mb-2.5">
            Mức giá
          </h3>
          <div className="space-y-1.5">
            <label
              className={`flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-sm cursor-pointer transition ${
                priceRangeId === 'all'
                  ? 'bg-[#fffbe0] font-semibold text-[#1f2414]'
                  : 'text-[#535844] hover:bg-[#fefff5]'
              }`}
            >
              <input
                type="radio"
                name={`priceRange-${scope}`}
                checked={priceRangeId === 'all'}
                onChange={() => setPriceRangeId('all')}
                className="accent-[#8c6d00]"
              />
              <span>Tất cả mức giá</span>
            </label>
            {filterConfig.price_ranges.map((range) => (
              <label
                key={range.id}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-sm cursor-pointer transition ${
                  priceRangeId === range.id
                    ? 'bg-[#fffbe0] font-semibold text-[#1f2414]'
                    : 'text-[#535844] hover:bg-[#fefff5]'
                }`}
              >
                <input
                  type="radio"
                  name={`priceRange-${scope}`}
                  checked={priceRangeId === range.id}
                  onChange={() => setPriceRangeId(range.id)}
                  className="accent-[#8c6d00]"
                />
                <span>{range.label}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {filterConfig.show_sizes && filterConfig.sizes.length > 0 && (
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#8c6d00] mb-2.5">
            Kích cỡ (Size)
          </h3>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedSize('all')}
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                selectedSize === 'all'
                  ? 'border-[#1f2414] bg-[#f4d618] font-bold'
                  : 'border-[#eee49b] bg-white text-[#535844]'
              }`}
            >
              Tất cả
            </button>
            {filterConfig.sizes.map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setSelectedSize(sz)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                  selectedSize === sz
                    ? 'border-[#1f2414] bg-[#f4d618] font-bold'
                    : 'border-[#eee49b] bg-white text-[#535844] hover:bg-[#fffbe0]'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={resetAllFilters}
        className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-[#eee49b] bg-white py-2.5 text-xs font-bold text-[#535844] hover:bg-[#fffbe0]"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Đặt Lại Bộ Lọc
      </button>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1220px] px-5 py-8 space-y-8">
      <div className="space-y-2">
        <nav aria-label="Breadcrumb" className="text-xs text-[#7f856f] flex items-center gap-1.5">
          <Link href="/" className="hover:text-[#8c6d00]">
            Trang chủ
          </Link>
          <span>/</span>
          <Link href="/san-pham" className="hover:text-[#8c6d00]">
            Sản phẩm
          </Link>
          {activeCategoryObj && (
            <>
              <span>/</span>
              <span className="font-semibold text-[#1f2414]">{activeCategoryObj.name}</span>
            </>
          )}
        </nav>

        <div>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#1f2414]">
            {activeCategoryObj ? activeCategoryObj.name : 'Tất Cả Sản Phẩm Áo Dài'}
          </h1>
          <p className="mt-1 text-sm text-[#535844]">
            {activeCategoryObj?.description ||
              'Khám phá áo dài cách tân, truyền thống, mẹ & bé, quần lụa và phụ kiện với bộ lọc theo màu sắc, kích cỡ và mức giá.'}
          </p>
        </div>

        {/* Crawlable category links for SEO internal linking */}
        {categories.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-2">
            <Link
              href="/san-pham"
              className={`rounded-full border px-3.5 py-1 text-xs font-semibold transition ${
                selectedCategory === 'all'
                  ? 'border-[#1f2414] bg-[#f4d618] text-[#1f2414]'
                  : 'border-[#eee49b] bg-white text-[#535844] hover:bg-[#fffbe0]'
              }`}
            >
              Tất cả
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/san-pham/chuyen-muc/${cat.slug}`}
                className={`rounded-full border px-3.5 py-1 text-xs font-semibold transition ${
                  selectedCategory === cat.slug
                    ? 'border-[#1f2414] bg-[#f4d618] text-[#1f2414]'
                    : 'border-[#eee49b] bg-white text-[#535844] hover:bg-[#fffbe0]'
                }`}
              >
                {cat.name}
              </Link>
            ))}
          </div>
        )}
      </div>

      {coupons.length > 0 && <CouponStrip coupons={coupons} />}

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {hasSidebarBlocks && (
          <>
            <aside className="hidden lg:block lg:col-span-3 rounded-3xl border border-[#eee49b] bg-[#fefff5] p-5 sticky top-24">
              <div className="flex items-center gap-2 pb-3 mb-4 border-b border-[#eee49b]">
                <SlidersHorizontal className="h-4 w-4 text-[#8c6d00]" />
                <h2 className="font-bold text-sm text-[#1f2414]">Bộ Lọc Sản Phẩm</h2>
              </div>
              {renderFilterSidebar('desktop')}
            </aside>

            <div className="lg:hidden flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setMobileFilterOpen((v) => !v)}
                className="inline-flex items-center gap-2 rounded-full border border-[#eee49b] bg-[#fffbe0] px-4 py-2 text-xs font-bold text-[#1f2414]"
              >
                <Filter className="h-3.5 w-3.5 text-[#8c6d00]" />
                {mobileFilterOpen ? 'Ẩn bộ lọc' : 'Mở bộ lọc dọc'}
              </button>

              {filterConfig.show_sort && (
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sắp xếp sản phẩm"
                  className="rounded-full border border-[#eee49b] bg-white px-4 py-2 text-xs font-semibold text-[#1f2414]"
                >
                  <option value="featured">Sắp xếp: Nổi bật</option>
                  <option value="newest">Mới nhất</option>
                  <option value="price-asc">Giá: Thấp đến Cao</option>
                  <option value="price-desc">Giá: Cao đến Thấp</option>
                </select>
              )}
            </div>

            {mobileFilterOpen && (
              <div className="lg:hidden rounded-3xl border border-[#eee49b] bg-[#fefff5] p-5">
                {renderFilterSidebar('mobile')}
              </div>
            )}
          </>
        )}

        <div className={`${hasSidebarBlocks ? 'lg:col-span-9' : 'lg:col-span-12'} space-y-5`}>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#eee49b] bg-[#fefff5] px-4 py-3">
            <span className="text-xs sm:text-sm font-medium text-[#535844]">
              Đang hiển thị <strong className="text-[#1f2414]">{filteredProducts.length}</strong> /{' '}
              {products.length} sản phẩm
            </span>

            {filterConfig.show_sort && (
              <div className="hidden lg:flex items-center gap-2">
                <span className="text-xs text-[#7f856f]">Sắp xếp:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sắp xếp sản phẩm"
                  className="rounded-full border border-[#eee49b] bg-white px-4 py-1.5 text-xs font-semibold text-[#1f2414] focus:border-[#8c6d00] focus:outline-none"
                >
                  <option value="featured">Nổi bật</option>
                  <option value="newest">Mới nhất</option>
                  <option value="price-asc">Giá: Thấp đến Cao</option>
                  <option value="price-desc">Giá: Cao đến Thấp</option>
                </select>
              </div>
            )}
          </div>

          {filteredProducts.length === 0 ? (
            <div className="rounded-3xl border border-[#eee49b] bg-[#fefff5] py-16 px-6 text-center space-y-3">
              <p className="text-[#535844] font-medium">
                Không tìm thấy sản phẩm phù hợp với bộ lọc hoặc từ khóa của bạn.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="rounded-full bg-[#f4d618] px-6 py-2.5 text-xs font-bold text-[#1f2414] hover:bg-[#e5c400]"
              >
                Xem Tất Cả Sản Phẩm
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  colorOptions={filterConfig.colors}
                  highlightColor={selectedColor !== 'all' ? selectedColor : undefined}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
