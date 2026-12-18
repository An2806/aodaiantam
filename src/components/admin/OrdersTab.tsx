'use client';

import React, { useMemo, useState } from 'react';
import {
  Download,
  MessageSquare,
  Phone,
  Plus,
  Save,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import {
  COLOR_META,
  DEFAULT_FILTER_CONFIG,
  ORDER_STATUS_META,
  PAYMENT_METHOD_META,
  PAYMENT_STATUS_META,
  type ContactMessage,
  type Coupon,
  type FilterConfig,
  type Order,
  type OrderStatus,
  type PaymentMethod,
  type PaymentStatus,
  type Product,
} from '@/types/database';
import { formatDateVN, formatVND } from '@/lib/format';
import { adminRequest } from '@/lib/admin-client';

interface OrdersTabProps {
  orders: Order[];
  messages: ContactMessage[];
  products?: Product[];
  coupons?: Coupon[];
  filterConfig?: FilterConfig;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

const PIPELINE_ORDER: OrderStatus[] = [
  'moi',
  'da_goi_tu_van',
  'dang_giao',
  'hoan_tat',
  'da_huy',
];

const PAYMENT_STATUS_ORDER: PaymentStatus[] = [
  'chua_thanh_toan',
  'cho_xac_nhan',
  'da_thanh_toan',
];

interface DraftOrderItem {
  productId: string;
  size: string;
  colorKey: string;
  qty: number;
}

export function OrdersTab({
  orders,
  messages,
  products = [],
  coupons = [],
  filterConfig = DEFAULT_FILTER_CONFIG,
  onRefresh,
  onToast,
}: OrdersTabProps) {
  const [subTab, setSubTab] = useState<'orders' | 'messages'>('orders');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [orderNotes, setOrderNotes] = useState<Record<string, string>>({});
  const [msgNotes, setMsgNotes] = useState<Record<string, string>>({});

  // Manual order creation state
  const [showCreateOrder, setShowCreateOrder] = useState(false);
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [newCustomerAddress, setNewCustomerAddress] = useState('');
  const [newNote, setNewNote] = useState('');
  const [newAdminNote, setNewAdminNote] = useState('');
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newShippingFee, setNewShippingFee] = useState('');
  const [newPaymentMethod, setNewPaymentMethod] = useState<PaymentMethod>('cod');
  const [newPaymentStatus, setNewPaymentStatus] = useState<PaymentStatus>('chua_thanh_toan');
  const [newOrderStatus, setNewOrderStatus] = useState<OrderStatus>('da_goi_tu_van');
  const [draftItems, setDraftItems] = useState<DraftOrderItem[]>(() => {
    const first = products[0];
    return first
      ? [
          {
            productId: first.id,
            size: first.sizes[0] || 'M',
            colorKey: first.colors[0] || 'trang',
            qty: 1,
          },
        ]
      : [];
  });

  const getColorLabel = (key: string) =>
    filterConfig.colors.find((c) => c.key === key)?.label || COLOR_META[key]?.label || key;

  function openCreateOrderForm() {
    const first = products.find((p) => p.is_active) || products[0];
    setNewCustomerName('');
    setNewCustomerPhone('');
    setNewCustomerAddress('');
    setNewNote('');
    setNewAdminNote('');
    setNewCouponCode('');
    setNewShippingFee('');
    setNewPaymentMethod('cod');
    setNewPaymentStatus('chua_thanh_toan');
    setNewOrderStatus('da_goi_tu_van');
    setDraftItems(
      first
        ? [
            {
              productId: first.id,
              size: first.sizes[0] || 'M',
              colorKey: first.colors[0] || 'trang',
              qty: 1,
            },
          ]
        : []
    );
    setShowCreateOrder(true);
  }

  async function handleCreateManualOrder(e: React.FormEvent) {
    e.preventDefault();
    if (draftItems.length === 0) {
      onToast('Vui lòng chọn ít nhất 1 sản phẩm.');
      return;
    }
    setCreatingOrder(true);
    try {
      const { error } = await adminRequest('/api/admin/orders', 'POST', {
        customer_name: newCustomerName,
        customer_phone: newCustomerPhone,
        customer_address: newCustomerAddress,
        note: newNote,
        admin_note: newAdminNote,
        coupon_code: newCouponCode.trim() || null,
        shipping_fee: newShippingFee === '' ? undefined : Number(newShippingFee),
        payment_method: newPaymentMethod,
        payment_status: newPaymentStatus,
        status: newOrderStatus,
        items: draftItems,
      });
      if (error) {
        onToast(`Lỗi tạo đơn: ${error}`);
        return;
      }
      onToast('Đã tạo đơn hàng mới thành công!');
      setShowCreateOrder(false);
      await onRefresh();
    } finally {
      setCreatingOrder(false);
    }
  }

  async function updateOrderStatus(id: string, status: OrderStatus) {
    const { error } = await adminRequest('/api/admin/orders', 'PATCH', { id, status });
    if (error) {
      onToast(`Lỗi cập nhật: ${error}`);
      return;
    }
    onToast(`Đã chuyển trạng thái đơn sang "${ORDER_STATUS_META[status].label}"`);
    await onRefresh();
  }

  async function updatePaymentStatus(id: string, payment_status: PaymentStatus) {
    const { error } = await adminRequest('/api/admin/orders', 'PATCH', { id, payment_status });
    if (error) {
      onToast(`Lỗi cập nhật thanh toán: ${error}`);
      return;
    }
    onToast(`Đã cập nhật thanh toán: "${PAYMENT_STATUS_META[payment_status].label}"`);
    await onRefresh();
  }

  async function updateOrderNote(id: string, admin_note: string) {
    const { error } = await adminRequest('/api/admin/orders', 'PATCH', { id, admin_note });
    if (error) {
      onToast(`Lỗi lưu ghi chú: ${error}`);
      return;
    }
    setOrderNotes((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    onToast('Đã lưu ghi chú nội bộ đơn hàng');
    await onRefresh();
  }

  async function deleteOrder(id: string, code: string) {
    if (!window.confirm(`Xóa đơn hàng ${code}?`)) return;
    const { error } = await adminRequest('/api/admin/orders', 'DELETE', { id });
    if (error) {
      onToast(`Lỗi xóa đơn: ${error}`);
      return;
    }
    onToast(`Đã xóa đơn ${code}`);
    await onRefresh();
  }

  async function updateMessageStatus(
    id: string,
    status: Exclude<OrderStatus, 'da_huy'>
  ) {
    const { error } = await adminRequest('/api/admin/messages', 'PATCH', { id, status });
    if (error) {
      onToast(`Lỗi cập nhật: ${error}`);
      return;
    }
    onToast(`Đã chuyển trạng thái tư vấn sang "${ORDER_STATUS_META[status].label}"`);
    await onRefresh();
  }

  async function updateMessageNote(id: string, admin_note: string) {
    const { error } = await adminRequest('/api/admin/messages', 'PATCH', { id, admin_note });
    if (error) {
      onToast(`Lỗi lưu ghi chú: ${error}`);
      return;
    }
    setMsgNotes((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    onToast('Đã lưu ghi chú tư vấn');
    await onRefresh();
  }

  async function deleteMessage(id: string) {
    if (!window.confirm('Xóa tin nhắn tư vấn này?')) return;
    const { error } = await adminRequest('/api/admin/messages', 'DELETE', { id });
    if (error) {
      onToast(`Lỗi xóa tin nhắn: ${error}`);
      return;
    }
    onToast('Đã xóa tin nhắn tư vấn');
    await onRefresh();
  }

  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return orders.filter((o) => {
      const matchSt = statusFilter === 'all' || o.status === statusFilter;
      const matchQ =
        !q ||
        o.order_code.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_phone.toLowerCase().includes(q) ||
        o.customer_address.toLowerCase().includes(q);
      return matchSt && matchQ;
    });
  }, [orders, statusFilter, searchTerm]);

  const filteredMessages = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return messages.filter((m) => {
      const matchSt = statusFilter === 'all' || m.status === statusFilter;
      const matchQ =
        !q ||
        m.customer_name.toLowerCase().includes(q) ||
        m.customer_phone.toLowerCase().includes(q) ||
        m.interest_type.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q);
      return matchSt && matchQ;
    });
  }, [messages, statusFilter, searchTerm]);

  function handleExportCsv() {
    if (filteredOrders.length === 0) {
      onToast('Không có đơn hàng nào để xuất CSV.');
      return;
    }
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = [
      'Mã đơn',
      'Ngày tạo',
      'Khách hàng',
      'Số điện thoại',
      'Địa chỉ',
      'Sản phẩm',
      'Tạm tính',
      'Giảm giá',
      'Mã giảm giá',
      'Phí ship',
      'Tổng tiền',
      'Phương thức TT',
      'Trạng thái TT',
      'Trạng thái đơn',
      'Ghi chú khách',
      'Ghi chú nội bộ',
    ];
    const rows = filteredOrders.map((o) => [
      o.order_code,
      formatDateVN(o.created_at),
      o.customer_name,
      o.customer_phone,
      o.customer_address,
      o.items.map((i) => `${i.name} (${i.color_label}/${i.size}) x${i.qty}`).join('; '),
      o.subtotal,
      o.discount_amount,
      o.coupon_code || '',
      o.shipping_fee,
      o.total_amount,
      PAYMENT_METHOD_META[o.payment_method || 'cod'].label,
      PAYMENT_STATUS_META[o.payment_status || 'chua_thanh_toan'].label,
      ORDER_STATUS_META[o.status].label,
      o.note,
      o.admin_note,
    ]);
    const csv = '\uFEFF' + [header, ...rows].map((r) => r.map(esc).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `don-hang-ao-dai-an-tam-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif-display text-2xl font-bold text-[#1f2414]">
            Quản Lý Đơn Hàng Online &amp; Tin Nhắn Tư Vấn
          </h2>
          <p className="text-xs text-[#7f856f]">
            Quy trình xử lý chuẩn: Mới → Đã gọi tư vấn → Đang giao → Hoàn tất
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {subTab === 'orders' && (
            <>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#eee49b] bg-white px-3.5 py-1.5 text-xs font-bold text-[#1f2414] hover:bg-[#fffbe0]"
              >
                <Download className="h-3.5 w-3.5 text-[#8c6d00]" />
                Xuất CSV
              </button>
              {products.length > 0 && (
                <button
                  type="button"
                  onClick={openCreateOrderForm}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#f4d618] px-4 py-1.5 text-xs font-bold text-[#1f2414] hover:bg-[#e5c400]"
                >
                  <Plus className="h-3.5 w-3.5" /> Tạo Đơn Thủ Công
                </button>
              )}
            </>
          )}

          <div className="flex rounded-full border border-[#eee49b] bg-[#fefff5] p-1">
            <button
              type="button"
              onClick={() => {
                setSubTab('orders');
                setStatusFilter('all');
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                subTab === 'orders' ? 'bg-[#f4d618] text-[#1f2414]' : 'text-[#535844]'
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Đơn Hàng ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setSubTab('messages');
                if (statusFilter === 'da_huy') setStatusFilter('all');
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                subTab === 'messages' ? 'bg-[#f4d618] text-[#1f2414]' : 'text-[#535844]'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Tin Nhắn Liên Hệ ({messages.length})
            </button>
          </div>
        </div>
      </div>

      {/* Create Manual Order Form */}
      {showCreateOrder && subTab === 'orders' && (
        <form
          onSubmit={handleCreateManualOrder}
          className="rounded-3xl border-2 border-[#f4d618] bg-white p-6 space-y-4 shadow-md"
        >
          <div className="flex items-center justify-between border-b border-[#eee49b] pb-3">
            <h3 className="font-serif-display text-lg font-bold text-[#1f2414]">
              Tạo Đơn Hàng Mới (Khách Gọi / Zalo / Tại Cửa Hàng)
            </h3>
            <button
              type="button"
              onClick={() => setShowCreateOrder(false)}
              className="rounded-full p-1 hover:bg-[#fffbe0]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={newCustomerName}
              onChange={(e) => setNewCustomerName(e.target.value)}
              placeholder="Tên khách hàng *"
              className="rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-xs"
            />
            <input
              type="tel"
              required
              value={newCustomerPhone}
              onChange={(e) => setNewCustomerPhone(e.target.value)}
              placeholder="Số điện thoại *"
              className="rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              value={newCustomerAddress}
              onChange={(e) => setNewCustomerAddress(e.target.value)}
              placeholder="Địa chỉ giao hàng *"
              className="rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-xs"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#1f2414]">Danh sách sản phẩm</span>
              <button
                type="button"
                onClick={() => {
                  const first = products[0];
                  if (!first) return;
                  setDraftItems((prev) => [
                    ...prev,
                    {
                      productId: first.id,
                      size: first.sizes[0] || 'M',
                      colorKey: first.colors[0] || 'trang',
                      qty: 1,
                    },
                  ]);
                }}
                className="rounded-full border border-[#eee49b] bg-[#fffbe0] px-3 py-1 text-xs font-bold hover:bg-[#f4d618]"
              >
                + Thêm sản phẩm
              </button>
            </div>
            {draftItems.map((item, idx) => {
              const prod = products.find((p) => p.id === item.productId) || products[0];
              return (
                <div
                  key={idx}
                  className="grid sm:grid-cols-12 gap-2 items-center rounded-xl border border-[#eee49b] bg-[#fefff5] p-2.5"
                >
                  <select
                    value={item.productId}
                    onChange={(e) => {
                      const chosen = products.find((p) => p.id === e.target.value);
                      setDraftItems((prev) =>
                        prev.map((d, i) =>
                          i === idx
                            ? {
                                ...d,
                                productId: e.target.value,
                                size: chosen?.sizes[0] || 'M',
                                colorKey: chosen?.colors[0] || 'trang',
                              }
                            : d
                        )
                      );
                    }}
                    className="sm:col-span-5 rounded-lg border border-[#eee49b] bg-white px-2.5 py-1.5 text-xs"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatVND(p.price)})
                      </option>
                    ))}
                  </select>
                  <select
                    value={item.colorKey}
                    onChange={(e) =>
                      setDraftItems((prev) =>
                        prev.map((d, i) => (i === idx ? { ...d, colorKey: e.target.value } : d))
                      )
                    }
                    className="sm:col-span-3 rounded-lg border border-[#eee49b] bg-white px-2.5 py-1.5 text-xs"
                  >
                    {(prod?.colors || ['trang']).map((ck) => (
                      <option key={ck} value={ck}>
                        {getColorLabel(ck)}
                      </option>
                    ))}
                  </select>
                  <select
                    value={item.size}
                    onChange={(e) =>
                      setDraftItems((prev) =>
                        prev.map((d, i) => (i === idx ? { ...d, size: e.target.value } : d))
                      )
                    }
                    className="sm:col-span-2 rounded-lg border border-[#eee49b] bg-white px-2.5 py-1.5 text-xs"
                  >
                    {(prod?.sizes || ['M']).map((sz) => (
                      <option key={sz} value={sz}>
                        Size {sz}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={item.qty}
                    onChange={(e) =>
                      setDraftItems((prev) =>
                        prev.map((d, i) =>
                          i === idx ? { ...d, qty: Math.max(1, Number(e.target.value) || 1) } : d
                        )
                      )
                    }
                    className="sm:col-span-1 rounded-lg border border-[#eee49b] bg-white px-2 py-1.5 text-xs text-center"
                  />
                  <button
                    type="button"
                    disabled={draftItems.length <= 1}
                    onClick={() =>
                      setDraftItems((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="sm:col-span-1 justify-self-end text-rose-600 disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <select
              value={newOrderStatus}
              onChange={(e) => setNewOrderStatus(e.target.value as OrderStatus)}
              className="rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-xs font-semibold"
            >
              <option value="moi">Trạng thái: Mới</option>
              <option value="da_goi_tu_van">Đã gọi tư vấn</option>
              <option value="dang_giao">Đang giao</option>
              <option value="hoan_tat">Hoàn tất</option>
            </select>
            <select
              value={newPaymentMethod}
              onChange={(e) => setNewPaymentMethod(e.target.value as PaymentMethod)}
              className="rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-xs"
            >
              <option value="cod">COD</option>
              <option value="bank_transfer">Chuyển khoản</option>
            </select>
            <select
              value={newPaymentStatus}
              onChange={(e) => setNewPaymentStatus(e.target.value as PaymentStatus)}
              className="rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-xs"
            >
              {PAYMENT_STATUS_ORDER.map((ps) => (
                <option key={ps} value={ps}>
                  {PAYMENT_STATUS_META[ps].label}
                </option>
              ))}
            </select>
            <select
              value={newCouponCode}
              onChange={(e) => setNewCouponCode(e.target.value)}
              className="rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-xs"
            >
              <option value="">Không áp mã giảm giá</option>
              {coupons
                .filter((c) => c.is_active)
                .map((c) => (
                  <option key={c.id} value={c.code}>
                    {c.code} ({c.title})
                  </option>
                ))}
            </select>
            <input
              type="number"
              min={0}
              value={newShippingFee}
              onChange={(e) => setNewShippingFee(e.target.value)}
              placeholder="Phí ship (trống = tự tính)"
              className="rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-xs"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Ghi chú của khách"
              className="rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={newAdminNote}
              onChange={(e) => setNewAdminNote(e.target.value)}
              placeholder="Ghi chú nội bộ shop"
              className="rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateOrder(false)}
              className="rounded-full border border-[#eee49b] bg-white px-4 py-2 text-xs font-semibold"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={creatingOrder}
              className="rounded-full bg-[#f4d618] px-6 py-2 text-xs font-bold text-[#1f2414] hover:bg-[#e5c400] disabled:opacity-50"
            >
              {creatingOrder ? 'Đang tạo đơn...' : 'Lưu Đơn Hàng'}
            </button>
          </div>
        </form>
      )}

      {/* Status Filter + Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`rounded-full border px-3.5 py-1 text-xs font-semibold ${
              statusFilter === 'all'
                ? 'border-[#1f2414] bg-[#f4d618] font-bold'
                : 'border-[#eee49b] bg-white text-[#535844]'
            }`}
          >
            Tất cả
          </button>
          {PIPELINE_ORDER.filter((s) => subTab === 'orders' || s !== 'da_huy').map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full border px-3.5 py-1 text-xs font-semibold ${
                statusFilter === st
                  ? 'border-[#1f2414] bg-[#f4d618] font-bold'
                  : 'border-[#eee49b] bg-white text-[#535844]'
              }`}
            >
              {ORDER_STATUS_META[st].label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-[#7f856f]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={
              subTab === 'orders' ? 'Tìm mã đơn, tên, SĐT...' : 'Tìm tên, SĐT, nội dung...'
            }
            className="w-full rounded-full border border-[#eee49b] bg-white pl-8 pr-3.5 py-1.5 text-xs focus:border-[#8c6d00] focus:outline-none"
          />
        </div>
      </div>

      {subTab === 'orders' ? (
        filteredOrders.length === 0 ? (
          <div className="rounded-2xl border border-[#eee49b] bg-[#fefff5] py-12 text-center text-sm text-[#7f856f]">
            Chưa có đơn hàng nào ở trạng thái này.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => {
              const stMeta = ORDER_STATUS_META[order.status];
              const payMethod: PaymentMethod = order.payment_method || 'cod';
              const payStatus: PaymentStatus = order.payment_status || 'chua_thanh_toan';
              const payStatusMeta =
                PAYMENT_STATUS_META[payStatus] || PAYMENT_STATUS_META.chua_thanh_toan;

              return (
                <div
                  key={order.id}
                  className="rounded-2xl border border-[#eee49b] bg-white p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#eee49b] pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-base font-bold text-[#1f2414]">
                          {order.order_code}
                        </strong>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${stMeta.badgeClass}`}
                        >
                          {stMeta.label}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${payStatusMeta.badgeClass}`}
                        >
                          {payStatusMeta.label}
                        </span>
                        <span className="text-[11px] text-[#7f856f]">
                          • {payMethod === 'bank_transfer' ? 'Chuyển khoản' : 'COD'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#535844]">
                        Khách: <strong>{order.customer_name}</strong> •{' '}
                        <a
                          href={`tel:${order.customer_phone}`}
                          className="font-bold text-[#8c6d00] underline"
                        >
                          <Phone className="inline h-3 w-3 mr-0.5" />
                          {order.customer_phone}
                        </a>{' '}
                        • {formatDateVN(order.created_at)}
                      </p>
                      <p className="text-xs text-[#7f856f] mt-0.5">
                        Địa chỉ: {order.customer_address}
                      </p>
                      {order.note && (
                        <p className="mt-1 text-xs text-[#8c6d00] italic">
                          Ghi chú khách: &ldquo;{order.note}&rdquo;
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={payStatus}
                        onChange={(e) =>
                          updatePaymentStatus(order.id, e.target.value as PaymentStatus)
                        }
                        aria-label="Trạng thái thanh toán"
                        className="rounded-full border border-[#eee49b] bg-white px-3 py-1.5 text-xs font-semibold text-[#1f2414]"
                      >
                        {PAYMENT_STATUS_ORDER.map((ps) => (
                          <option key={ps} value={ps}>
                            TT: {PAYMENT_STATUS_META[ps].label}
                          </option>
                        ))}
                      </select>

                      <select
                        value={order.status}
                        onChange={(e) =>
                          updateOrderStatus(order.id, e.target.value as OrderStatus)
                        }
                        aria-label="Trạng thái đơn hàng"
                        className="rounded-full border border-[#eee49b] bg-[#fffbe0] px-3.5 py-1.5 text-xs font-bold text-[#1f2414]"
                      >
                        {PIPELINE_ORDER.map((s) => (
                          <option key={s} value={s}>
                            {ORDER_STATUS_META[s].label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => deleteOrder(order.id, order.order_code)}
                        className="rounded-full border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                        title="Xóa đơn hàng"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Order Items */}
                  <div className="space-y-2">
                    {order.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between text-xs bg-[#fefff5] rounded-xl px-3 py-2 border border-[#eee49b]/60"
                      >
                        <span>
                          <strong>{item.name}</strong> ({item.color_label} • Size {item.size}) ×{' '}
                          <strong>{item.qty}</strong>
                        </span>
                        <span className="font-bold text-[#8c6d00]">
                          {formatVND(item.price * item.qty)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
                    <div className="flex flex-wrap gap-4 text-[#535844]">
                      <span>Tạm tính: {formatVND(order.subtotal)}</span>
                      {order.discount_amount > 0 && (
                        <span className="text-emerald-700 font-semibold">
                          Mã {order.coupon_code}: −{formatVND(order.discount_amount)}
                        </span>
                      )}
                      <span>
                        Ship:{' '}
                        {order.shipping_fee === 0 ? 'Miễn phí' : formatVND(order.shipping_fee)}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-[#8c6d00]">
                      Tổng đơn: {formatVND(order.total_amount)}
                    </div>
                  </div>

                  {/* Admin internal note */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={orderNotes[order.id] ?? order.admin_note ?? ''}
                      onChange={(e) =>
                        setOrderNotes((prev) => ({ ...prev, [order.id]: e.target.value }))
                      }
                      placeholder="Ghi chú nội bộ của shop (VD: Đã gửi Viettel Post, khách lấy size M...)"
                      className="flex-1 rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateOrderNote(order.id, orderNotes[order.id] ?? order.admin_note ?? '')
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-[#eee49b] bg-[#fffbe0] px-3 py-1.5 text-xs font-bold text-[#1f2414] hover:bg-[#f4d618]"
                    >
                      <Save className="h-3.5 w-3.5" /> Lưu
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : filteredMessages.length === 0 ? (
        <div className="rounded-2xl border border-[#eee49b] bg-[#fefff5] py-12 text-center text-sm text-[#7f856f]">
          Chưa có tin nhắn tư vấn nào ở trạng thái này.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filteredMessages.map((msg) => {
            const stMeta = ORDER_STATUS_META[msg.status];
            return (
              <div
                key={msg.id}
                className="rounded-2xl border border-[#eee49b] bg-white p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <strong className="text-sm font-bold text-[#1f2414]">
                      {msg.customer_name}
                    </strong>
                    <a
                      href={`tel:${msg.customer_phone}`}
                      className="block text-xs font-bold text-[#8c6d00] underline"
                    >
                      📞 {msg.customer_phone}
                    </a>
                    <span className="text-[11px] text-[#7f856f]">
                      {formatDateVN(msg.created_at)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <select
                      value={msg.status}
                      onChange={(e) =>
                        updateMessageStatus(
                          msg.id,
                          e.target.value as Exclude<OrderStatus, 'da_huy'>
                        )
                      }
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${stMeta.badgeClass}`}
                    >
                      <option value="moi">Mới</option>
                      <option value="da_goi_tu_van">Đã gọi tư vấn</option>
                      <option value="dang_giao">Đang giao</option>
                      <option value="hoan_tat">Hoàn tất</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => deleteMessage(msg.id)}
                      className="rounded-full border border-rose-200 p-1.5 text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-[#eee49b] bg-[#fefff5] p-3 text-xs space-y-1">
                  <p>
                    <strong>Quan tâm:</strong> {msg.interest_type} •{' '}
                    <strong>Màu:</strong> {msg.interest_color}
                  </p>
                  {msg.message && <p className="text-[#535844]">{msg.message}</p>}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={msgNotes[msg.id] ?? msg.admin_note ?? ''}
                    onChange={(e) =>
                      setMsgNotes((prev) => ({ ...prev, [msg.id]: e.target.value }))
                    }
                    placeholder="Ghi chú xử lý (VD: Đã gọi tư vấn size M...)"
                    className="flex-1 rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateMessageNote(msg.id, msgNotes[msg.id] ?? msg.admin_note ?? '')
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-[#eee49b] bg-[#fffbe0] px-3 py-1.5 text-xs font-bold text-[#1f2414] hover:bg-[#f4d618]"
                  >
                    <Save className="h-3.5 w-3.5" /> Lưu
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
