import { NextRequest, NextResponse } from 'next/server';
import { createAdminCrudHandlers, requireAdmin } from '@/lib/admin-api';
import { DEFAULT_SITE_SETTINGS } from '@/lib/data';
import { calculateCouponDiscount, isCouponCurrentlyValid } from '@/lib/format';
import {
  COLOR_META,
  type Coupon,
  type FilterColorOption,
  type OrderItem,
  type OrderStatus,
  type PaymentMethod,
  type PaymentStatus,
} from '@/types/database';

const crud = createAdminCrudHandlers({
  table: 'orders',
  allowedFields: [
    'status',
    'admin_note',
    'payment_method',
    'payment_status',
    'customer_name',
    'customer_phone',
    'customer_address',
    'note',
  ],
  allowCreate: false,
});

export const PATCH = crud.PATCH;
export const DELETE = crud.DELETE;

interface ManualOrderItemInput {
  productId: string;
  size: string;
  colorKey: string;
  qty: number;
}

/**
 * Allows Admin to create a manual order (e.g., phone/Zalo orders) from the CMS.
 */
export async function POST(request: NextRequest) {
  const { supabase, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const customerName = String(body.customer_name || '').trim();
    const customerPhone = String(body.customer_phone || '').trim();
    const phoneDigits = customerPhone.replace(/\D/g, '');
    const customerAddress = String(body.customer_address || '').trim();
    const note = String(body.note || '').trim();
    const adminNote = String(body.admin_note || '').trim();
    const couponCodeRaw = body.coupon_code ? String(body.coupon_code).trim().toUpperCase() : '';
    const paymentMethod: PaymentMethod =
      body.payment_method === 'bank_transfer' ? 'bank_transfer' : 'cod';
    const paymentStatus: PaymentStatus =
      body.payment_status === 'da_thanh_toan' || body.payment_status === 'cho_xac_nhan'
        ? body.payment_status
        : 'chua_thanh_toan';
    const status: OrderStatus =
      body.status === 'da_goi_tu_van' ||
      body.status === 'dang_giao' ||
      body.status === 'hoan_tat'
        ? body.status
        : 'moi';
    const incomingItems: ManualOrderItemInput[] = Array.isArray(body.items) ? body.items : [];

    if (
      customerName.length < 2 ||
      phoneDigits.length < 8 ||
      phoneDigits.length > 15 ||
      customerAddress.length < 4
    ) {
      return NextResponse.json(
        { error: 'Vui lòng nhập họ tên, SĐT hợp lệ (8–15 số) và địa chỉ khách hàng.' },
        { status: 400 }
      );
    }

    if (incomingItems.length === 0) {
      return NextResponse.json({ error: 'Vui lòng chọn ít nhất 1 sản phẩm.' }, { status: 400 });
    }

    const productIds = Array.from(new Set(incomingItems.map((i) => i.productId)));
    const [{ data: dbProducts }, { data: settingsData }] = await Promise.all([
      supabase.from('products').select('id, name, slug, price, images').in('id', productIds),
      supabase.from('site_settings').select('*').eq('id', 'main').maybeSingle(),
    ]);

    if (!dbProducts || dbProducts.length === 0) {
      return NextResponse.json({ error: 'Không tìm thấy sản phẩm hợp lệ.' }, { status: 400 });
    }

    const customColors: FilterColorOption[] = Array.isArray(
      settingsData?.filter_config?.colors
    )
      ? settingsData.filter_config.colors
      : [];
    const resolveColorLabel = (colorKey: string) =>
      customColors.find((c) => c.key === colorKey)?.label ||
      COLOR_META[colorKey]?.label ||
      colorKey;

    const productMap = new Map(dbProducts.map((p) => [p.id, p]));
    const orderItems: OrderItem[] = [];
    let subtotal = 0;

    for (const item of incomingItems) {
      const prod = productMap.get(item.productId);
      if (!prod) continue;
      const qty = Math.max(1, Math.min(99, Math.round(Number(item.qty) || 1)));
      const colorKey = String(item.colorKey || 'trang');
      subtotal += prod.price * qty;
      orderItems.push({
        product_id: prod.id,
        slug: prod.slug,
        name: prod.name,
        price: prod.price,
        image:
          Array.isArray(prod.images) && prod.images[0]
            ? prod.images[0]
            : '/images/hero-banner.jpg',
        color_key: colorKey,
        color_label: resolveColorLabel(colorKey),
        size: String(item.size || 'M'),
        qty,
      });
    }

    if (orderItems.length === 0) {
      return NextResponse.json({ error: 'Không có sản phẩm hợp lệ trong đơn.' }, { status: 400 });
    }

    let discountAmount = 0;
    let appliedCouponCode: string | null = null;
    if (couponCodeRaw) {
      const { data: couponData } = await supabase
        .from('coupons')
        .select('*')
        .ilike('code', couponCodeRaw)
        .eq('is_active', true)
        .maybeSingle();

      if (!couponData) {
        return NextResponse.json(
          { error: `Mã giảm giá "${couponCodeRaw}" không tồn tại hoặc đang tắt.` },
          { status: 400 }
        );
      }
      const check = isCouponCurrentlyValid(couponData as Coupon, subtotal);
      if (!check.valid) {
        return NextResponse.json({ error: check.reason }, { status: 400 });
      }
      discountAmount = calculateCouponDiscount(couponData as Coupon, subtotal);
      appliedCouponCode = (couponData as Coupon).code;
    }

    const afterDiscount = Math.max(0, subtotal - discountAmount);
    const freeShipThreshold =
      typeof settingsData?.free_ship_threshold === 'number'
        ? settingsData.free_ship_threshold
        : DEFAULT_SITE_SETTINGS.free_ship_threshold;
    const defaultShippingFee =
      typeof settingsData?.shipping_fee === 'number'
        ? settingsData.shipping_fee
        : DEFAULT_SITE_SETTINGS.shipping_fee;
    const customShipping =
      body.shipping_fee !== undefined && body.shipping_fee !== ''
        ? Math.max(0, Number(body.shipping_fee) || 0)
        : afterDiscount >= freeShipThreshold
          ? 0
          : defaultShippingFee;
    const totalAmount = afterDiscount + customShipping;

    const now = new Date();
    const dateTag = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    const orderCode = `AT-${dateTag}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    const baseInsert = {
      order_code: orderCode,
      customer_name: customerName,
      customer_phone: customerPhone,
      customer_address: customerAddress,
      note,
      admin_note: adminNote,
      items: orderItems,
      subtotal,
      discount_amount: discountAmount,
      coupon_code: appliedCouponCode,
      shipping_fee: customShipping,
      total_amount: totalAmount,
      status,
    };

    let { data, error } = await supabase
      .from('orders')
      .insert({
        ...baseInsert,
        payment_method: paymentMethod,
        payment_status: paymentStatus,
      })
      .select()
      .single();

    if (error && (error.code === 'PGRST204' || error.code === '42703')) {
      const retry = await supabase.from('orders').insert(baseInsert).select().single();
      data = retry.data;
      error = retry.error;
    }

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ ok: true, data });
  } catch {
    return NextResponse.json({ error: 'Dữ liệu tạo đơn hàng không hợp lệ.' }, { status: 400 });
  }
}
