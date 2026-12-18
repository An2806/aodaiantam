import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { buildVietQrUrl, calculateCouponDiscount, isCouponCurrentlyValid } from '@/lib/format';
import { DEFAULT_SITE_SETTINGS } from '@/lib/data';
import {
  COLOR_META,
  type Coupon,
  type FilterColorOption,
  type OrderItem,
  type PaymentMethod,
  type PaymentStatus,
} from '@/types/database';

interface IncomingCartItem {
  productId: string;
  size: string;
  colorKey: string;
  qty: number;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const customerName = String(body.customer_name || '').trim();
    const customerPhone = String(body.customer_phone || '').trim();
    const phoneDigits = customerPhone.replace(/\D/g, '');
    const customerAddress = String(body.customer_address || '').trim();
    const note = String(body.note || '').trim();
    const couponCodeRaw = body.coupon_code ? String(body.coupon_code).trim().toUpperCase() : '';
    const requestedPayment: PaymentMethod =
      body.payment_method === 'bank_transfer' ? 'bank_transfer' : 'cod';
    const incomingItems: IncomingCartItem[] = Array.isArray(body.items) ? body.items : [];

    if (
      customerName.length < 2 ||
      phoneDigits.length < 8 ||
      phoneDigits.length > 15 ||
      customerAddress.length < 5
    ) {
      return NextResponse.json(
        { error: 'Vui lòng nhập đầy đủ họ tên, số điện thoại hợp lệ (8–15 số) và địa chỉ nhận hàng.' },
        { status: 400 }
      );
    }

    if (incomingItems.length === 0) {
      return NextResponse.json({ error: 'Giỏ hàng đang trống.' }, { status: 400 });
    }

    const supabase = await createClient();
    const productIds = Array.from(new Set(incomingItems.map((i) => i.productId)));

    const [{ data: dbProducts, error: prodErr }, { data: settingsData }] = await Promise.all([
      supabase
        .from('products')
        .select('id, name, slug, price, images')
        .in('id', productIds)
        .eq('is_active', true),
      supabase.from('site_settings').select('*').eq('id', 'main').maybeSingle(),
    ]);

    if (prodErr || !dbProducts || dbProducts.length === 0) {
      return NextResponse.json(
        { error: 'Không tìm thấy sản phẩm hợp lệ trong giỏ hàng.' },
        { status: 400 }
      );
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
      if (!prod) {
        return NextResponse.json(
          { error: 'Một số sản phẩm trong giỏ hàng đã ngừng kinh doanh. Vui lòng kiểm tra lại giỏ hàng.' },
          { status: 400 }
        );
      }
      const qty = Math.max(1, Math.min(99, Math.round(Number(item.qty) || 1)));

      const colorKey = String(item.colorKey || 'trang');
      const colorLabel = resolveColorLabel(colorKey);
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
        color_label: colorLabel,
        size: String(item.size || 'M'),
        qty,
      });
    }

    if (orderItems.length === 0) {
      return NextResponse.json({ error: 'Không có sản phẩm hợp lệ.' }, { status: 400 });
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
          { error: `Mã giảm giá "${couponCodeRaw}" không tồn tại hoặc đã hết hiệu lực.` },
          { status: 400 }
        );
      }

      const coupon = couponData as Coupon;
      const validation = isCouponCurrentlyValid(coupon, subtotal);
      if (!validation.valid) {
        return NextResponse.json({ error: validation.reason }, { status: 400 });
      }

      discountAmount = calculateCouponDiscount(coupon, subtotal);
      appliedCouponCode = coupon.code;
    }

    const afterDiscount = Math.max(0, subtotal - discountAmount);
    const freeShipThreshold =
      typeof settingsData?.free_ship_threshold === 'number' &&
      settingsData.free_ship_threshold >= 0
        ? settingsData.free_ship_threshold
        : DEFAULT_SITE_SETTINGS.free_ship_threshold;
    const defaultShippingFee =
      typeof settingsData?.shipping_fee === 'number' && settingsData.shipping_fee >= 0
        ? settingsData.shipping_fee
        : DEFAULT_SITE_SETTINGS.shipping_fee;
    const shippingFee = afterDiscount >= freeShipThreshold ? 0 : defaultShippingFee;
    const totalAmount = afterDiscount + shippingFee;

    const hasBankTransferConfigured = Boolean(
      settingsData?.bank_bin && settingsData?.bank_account_number
    );
    const paymentMethod: PaymentMethod =
      requestedPayment === 'bank_transfer' && hasBankTransferConfigured
        ? 'bank_transfer'
        : 'cod';
    const paymentStatus: PaymentStatus = 'chua_thanh_toan';

    const now = new Date();
    const dateTag = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;

    let orderCode = '';
    let insertErr: { code?: string; message?: string } | null = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const randPart = Math.random().toString(36).substring(2, 6).toUpperCase();
      orderCode = `AT-${dateTag}-${randPart}`;

      const basePayload = {
        order_code: orderCode,
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_address: customerAddress,
        note,
        items: orderItems,
        subtotal,
        discount_amount: discountAmount,
        coupon_code: appliedCouponCode,
        shipping_fee: shippingFee,
        total_amount: totalAmount,
        status: 'moi',
      };

      let { error } = await supabase.from('orders').insert({
        ...basePayload,
        payment_method: paymentMethod,
        payment_status: paymentStatus,
      });

      if (error && (error.code === 'PGRST204' || error.code === '42703')) {
        const retry = await supabase.from('orders').insert(basePayload);
        error = retry.error;
      }

      if (!error) {
        insertErr = null;
        break;
      }
      insertErr = error;
      if (error.code !== '23505') break;
    }

    if (insertErr) {
      return NextResponse.json(
        { error: 'Không thể lưu đơn hàng lúc này. Vui lòng thử lại.' },
        { status: 500 }
      );
    }

    const vietQrUrl =
      paymentMethod === 'bank_transfer' && hasBankTransferConfigured
        ? buildVietQrUrl({
            bankBin: settingsData!.bank_bin,
            accountNumber: settingsData!.bank_account_number,
            accountName: settingsData!.bank_account_name,
            amount: totalAmount,
            addInfo: `THANH TOAN ${orderCode}`,
          })
        : '';

    return NextResponse.json({
      ok: true,
      order_code: orderCode,
      subtotal,
      discount_amount: discountAmount,
      shipping_fee: shippingFee,
      total_amount: totalAmount,
      payment_method: paymentMethod,
      payment_status: paymentStatus,
      vietqr_url: vietQrUrl,
      bank_info:
        paymentMethod === 'bank_transfer' && hasBankTransferConfigured
          ? {
              bank_name: settingsData!.bank_name,
              bank_account_number: settingsData!.bank_account_number,
              bank_account_name: settingsData!.bank_account_name,
            }
          : null,
    });
  } catch {
    return NextResponse.json({ error: 'Dữ liệu đơn hàng không hợp lệ.' }, { status: 400 });
  }
}
