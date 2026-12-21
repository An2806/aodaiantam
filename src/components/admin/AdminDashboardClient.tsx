'use client';

import React, { useCallback, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bot,
  ExternalLink,
  FileText,
  Globe,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  ShoppingBag,
  SlidersHorizontal,
  Tag,
} from 'lucide-react';
import {
  DEFAULT_FILTER_CONFIG,
  type Article,
  type ArticleCategory,
  type ContactMessage,
  type Coupon,
  type Order,
  type Product,
  type ProductCategory,
  type SiteSettings,
} from '@/types/database';
import { createClient } from '@/lib/supabase/client';
import { adminRequest } from '@/lib/admin-client';
import { DashboardTab } from '@/components/admin/DashboardTab';
import { ProductsTab } from '@/components/admin/ProductsTab';
import { FiltersTab } from '@/components/admin/FiltersTab';
import { CouponsTab } from '@/components/admin/CouponsTab';
import { ArticlesTab } from '@/components/admin/ArticlesTab';
import { OrdersTab } from '@/components/admin/OrdersTab';
import { SeoTab } from '@/components/admin/SeoTab';
import { SettingsTab } from '@/components/admin/SettingsTab';
import { McpTab } from '@/components/admin/McpTab';

interface AdminDashboardClientProps {
  adminEmail: string;
  initialSettings: SiteSettings;
  initialProductCategories: ProductCategory[];
  initialProducts: Product[];
  initialCoupons: Coupon[];
  initialArticleCategories: ArticleCategory[];
  initialArticles: Article[];
  initialOrders: Order[];
  initialMessages: ContactMessage[];
}

type AdminTab =
  | 'dashboard'
  | 'products'
  | 'filters'
  | 'coupons'
  | 'articles'
  | 'orders'
  | 'seo'
  | 'mcp'
  | 'settings';

export function AdminDashboardClient({
  adminEmail,
  initialSettings,
  initialProductCategories,
  initialProducts,
  initialCoupons,
  initialArticleCategories,
  initialArticles,
  initialOrders,
  initialMessages,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const supabase = createClient();

  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [settings, setSettings] = useState(initialSettings);
  const [productCategories, setProductCategories] = useState(initialProductCategories);
  const [products, setProducts] = useState(initialProducts);
  const [coupons, setCoupons] = useState(initialCoupons);
  const [articleCategories, setArticleCategories] = useState(initialArticleCategories);
  const [articles, setArticles] = useState(initialArticles);
  const [orders, setOrders] = useState(initialOrders);
  const [messages, setMessages] = useState(initialMessages);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const refreshAll = useCallback(async () => {
    const { data, error } = await adminRequest<{
      settings: SiteSettings;
      productCategories: ProductCategory[];
      products: Product[];
      coupons: Coupon[];
      articleCategories: ArticleCategory[];
      articles: Article[];
      orders: Order[];
      messages: ContactMessage[];
    }>('/api/admin/dashboard', 'GET');

    if (error || !data) {
      showToast(error || 'Không thể tải lại dữ liệu quản trị.');
      return;
    }

    setSettings(data.settings);
    setProductCategories(data.productCategories);
    setProducts(data.products);
    setCoupons(data.coupons);
    setArticleCategories(data.articleCategories);
    setArticles(data.articles);
    setOrders(data.orders);
    setMessages(data.messages);
  }, [showToast]);

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.replace('/admin/login');
    router.refresh();
  }

  const pendingBadgeCount =
    orders.filter((o) => o.status === 'moi').length +
    messages.filter((m) => m.status === 'moi').length;

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'dashboard', label: 'Tổng quan', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'products', label: 'Sản phẩm (Ảnh & Giá)', icon: <Package className="h-4 w-4" /> },
    { id: 'filters', label: 'Thanh công cụ Bộ lọc', icon: <SlidersHorizontal className="h-4 w-4" /> },
    { id: 'articles', label: 'Đăng & Quản lý Bài viết', icon: <FileText className="h-4 w-4" /> },
    { id: 'coupons', label: 'Mã sale hàng tháng', icon: <Tag className="h-4 w-4" /> },
    {
      id: 'orders',
      label: 'Đơn hàng & Tư vấn',
      icon: <ShoppingBag className="h-4 w-4" />,
      badge: pendingBadgeCount,
    },
    { id: 'seo', label: 'SEO & Search Console', icon: <Globe className="h-4 w-4" /> },
    { id: 'mcp', label: 'Kết nối MCP (AI)', icon: <Bot className="h-4 w-4" /> },
    { id: 'settings', label: 'Nội dung Trang chủ', icon: <Settings className="h-4 w-4" /> },
  ];

  const activeFilterConfig = settings.filter_config || DEFAULT_FILTER_CONFIG;

  return (
    <div className="min-h-screen bg-[#fefff5] flex flex-col">
      <header className="sticky top-0 z-30 border-b border-[#eee49b] bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-[1360px] px-5 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f4d618] font-bold">
              ✿
            </span>
            <div>
              <strong className="font-serif-display text-base text-[#1f2414]">
                Smart CMS • {settings.brand_name}
              </strong>
              <span className="block text-[11px] text-[#5c614d]">{adminEmail}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#eee49b] bg-[#fffbe0] px-4 py-1.5 text-xs font-bold text-[#1f2414] hover:bg-[#f4d618]"
            >
              Xem Website <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-white px-4 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50"
            >
              <LogOut className="h-3.5 w-3.5" /> Đăng xuất
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1360px] w-full flex-1 px-5 py-6 grid lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 rounded-3xl border border-[#eee49b] bg-white p-3 space-y-1 lg:sticky lg:top-22">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between rounded-2xl px-4 py-2.5 text-left text-xs sm:text-sm font-semibold transition ${
                  active
                    ? 'bg-[#f4d618] text-[#1f2414] font-bold shadow-xs'
                    : 'text-[#535844] hover:bg-[#fffbe0]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  {item.icon}
                  {item.label}
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        <main className="lg:col-span-9 min-w-0">
          {activeTab === 'dashboard' && (
            <DashboardTab
              products={products}
              articles={articles}
              coupons={coupons}
              orders={orders}
              messages={messages}
              onNavigateTab={(t) => setActiveTab(t)}
            />
          )}
          {activeTab === 'products' && (
            <ProductsTab
              products={products}
              categories={productCategories}
              filterConfig={activeFilterConfig}
              onRefresh={refreshAll}
              onToast={showToast}
            />
          )}
          {activeTab === 'filters' && (
            <FiltersTab
              filterConfig={activeFilterConfig}
              onRefresh={refreshAll}
              onToast={showToast}
            />
          )}
          {activeTab === 'coupons' && (
            <CouponsTab
              coupons={coupons}
              onRefresh={refreshAll}
              onToast={showToast}
            />
          )}
          {activeTab === 'articles' && (
            <ArticlesTab
              articles={articles}
              categories={articleCategories}
              products={products}
              onRefresh={refreshAll}
              onToast={showToast}
            />
          )}
          {activeTab === 'orders' && (
            <OrdersTab
              orders={orders}
              messages={messages}
              products={products}
              coupons={coupons}
              filterConfig={activeFilterConfig}
              onRefresh={refreshAll}
              onToast={showToast}
            />
          )}
          {activeTab === 'seo' && <SeoTab onToast={showToast} />}
          {activeTab === 'mcp' && <McpTab onToast={showToast} />}
          {activeTab === 'settings' && (
            <SettingsTab
              settings={settings}
              onRefresh={refreshAll}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-2xl border border-[#eee49b] bg-[#1f2414] px-5 py-3 text-sm font-medium text-[#fffbe0] shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
