import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-api';
import { getIndexNowKey, submitIndexNowUrls } from '@/lib/indexnow';
import { getArticles, getProducts } from '@/lib/data';

export async function GET() {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  const key = getIndexNowKey();
  return NextResponse.json({
    configured: Boolean(key),
  });
}

export async function POST(request: NextRequest) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  let urls: string[] = [];
  try {
    const body = (await request.json()) as { urls?: unknown };
    if (Array.isArray(body?.urls)) {
      urls = body.urls.filter((u): u is string => typeof u === 'string' && u.trim().length > 0);
    }
  } catch {
    // Default to submitting core pages + active products/articles when body is empty
  }

  if (urls.length === 0) {
    const [products, articles] = await Promise.all([getProducts(), getArticles()]);
    urls = [
      '/',
      '/san-pham',
      '/bai-viet',
      '/lien-he',
      ...products.slice(0, 40).map((p) => `/san-pham/${p.slug}`),
      ...articles.slice(0, 40).map((a) => `/bai-viet/${a.slug}`),
    ];
  }

  const result = await submitIndexNowUrls(urls);
  return NextResponse.json(result);
}
