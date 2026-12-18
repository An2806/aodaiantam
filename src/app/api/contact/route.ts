import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const customerName = String(body.customer_name || '').trim();
    const customerPhone = String(body.customer_phone || '').trim();
    const phoneDigits = customerPhone.replace(/\D/g, '');
    const interestType = String(body.interest_type || '').trim();
    const interestColor = String(body.interest_color || '').trim();
    const message = String(body.message || '').trim();

    if (customerName.length < 2 || phoneDigits.length < 8 || phoneDigits.length > 15) {
      return NextResponse.json(
        { error: 'Vui lòng nhập họ tên và số điện thoại/Zalo hợp lệ (8–15 số).' },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { error } = await supabase.from('contact_messages').insert({
      customer_name: customerName,
      customer_phone: customerPhone,
      interest_type: interestType,
      interest_color: interestColor,
      message,
      status: 'moi',
    });

    if (error) {
      return NextResponse.json(
        { error: 'Không thể gửi tin nhắn tư vấn lúc này.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Yêu cầu không hợp lệ.' }, { status: 400 });
  }
}
