import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const category = request.nextUrl.searchParams.get('category');
  const q = (request.nextUrl.searchParams.get('q') || '').trim();

  const supabase = await createClient();
  let query = supabase
    .from('products')
    .select('*, category:product_categories(*)')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  if (q) {
    query = query.or(`name.ilike.%${q}%,fabric.ilike.%${q}%,description.ilike.%${q}%`);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const filtered = category
    ? (data ?? []).filter((p) => p.category?.slug === category)
    : (data ?? []);

  return NextResponse.json({ products: filtered, total: filtered.length });
}
