import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const code = (searchParams.get('code') || '').trim().toUpperCase();
    const phoneRaw = (searchParams.get('phone') || '').trim();
    const phoneDigits = phoneRaw.replace(/\D/g, '');

    if (!code && phoneDigits.length < 8) {
      return NextResponse.json(
        { error: 'Vui lòng nhập Mã đơn hàng hoặc Số điện thoại đặt hàng (tối thiểu 8 số).' },
        { status: 400 }
      );
    }

    if (code && code.length < 5) {
      return NextResponse.json(
        { error: 'Mã đơn hàng chưa đúng định dạng (VD: AT-261216-XXXX).' },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { data, error } = await supabase.rpc('lookup_orders', {
      p_order_code: code || null,
      p_phone: phoneDigits || null,
    });

    if (error) {
      return NextResponse.json(
        { error: 'Không thể tra cứu đơn hàng lúc này. Vui lòng thử lại sau.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      orders: Array.isArray(data) ? data : [],
    });
  } catch {
    return NextResponse.json({ error: 'Yêu cầu tra cứu không hợp lệ.' }, { status: 400 });
  }
}
