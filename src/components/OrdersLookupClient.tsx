'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ClipboardList,
  MapPin,
  PackageCheck,
  Phone,
  Printer,
  QrCode,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Truck,
  User,
  XCircle,
} from 'lucide-react';
import {
  ORDER_STATUS_META,
  PAYMENT_METHOD_META,
  PAYMENT_STATUS_META,
  type Order,
  type OrderItem,
  type OrderStatus,
  type PaymentMethod,
  type PaymentStatus,
  type Product,
} from '@/types/database';
import { buildVietQrUrl, formatDateVN, formatVND } from '@/lib/format';
import { useCart } from '@/components/CartProvider';

export interface PublicOrderInfo {
  id: string;
  order_code: string;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  note: string;
  items: OrderItem[];
  subtotal: number;
  discount_amount: number;
  coupon_code: string | null;
  shipping_fee: number;
  total_amount: number;
  payment_method?: PaymentMethod;
  payment_status?: PaymentStatus;
  status: OrderStatus;
  created_at: string;
  is_verified?: boolean;
}

interface RecentSavedOrder {
  order_code: string;
  customer_phone: string;
  created_at: string;
}

interface OrdersLookupClientProps {
  initialCode?: string;
  phoneDisplay: string;
  phoneHref: string;
  brandName?: string;
  bankName?: string;
  bankBin?: string;
  bankAccountNumber?: string;
  bankAccountName?: string;
  isAdmin: boolean;
  initialAdminOrders: Order[];
}

const RECENT_ORDERS_KEY = 'antam_recent_orders';

const PROGRESS_STEPS: { key: Exclude<OrderStatus, 'da_huy'>; label: string; icon: React.ReactNode }[] = [
  { key: 'moi', label: 'Mới đặt', icon: <ClipboardList className="h-3.5 w-3.5" /> },
  { key: 'da_goi_tu_van', label: 'Đã gọi tư vấn', icon: <Phone className="h-3.5 w-3.5" /> },
  { key: 'dang_giao', label: 'Đang giao hàng', icon: <Truck className="h-3.5 w-3.5" /> },
  { key: 'hoan_tat', label: 'Hoàn tất', icon: <PackageCheck className="h-3.5 w-3.5" /> },
];

export function OrdersLookupClient({
  initialCode = '',
  phoneDisplay,
  phoneHref,
  brandName = 'Áo Dài An Tâm',
  bankName = '',
  bankBin = '',
  bankAccountNumber = '',
  bankAccountName = '',
  isAdmin,
  initialAdminOrders,
}: OrdersLookupClientProps) {
  const { addToCart, setCartOpen, showToast } = useCart();

  const [orderCode, setOrderCode] = useState(initialCode.toUpperCase());
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [results, setResults] = useState<PublicOrderInfo[]>([]);
  const [recentOrders, setRecentOrders] = useState<RecentSavedOrder[]>([]);

  // Cancel order modal/inline state
  const [cancelingCode, setCancelingCode] = useState<string | null>(null);
  const [cancelPhone, setCancelPhone] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [cancelingSubmitting, setCancelingSubmitting] = useState(false);
  const [confirmingTransferCode, setConfirmingTransferCode] = useState<string | null>(null);
  const [reorderingId, setReorderingId] = useState<string | null>(null);

  const performLookup = useCallback(async (codeVal: string, phoneVal: string) => {
    const cleanCode = codeVal.trim().toUpperCase();
    const cleanPhone = phoneVal.trim();

    setErrorMsg('');
    if (!cleanCode && cleanPhone.replace(/\D/g, '').length < 8) {
      setErrorMsg('Vui lòng nhập Mã đơn hàng hoặc Số điện thoại đặt hàng (tối thiểu 8 số).');
      return;
    }

    setLoading(true);
    setHasSearched(true);
    try {
      const params = new URLSearchParams();
      if (cleanCode) params.set('code', cleanCode);
      if (cleanPhone) params.set('phone', cleanPhone);

      const res = await fetch(`/api/orders/lookup?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Không thể tra cứu đơn hàng lúc này.');
        setResults([]);
        return;
      }
      setResults(Array.isArray(data.orders) ? data.orders : []);
    } catch {
      setErrorMsg('Có lỗi kết nối khi tra cứu đơn hàng.');
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let saved: RecentSavedOrder[] = [];
    try {
      const raw = localStorage.getItem(RECENT_ORDERS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          saved = parsed.filter((o) => o && typeof o.order_code === 'string');
        }
      }
    } catch {
      // ignore invalid storage
    }
    setRecentOrders(saved);

    const normalizedInitial = initialCode.trim().toUpperCase();
    if (normalizedInitial) {
      const matched = saved.find((s) => s.order_code.toUpperCase() === normalizedInitial);
      if (matched?.customer_phone) {
        setPhone(matched.customer_phone);
      }
      performLookup(normalizedInitial, matched?.customer_phone || '');
    } else if (!isAdmin && saved.length > 0) {
      const latest = saved[0];
      setOrderCode(latest.order_code);
      setPhone(latest.customer_phone || '');
      performLookup(latest.order_code, latest.customer_phone || '');
    }
  }, [initialCode, isAdmin, performLookup]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    performLookup(orderCode, phone);
  }

  async function handleReorder(order: PublicOrderInfo) {
    const ids = Array.from(new Set((order.items || []).map((i) => i.product_id).filter(Boolean)));
    if (ids.length === 0) return;
    setReorderingId(order.id);
    try {
      const res = await fetch(`/api/products/lookup?ids=${encodeURIComponent(ids.join(','))}`);
      const data = await res.json();
      const liveProducts: Product[] = Array.isArray(data.products) ? data.products : [];
      const prodMap = new Map(liveProducts.map((p) => [p.id, p]));

      let addedCount = 0;
      for (const item of order.items) {
        const live = prodMap.get(item.product_id);
        if (live) {
          addToCart(live, item.size, item.color_key, item.qty, item.color_label);
          addedCount += 1;
        }
      }

      if (addedCount === 0) {
        showToast('Các sản phẩm trong đơn này hiện đã ngừng kinh doanh.');
        return;
      }
      if (addedCount < order.items.length) {
        showToast(`Đã thêm ${addedCount}/${order.items.length} sản phẩm còn mở bán vào giỏ hàng.`);
      }
      setCartOpen(true);
    } catch {
      showToast('Không thể tải lại sản phẩm từ đơn hàng.');
    } finally {
      setReorderingId(null);
    }
  }

  async function handleCancelOrder(order: PublicOrderInfo) {
    const effectivePhone = (
      cancelPhone ||
      phone ||
      (order.is_verified ? order.customer_phone : '')
    ).trim();

    if (effectivePhone.replace(/\D/g, '').length < 8) {
      showToast('Vui lòng nhập số điện thoại đã đặt hàng để xác nhận hủy đơn.');
      return;
    }

    setCancelingSubmitting(true);
    try {
      const res = await fetch('/api/orders/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_code: order.order_code,
          phone: effectivePhone,
          reason: cancelReason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Không thể hủy đơn hàng.');
        return;
      }

      setResults((prev) =>
        prev.map((o) =>
          o.order_code === order.order_code ? { ...o, status: 'da_huy' } : o
        )
      );
      setCancelingCode(null);
      setCancelReason('');
      setCancelPhone('');
      showToast(`Đã hủy đơn hàng ${order.order_code}.`);
      if (hasSearched) {
        performLookup(order.order_code, effectivePhone);
      }
    } catch {
      showToast('Có lỗi kết nối khi hủy đơn hàng.');
    } finally {
      setCancelingSubmitting(false);
    }
  }

  async function handleConfirmTransfer(order: PublicOrderInfo) {
    const effectivePhone = (phone || (order.is_verified ? order.customer_phone : '')).trim();
    if (effectivePhone.replace(/\D/g, '').length < 8) {
      showToast('Vui lòng nhập đầy đủ SĐT đặt hàng để xác nhận chuyển khoản.');
      return;
    }
    setConfirmingTransferCode(order.order_code);
    try {
      const res = await fetch('/api/orders/confirm-transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_code: order.order_code,
          phone: effectivePhone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Chưa thể gửi xác nhận chuyển khoản.');
        return;
      }
      setResults((prev) =>
        prev.map((o) =>
          o.order_code === order.order_code ? { ...o, payment_status: 'cho_xac_nhan' } : o
        )
      );
      showToast('Đã ghi nhận thông báo chuyển khoản! Shop sẽ đối chiếu sớm.');
    } catch {
      showToast('Lỗi kết nối khi xác nhận chuyển khoản.');
    } finally {
      setConfirmingTransferCode(null);
    }
  }

  const displayedOrders: PublicOrderInfo[] =
    hasSearched || !isAdmin
      ? results
      : initialAdminOrders.map((o) => ({
          ...o,
          is_verified: true,
        }));

  return (
    <div className="space-y-8">
      {isAdmin && (
        <div className="rounded-2xl border border-[#eee49b] bg-[#fffbe0] px-5 py-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2.5 text-sm text-[#1f2414]">
            <ShieldCheck className="h-5 w-5 text-[#8c6d00] shrink-0" />
            <span>
              Bạn đang đăng nhập với quyền <strong>Quản trị viên</strong> — hiển thị toàn bộ{' '}
              <strong>{initialAdminOrders.length}</strong> đơn hàng trong hệ thống.
            </span>
          </div>
          <Link
            href="/admin"
            className="rounded-full bg-[#f4d618] px-4 py-2 text-xs font-bold text-[#1f2414] hover:bg-[#e5c400] transition"
          >
            Quản Lý &amp; Cập Nhật Trạng Thái Tại CMS →
          </Link>
        </div>
      )}

      {/* Search / Lookup Card */}
      <div className="rounded-3xl border border-[#eee49b] bg-white p-6 sm:p-7 shadow-xs space-y-5 print:hidden">
        <div>
          <h2 className="font-serif-display text-xl sm:text-2xl font-bold text-[#1f2414]">
            Tra Cứu Thông Tin Đơn Hàng
          </h2>
          <p className="text-xs sm:text-sm text-[#535844] mt-1">
            Nhập <strong>Mã đơn hàng</strong> (VD: <code className="font-semibold text-[#8c6d00]">AT-261216-TBAC</code>)
            hoặc <strong>Số điện thoại đặt hàng</strong> để kiểm tra trạng thái và chi tiết đơn.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="grid sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-5">
            <label className="block text-xs font-bold text-[#1f2414] mb-1">
              Mã đơn hàng
            </label>
            <input
              type="text"
              value={orderCode}
              onChange={(e) => setOrderCode(e.target.value.toUpperCase())}
              placeholder="VD: AT-261216-XXXX"
              className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-4 py-2.5 text-sm font-medium focus:border-[#8c6d00] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-4">
            <label className="block text-xs font-bold text-[#1f2414] mb-1">
              Số điện thoại đặt hàng
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="VD: 0972636759"
              className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-4 py-2.5 text-sm focus:border-[#8c6d00] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3 flex gap-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#f4d618] px-5 py-2.5 text-sm font-bold text-[#1f2414] hover:bg-[#e5c400] disabled:opacity-50 transition"
            >
              <Search className="h-4 w-4" />
              {loading ? 'Đang tìm...' : 'Tra Cứu'}
            </button>
            {hasSearched && isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setHasSearched(false);
                  setOrderCode('');
                  setPhone('');
                  setErrorMsg('');
                }}
                className="rounded-full border border-[#eee49b] bg-[#fefff5] px-4 py-2.5 text-xs font-bold text-[#535844] hover:bg-[#fffbe0]"
              >
                Tất cả
              </button>
            )}
          </div>
        </form>

        {recentOrders.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#eee49b]/70">
            <span className="text-xs font-semibold text-[#7f856f]">
              Đơn hàng gần đây trên thiết bị này:
            </span>
            {recentOrders.map((rec) => (
              <button
                key={rec.order_code}
                type="button"
                onClick={() => {
                  setOrderCode(rec.order_code);
                  setPhone(rec.customer_phone || '');
                  performLookup(rec.order_code, rec.customer_phone || '');
                }}
                className="rounded-full border border-[#eee49b] bg-[#fffbe0] px-3 py-1 text-xs font-bold text-[#8c6d00] hover:bg-[#f4d618] hover:text-[#1f2414] transition"
              >
                {rec.order_code}
              </button>
            ))}
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Results List */}
      {loading ? (
        <div className="rounded-3xl border border-[#eee49b] bg-white p-12 text-center text-sm text-[#7f856f]">
          Đang tải thông tin đơn hàng...
        </div>
      ) : displayedOrders.length === 0 ? (
        <div className="rounded-3xl border border-[#eee49b] bg-[#fefff5] p-10 text-center space-y-3">
          <ShoppingBag className="mx-auto h-10 w-10 text-[#8c6d00]" />
          <h3 className="font-serif-display text-xl font-bold text-[#1f2414]">
            {hasSearched
              ? 'Không tìm thấy đơn hàng phù hợp'
              : 'Chưa có đơn hàng nào được chọn'}
          </h3>
          <p className="text-sm text-[#535844] max-w-md mx-auto">
            {hasSearched
              ? 'Vui lòng kiểm tra lại Mã đơn hàng hoặc Số điện thoại đặt hàng, hoặc liên hệ shop để được hỗ trợ.'
              : 'Nhập Mã đơn hàng hoặc Số điện thoại vào ô phía trên để xem thông tin chi tiết đơn hàng của bạn.'}
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link
              href="/san-pham"
              className="rounded-full bg-[#f4d618] px-6 py-2.5 text-xs font-bold text-[#1f2414] hover:bg-[#e5c400]"
            >
              Xem Sản Phẩm Áo Dài
            </Link>
            <a
              href={`tel:${phoneHref}`}
              className="rounded-full border border-[#eee49b] bg-white px-5 py-2.5 text-xs font-bold text-[#1f2414] hover:bg-[#fffbe0]"
            >
              Gọi Hỗ Trợ: {phoneDisplay}
            </a>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {displayedOrders.map((order) => {
            const stMeta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.moi;
            const payMethod: PaymentMethod = order.payment_method || 'cod';
            const payStatus: PaymentStatus = order.payment_status || 'chua_thanh_toan';
            const payStatusMeta = PAYMENT_STATUS_META[payStatus] || PAYMENT_STATUS_META.chua_thanh_toan;
            const currentStepIdx = PROGRESS_STEPS.findIndex((s) => s.key === order.status);
            const items = Array.isArray(order.items) ? order.items : [];
            const qrUrl =
              payMethod === 'bank_transfer' &&
              payStatus !== 'da_thanh_toan' &&
              order.status !== 'da_huy' &&
              order.is_verified &&
              bankBin &&
              bankAccountNumber
                ? buildVietQrUrl({
                    bankBin,
                    accountNumber: bankAccountNumber,
                    accountName: bankAccountName,
                    amount: order.total_amount,
                    addInfo: `THANH TOAN ${order.order_code}`,
                  })
                : '';

            return (
              <article
                key={order.id}
                className="rounded-3xl border border-[#eee49b] bg-white overflow-hidden shadow-xs"
              >
                {/* Print Invoice Header */}
                <div className="hidden print:flex items-center justify-between border-b border-[#eee49b] px-6 py-4">
                  <div>
                    <strong className="text-lg font-bold">{brandName}</strong>
                    <p className="text-xs">Hotline / Zalo: {phoneDisplay}</p>
                  </div>
                  <span className="text-xs font-bold">PHIẾU XÁC NHẬN ĐƠN HÀNG</span>
                </div>

                {/* Order Header */}
                <div className="bg-[#fffbe0] border-b border-[#eee49b] px-6 py-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-[#7f856f]">Mã đơn hàng:</span>
                      <strong className="text-lg font-bold text-[#1f2414]">
                        {order.order_code}
                      </strong>
                      <span
                        className={`rounded-full border px-3 py-0.5 text-xs font-bold ${stMeta.badgeClass}`}
                      >
                        {stMeta.label}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${payStatusMeta.badgeClass}`}
                      >
                        {payStatusMeta.label}
                      </span>
                    </div>
                    <p className="text-xs text-[#535844]">
                      Ngày đặt: <strong>{formatDateVN(order.created_at)}</strong> •{' '}
                      <span>{PAYMENT_METHOD_META[payMethod].label}</span>
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="block text-xs text-[#7f856f]">
                      {payMethod === 'bank_transfer' ? 'Tổng thanh toán (CK)' : 'Tổng thanh toán (COD)'}
                    </span>
                    <strong className="text-lg font-bold text-[#8c6d00]">
                      {formatVND(order.total_amount)}
                    </strong>
                  </div>
                </div>

                <div className="p-6 space-y-6">
                  {/* Status Timeline */}
                  {order.status === 'da_huy' ? (
                    <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
                      Đơn hàng này đã được hủy. Nếu cần đặt lại hoặc hỗ trợ, vui lòng gọi{' '}
                      <a href={`tel:${phoneHref}`} className="underline">
                        {phoneDisplay}
                      </a>
                      .
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {PROGRESS_STEPS.map((step, idx) => {
                        const completed = currentStepIdx >= idx;
                        const active = currentStepIdx === idx;
                        return (
                          <div
                            key={step.key}
                            className={`rounded-2xl border px-3 py-2.5 flex items-center gap-2 text-xs transition ${
                              active
                                ? 'border-[#8c6d00] bg-[#fffbe0] font-bold text-[#1f2414]'
                                : completed
                                  ? 'border-emerald-200 bg-emerald-50 font-semibold text-emerald-800'
                                  : 'border-[#eee49b] bg-[#fefff5] text-[#7f856f]'
                            }`}
                          >
                            <span
                              className={`flex h-6 w-6 items-center justify-center rounded-full shrink-0 ${
                                completed
                                  ? 'bg-[#f4d618] text-[#1f2414]'
                                  : 'bg-white border border-[#eee49b] text-[#7f856f]'
                              }`}
                            >
                              {completed && !active ? (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              ) : (
                                step.icon
                              )}
                            </span>
                            <span>{step.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Recipient Info + Summary Grid */}
                  <div className="grid md:grid-cols-12 gap-6">
                    <div className="md:col-span-5 rounded-2xl border border-[#eee49b] bg-[#fefff5] p-4 space-y-2.5 text-xs">
                      <h3 className="font-bold text-sm text-[#1f2414] border-b border-[#eee49b] pb-2">
                        Thông Tin Nhận Hàng
                      </h3>
                      <div className="flex items-start gap-2 text-[#535844]">
                        <User className="h-4 w-4 text-[#8c6d00] shrink-0 mt-0.5" />
                        <div>
                          <span className="text-[#7f856f]">Người nhận: </span>
                          <strong className="text-[#1f2414]">{order.customer_name}</strong>
                        </div>
                      </div>
                      <div className="flex items-start gap-2 text-[#535844]">
                        <Phone className="h-4 w-4 text-[#8c6d00] shrink-0 mt-0.5" />
                        <div>
                          <span className="text-[#7f856f]">Số điện thoại: </span>
                          <strong className="text-[#1f2414]">{order.customer_phone}</strong>
                        </div>
                      </div>
                      <div className="flex items-start gap-2 text-[#535844]">
                        <MapPin className="h-4 w-4 text-[#8c6d00] shrink-0 mt-0.5" />
                        <div>
                          <span className="text-[#7f856f]">Địa chỉ giao: </span>
                          <span className="text-[#1f2414] font-medium">
                            {order.customer_address}
                          </span>
                        </div>
                      </div>
                      {order.note && (
                        <div className="rounded-xl bg-white border border-[#eee49b] px-3 py-2 text-[#8c6d00] italic">
                          Ghi chú: &ldquo;{order.note}&rdquo;
                        </div>
                      )}
                      {order.is_verified === false && (
                        <p className="text-[11px] text-[#7f856f] pt-1">
                          * Nhập đồng thời cả <strong>Mã đơn hàng</strong> và{' '}
                          <strong>Số điện thoại</strong> để hiển thị đầy đủ SĐT &amp; địa chỉ giao hàng.
                        </p>
                      )}
                    </div>

                    {/* Items & Totals */}
                    <div className="md:col-span-7 space-y-3">
                      <h3 className="font-bold text-sm text-[#1f2414]">
                        Sản Phẩm Trong Đơn ({items.length})
                      </h3>
                      <div className="space-y-2.5">
                        {items.map((item, idx) => (
                          <div
                            key={`${item.product_id}-${item.size}-${item.color_key}-${idx}`}
                            className="flex items-center gap-3 rounded-2xl border border-[#eee49b] bg-[#fefff5] p-3"
                          >
                            <img
                              src={item.image || '/images/hero-banner.jpg'}
                              alt={item.name}
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).src = '/images/hero-banner.jpg';
                              }}
                              className="h-16 w-14 rounded-xl object-cover border border-[#eee49b] bg-white shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <Link
                                href={`/san-pham/${item.slug}`}
                                className="block truncate font-semibold text-sm text-[#1f2414] hover:text-[#8c6d00]"
                              >
                                {item.name}
                              </Link>
                              <p className="text-xs text-[#7f856f] mt-0.5">
                                Màu: {item.color_label} • Size: {item.size} • SL: {item.qty}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="block text-xs text-[#7f856f]">
                                {formatVND(item.price)} × {item.qty}
                              </span>
                              <strong className="text-sm font-bold text-[#8c6d00]">
                                {formatVND(item.price * item.qty)}
                              </strong>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="rounded-2xl border border-[#eee49b] bg-[#fffbe0]/60 p-4 space-y-1.5 text-xs">
                        <div className="flex justify-between text-[#535844]">
                          <span>Tạm tính</span>
                          <strong>{formatVND(order.subtotal)}</strong>
                        </div>
                        {order.discount_amount > 0 && (
                          <div className="flex justify-between text-emerald-700 font-semibold">
                            <span>Mã giảm giá {order.coupon_code ? `(${order.coupon_code})` : ''}</span>
                            <span>−{formatVND(order.discount_amount)}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-[#535844]">
                          <span>Phí vận chuyển</span>
                          <span>
                            {order.shipping_fee === 0 ? 'Miễn phí' : formatVND(order.shipping_fee)}
                          </span>
                        </div>
                        <div className="flex justify-between border-t border-[#eee49b] pt-2 text-sm font-bold text-[#1f2414]">
                          <span>
                            {payMethod === 'bank_transfer'
                              ? 'Tổng tiền thanh toán (Chuyển khoản)'
                              : 'Tổng tiền thanh toán (COD)'}
                          </span>
                          <span className="text-[#8c6d00]">{formatVND(order.total_amount)}</span>
                        </div>
                      </div>

                      {qrUrl && (
                        <div className="rounded-2xl border border-[#eee49b] bg-[#fefff5] p-4 flex flex-wrap items-center gap-4 print:hidden">
                          <img
                            src={qrUrl}
                            alt={`VietQR ${order.order_code}`}
                            className="h-36 w-36 rounded-xl border border-[#eee49b] bg-white object-contain shrink-0"
                          />
                          <div className="flex-1 min-w-[200px] space-y-1.5 text-xs text-[#535844]">
                            <div className="flex items-center gap-1.5 font-bold text-[#8c6d00]">
                              <QrCode className="h-4 w-4" />
                              Thông tin chuyển khoản VietQR
                            </div>
                            <p>
                              Ngân hàng: <strong className="text-[#1f2414]">{bankName}</strong> • STK:{' '}
                              <strong className="text-[#1f2414]">{bankAccountNumber}</strong>
                            </p>
                            <p>
                              Chủ TK: <strong className="text-[#1f2414]">{bankAccountName}</strong> • Nội
                              dung: <strong className="text-[#8c6d00]">THANH TOAN {order.order_code}</strong>
                            </p>
                            {payStatus === 'chua_thanh_toan' ? (
                              <button
                                type="button"
                                disabled={confirmingTransferCode === order.order_code}
                                onClick={() => handleConfirmTransfer(order)}
                                className="mt-1 rounded-full bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                              >
                                {confirmingTransferCode === order.order_code
                                  ? 'Đang gửi xác nhận...'
                                  : 'Tôi Đã Chuyển Khoản'}
                              </button>
                            ) : (
                              <p className="font-semibold text-amber-800">
                                ✓ Bạn đã báo chuyển khoản, shop đang kiểm tra giao dịch.
                              </p>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Self-service actions */}
                      <div className="flex flex-wrap items-center justify-end gap-2 pt-1 print:hidden">
                        <button
                          type="button"
                          disabled={reorderingId === order.id}
                          onClick={() => handleReorder(order)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#f4d618] px-4 py-2 text-xs font-bold text-[#1f2414] hover:bg-[#e5c400] disabled:opacity-50 transition"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          {reorderingId === order.id ? 'Đang thêm...' : 'Mua lại đơn này'}
                        </button>

                        {order.is_verified && (
                          <button
                            type="button"
                            onClick={() => window.print()}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#eee49b] bg-white px-4 py-2 text-xs font-semibold text-[#535844] hover:bg-[#fffbe0] transition"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            In phiếu đơn
                          </button>
                        )}

                        {order.status === 'moi' && (
                          <button
                            type="button"
                            onClick={() => {
                              setCancelingCode(
                                cancelingCode === order.order_code ? null : order.order_code
                              );
                              setCancelPhone(
                                order.is_verified ? order.customer_phone : phone || ''
                              );
                              setCancelReason('');
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Hủy đơn hàng
                          </button>
                        )}
                      </div>

                      {cancelingCode === order.order_code && order.status === 'moi' && (
                        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 space-y-3 print:hidden">
                          <p className="text-xs font-bold text-rose-900">
                            Xác nhận hủy đơn hàng {order.order_code}
                          </p>
                          {!order.is_verified && (
                            <input
                              type="tel"
                              value={cancelPhone}
                              onChange={(e) => setCancelPhone(e.target.value)}
                              placeholder="Nhập lại SĐT đặt hàng để xác minh *"
                              className="w-full rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs focus:outline-none"
                            />
                          )}
                          <input
                            type="text"
                            value={cancelReason}
                            onChange={(e) => setCancelReason(e.target.value)}
                            placeholder="Lý do hủy đơn (không bắt buộc, VD: Đổi size / đặt nhầm...)"
                            className="w-full rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs focus:outline-none"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setCancelingCode(null)}
                              className="rounded-full border border-[#eee49b] bg-white px-4 py-1.5 text-xs font-semibold text-[#535844]"
                            >
                              Đóng
                            </button>
                            <button
                              type="button"
                              disabled={cancelingSubmitting}
                              onClick={() => handleCancelOrder(order)}
                              className="rounded-full bg-rose-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                            >
                              {cancelingSubmitting ? 'Đang hủy...' : 'Xác nhận hủy đơn'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
