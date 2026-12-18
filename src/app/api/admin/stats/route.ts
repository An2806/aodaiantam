import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-api';

export async function GET() {
  const { supabase, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  const [products, articles, coupons, orders, messages] = await Promise.all([
    supabase.from('products').select('id', { count: 'exact', head: true }),
    supabase.from('articles').select('id', { count: 'exact', head: true }),
    supabase.from('coupons').select('id', { count: 'exact', head: true }).eq('is_active', true),
    supabase.from('orders').select('id, status, total_amount'),
    supabase.from('contact_messages').select('id, status'),
  ]);

  const orderRows = orders.data ?? [];
  const msgRows = messages.data ?? [];

  return NextResponse.json({
    products: products.count ?? 0,
    articles: articles.count ?? 0,
    active_coupons: coupons.count ?? 0,
    total_orders: orderRows.length,
    new_orders: orderRows.filter((o) => o.status === 'moi').length,
    revenue: orderRows
      .filter((o) => o.status !== 'da_huy')
      .reduce((sum, o) => sum + (o.total_amount || 0), 0),
    new_messages: msgRows.filter((m) => m.status === 'moi').length,
  });
}
