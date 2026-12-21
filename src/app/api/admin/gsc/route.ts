import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-api';
import {
  fetchGscAnalytics,
  getGscConfigStatus,
  inspectGscUrl,
  listGscSitemaps,
  submitGscSitemap,
} from '@/lib/gsc';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  const config = getGscConfigStatus();
  if (!config.apiConfigured) {
    return NextResponse.json({
      config,
      analytics: null,
      sitemaps: [],
      apiError: null,
    });
  }

  const daysParam = Number(request.nextUrl.searchParams.get('days') || '28');
  const days = Number.isFinite(daysParam) && daysParam >= 7 && daysParam <= 90 ? daysParam : 28;

  try {
    const [analytics, sitemaps] = await Promise.all([
      fetchGscAnalytics(days),
      listGscSitemaps(),
    ]);

    return NextResponse.json({
      config,
      analytics,
      sitemaps,
      apiError: null,
    });
  } catch (err) {
    return NextResponse.json({
      config,
      analytics: null,
      sitemaps: [],
      apiError: err instanceof Error ? err.message : 'Không thể kết nối Google Search Console.',
    });
  }
}

export async function POST(request: NextRequest) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = (await request.json()) as {
      action?: string;
      feedPath?: string;
      url?: string;
    };

    if (body.action === 'submit_sitemap') {
      const result = await submitGscSitemap(body.feedPath || '/sitemap.xml');
      return NextResponse.json({ ok: true, ...result });
    }

    if (body.action === 'inspect_url') {
      if (!body.url || !body.url.trim()) {
        return NextResponse.json({ error: 'Vui lòng nhập URL cần kiểm tra.' }, { status: 400 });
      }
      const inspection = await inspectGscUrl(body.url);
      return NextResponse.json({ ok: true, inspection });
    }

    return NextResponse.json({ error: 'Hành động không hợp lệ.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Thao tác Google Search Console thất bại.' },
      { status: 400 }
    );
  }
}
