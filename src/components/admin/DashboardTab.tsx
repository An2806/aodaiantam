'use client';

import React from 'react';
import {
  FileText,
  MessageSquare,
  Package,
  ShoppingBag,
  Tag,
  TrendingUp,
} from 'lucide-react';
import {
  ORDER_STATUS_META,
  type Article,
  type ContactMessage,
  type Coupon,
  type Order,
  type Product,
} from '@/types/database';
import { formatDateVN, formatVND } from '@/lib/format';

interface DashboardTabProps {
  products: Product[];
  articles: Article[];
  coupons: Coupon[];
  orders: Order[];
  messages: ContactMessage[];
  onNavigateTab: (tab: 'products' | 'articles' | 'coupons' | 'orders' | 'settings') => void;
}

export function DashboardTab({
  products,
  articles,
  coupons,
  orders,
  messages,
  onNavigateTab,
}: DashboardTabProps) {
  const newOrders = orders.filter((o) => o.status === 'moi');
  const newMessages = messages.filter((m) => m.status === 'moi');
  const completedRevenue = orders
    .filter((o) => o.status === 'hoan_tat')
    .reduce((sum, o) => sum + o.total_amount, 0);
  const totalRevenue = orders
    .filter((o) => o.status !== 'da_huy')
    .reduce((sum, o) => sum + o.total_amount, 0);
  const publishedArticles = articles.filter((a) => a.status === 'published').length;
  const activeCoupons = coupons.filter((c) => c.is_active).length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif-display text-2xl font-bold text-[#1f2414]">
          Tổng Quan Cửa Hàng Online
        </h2>
        <p className="text-xs text-[#7f856f]">
          Theo dõi nhanh sản phẩm, bài viết, mã sale và các đơn hàng cần xử lý
        </p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <button
          type="button"
          onClick={() => onNavigateTab('orders')}
          className="text-left rounded-2xl border border-[#eee49b] bg-[#fffbe0] p-4 hover:shadow-sm transition"
        >
          <div className="flex items-center justify-between text-xs font-bold text-[#8c6d00]">
            <span>ĐƠN HÀNG MỚI</span>
            <ShoppingBag className="h-4 w-4" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1f2414]">
            {newOrders.length}{' '}
            <span className="text-xs font-normal text-[#7f856f]">/ {orders.length} tổng</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('orders')}
          className="text-left rounded-2xl border border-[#eee49b] bg-white p-4 hover:shadow-sm transition"
        >
          <div className="flex items-center justify-between text-xs font-bold text-[#8c6d00]">
            <span>TIN NHẮN TƯ VẤN</span>
            <MessageSquare className="h-4 w-4" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1f2414]">
            {newMessages.length}{' '}
            <span className="text-xs font-normal text-[#7f856f]">chưa gọi</span>
          </div>
        </button>

        <div className="rounded-2xl border border-[#eee49b] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-bold text-[#8c6d00]">
            <span>DOANH THU ĐƠN</span>
            <TrendingUp className="h-4 w-4" />
          </div>
          <div className="mt-2 text-xl font-bold text-[#1f2414]">
            {formatVND(totalRevenue)}
          </div>
          <span className="mt-0.5 block text-[11px] text-[#7f856f]">
            Đã hoàn tất: {formatVND(completedRevenue)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab('products')}
          className="text-left rounded-2xl border border-[#eee49b] bg-white p-4 hover:shadow-sm transition"
        >
          <div className="flex items-center justify-between text-xs font-bold text-[#8c6d00]">
            <span>SẢN PHẨM</span>
            <Package className="h-4 w-4" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#1f2414]">{products.length}</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('articles')}
          className="text-left rounded-2xl border border-[#eee49b] bg-white p-4 hover:shadow-sm transition"
        >
          <div className="flex items-center justify-between text-xs font-bold text-[#8c6d00]">
            <span>BÀI VIẾT &amp; SALE</span>
            <FileText className="h-4 w-4" />
          </div>
          <div className="mt-2 text-lg font-bold text-[#1f2414]">
            {publishedArticles} bài • {activeCoupons} mã
          </div>
        </button>
      </div>

      {/* Actionable Queues */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[#eee49b] bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-[#1f2414]">Đơn Hàng Gần Đây</h3>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="text-xs font-bold text-[#8c6d00] underline"
            >
              Xem tất cả →
            </button>
          </div>
          {orders.length === 0 ? (
            <p className="text-xs text-[#7f856f] py-4">Chưa có đơn hàng nào.</p>
          ) : (
            <div className="divide-y divide-[#eee49b]">
              {orders.slice(0, 5).map((o) => {
                const st = ORDER_STATUS_META[o.status];
                return (
                  <div key={o.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <strong className="text-xs font-bold text-[#1f2414]">
                        {o.order_code} • {o.customer_name}
                      </strong>
                      <p className="text-[11px] text-[#7f856f]">
                        {o.customer_phone} • {formatDateVN(o.created_at)}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="block text-xs font-bold text-[#8c6d00]">
                        {formatVND(o.total_amount)}
                      </span>
                      <span
                        className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${st.badgeClass}`}
                      >
                        {st.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#eee49b] bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-[#1f2414]">
              Tin Nhắn Tư Vấn Từ Trang Liên Hệ
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="text-xs font-bold text-[#8c6d00] underline"
            >
              Xử lý ngay →
            </button>
          </div>
          {messages.length === 0 ? (
            <p className="text-xs text-[#7f856f] py-4">Chưa có tin nhắn tư vấn nào.</p>
          ) : (
            <div className="divide-y divide-[#eee49b]">
              {messages.slice(0, 5).map((m) => {
                const st = ORDER_STATUS_META[m.status];
                return (
                  <div key={m.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <strong className="text-xs font-bold text-[#1f2414]">
                        {m.customer_name} ({m.customer_phone})
                      </strong>
                      <p className="text-[11px] text-[#535844] truncate">
                        {m.interest_type} • {m.interest_color}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${st.badgeClass}`}
                    >
                      {st.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Quick Tip for Monthly Sale */}
      <div className="rounded-2xl border border-[#eee49b] bg-[#fefff5] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-[#535844]">
          <Tag className="h-4 w-4 text-[#8c6d00]" />
          <span>
            Đang có <strong>{activeCoupons} mã giảm giá</strong> hiển thị trên trang Sản phẩm.
          </span>
        </div>
        <button
          type="button"
          onClick={() => onNavigateTab('coupons')}
          className="rounded-full bg-[#f4d618] px-4 py-1.5 text-xs font-bold text-[#1f2414] hover:bg-[#e5c400]"
        >
          Quản Lý Mã Sale Tháng
        </button>
      </div>
    </div>
  );
}
