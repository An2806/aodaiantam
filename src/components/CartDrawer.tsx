'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  X,
  ShoppingBag,
  Tag,
  Trash2,
  CheckCircle2,
  Truck,
  QrCode,
  Banknote,
  Copy,
  Check,
} from 'lucide-react';
import { useCart } from '@/components/CartProvider';
import { formatVND } from '@/lib/format';
import { trackBeginCheckout, trackContactClick, trackPurchase } from '@/lib/analytics';
import type { Coupon, PaymentMethod, Product } from '@/types/database';

interface CartDrawerProps {
  phoneDisplay?: string;
  phone?: string;
  freeShipThreshold?: number;
  defaultShippingFee?: number;
  bankName?: string;
  bankBin?: string;
  bankAccountNumber?: string;
  bankAccountName?: string;
}

const CUSTOMER_PROFILE_KEY = 'antam_customer_profile_v1';

export function CartDrawer({
  phoneDisplay = '0972 636 759',
  phone = '0972636759',
  freeShipThreshold = 500000,
  defaultShippingFee = 30000,
  bankName = '',
  bankBin = '',
  bankAccountNumber = '',
  bankAccountName = '',
}: CartDrawerProps) {
  const {
    items,
    subtotal,
    isCartOpen,
    setCartOpen,
    updateQty,
    removeItem,
    clearCart,
    syncCartWithLiveProducts,
    appliedCoupon,
    couponDiscount,
    applyCouponObject,
    pendingCouponCode,
    setPendingCouponCode,
    showToast,
  } = useCart();

  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [availableCoupons, setAvailableCoupons] = useState<Coupon[]>([]);

  const [showCheckout, setShowCheckout] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [checkoutError, setCheckoutError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedBankText, setCopiedBankText] = useState<string | null>(null);
  const [confirmingTransfer, setConfirmingTransfer] = useState(false);
  const [transferConfirmed, setTransferConfirmed] = useState(false);

  const [orderSuccess, setOrderSuccess] = useState<{
    order_code: string;
    customer_phone: string;
    total_amount: number;
    payment_method: PaymentMethod;
    vietqr_url?: string;
    bank_info?: {
      bank_name: string;
      bank_account_number: string;
      bank_account_name: string;
    } | null;
  } | null>(null);

  const hasBankTransfer = Boolean(bankBin.trim() && bankAccountNumber.trim());
  const afterDiscount = Math.max(0, subtotal - couponDiscount);
  const shippingFee =
    items.length === 0 ? 0 : afterDiscount >= freeShipThreshold ? 0 : defaultShippingFee;
  const remainingForFreeShip = Math.max(0, freeShipThreshold - afterDiscount);
  const totalAmount = afterDiscount + shippingFee;

  const handleClose = useCallback(() => {
    setOrderSuccess(null);
    setTransferConfirmed(false);
    setCheckoutError('');
    setCartOpen(false);
  }, [setCartOpen]);

  // Clear stale orderSuccess whenever new items are added to cart
  useEffect(() => {
    if (items.length > 0 && orderSuccess) {
      setOrderSuccess(null);
      setTransferConfirmed(false);
    }
  }, [items.length, orderSuccess]);

  // Pre-fill last saved customer profile
  useEffect(() => {
    try {
      const raw = localStorage.getItem(CUSTOMER_PROFILE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as {
          name?: string;
          phone?: string;
          address?: string;
        };
        if (saved.name) setCustomerName((prev) => prev || saved.name || '');
        if (saved.phone) setCustomerPhone((prev) => prev || saved.phone || '');
        if (saved.address) setCustomerAddress((prev) => prev || saved.address || '');
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Escape key closes CartDrawer
  useEffect(() => {
    if (!isCartOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') handleClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCartOpen, handleClose]);

  const handleValidateCoupon = useCallback(
    async (codeOverride?: string, silent = false) => {
      const code = (codeOverride ?? couponInput).trim().toUpperCase();
      setCouponError('');
      if (!code) {
        applyCouponObject(null, 0);
        return;
      }
      setCheckingCoupon(true);
      try {
        const res = await fetch(
          `/api/coupons/validate?code=${encodeURIComponent(code)}&subtotal=${subtotal}`
        );
        const data = await res.json();
        if (!data.valid) {
          applyCouponObject(null, 0);
          if (!silent) {
            setCouponError(data.reason || 'Mã giảm giá chưa hợp lệ.');
          }
        } else {
          applyCouponObject(data.coupon, data.discount_amount);
          setCouponInput(data.coupon.code);
          setPendingCouponCode(data.coupon.code);
          if (!silent) {
            showToast(`Đã áp dụng mã ${data.coupon.code} (-${formatVND(data.discount_amount)})!`);
          }
        }
      } catch {
        if (!silent) {
          setCouponError('Không thể kiểm tra mã giảm giá lúc này.');
        }
      } finally {
        setCheckingCoupon(false);
      }
    },
    [couponInput, subtotal, applyCouponObject, setPendingCouponCode, showToast]
  );

  // Sync live product prices/availability + fetch active coupons + auto-apply pendingCouponCode
  useEffect(() => {
    if (!isCartOpen || items.length === 0) return;

    const ids = Array.from(new Set(items.map((i) => i.productId))).filter(Boolean);
    if (ids.length > 0) {
      fetch(`/api/products/lookup?ids=${encodeURIComponent(ids.join(','))}`)
        .then((r) => r.json())
        .then((data) => {
          if (Array.isArray(data.products)) {
            const { removedCount, updatedPriceCount } = syncCartWithLiveProducts(
              data.products as Product[]
            );
            if (removedCount > 0) {
              showToast(`Đã gỡ ${removedCount} sản phẩm đã ngừng kinh doanh khỏi giỏ hàng.`);
            } else if (updatedPriceCount > 0) {
              showToast('Giá sản phẩm trong giỏ vừa được cập nhật theo bảng giá mới nhất.');
            }
          }
        })
        .catch(() => {});
    }

    fetch('/api/coupons/active')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.coupons)) {
          setAvailableCoupons(data.coupons);
        }
      })
      .catch(() => {});

    if (pendingCouponCode) {
      setCouponInput(pendingCouponCode);
      if (appliedCoupon?.code !== pendingCouponCode) {
        handleValidateCoupon(pendingCouponCode, true);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCartOpen]);

  async function handleOrderSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (items.length === 0) return;
    setCheckoutError('');

    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.trim();
    const phoneDigits = cleanPhone.replace(/\D/g, '');
    const cleanAddress = customerAddress.trim();

    if (cleanName.length < 2) {
      setCheckoutError('Vui lòng nhập họ tên người nhận (tối thiểu 2 ký tự).');
      return;
    }
    if (phoneDigits.length < 8 || phoneDigits.length > 15) {
      setCheckoutError('Số điện thoại cần có 8–15 chữ số để shop liên hệ giao hàng.');
      return;
    }
    if (cleanAddress.length < 5) {
      setCheckoutError('Vui lòng nhập địa chỉ nhận hàng chi tiết hơn.');
      return;
    }

    setSubmitting(true);
    try {
      const effectivePaymentMethod: PaymentMethod =
        paymentMethod === 'bank_transfer' && hasBankTransfer ? 'bank_transfer' : 'cod';

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: cleanName,
          customer_phone: cleanPhone,
          customer_address: cleanAddress,
          note: note.trim(),
          payment_method: effectivePaymentMethod,
          coupon_code: couponDiscount > 0 ? appliedCoupon?.code || null : null,
          items: items.map((i) => ({
            productId: i.productId,
            size: i.size,
            colorKey: i.colorKey,
            qty: i.qty,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCheckoutError(data.error || 'Đặt hàng không thành công.');
        return;
      }

      try {
        localStorage.setItem(
          CUSTOMER_PROFILE_KEY,
          JSON.stringify({
            name: cleanName,
            phone: cleanPhone,
            address: cleanAddress,
          })
        );

        const raw = localStorage.getItem('antam_recent_orders');
        const prev = raw ? JSON.parse(raw) : [];
        const next = [
          {
            order_code: data.order_code,
            customer_phone: cleanPhone,
            created_at: new Date().toISOString(),
          },
          ...(Array.isArray(prev)
            ? prev.filter((o: { order_code?: string }) => o?.order_code !== data.order_code)
            : []),
        ].slice(0, 10);
        localStorage.setItem('antam_recent_orders', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }

      trackPurchase(
        data.order_code,
        items,
        data.total_amount,
        shippingFee,
        couponDiscount > 0 ? appliedCoupon?.code : undefined
      );
      clearCart();
      setShowCheckout(false);
      setNote('');
      setCouponInput('');
      setCouponError('');
      setTransferConfirmed(false);
      setOrderSuccess({
        order_code: data.order_code,
        customer_phone: cleanPhone,
        total_amount: data.total_amount,
        payment_method: data.payment_method || effectivePaymentMethod,
        vietqr_url: data.vietqr_url,
        bank_info: data.bank_info,
      });
    } catch {
      setCheckoutError('Có lỗi kết nối khi gửi đơn hàng. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmTransfer() {
    if (!orderSuccess) return;
    setConfirmingTransfer(true);
    try {
      const res = await fetch('/api/orders/confirm-transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_code: orderSuccess.order_code,
          phone: orderSuccess.customer_phone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Chưa thể gửi xác nhận chuyển khoản.');
        return;
      }
      setTransferConfirmed(true);
      showToast('Đã ghi nhận thông báo chuyển khoản! Shop sẽ đối chiếu và xác nhận sớm.');
    } catch {
      showToast('Lỗi kết nối khi gửi xác nhận chuyển khoản.');
    } finally {
      setConfirmingTransfer(false);
    }
  }

  function copyBankDetail(text: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedBankText(text);
    showToast(`Đã sao chép: ${text}`);
    window.setTimeout(() => setCopiedBankText(null), 2000);
  }

  if (!isCartOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end print:hidden">
      <div
        className="fixed inset-0 bg-[#1f2414]/45 backdrop-blur-xs"
        onClick={handleClose}
      />
      <aside
        aria-label="Giỏ hàng của bạn"
        className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl border-l border-[#eee49b]"
      >
        <div className="flex items-center justify-between border-b border-[#eee49b] bg-[#fefff5] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#8c6d00]" />
            <h3 className="font-serif-display text-lg font-bold text-[#1f2414]">
              Giỏ Hàng Của Bạn
            </h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Đóng giỏ hàng"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#eee49b] text-[#535844] hover:bg-[#fffbe0]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Free shipping progress banner */}
        {items.length > 0 && !orderSuccess && (
          <div className="border-b border-[#eee49b] bg-[#fffbe0] px-5 py-2.5 text-xs">
            <div className="flex items-center gap-2 text-[#1f2414]">
              <Truck className="h-3.5 w-3.5 text-[#8c6d00] shrink-0" />
              {remainingForFreeShip > 0 ? (
                <span>
                  Mua thêm{' '}
                  <strong className="text-[#8c6d00]">{formatVND(remainingForFreeShip)}</strong> để
                  được <strong>Miễn phí vận chuyển</strong>
                </span>
              ) : (
                <span className="font-semibold text-emerald-700">
                  Đơn hàng của bạn đã được Miễn phí vận chuyển toàn quốc!
                </span>
              )}
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#eee49b]/60">
              <div
                className="h-full rounded-full bg-[#8c6d00] transition-all duration-300"
                style={{
                  width: `${
                    freeShipThreshold > 0
                      ? Math.min(100, Math.round((afterDiscount / freeShipThreshold) * 100))
                      : 100
                  }%`,
                }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {orderSuccess ? (
            <div className="rounded-2xl border border-[#eee49b] bg-[#fefff5] p-5 text-center space-y-3">
              <CheckCircle2 className="mx-auto h-11 w-11 text-emerald-600" />
              <h4 className="font-serif-display text-xl font-bold text-[#1f2414]">
                Đặt Hàng Thành Công!
              </h4>
              <p className="text-sm text-[#535844]">
                Mã đơn của bạn là{' '}
                <strong className="text-[#8c6d00]">{orderSuccess.order_code}</strong> • Tổng thanh
                toán: <strong>{formatVND(orderSuccess.total_amount)}</strong>.
              </p>

              {orderSuccess.payment_method === 'bank_transfer' && orderSuccess.vietqr_url && (
                <div className="rounded-2xl border border-[#eee49b] bg-white p-4 text-left space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#8c6d00]">
                    <QrCode className="h-4 w-4" />
                    Quét mã VietQR để chuyển khoản nhanh
                  </div>
                  <img
                    src={orderSuccess.vietqr_url}
                    alt={`Mã VietQR thanh toán đơn ${orderSuccess.order_code}`}
                    className="mx-auto w-52 rounded-xl border border-[#eee49b] bg-white"
                  />
                  {orderSuccess.bank_info && (
                    <div className="space-y-1.5 text-xs text-[#535844]">
                      <div className="flex justify-between gap-2">
                        <span>Ngân hàng:</span>
                        <strong className="text-[#1f2414]">
                          {orderSuccess.bank_info.bank_name}
                        </strong>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span>Số tài khoản:</span>
                        <button
                          type="button"
                          onClick={() => copyBankDetail(orderSuccess.bank_info!.bank_account_number)}
                          className="inline-flex items-center gap-1 font-bold text-[#8c6d00] hover:underline"
                        >
                          {orderSuccess.bank_info.bank_account_number}
                          {copiedBankText === orderSuccess.bank_info.bank_account_number ? (
                            <Check className="h-3 w-3 text-emerald-600" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span>Chủ TK:</span>
                        <strong className="text-[#1f2414]">
                          {orderSuccess.bank_info.bank_account_name}
                        </strong>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span>Nội dung CK:</span>
                        <button
                          type="button"
                          onClick={() => copyBankDetail(`THANH TOAN ${orderSuccess.order_code}`)}
                          className="inline-flex items-center gap-1 font-bold text-[#8c6d00] hover:underline"
                        >
                          THANH TOAN {orderSuccess.order_code}
                          {copiedBankText === `THANH TOAN ${orderSuccess.order_code}` ? (
                            <Check className="h-3 w-3 text-emerald-600" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {transferConfirmed ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-center text-xs font-semibold text-emerald-800">
                      ✓ Đã gửi xác nhận đã chuyển khoản tới shop.
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={confirmingTransfer}
                      onClick={handleConfirmTransfer}
                      className="w-full rounded-full bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {confirmingTransfer ? 'Đang gửi xác nhận...' : 'Tôi Đã Chuyển Khoản'}
                    </button>
                  )}
                </div>
              )}

              <p className="text-xs text-[#7f856f]">
                Áo Dài An Tâm đã lưu đơn hàng và sẽ sớm gọi xác nhận qua SĐT/Zalo{' '}
                <a
                  href={`tel:${phone}`}
                  onClick={() => trackContactClick('phone', 'cart_order_success')}
                  className="font-semibold text-[#8c6d00] underline"
                >
                  {phoneDisplay}
                </a>
                .
              </p>
              <div className="space-y-2 pt-1">
                <Link
                  href={`/don-hang?code=${encodeURIComponent(orderSuccess.order_code)}`}
                  onClick={handleClose}
                  className="block w-full rounded-full border border-[#8c6d00] bg-white px-5 py-2.5 text-sm font-semibold text-[#8c6d00] hover:bg-[#fffbe0]"
                >
                  Xem Thông Tin Đơn Hàng →
                </Link>
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full rounded-full bg-[#f4d618] px-5 py-2.5 text-sm font-semibold text-[#1f2414] hover:bg-[#e5c400]"
                >
                  Tiếp Tục Mua Sắm
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <p className="text-[#535844] font-medium">Giỏ hàng của bạn đang trống.</p>
              <p className="text-sm text-[#7f856f]">
                Hãy chọn áo dài, quần lụa hoặc phụ kiện yêu thích của bạn nhé!
              </p>
              <Link
                href="/san-pham"
                onClick={handleClose}
                className="inline-block rounded-full bg-[#f4d618] px-6 py-2.5 text-sm font-semibold text-[#1f2414] hover:bg-[#e5c400]"
              >
                Xem Sản Phẩm
              </Link>
            </div>
          ) : (
            items.map((item, idx) => (
              <div
                key={`${item.productId}-${item.size}-${item.colorKey}`}
                className="flex gap-3.5 rounded-2xl border border-[#eee49b] bg-[#fefff5] p-3"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = '/images/hero-banner.jpg';
                  }}
                  className="h-22 w-18 rounded-xl object-cover border border-[#eee49b] bg-white shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <Link
                    href={`/san-pham/${item.slug}`}
                    onClick={handleClose}
                    className="block truncate font-semibold text-sm text-[#1f2414] hover:text-[#8c6d00]"
                  >
                    {item.name}
                  </Link>
                  <p className="text-xs text-[#7f856f] mt-0.5">
                    Màu: {item.colorLabel} • Size: {item.size}
                  </p>
                  <p className="text-sm font-bold text-[#8c6d00] mt-1">
                    {formatVND(item.price)}
                  </p>
                  <div className="mt-2 flex items-center justify-between">
                    <div className="inline-flex items-center rounded-full border border-[#eee49b] bg-white">
                      <button
                        type="button"
                        onClick={() => updateQty(idx, -1)}
                        className="px-2.5 py-0.5 text-sm font-semibold hover:bg-[#fffbe0] rounded-l-full"
                        aria-label="Giảm số lượng"
                      >
                        −
                      </button>
                      <span className="px-2.5 text-xs font-semibold">{item.qty}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(idx, 1)}
                        className="px-2.5 py-0.5 text-sm font-semibold hover:bg-[#fffbe0] rounded-r-full"
                        aria-label="Tăng số lượng"
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(idx)}
                      className="inline-flex items-center gap-1 text-xs text-rose-600 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Xóa
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && !orderSuccess && (
          <div className="border-t border-[#eee49b] bg-[#fefff5] px-5 py-4 space-y-3">
            {/* Coupon Input & Quick Chips */}
            <div>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="absolute left-3 top-2.5 h-4 w-4 text-[#8c6d00]" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Nhập mã giảm giá (VD: ANTAM10)"
                    className="w-full rounded-full border border-[#eee49b] bg-white pl-9 pr-3 py-1.5 text-xs focus:border-[#8c6d00] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  disabled={checkingCoupon}
                  onClick={() => handleValidateCoupon()}
                  className="rounded-full border border-[#8c6d00] bg-white px-4 py-1.5 text-xs font-semibold text-[#8c6d00] hover:bg-[#fffbe0] disabled:opacity-50"
                >
                  {checkingCoupon ? 'Đang kiểm...' : 'Áp dụng'}
                </button>
              </div>

              {availableCoupons.length > 0 && !appliedCoupon && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-[#7f856f]">Mã đang có:</span>
                  {availableCoupons.slice(0, 3).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleValidateCoupon(c.code)}
                      className="rounded-full border border-dashed border-[#8c6d00]/50 bg-[#fffbe0] px-2.5 py-0.5 text-[11px] font-bold text-[#8c6d00] hover:bg-[#f4d618] hover:text-[#1f2414]"
                      title={c.title}
                    >
                      {c.code} (
                      {c.discount_type === 'percent'
                        ? `-${c.discount_value}%`
                        : `-${formatVND(c.discount_value)}`}
                      )
                    </button>
                  ))}
                </div>
              )}

              {couponError && <p className="mt-1 text-xs text-rose-600">{couponError}</p>}

              {appliedCoupon && couponDiscount > 0 && (
                <div className="mt-1.5 flex items-center justify-between text-xs text-emerald-700 font-medium">
                  <span>
                    Đã áp mã <strong>{appliedCoupon.code}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      applyCouponObject(null, 0);
                      setPendingCouponCode('');
                      setCouponInput('');
                    }}
                    className="underline text-[#7f856f]"
                  >
                    Bỏ mã
                  </button>
                </div>
              )}

              {appliedCoupon && couponDiscount === 0 && (
                <div className="mt-1.5 flex items-center justify-between text-xs text-amber-700 font-medium">
                  <span>
                    Mã <strong>{appliedCoupon.code}</strong> cần đơn tối thiểu{' '}
                    {formatVND(appliedCoupon.min_order_amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      applyCouponObject(null, 0);
                      setPendingCouponCode('');
                      setCouponInput('');
                    }}
                    className="underline text-[#7f856f]"
                  >
                    Bỏ mã
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-[#535844]">
                <span>Tạm tính</span>
                <strong>{formatVND(subtotal)}</strong>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 text-xs">
                  <span>Giảm giá ({appliedCoupon?.code})</span>
                  <span>−{formatVND(couponDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#535844] text-xs">
                <span>Phí vận chuyển</span>
                <span>{shippingFee === 0 ? 'Miễn phí' : formatVND(shippingFee)}</span>
              </div>
              <div className="flex justify-between border-t border-[#eee49b] pt-2 text-base font-bold text-[#1f2414]">
                <span>Tổng cộng</span>
                <span className="text-[#8c6d00]">{formatVND(totalAmount)}</span>
              </div>
            </div>

            {!showCheckout ? (
              <button
                type="button"
                onClick={() => {
                  trackBeginCheckout(
                    items,
                    subtotal,
                    couponDiscount > 0 ? appliedCoupon?.code : undefined
                  );
                  setShowCheckout(true);
                }}
                className="w-full rounded-full bg-[#f4d618] py-3 text-sm font-bold text-[#1f2414] shadow-sm hover:bg-[#e5c400] transition"
              >
                Tiến Hành Đặt Hàng Online
              </button>
            ) : (
              <form onSubmit={handleOrderSubmit} className="space-y-2.5 pt-1">
                {checkoutError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                    {checkoutError}
                  </div>
                )}

                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Họ tên người nhận *"
                  className="w-full rounded-xl border border-[#eee49b] bg-white px-3.5 py-2 text-sm focus:border-[#8c6d00] focus:outline-none"
                />
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Số điện thoại / Zalo *"
                  className="w-full rounded-xl border border-[#eee49b] bg-white px-3.5 py-2 text-sm focus:border-[#8c6d00] focus:outline-none"
                />
                <input
                  type="text"
                  required
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  placeholder="Địa chỉ nhận hàng chi tiết *"
                  className="w-full rounded-xl border border-[#eee49b] bg-white px-3.5 py-2 text-sm focus:border-[#8c6d00] focus:outline-none"
                />
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ghi chú chiều cao/cân nặng (nếu cần tư vấn size)"
                  className="w-full rounded-xl border border-[#eee49b] bg-white px-3.5 py-2 text-sm focus:border-[#8c6d00] focus:outline-none"
                />

                {/* Payment Method Selector */}
                <div className="grid grid-cols-1 gap-1.5 pt-0.5">
                  <label
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs cursor-pointer transition ${
                      paymentMethod === 'cod'
                        ? 'border-[#8c6d00] bg-[#fffbe0] font-bold text-[#1f2414]'
                        : 'border-[#eee49b] bg-white text-[#535844]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'cod'}
                      onChange={() => setPaymentMethod('cod')}
                      className="accent-[#8c6d00]"
                    />
                    <Banknote className="h-3.5 w-3.5 text-[#8c6d00]" />
                    <span>Thanh toán khi nhận hàng (COD)</span>
                  </label>

                  {hasBankTransfer && (
                    <label
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs cursor-pointer transition ${
                        paymentMethod === 'bank_transfer'
                          ? 'border-[#8c6d00] bg-[#fffbe0] font-bold text-[#1f2414]'
                          : 'border-[#eee49b] bg-white text-[#535844]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === 'bank_transfer'}
                        onChange={() => setPaymentMethod('bank_transfer')}
                        className="accent-[#8c6d00]"
                      />
                      <QrCode className="h-3.5 w-3.5 text-[#8c6d00]" />
                      <span>Chuyển khoản ngân hàng (Quét mã VietQR{bankName ? ` • ${bankName}` : ''})</span>
                    </label>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCheckout(false)}
                    className="rounded-full border border-[#eee49b] bg-white px-4 py-2.5 text-xs font-semibold text-[#535844]"
                  >
                    Quay lại
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 rounded-full bg-[#f4d618] py-2.5 text-sm font-bold text-[#1f2414] hover:bg-[#e5c400] disabled:opacity-50"
                  >
                    {submitting
                      ? 'Đang gửi đơn...'
                      : paymentMethod === 'bank_transfer' && hasBankTransfer
                        ? 'Đặt Hàng & Hiện Mã QR'
                        : 'Xác Nhận Đặt Hàng (COD)'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
