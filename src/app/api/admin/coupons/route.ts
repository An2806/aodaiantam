import { createAdminCrudHandlers } from '@/lib/admin-api';

export const { POST, PATCH, DELETE } = createAdminCrudHandlers({
  table: 'coupons',
  allowedFields: [
    'code',
    'title',
    'description',
    'discount_type',
    'discount_value',
    'min_order_amount',
    'max_discount_amount',
    'usage_limit',
    'starts_at',
    'ends_at',
    'is_featured',
    'is_active',
  ],
  validatePayload: (payload, isCreate) => {
    if (isCreate && (!payload.code || !payload.title)) {
      return 'Mã giảm giá và tiêu đề không được để trống.';
    }
    if (payload.discount_type === 'percent') {
      const val = Number(payload.discount_value);
      if (Number.isNaN(val) || val < 1 || val > 100) {
        return 'Giảm theo % phải nằm trong khoảng từ 1% đến 100%.';
      }
    }
    return null;
  },
});
