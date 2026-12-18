import React from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getAdminDashboardData } from '@/lib/admin-api';
import { AdminDashboardClient } from '@/components/admin/AdminDashboardClient';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims as
    | { sub?: string; email?: string; app_metadata?: { role?: string } }
    | undefined;

  if (!claims?.sub || claims?.app_metadata?.role !== 'admin') {
    redirect('/admin/login');
  }

  const data = await getAdminDashboardData(supabase);

  return (
    <AdminDashboardClient
      adminEmail={claims.email || 'Admin'}
      initialSettings={data.settings}
      initialProductCategories={data.productCategories}
      initialProducts={data.products}
      initialCoupons={data.coupons}
      initialArticleCategories={data.articleCategories}
      initialArticles={data.articles}
      initialOrders={data.orders}
      initialMessages={data.messages}
    />
  );
}
