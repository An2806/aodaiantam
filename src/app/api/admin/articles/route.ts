import { createAdminCrudHandlers } from '@/lib/admin-api';
import { submitIndexNowUrls } from '@/lib/indexnow';

export const { POST, PATCH, DELETE } = createAdminCrudHandlers({
  table: 'articles',
  allowedFields: [
    'title',
    'slug',
    'category_id',
    'excerpt',
    'content_html',
    'cover_image',
    'author_name',
    'reading_minutes',
    'related_product_ids',
    'seo_title',
    'seo_description',
    'focus_keyword',
    'is_pinned',
    'status',
    'published_at',
  ],
  optionalFields: ['seo_title', 'seo_description', 'focus_keyword'],
  validatePayload: (payload, isCreate) => {
    if (isCreate && (!payload.title || !payload.slug)) {
      return 'Tiêu đề bài viết và slug không được để trống.';
    }
    return null;
  },
  afterMutate: async (action, data) => {
    const slug = typeof data?.slug === 'string' ? data.slug : '';
    const isPublished = data?.status === 'published';
    if (action !== 'delete' && slug && isPublished) {
      await submitIndexNowUrls([`/bai-viet/${slug}`, '/bai-viet', '/']);
    }
  },
});
