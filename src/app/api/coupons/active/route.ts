import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { isCouponCurrentlyValid } from '@/lib/format';
import type { Coupon } from '@/types/database';

export async function GET() {
  const supabase = await createClient();
  const { data } = await supabase
    .from('coupons')
    .select('*')
    .eq('is_active', true)
    .order('is_featured', { ascending: false })
    .order('created_at', { ascending: false });

  const validCoupons = ((data ?? []) as Coupon[]).filter(
    (c) => isCouponCurrentlyValid(c).valid
  );

  return NextResponse.json({ coupons: validCoupons });
}
