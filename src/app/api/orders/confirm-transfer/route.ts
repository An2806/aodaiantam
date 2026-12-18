import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const orderCode = String(body.order_code || '').trim().toUpperCase();
    const phoneDigits = String(body.phone || '').replace(/\D/g, '');

    if (orderCode.length < 5 || phoneDigits.length < 8) {
      return NextResponse.json(
        { error: 'Vui lòng cung cấp đúng Mã đơn hàng và Số điện thoại đặt hàng.' },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { data, error } = await supabase.rpc('confirm_customer_transfer', {
      p_order_code: orderCode,
      p_phone: phoneDigits,
    });

    if (error) {
      return NextResponse.json(
        { error: 'Không thể cập nhật xác nhận chuyển khoản lúc này.' },
        { status: 500 }
      );
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (!row?.ok) {
      return NextResponse.json(
        { error: row?.message || 'Không thể xác nhận chuyển khoản cho đơn hàng này.' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      order_code: row.order_code,
      payment_status: row.payment_status,
      message: row.message,
    });
  } catch {
    return NextResponse.json({ error: 'Yêu cầu không hợp lệ.' }, { status: 400 });
  }
}
