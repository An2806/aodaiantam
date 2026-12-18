import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const orderCode = String(body.order_code || '').trim().toUpperCase();
    const phone = String(body.phone || '').trim();
    const phoneDigits = phone.replace(/\D/g, '');
    const reason = String(body.reason || '').trim().slice(0, 300);

    if (orderCode.length < 5 || phoneDigits.length < 8) {
      return NextResponse.json(
        { error: 'Vui lòng nhập đúng Mã đơn hàng và Số điện thoại đặt hàng để xác nhận hủy.' },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { data, error } = await supabase.rpc('cancel_customer_order', {
      p_order_code: orderCode,
      p_phone: phoneDigits,
      p_reason: reason,
    });

    if (error) {
      return NextResponse.json(
        { error: 'Không thể hủy đơn hàng lúc này. Vui lòng liên hệ trực tiếp với shop.' },
        { status: 500 }
      );
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (!row?.ok) {
      return NextResponse.json(
        { error: row?.message || 'Không thể hủy đơn hàng này.' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      order_code: row.order_code,
      status: row.status,
      message: row.message,
    });
  } catch {
    return NextResponse.json({ error: 'Yêu cầu hủy đơn không hợp lệ.' }, { status: 400 });
  }
}
