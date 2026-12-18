'use client';

import React, { useState } from 'react';
import { Check, Copy, Sparkles, Tag } from 'lucide-react';
import type { Coupon } from '@/types/database';
import { formatDateVN, formatVND } from '@/lib/format';
import { useCart } from '@/components/CartProvider';

export function CouponStrip({ coupons }: { coupons: Coupon[] }) {
  const { setPendingCouponCode, setCartOpen, showToast } = useCart();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  if (coupons.length === 0) return null;

  function handleCopy(code: string) {
    navigator.clipboard?.writeText(code).catch(() => {});
    setPendingCouponCode(code);
    setCopiedCode(code);
    showToast(`Đã sao chép mã ${code}! Mã sẽ được điền sẵn trong giỏ hàng.`);
    window.setTimeout(() => setCopiedCode(null), 2500);
  }

  return (
    <div className="rounded-3xl border border-[#eee49b] bg-gradient-to-r from-[#fffbe0] via-[#fefff5] to-[#fef397]/60 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f4d618] text-[#1f2414]">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-serif-display text-lg font-bold text-[#1f2414]">
              Mã Giảm Giá Đợt Sale Hàng Tháng
            </h2>
            <p className="text-xs text-[#535844]">
              Sao chép mã ưu đãi và áp dụng ngay khi thanh toán đơn hàng online
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="text-xs font-bold text-[#8c6d00] underline"
        >
          Mở giỏ hàng áp mã →
        </button>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {coupons.map((c) => {
          const isCopied = copiedCode === c.code;
          return (
            <div
              key={c.id}
              className="flex flex-col justify-between rounded-2xl border border-dashed border-[#8c6d00]/45 bg-white p-4 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#fffbe0] border border-[#eee49b] px-2.5 py-0.5 text-xs font-bold text-[#8c6d00]">
                    <Tag className="h-3 w-3" />
                    {c.code}
                  </span>
                  <span className="text-xs font-bold text-rose-600">
                    {c.discount_type === 'percent'
                      ? `Giảm ${c.discount_value}%`
                      : `Giảm ${formatVND(c.discount_value)}`}
                  </span>
                </div>
                <h3 className="mt-2 font-bold text-sm text-[#1f2414]">{c.title}</h3>
                <p className="mt-1 text-xs text-[#535844] line-clamp-2">{c.description}</p>
              </div>

              <div className="mt-3 pt-2.5 border-t border-[#eee49b] flex items-center justify-between gap-2">
                <span className="text-[11px] text-[#7f856f]">
                  {c.min_order_amount > 0
                    ? `Đơn từ ${formatVND(c.min_order_amount)}`
                    : 'Mọi đơn hàng'}
                  {c.ends_at ? ` • HSD ${formatDateVN(c.ends_at)}` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(c.code)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#f4d618] px-3 py-1 text-xs font-bold text-[#1f2414] hover:bg-[#e5c400]"
                >
                  {isCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Đã chép
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Lấy mã
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
