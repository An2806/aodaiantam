'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  Expand,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  ShoppingBag,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import {
  COLOR_META,
  type Coupon,
  type FilterColorOption,
  type Product,
  type SizeGuideRow,
} from '@/types/database';
import { formatVND } from '@/lib/format';
import { trackContactClick, trackViewItem } from '@/lib/analytics';
import { useCart } from '@/components/CartProvider';
import { ProductCard } from '@/components/ProductCard';

interface ProductDetailClientProps {
  product: Product;
  pairedProducts: Product[];
  relatedProducts: Product[];
  sizeGuide: SizeGuideRow[];
  coupons: Coupon[];
  colorOptions?: FilterColorOption[];
  initialColor?: string;
  phone: string;
  phoneDisplay: string;
}

export function ProductDetailClient({
  product,
  pairedProducts,
  relatedProducts,
  sizeGuide,
  coupons,
  colorOptions,
  initialColor,
  phone,
  phoneDisplay,
}: ProductDetailClientProps) {
  const getColorMeta = (key: string) => {
    const custom = colorOptions?.find((c) => c.key === key);
    if (custom) return { label: custom.label, hex: custom.hex };
    return COLOR_META[key];
  };
  const { addToCart, setCartOpen, setPendingCouponCode, showToast } = useCart();

  const gallery = product.images.length > 0 ? product.images : ['/images/hero-banner.jpg'];
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomLightboxOpen, setZoomLightboxOpen] = useState(false);
  const [selectedColor, setSelectedColor] = useState(
    initialColor && product.colors.includes(initialColor)
      ? initialColor
      : product.colors[0] || 'trang'
  );
  const [selectedSize, setSelectedSize] = useState(
    product.sizes.includes('M') ? 'M' : product.sizes[0] || 'M'
  );
  const [qty, setQty] = useState(1);
  const [copiedCoupon, setCopiedCoupon] = useState<string | null>(null);
  const [calcHeight, setCalcHeight] = useState('158');
  const [calcWeight, setCalcWeight] = useState('50');

  useEffect(() => {
    trackViewItem(product);
  }, [product]);

  useEffect(() => {
    if (!zoomLightboxOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setZoomLightboxOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomLightboxOpen]);

  const activeImage = gallery[activeImageIdx] || gallery[0];
  const selectedColorLabel = getColorMeta(selectedColor)?.label || selectedColor;
  const discountPct =
    product.old_price && product.old_price > product.price
      ? Math.round(((product.old_price - product.price) / product.old_price) * 100)
      : 0;

  const recommendedSize = (() => {
    const w = Number(calcWeight);
    const h = Number(calcHeight);
    if (!w || w <= 0 || sizeGuide.length === 0) return null;
    for (const row of sizeGuide) {
      const nums = row.weight.match(/\d+/g)?.map(Number) ?? [];
      if (nums.length >= 2 && w >= nums[0] && w <= nums[1]) {
        if (h >= 168 && row.size === 'S' && sizeGuide.some((r) => r.size === 'M')) {
          return 'M';
        }
        return row.size;
      }
    }
    if (w < 43) return sizeGuide[0]?.size || 'S';
    return sizeGuide[sizeGuide.length - 1]?.size || 'XL';
  })();

  function handleAddAndOpenCart() {
    addToCart(product, selectedSize, selectedColor, qty, selectedColorLabel);
    setCartOpen(true);
  }

  function handleApplyCoupon(code: string) {
    navigator.clipboard?.writeText(code).catch(() => {});
    setPendingCouponCode(code);
    setCopiedCoupon(code);
    showToast(`Đã sao chép mã ${code} để áp dụng trong giỏ hàng!`);
    window.setTimeout(() => setCopiedCoupon(null), 2000);
  }

  return (
    <div className="mx-auto max-w-[1220px] px-5 py-8 space-y-14">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#7f856f] flex flex-wrap items-center gap-1.5">
        <Link href="/" className="hover:text-[#8c6d00]">
          Trang chủ
        </Link>
        <span>/</span>
        <Link href="/san-pham" className="hover:text-[#8c6d00]">
          Sản phẩm
        </Link>
        {product.category && (
          <>
            <span>/</span>
            <Link
              href={`/san-pham/chuyen-muc/${product.category.slug}`}
              className="hover:text-[#8c6d00]"
            >
              {product.category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="font-semibold text-[#1f2414]">{product.name}</span>
      </nav>

      {/* Main 2-Column Product Showcase */}
      <section className="grid lg:grid-cols-12 gap-10 items-start">
        {/* Left: Multi-angle Gallery + Zoom */}
        <div className="lg:col-span-6 space-y-3">
          <div className="group relative aspect-[4/4.7] overflow-hidden rounded-3xl border border-[#eee49b] bg-[#fefff5]">
            <img
              src={activeImage}
              alt={`${product.name} - góc ${activeImageIdx + 1}`}
              fetchPriority="high"
              decoding="async"
              onClick={() => setZoomLightboxOpen(true)}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/images/hero-banner.jpg';
              }}
              className="h-full w-full cursor-zoom-in object-cover object-top transition duration-500 group-hover:scale-108"
            />
            {product.badge && (
              <span className="absolute left-4 top-4 rounded-full bg-[#f4d618] px-3.5 py-1 text-xs font-bold text-[#1f2414] shadow-xs">
                {product.badge}
              </span>
            )}
            <button
              type="button"
              onClick={() => setZoomLightboxOpen(true)}
              className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full border border-[#eee49b] bg-white/95 px-3.5 py-1.5 text-xs font-semibold text-[#1f2414] shadow-sm hover:bg-[#fffbe0]"
            >
              <Expand className="h-3.5 w-3.5 text-[#8c6d00]" />
              Phóng to ảnh
            </button>
          </div>

          {gallery.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
              {gallery.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`aspect-square overflow-hidden rounded-2xl border-2 transition ${
                    idx === activeImageIdx
                      ? 'border-[#8c6d00] ring-2 ring-[#f4d618]'
                      : 'border-[#eee49b] opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${product.name} thumbnail ${idx + 1}`}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Info, Options, Add to Cart, Coupons */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            {product.category && (
              <Link
                href={`/san-pham/chuyen-muc/${product.category.slug}`}
                className="inline-block text-xs font-bold uppercase tracking-widest text-[#8c6d00] hover:underline"
              >
                {product.category.name}
              </Link>
            )}
            <h1 className="mt-1.5 font-serif-display text-3xl sm:text-4xl font-bold text-[#1f2414]">
              {product.name}
            </h1>
            <div className="mt-3 flex flex-wrap items-baseline gap-3">
              <span className="text-2xl sm:text-3xl font-bold text-[#8c6d00]">
                {formatVND(product.price)}
              </span>
              {product.old_price && product.old_price > product.price && (
                <>
                  <span className="text-base text-[#7f856f] line-through">
                    {formatVND(product.old_price)}
                  </span>
                  <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                    -{discountPct}%
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-[#eee49b] bg-[#fefff5] p-4 space-y-2">
            <p className="text-sm text-[#535844] leading-relaxed">{product.description}</p>
            <p className="text-xs text-[#1f2414]">
              <strong>Chất liệu &amp; Chi tiết:</strong> {product.fabric}
            </p>
          </div>

          {/* Monthly Sale Coupon quick box */}
          {coupons.length > 0 && (
            <div className="rounded-2xl border border-dashed border-[#8c6d00]/50 bg-[#fffbe0] p-3.5 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#8c6d00]">
                <Sparkles className="h-3.5 w-3.5" />
                Mã giảm giá sale hàng tháng áp dụng được cho đơn online:
              </div>
              <div className="flex flex-wrap gap-2">
                {coupons.slice(0, 3).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleApplyCoupon(c.code)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#eee49b] bg-white px-3 py-1 text-xs font-bold text-[#1f2414] hover:bg-[#f4d618]"
                  >
                    <Tag className="h-3 w-3 text-[#8c6d00]" />
                    {c.code}
                    {copiedCoupon === c.code && (
                      <Check className="h-3 w-3 text-emerald-600" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Color Selector */}
          <div>
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="font-bold text-[#1f2414]">
                Màu sắc:{' '}
                <span className="text-[#8c6d00]">
                  {getColorMeta(selectedColor)?.label || selectedColor}
                </span>
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {product.colors.map((cKey) => {
                const meta = getColorMeta(cKey);
                if (!meta) return null;
                const active = cKey === selectedColor;
                return (
                  <button
                    key={cKey}
                    type="button"
                    onClick={() => setSelectedColor(cKey)}
                    className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                      active
                        ? 'border-[#1f2414] bg-[#fffbe0] ring-2 ring-[#f4d618]'
                        : 'border-[#eee49b] bg-white hover:bg-[#fefff5]'
                    }`}
                  >
                    <span
                      className="h-4 w-4 rounded-full border border-[#d8d3b8]"
                      style={{ backgroundColor: meta.hex }}
                    />
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Size Selector */}
          <div>
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="font-bold text-[#1f2414]">
                Chọn kích cỡ (Size): <span className="text-[#8c6d00]">{selectedSize}</span>
              </span>
              <a href="#bang-size" className="text-xs font-semibold text-[#8c6d00] underline">
                Xem bảng quy đổi size ↓
              </a>
            </div>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSelectedSize(s)}
                  className={`min-w-[52px] rounded-xl border px-4 py-2 text-sm font-bold transition ${
                    selectedSize === s
                      ? 'border-[#1f2414] bg-[#f4d618] text-[#1f2414]'
                      : 'border-[#eee49b] bg-white text-[#535844] hover:bg-[#fffbe0]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity + Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="inline-flex items-center rounded-full border border-[#eee49b] bg-[#fefff5] px-1">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="p-2.5 text-[#535844] hover:text-[#1f2414]"
                aria-label="Giảm số lượng"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-8 text-center text-sm font-bold">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(20, q + 1))}
                className="p-2.5 text-[#535844] hover:text-[#1f2414]"
                aria-label="Tăng số lượng"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => addToCart(product, selectedSize, selectedColor, qty, selectedColorLabel)}
              className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 rounded-full bg-[#f4d618] px-6 py-3.5 text-sm font-bold text-[#1f2414] shadow-sm hover:bg-[#e5c400] transition"
            >
              <ShoppingBag className="h-4 w-4" />
              Thêm Vào Giỏ Hàng
            </button>

            <button
              type="button"
              onClick={handleAddAndOpenCart}
              className="rounded-full border border-[#1f2414] bg-[#1f2414] px-6 py-3.5 text-sm font-bold text-[#fffbe0] hover:bg-[#343c22] transition"
            >
              Đặt Mua Ngay
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[#535844]">
            <a
              href={`tel:${phone}`}
              onClick={() => trackContactClick('phone', 'product_detail', product.name)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#eee49b] bg-[#fefff5] px-3.5 py-1.5 font-semibold text-[#8c6d00] hover:bg-[#fffbe0]"
            >
              <Phone className="h-3.5 w-3.5" />
              Gọi tư vấn: {phoneDisplay}
            </a>
            <a
              href={`https://zalo.me/${phone.replace(/\D/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackContactClick('zalo', 'product_detail', product.name)}
              className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3.5 py-1.5 font-semibold text-sky-800 hover:bg-sky-100"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Chat Zalo tư vấn mẫu này
            </a>
            <Link
              href={`/lien-he?product=${encodeURIComponent(product.name)}&color=${encodeURIComponent(selectedColorLabel)}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#eee49b] bg-white px-3.5 py-1.5 font-semibold text-[#1f2414] hover:bg-[#fffbe0]"
            >
              Đặt may / Tư vấn số đo →
            </Link>
          </div>
        </div>
      </section>

      {/* Outfit Pairing Suggestions (Gợi ý Phối đồ đi kèm) */}
      {pairedProducts.length > 0 && (
        <section className="rounded-3xl border border-[#eee49b] bg-[#fefff5] p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#8c6d00]">
                Gợi Ý Phối Đồ Đi Kèm
              </span>
              <h2 className="mt-1 font-serif-display text-2xl font-bold text-[#1f2414]">
                Quần Lụa &amp; Phụ Kiện Hợp Tông Nhất
              </h2>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {pairedProducts.map((p) => (
              <ProductCard key={p.id} product={p} colorOptions={colorOptions} highlightColor={selectedColor} />
            ))}
          </div>
        </section>
      )}

      {/* Size Conversion Table */}
      <section id="bang-size" className="rounded-3xl border border-[#eee49b] bg-[#fffbe0] p-6 sm:p-8 scroll-mt-24">
        <h2 className="font-serif-display text-2xl font-bold text-[#1f2414]">
          Bảng Quy Đổi Size Chuẩn Tại Áo Dài An Tâm
        </h2>
        <p className="mt-1 text-xs text-[#535844]">
          Đơn vị: cm • Hỗ trợ tư vấn chọn size miễn phí qua Zalo {phoneDisplay}
        </p>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-[#eee49b] bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#fef397] text-xs font-bold text-[#1f2414]">
              <tr>
                <th className="px-4 py-3">Size</th>
                <th className="px-4 py-3">Cân nặng</th>
                <th className="px-4 py-3">Ngực</th>
                <th className="px-4 py-3">Eo</th>
                <th className="px-4 py-3">Mông</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eee49b]">
              {sizeGuide.map((row) => (
                <tr key={row.size}>
                  <td className="px-4 py-3 font-bold text-[#8c6d00]">{row.size}</td>
                  <td className="px-4 py-3 text-[#535844]">{row.weight}</td>
                  <td className="px-4 py-3 text-[#535844]">{row.bust}</td>
                  <td className="px-4 py-3 text-[#535844]">{row.waist}</td>
                  <td className="px-4 py-3 text-[#535844]">{row.hip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 rounded-2xl border border-[#eee49b] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="font-bold text-[#1f2414]">Gợi ý size nhanh:</span>
            <label className="inline-flex items-center gap-1.5">
              <span className="text-[#535844]">Cao (cm):</span>
              <input
                type="number"
                min={130}
                max={190}
                value={calcHeight}
                onChange={(e) => setCalcHeight(e.target.value)}
                className="w-16 rounded-lg border border-[#eee49b] bg-[#fefff5] px-2 py-1 text-xs font-semibold"
              />
            </label>
            <label className="inline-flex items-center gap-1.5">
              <span className="text-[#535844]">Nặng (kg):</span>
              <input
                type="number"
                min={30}
                max={100}
                value={calcWeight}
                onChange={(e) => setCalcWeight(e.target.value)}
                className="w-16 rounded-lg border border-[#eee49b] bg-[#fefff5] px-2 py-1 text-xs font-semibold"
              />
            </label>
          </div>

          {recommendedSize && (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#535844]">
                Gợi ý phù hợp: <strong className="text-sm text-[#8c6d00]">Size {recommendedSize}</strong>
              </span>
              {product.sizes.includes(recommendedSize) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSize(recommendedSize);
                    showToast(`Đã chọn Size ${recommendedSize} cho bạn!`);
                  }}
                  className="rounded-full bg-[#f4d618] px-3 py-1 font-bold text-[#1f2414] hover:bg-[#e5c400]"
                >
                  Chọn Size {recommendedSize}
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="space-y-5">
          <h2 className="font-serif-display text-2xl font-bold text-[#1f2414]">
            Sản Phẩm Liên Quan
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} colorOptions={colorOptions} />
            ))}
          </div>
        </section>
      )}

      {/* Image Zoom Lightbox Modal */}
      {zoomLightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setZoomLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomLightboxOpen(false)}
            aria-label="Đóng phóng to ảnh"
            className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#1f2414]"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={activeImage}
            alt={product.name}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-[92vw] rounded-2xl object-contain bg-white"
          />
        </div>
      )}
    </div>
  );
}
