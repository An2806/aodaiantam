import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import {
  getArticleCategories,
  getProductCategories,
  getSiteSettings,
} from '@/lib/data';
import type { Order } from '@/types/database';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { OrdersLookupClient } from '@/components/OrdersLookupClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Tra Cứu Thông Tin Đơn Hàng',
  description: 'Tra cứu trạng thái đơn hàng áo dài trực tuyến tại Áo Dài An Tâm.',
  robots: { index: false, follow: false },
};

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const { code = '' } = await searchParams;
  const supabase = await createClient();

  const [settings, productCategories, articleCategories, claimsResult] = await Promise.all([
    getSiteSettings(),
    getProductCategories(),
    getArticleCategories(),
    supabase.auth.getClaims(),
  ]);

  const claims = claimsResult.data?.claims as
    | { sub?: string; app_metadata?: { role?: string } }
    | undefined;
  const isAdmin = Boolean(claims?.sub && claims?.app_metadata?.role === 'admin');

  let initialAdminOrders: Order[] = [];
  if (isAdmin) {
    const { data } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });
    initialAdminOrders = (data ?? []) as Order[];
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <SiteHeader
        settings={settings}
        productCategories={productCategories}
        articleCategories={articleCategories}
      />

      <main className="flex-1 bg-gradient-to-b from-[#fefff5] to-white">
        <div className="mx-auto max-w-[1220px] px-5 py-10 space-y-8">
          <div className="space-y-2 print:hidden">
            <nav aria-label="Breadcrumb" className="text-xs text-[#7f856f] flex items-center gap-1.5">
              <Link href="/" className="hover:text-[#8c6d00]">
                Trang chủ
              </Link>
              <span>/</span>
              <span className="font-semibold text-[#1f2414]">Đơn hàng</span>
            </nav>
            <h1 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#1f2414]">
              Thông Tin Đơn Hàng
            </h1>
            <p className="text-sm text-[#535844] max-w-2xl">
              Theo dõi trạng thái xử lý, danh sách sản phẩm và thông tin giao hàng tại{' '}
              {settings.brand_name}.
            </p>
          </div>

          <OrdersLookupClient
            initialCode={code}
            phoneDisplay={settings.phone_display}
            phoneHref={settings.phone}
            brandName={settings.brand_name}
            bankName={settings.bank_name}
            bankBin={settings.bank_bin}
            bankAccountNumber={settings.bank_account_number}
            bankAccountName={settings.bank_account_name}
            isAdmin={isAdmin}
            initialAdminOrders={initialAdminOrders}
          />
        </div>
      </main>

      <SiteFooter
        settings={settings}
        productCategories={productCategories}
        articleCategories={articleCategories}
      />
    </div>
  );
}
