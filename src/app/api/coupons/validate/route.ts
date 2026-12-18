import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { calculateCouponDiscount, isCouponCurrentlyValid } from '@/lib/format';
import type { Coupon } from '@/types/database';

export async function GET(request: NextRequest) {
  const code = (request.nextUrl.searchParams.get('code') || '').trim().toUpperCase();
  const subtotal = Math.max(0, Number(request.nextUrl.searchParams.get('subtotal') || 0));

  if (!code) {
    return NextResponse.json({ valid: false, reason: 'Vui lòng nhập mã giảm giá.' }, { status: 400 });
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from('coupons')
    .select('*')
    .ilike('code', code)
    .eq('is_active', true)
    .maybeSingle();

  if (!data) {
    return NextResponse.json({
      valid: false,
      reason: `Mã "${code}" không tồn tại hoặc đã ngưng áp dụng.`,
    });
  }

  const coupon = data as Coupon;
  const check = isCouponCurrentlyValid(coupon, subtotal);
  if (!check.valid) {
    return NextResponse.json({ valid: false, reason: check.reason });
  }

  const discountAmount = calculateCouponDiscount(coupon, subtotal);
  return NextResponse.json({
    valid: true,
    coupon,
    discount_amount: discountAmount,
  });
}
