import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-api';

const ALLOWED_SETTINGS_FIELDS = [
  'brand_name',
  'brand_tagline',
  'announcement_text',
  'phone',
  'phone_display',
  'address',
  'opening_hours',
  'map_embed_url',
  'hero_pill',
  'hero_title',
  'hero_highlight',
  'hero_desc',
  'hero_image',
  'about_kicker',
  'about_title',
  'about_paragraphs',
  'about_highlights',
  'size_guide',
  'testimonials',
  'free_ship_threshold',
  'shipping_fee',
  'bank_name',
  'bank_bin',
  'bank_account_number',
  'bank_account_name',
  'filter_config',
] as const;

export async function PATCH(request: NextRequest) {
  const { supabase, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const payload: Record<string, unknown> = {};
    for (const field of ALLOWED_SETTINGS_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(body, field) && body[field] !== undefined) {
        payload[field] = body[field];
      }
    }

    if (Object.keys(payload).length === 0) {
      return NextResponse.json({ error: 'Không có dữ liệu cài đặt để cập nhật.' }, { status: 400 });
    }

    let { data, error } = await supabase
      .from('site_settings')
      .update(payload)
      .eq('id', 'main')
      .select()
      .single();

    let schemaWarning = '';
    if (error && (error.code === 'PGRST204' || error.code === '42703')) {
      const fallbackPayload = { ...payload };
      delete fallbackPayload.free_ship_threshold;
      delete fallbackPayload.shipping_fee;
      delete fallbackPayload.bank_name;
      delete fallbackPayload.bank_bin;
      delete fallbackPayload.bank_account_number;
      delete fallbackPayload.bank_account_name;

      schemaWarning =
        'Đã lưu nội dung cơ bản. Để lưu phí ship/VietQR, hãy chạy file SQL migration trong Supabase.';
      if (Object.keys(fallbackPayload).length > 0) {
        const retry = await supabase
          .from('site_settings')
          .update(fallbackPayload)
          .eq('id', 'main')
          .select()
          .single();
        data = retry.data;
        error = retry.error;
      }
    }

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true, data, warning: schemaWarning || undefined });
  } catch {
    return NextResponse.json({ error: 'Dữ liệu cài đặt không hợp lệ.' }, { status: 400 });
  }
}
