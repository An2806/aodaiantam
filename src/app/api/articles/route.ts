import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const category = request.nextUrl.searchParams.get('category');
  const q = (request.nextUrl.searchParams.get('q') || '').trim();

  const supabase = await createClient();
  let query = supabase
    .from('articles')
    .select('*, category:article_categories(*)')
    .eq('status', 'published')
    .order('is_pinned', { ascending: false })
    .order('published_at', { ascending: false });

  if (q) {
    query = query.or(`title.ilike.%${q}%,excerpt.ilike.%${q}%`);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const filtered = category
    ? (data ?? []).filter((a) => a.category?.slug === category)
    : (data ?? []);

  return NextResponse.json({ articles: filtered, total: filtered.length });
}
