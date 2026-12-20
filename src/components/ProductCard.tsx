'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  COLOR_META,
  type FilterColorOption,
  type Product,
} from '@/types/database';
import { formatVND } from '@/lib/format';
import { useCart } from '@/components/CartProvider';

interface ProductCardProps {
  product: Product;
  highlightColor?: string;
  colorOptions?: FilterColorOption[];
}

export function ProductCard({
  product,
  highlightColor,
  colorOptions,
}: ProductCardProps) {
  const { addToCart } = useCart();
  const initialColor =
    highlightColor && product.colors.includes(highlightColor)
      ? highlightColor
      : product.colors[0] || 'trang';

  const [selectedColor, setSelectedColor] = useState(initialColor);
  const activeColor =
    highlightColor && product.colors.includes(highlightColor)
      ? highlightColor
      : selectedColor;

  const getColorMeta = (key: string) => {
    const custom = colorOptions?.find((c) => c.key === key);
    if (custom) return { label: custom.label, hex: custom.hex };
    return COLOR_META[key];
  };

  const activeColorLabel = getColorMeta(activeColor)?.label || activeColor;
  const defaultColor = product.colors[0] || 'trang';
  const defaultSize = product.sizes.includes('M') ? 'M' : product.sizes[0] || 'M';
  const mainImage = product.images[0] || '/images/hero-banner.jpg';
  const detailHref =
    highlightColor || activeColor !== defaultColor
      ? `/san-pham/${product.slug}?color=${encodeURIComponent(activeColor)}`
      : `/san-pham/${product.slug}`;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#eee49b] bg-white shadow-xs transition duration-200 hover:-translate-y-1 hover:shadow-[0_12px_30px_rgba(229,196,0,0.18)]">
      <Link
        href={detailHref}
        className="relative block aspect-[4/4.6] overflow-hidden bg-[#fefff5]"
      >
        <img
          src={mainImage}
          alt={product.name}
          loading="lazy"
          decoding="async"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = '/images/hero-banner.jpg';
          }}
          className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
        />
        {product.badge && (
          <span className="absolute left-3 top-3 rounded-full bg-[#f4d618] px-3 py-1 text-[11px] font-bold text-[#1f2414] shadow-xs">
            {product.badge}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8c6d00]">
          {product.category?.name || 'Áo Dài An Tâm'}
        </span>

        <Link
          href={detailHref}
          className="mt-1 font-serif-display text-base font-bold text-[#1f2414] hover:text-[#8c6d00] line-clamp-2"
        >
          {product.name}
        </Link>

        <p className="mt-1 text-xs text-[#7f856f] line-clamp-1">{product.fabric}</p>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {product.colors.map((cKey) => {
            const meta = getColorMeta(cKey);
            if (!meta) return null;
            const isActive = cKey === activeColor;
            return (
              <button
                key={cKey}
                type="button"
                onClick={() => setSelectedColor(cKey)}
                title={meta.label}
                aria-label={`Chọn màu ${meta.label}`}
                style={{ backgroundColor: meta.hex }}
                className={`h-4.5 w-4.5 rounded-full border transition ${
                  isActive
                    ? 'scale-110 border-[#1f2414] ring-2 ring-[#f4d618]'
                    : 'border-[#d8d3b8] hover:scale-105'
                }`}
              />
            );
          })}
          <span className="ml-1 text-[11px] font-medium text-[#535844]">
            {activeColorLabel}
          </span>
        </div>

        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-base font-bold text-[#8c6d00]">
            {formatVND(product.price)}
          </span>
          {product.old_price && product.old_price > product.price && (
            <span className="text-xs text-[#7f856f] line-through">
              {formatVND(product.old_price)}
            </span>
          )}
        </div>

        <div className="mt-auto pt-4 grid grid-cols-2 gap-2">
          <Link
            href={detailHref}
            className="flex items-center justify-center rounded-full border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-xs font-semibold text-[#1f2414] hover:bg-[#fffbe0] transition"
          >
            Xem chi tiết
          </Link>
          <button
            type="button"
            onClick={() => addToCart(product, defaultSize, activeColor, 1, activeColorLabel)}
            className="flex items-center justify-center rounded-full bg-[#f4d618] px-3 py-2 text-xs font-bold text-[#1f2414] hover:bg-[#e5c400] transition"
          >
            + Thêm giỏ
          </button>
        </div>
      </div>
    </article>
  );
}
