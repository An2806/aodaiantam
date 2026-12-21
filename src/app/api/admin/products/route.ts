import { createAdminCrudHandlers } from '@/lib/admin-api';
import { submitIndexNowUrls } from '@/lib/indexnow';

export const { POST, PATCH, DELETE } = createAdminCrudHandlers({
  table: 'products',
  allowedFields: [
    'name',
    'slug',
    'category_id',
    'price',
    'old_price',
    'badge',
    'fabric',
    'description',
    'colors',
    'sizes',
    'images',
    'paired_product_ids',
    'sort_order',
    'is_featured',
    'is_active',
  ],
  validatePayload: (payload, isCreate) => {
    if (isCreate && (!payload.name || !payload.slug)) {
      return 'Tên sản phẩm và đường dẫn (slug) không được để trống.';
    }
    if (payload.price !== undefined && Number(payload.price) < 0) {
      return 'Giá sản phẩm không hợp lệ.';
    }
    return null;
  },
  afterMutate: async (action, data) => {
    const slug = typeof data?.slug === 'string' ? data.slug : '';
    const isActive = data?.is_active !== false;
    if (action !== 'delete' && slug && isActive) {
      await submitIndexNowUrls([`/san-pham/${slug}`, '/san-pham', '/']);
    }
  },
});
