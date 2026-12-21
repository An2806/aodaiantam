import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import {
  getArticleCategories,
  getProductCategories,
  getSiteSettings,
} from '@/lib/data';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { AdminLoginClient } from '@/components/admin/AdminLoginClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Đăng Nhập Quản Trị',
  robots: { index: false, follow: false },
};

export default async function QuanTriPage() {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims as
    | { sub?: string; app_metadata?: { role?: string } }
    | undefined;

  if (claims?.sub && claims?.app_metadata?.role === 'admin') {
    redirect('/admin');
  }

  const [settings, productCategories, articleCategories] = await Promise.all([
    getSiteSettings(),
    getProductCategories(),
    getArticleCategories(),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <SiteHeader
        settings={settings}
        productCategories={productCategories}
        articleCategories={articleCategories}
      />

      <main className="flex-1 bg-gradient-to-b from-[#fefff5] to-white">
        <div className="mx-auto max-w-[1220px] px-5 py-10 space-y-8">
          <div className="space-y-2">
            <nav aria-label="Breadcrumb" className="text-xs text-[#7f856f] flex items-center gap-1.5">
              <Link href="/" className="hover:text-[#8c6d00]">
                Trang chủ
              </Link>
              <span>/</span>
              <span className="font-semibold text-[#1f2414]">Quản trị</span>
            </nav>
            <h1 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#1f2414]">
              Trang Quản Trị Website
            </h1>
            <p className="text-sm text-[#535844] max-w-2xl">
              Đăng nhập tài khoản quản trị viên để truy cập hệ thống quản lý sản phẩm, đơn hàng,
              bài viết và cài đặt giao diện web của {settings.brand_name}.
            </p>
          </div>

          <AdminLoginClient brandName={settings.brand_name} embedded />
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
