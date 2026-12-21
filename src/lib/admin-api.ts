import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { DEFAULT_SITE_SETTINGS } from '@/lib/data';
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

export interface AdminClaims {
  sub: string;
  email?: string;
  app_metadata?: { role?: string };
}

/**
 * Verifies the current request belongs to an authenticated admin user.
 */
export async function requireAdmin() {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims as AdminClaims | undefined;

  if (!claims?.sub || claims?.app_metadata?.role !== 'admin') {
    return {
      supabase: null,
      claims: null,
      errorResponse: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    } as const;
  }

  return { supabase, claims, errorResponse: null } as const;
}

function formatDbError(error: { code?: string; message?: string }): string {
  if (error.code === '23505') {
    return 'Giá trị này (đường dẫn slug hoặc mã) đã tồn tại. Vui lòng chọn giá trị khác.';
  }
  if (error.code === '23503') {
    return 'Không thể thực hiện vì dữ liệu đang được liên kết ở mục khác.';
  }
  if (error.code === '22P02') {
    return 'Định dạng dữ liệu hoặc ID không hợp lệ.';
  }
  return error.message || 'Thao tác cơ sở dữ liệu thất bại.';
}

function pickAllowedFields(
  source: Record<string, unknown>,
  allowedFields: readonly string[]
): Record<string, unknown> {
  const picked: Record<string, unknown> = {};
  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(source, field) && source[field] !== undefined) {
      picked[field] = source[field];
    }
  }
  return picked;
}

interface CrudHandlerOptions {
  table: string;
  allowedFields: readonly string[];
  optionalFields?: readonly string[];
  allowCreate?: boolean;
  validatePayload?: (
    payload: Record<string, unknown>,
    isCreate: boolean
  ) => string | null;
  afterMutate?: (
    action: 'create' | 'update' | 'delete',
    data: Record<string, unknown> | null
  ) => void | Promise<void>;
}

/**
 * Builds standard POST, PATCH, and DELETE Route Handlers for an admin-managed Supabase table.
 */
export function createAdminCrudHandlers({
  table,
  allowedFields,
  optionalFields = [],
  allowCreate = true,
  validatePayload,
  afterMutate,
}: CrudHandlerOptions) {
  async function POST(request: NextRequest) {
    if (!allowCreate) {
      return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
    }
    const { supabase, errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    try {
      const body = (await request.json()) as Record<string, unknown>;
      const payload = pickAllowedFields(body, allowedFields);
      const validationError = validatePayload?.(payload, true);
      if (validationError) {
        return NextResponse.json({ error: validationError }, { status: 400 });
      }

      let { data, error } = await supabase.from(table).insert(payload).select().single();
      let warning = '';
      if (
        error &&
        optionalFields.length > 0 &&
        (error.code === 'PGRST204' || error.code === '42703')
      ) {
        const fallback = { ...payload };
        for (const f of optionalFields) delete fallback[f];
        const retry = await supabase.from(table).insert(fallback).select().single();
        data = retry.data;
        error = retry.error;
        if (!error) {
          warning =
            'Đã lưu bài viết. Để lưu thêm trường SEO chuyên sâu, vui lòng chạy SQL migration mới nhất trong Supabase.';
        }
      }
      if (error) {
        return NextResponse.json({ error: formatDbError(error) }, { status: 400 });
      }
      if (afterMutate) {
        void Promise.resolve(afterMutate('create', (data as Record<string, unknown>) ?? null)).catch(() => {});
      }
      return NextResponse.json({ ok: true, data, warning: warning || undefined });
    } catch {
      return NextResponse.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, { status: 400 });
    }
  }

  async function PATCH(request: NextRequest) {
    const { supabase, errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    try {
      const body = (await request.json()) as Record<string, unknown>;
      const id = typeof body.id === 'string' ? body.id.trim() : '';
      if (!id) {
        return NextResponse.json({ error: 'Thiếu ID bản ghi cần cập nhật.' }, { status: 400 });
      }

      const payload = pickAllowedFields(body, allowedFields);
      if (Object.keys(payload).length === 0) {
        return NextResponse.json({ error: 'Không có trường dữ liệu hợp lệ để cập nhật.' }, { status: 400 });
      }

      const validationError = validatePayload?.(payload, false);
      if (validationError) {
        return NextResponse.json({ error: validationError }, { status: 400 });
      }

      let { data, error } = await supabase
        .from(table)
        .update(payload)
        .eq('id', id)
        .select()
        .single();
      let warning = '';
      if (
        error &&
        optionalFields.length > 0 &&
        (error.code === 'PGRST204' || error.code === '42703')
      ) {
        const fallback = { ...payload };
        for (const f of optionalFields) delete fallback[f];
        if (Object.keys(fallback).length > 0) {
          const retry = await supabase
            .from(table)
            .update(fallback)
            .eq('id', id)
            .select()
            .single();
          data = retry.data;
          error = retry.error;
          if (!error) {
            warning =
              'Đã cập nhật bài viết. Để lưu thêm trường SEO chuyên sâu, vui lòng chạy SQL migration mới nhất trong Supabase.';
          }
        }
      }
      if (error) {
        return NextResponse.json({ error: formatDbError(error) }, { status: 400 });
      }
      if (afterMutate) {
        void Promise.resolve(afterMutate('update', (data as Record<string, unknown>) ?? null)).catch(() => {});
      }
      return NextResponse.json({ ok: true, data, warning: warning || undefined });
    } catch {
      return NextResponse.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, { status: 400 });
    }
  }

  async function DELETE(request: NextRequest) {
    const { supabase, errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    let id = (request.nextUrl.searchParams.get('id') || '').trim();
    if (!id) {
      try {
        const body = (await request.json()) as Record<string, unknown>;
        id = typeof body.id === 'string' ? body.id.trim() : '';
      } catch {
        // Ignore empty body when id is missing
      }
    }

    if (!id) {
      return NextResponse.json({ error: 'Thiếu ID bản ghi cần xóa.' }, { status: 400 });
    }

    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) {
      return NextResponse.json({ error: formatDbError(error) }, { status: 400 });
    }
    if (afterMutate) {
      void Promise.resolve(afterMutate('delete', { id })).catch(() => {});
    }
    return NextResponse.json({ ok: true });
  }

  return { POST, PATCH, DELETE };
}

/**
 * Loads all collections needed by the Admin CMS dashboard.
 */
export async function getAdminDashboardData(
  supabase: Awaited<ReturnType<typeof createClient>>
) {
  const [sRes, pcRes, pRes, cRes, acRes, aRes, oRes, mRes] = await Promise.all([
    supabase.from('site_settings').select('*').eq('id', 'main').maybeSingle(),
    supabase.from('product_categories').select('*').order('sort_order', { ascending: true }),
    supabase
      .from('products')
      .select('*, category:product_categories(*)')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false }),
    supabase.from('coupons').select('*').order('created_at', { ascending: false }),
    supabase.from('article_categories').select('*').order('sort_order', { ascending: true }),
    supabase
      .from('articles')
      .select('*, category:article_categories(*)')
      .order('is_pinned', { ascending: false })
      .order('published_at', { ascending: false }),
    supabase.from('orders').select('*').order('created_at', { ascending: false }),
    supabase.from('contact_messages').select('*').order('created_at', { ascending: false }),
  ]);

  const rawSettings = sRes.data as Partial<SiteSettings> | null;
  const settings: SiteSettings = rawSettings
    ? {
        ...DEFAULT_SITE_SETTINGS,
        ...rawSettings,
        filter_config:
          rawSettings.filter_config && typeof rawSettings.filter_config === 'object'
            ? { ...DEFAULT_FILTER_CONFIG, ...rawSettings.filter_config }
            : DEFAULT_FILTER_CONFIG,
      }
    : DEFAULT_SITE_SETTINGS;

  return {
    settings,
    productCategories: (pcRes.data ?? []) as ProductCategory[],
    products: (pRes.data ?? []) as Product[],
    coupons: (cRes.data ?? []) as Coupon[],
    articleCategories: (acRes.data ?? []) as ArticleCategory[],
    articles: (aRes.data ?? []) as Article[],
    orders: (oRes.data ?? []) as Order[],
    messages: (mRes.data ?? []) as ContactMessage[],
  };
}
