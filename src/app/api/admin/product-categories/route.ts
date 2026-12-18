import { createAdminCrudHandlers } from '@/lib/admin-api';

export const { POST, PATCH, DELETE } = createAdminCrudHandlers({
  table: 'product_categories',
  allowedFields: [
    'name',
    'slug',
    'tag',
    'description',
    'banner_theme',
    'sort_order',
    'is_active',
  ],
  validatePayload: (payload, isCreate) => {
    if (isCreate && (!payload.name || !payload.slug)) {
      return 'Tên chuyên mục và slug không được để trống.';
    }
    return null;
  },
});
