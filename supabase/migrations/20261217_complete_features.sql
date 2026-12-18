-- Migration: Complete storefront & CMS features (shipping config, VietQR bank transfer, coupon integrity, catalog fixes)

-- 1. Shipping & VietQR fields on site_settings
ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS free_ship_threshold integer NOT NULL DEFAULT 500000,
  ADD COLUMN IF NOT EXISTS shipping_fee integer NOT NULL DEFAULT 30000,
  ADD COLUMN IF NOT EXISTS bank_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS bank_bin text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS bank_account_number text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS bank_account_name text NOT NULL DEFAULT '';

-- 2. Payment fields on orders
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS payment_method text NOT NULL DEFAULT 'cod',
  ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'chua_thanh_toan';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'orders_payment_method_check'
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_payment_method_check
      CHECK (payment_method IN ('cod', 'bank_transfer'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'orders_payment_status_check'
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_payment_status_check
      CHECK (payment_status IN ('chua_thanh_toan', 'cho_xac_nhan', 'da_thanh_toan'));
  END IF;
END $$;

-- 3. Tighten public INSERT policy on orders
DROP POLICY IF EXISTS "Public can submit orders with status moi" ON public.orders;
CREATE POLICY "Public can submit orders with status moi"
  ON public.orders
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    status = 'moi'::text
    AND payment_status IN ('chua_thanh_toan'::text, 'cho_xac_nhan'::text)
  );

-- 4. Coupon decrement trigger on order delete
CREATE OR REPLACE FUNCTION private.decrement_coupon_on_order_delete()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  IF old.coupon_code IS NOT NULL AND length(trim(old.coupon_code)) > 0 AND old.status <> 'da_huy' THEN
    UPDATE public.coupons
    SET used_count = greatest(0, used_count - 1)
    WHERE upper(code) = upper(trim(old.coupon_code));
  END IF;
  RETURN old;
END;
$function$;

DROP TRIGGER IF EXISTS trg_orders_decrement_coupon_on_delete ON public.orders;
CREATE TRIGGER trg_orders_decrement_coupon_on_delete
  AFTER DELETE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION private.decrement_coupon_on_order_delete();

-- 5. Recreate lookup_orders RPC with payment_method & payment_status
DROP FUNCTION IF EXISTS public.lookup_orders(text, text);
CREATE FUNCTION public.lookup_orders(
  p_order_code text DEFAULT NULL::text,
  p_phone text DEFAULT NULL::text
)
RETURNS TABLE(
  id uuid,
  order_code text,
  customer_name text,
  customer_phone text,
  customer_address text,
  note text,
  items jsonb,
  subtotal integer,
  discount_amount integer,
  coupon_code text,
  shipping_fee integer,
  total_amount integer,
  payment_method text,
  payment_status text,
  status text,
  created_at timestamp with time zone,
  is_verified boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_code text := upper(trim(coalesce(p_order_code, '')));
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_full_access boolean := private.is_admin() OR (v_code <> '' AND length(v_phone) >= 8);
BEGIN
  IF v_code = '' AND length(v_phone) < 8 THEN
    RETURN;
  END IF;

  IF v_code <> '' AND length(v_code) < 5 THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    o.id,
    o.order_code,
    o.customer_name,
    CASE
      WHEN v_full_access THEN o.customer_phone
      WHEN length(o.customer_phone) >= 7 THEN left(o.customer_phone, 3) || '****' || right(o.customer_phone, 3)
      ELSE '***'
    END AS customer_phone,
    CASE
      WHEN v_full_access THEN o.customer_address
      ELSE 'Nhập cả Mã đơn & SĐT để xem địa chỉ đầy đủ'
    END AS customer_address,
    CASE WHEN v_full_access THEN o.note ELSE '' END AS note,
    o.items,
    o.subtotal,
    o.discount_amount,
    o.coupon_code,
    o.shipping_fee,
    o.total_amount,
    o.payment_method,
    o.payment_status,
    o.status,
    o.created_at,
    v_full_access AS is_verified
  FROM public.orders o
  WHERE (v_code = '' OR upper(o.order_code) = v_code)
    AND (v_phone = '' OR regexp_replace(o.customer_phone, '\D', '', 'g') = v_phone)
  ORDER BY o.created_at DESC
  LIMIT 20;
END;
$function$;

-- 6. Customer bank-transfer confirmation RPC
CREATE OR REPLACE FUNCTION public.confirm_customer_transfer(
  p_order_code text,
  p_phone text
)
RETURNS TABLE(ok boolean, message text, order_code text, payment_status text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_code text := upper(trim(coalesce(p_order_code, '')));
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_order public.orders%ROWTYPE;
BEGIN
  IF length(v_code) < 5 OR length(v_phone) < 8 THEN
    RETURN QUERY SELECT false, 'Vui lòng cung cấp đúng Mã đơn hàng và SĐT đặt hàng.'::text, v_code, ''::text;
    RETURN;
  END IF;

  SELECT * INTO v_order
  FROM public.orders o
  WHERE upper(o.order_code) = v_code
    AND regexp_replace(o.customer_phone, '\D', '', 'g') = v_phone
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 'Không tìm thấy đơn hàng khớp với Mã đơn và SĐT.'::text, v_code, ''::text;
    RETURN;
  END IF;

  IF v_order.status = 'da_huy' THEN
    RETURN QUERY SELECT false, 'Đơn hàng này đã bị hủy.'::text, v_order.order_code, v_order.payment_status;
    RETURN;
  END IF;

  IF v_order.payment_method <> 'bank_transfer' THEN
    RETURN QUERY SELECT false, 'Đơn hàng này sử dụng thanh toán COD.'::text, v_order.order_code, v_order.payment_status;
    RETURN;
  END IF;

  IF v_order.payment_status = 'da_thanh_toan' THEN
    RETURN QUERY SELECT true, 'Đơn hàng đã được shop xác nhận thanh toán.'::text, v_order.order_code, v_order.payment_status;
    RETURN;
  END IF;

  UPDATE public.orders
  SET payment_status = 'cho_xac_nhan'
  WHERE id = v_order.id;

  RETURN QUERY SELECT true, 'Đã ghi nhận thông báo chuyển khoản.'::text, v_order.order_code, 'cho_xac_nhan'::text;
END;
$function$;

-- 7. Restore Quần Lụa Ống Suông + add Áo Dài Cách Tân Xanh Cốm + fix dangling article product ID
DO $$
DECLARE
  v_quan_cat_id uuid;
  v_cachtan_cat_id uuid;
BEGIN
  SELECT id INTO v_quan_cat_id FROM public.product_categories WHERE slug = 'quan-ao-dai' LIMIT 1;
  SELECT id INTO v_cachtan_cat_id FROM public.product_categories WHERE slug IN ('cach-tan', 'ao-dai-cach-tan') LIMIT 1;

  IF v_quan_cat_id IS NOT NULL THEN
    INSERT INTO public.products (
      id, name, slug, category_id, price, old_price, badge, fabric, description,
      colors, sizes, images, paired_product_ids, is_featured, is_active, sort_order
    ) VALUES (
      '66295d33-3df1-4246-ac37-65dca8a64ef9',
      'Quần Lụa Ống Suông Mềm Mại',
      'quan-lua-ong-suong-mem-mai',
      v_quan_cat_id,
      280000,
      320000,
      'Dễ phối đồ',
      'Lụa satin cao cấp • Cạp chun sau co giãn • Ống suông rủ tà',
      'Quần lụa ống suông mềm mát, đứng dáng, không nhăn và dễ phối cùng mọi mẫu áo dài cách tân hoặc truyền thống tại Áo Dài An Tâm.',
      ARRAY['trang', 'vang-nhat', 'hong-nhat', 'xanh-com', 'den'],
      ARRAY['S', 'M', 'L', 'XL'],
      ARRAY['/images/quan-lua-ong-suong.jpg', '/images/blog-phoi-do.jpg'],
      ARRAY['b167603f-9b95-48c0-b11e-936fe884462a', '65846beb-7a67-45fe-a74e-bf424e950040']::uuid[],
      false,
      true,
      8
    ) ON CONFLICT (id) DO NOTHING;
  END IF;

  IF v_cachtan_cat_id IS NOT NULL THEN
    INSERT INTO public.products (
      name, slug, category_id, price, old_price, badge, fabric, description,
      colors, sizes, images, paired_product_ids, is_featured, is_active, sort_order
    ) VALUES (
      'Áo Dài Cách Tân Xanh Cốm Thanh Tú',
      'ao-dai-cach-tan-xanh-com-thanh-tu',
      v_cachtan_cat_id,
      890000,
      1050000,
      'Màu mới 2026',
      'Lụa tơ tằm pha organza • Thêu họa tiết thanh nhã • Tay lửng',
      'Thiết kế áo dài cách tân tông xanh cốm dịu mắt, cực kỳ tôn da, phù hợp chụp ảnh xuân, dạo phố và dự tiệc nhẹ.',
      ARRAY['xanh-com', 'trang', 'vang-nhat'],
      ARRAY['S', 'M', 'L', 'XL'],
      ARRAY['/images/cach-tan-xanh-com.jpg', '/images/quan-lua-ong-suong.jpg', '/images/phu-kien-ao-dai.jpg'],
      ARRAY['66295d33-3df1-4246-ac37-65dca8a64ef9', 'b167603f-9b95-48c0-b11e-936fe884462a']::uuid[],
      true,
      true,
      5
    ) ON CONFLICT (slug) DO NOTHING;
  END IF;

  UPDATE public.articles
  SET related_product_ids = ARRAY['214a5c10-2cde-4bd1-a826-f72ec16fd2a0', '568b6af2-e4d2-4ee7-ab0e-13f99a8acea6']::uuid[]
  WHERE slug = 'bi-quyet-chon-ao-dai-ton-dang-sang-da';
END $$;
