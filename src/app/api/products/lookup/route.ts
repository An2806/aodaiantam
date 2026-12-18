import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const rawIds = (request.nextUrl.searchParams.get('ids') || '').trim();
  const ids = rawIds
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 30);

  if (ids.length === 0) {
    return NextResponse.json({ products: [] });
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from('products')
    .select('*, category:product_categories(*)')
    .in('id', ids)
    .eq('is_active', true);

  return NextResponse.json({ products: data ?? [] });
}
