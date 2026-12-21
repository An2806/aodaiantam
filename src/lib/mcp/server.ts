import { revalidateTag } from 'next/cache';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  estimateReadingMinutes,
  sanitizeArticleHtml,
  slugify,
} from '@/lib/format';
import { submitIndexNowUrls } from '@/lib/indexnow';
import { getSiteBaseUrl } from '@/lib/seo';
import { createServiceRoleClient } from '@/lib/supabase/server';

const OPTIONAL_SEO_FIELDS = ['seo_title', 'seo_description', 'focus_keyword'] as const;

function stripHtmlToExcerpt(html: string, maxLen = 180): string {
  const plain = html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (plain.length <= maxLen) return plain;
  return `${plain.slice(0, maxLen - 1).trim()}…`;
}

async function resolveCategoryId(
  supabase: ReturnType<typeof createServiceRoleClient>,
  categoryId?: string,
  categorySlug?: string
): Promise<string | null | undefined> {
  if (categoryId) return categoryId;
  if (!categorySlug) return undefined;

  const { data } = await supabase
    .from('article_categories')
    .select('id')
    .eq('slug', categorySlug.trim())
    .maybeSingle();

  return data?.id ?? null;
}

function formatToolError(message: string) {
  return {
    isError: true,
    content: [{ type: 'text' as const, text: message }],
  };
}

function formatToolJson(payload: unknown) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(payload, null, 2) }],
  };
}

export function buildAoDaiMcpServer(): McpServer {
  const server = new McpServer({
    name: 'aodaiantam-cms',
    version: '1.0.0',
  });

  const baseUrl = getSiteBaseUrl();

  server.tool(
    'list_article_categories',
    'Liệt kê tất cả chuyên mục bài viết (blog categories) hiện có trên website Áo Dài An Tâm. Dùng trước khi tạo/sửa bài để lấy category_id hoặc category_slug.',
    {},
    async () => {
      try {
        const supabase = createServiceRoleClient();
        const { data, error } = await supabase
          .from('article_categories')
          .select('id, name, slug, description, sort_order, is_active')
          .order('sort_order', { ascending: true });

        if (error) return formatToolError(`Lỗi Supabase: ${error.message}`);

        return formatToolJson({
          categories: (data ?? []).map((cat) => ({
            ...cat,
            url: `${baseUrl}/bai-viet/chuyen-muc/${cat.slug}`,
          })),
        });
      } catch (err) {
        return formatToolError(err instanceof Error ? err.message : 'Lỗi không xác định.');
      }
    }
  );

  server.tool(
    'list_articles',
    'Tìm kiếm và liệt kê danh sách bài viết trên website Áo Dài An Tâm (bao gồm cả nháp và đã xuất bản).',
    {
      status: z
        .enum(['all', 'published', 'draft'])
        .optional()
        .default('all')
        .describe('Lọc theo trạng thái bài viết: all, published, hoặc draft'),
      q: z.string().optional().describe('Từ khóa tìm kiếm theo tiêu đề hoặc tóm tắt'),
      limit: z
        .number()
        .int()
        .min(1)
        .max(50)
        .optional()
        .default(20)
        .describe('Số lượng bài viết tối đa trả về (1-50, mặc định 20)'),
    },
    async ({ status, q, limit }) => {
      try {
        const supabase = createServiceRoleClient();
        let query = supabase
          .from('articles')
          .select(
            'id, title, slug, excerpt, status, is_pinned, published_at, reading_minutes, author_name, category:article_categories(id, name, slug)'
          )
          .order('published_at', { ascending: false })
          .limit(limit);

        if (status && status !== 'all') {
          query = query.eq('status', status);
        }
        if (q && q.trim()) {
          const term = q.trim();
          query = query.or(`title.ilike.%${term}%,excerpt.ilike.%${term}%`);
        }

        const { data, error } = await query;
        if (error) return formatToolError(`Lỗi Supabase: ${error.message}`);

        return formatToolJson({
          total: (data ?? []).length,
          articles: (data ?? []).map((a) => ({
            ...a,
            url: `${baseUrl}/bai-viet/${a.slug}`,
          })),
        });
      } catch (err) {
        return formatToolError(err instanceof Error ? err.message : 'Lỗi không xác định.');
      }
    }
  );

  server.tool(
    'get_article',
    'Đọc chi tiết nội dung HTML, metadata SEO và sản phẩm liên kết của một bài viết theo id hoặc slug.',
    {
      id: z.string().uuid().optional().describe('UUID của bài viết'),
      slug: z.string().optional().describe('Đường dẫn slug của bài viết'),
    },
    async ({ id, slug }) => {
      if (!id && !slug) {
        return formatToolError('Cần cung cấp id hoặc slug của bài viết.');
      }
      try {
        const supabase = createServiceRoleClient();
        let query = supabase
          .from('articles')
          .select('*, category:article_categories(id, name, slug)');

        query = id ? query.eq('id', id) : query.eq('slug', slug!.trim());
        const { data, error } = await query.maybeSingle();

        if (error) return formatToolError(`Lỗi Supabase: ${error.message}`);
        if (!data) return formatToolError('Không tìm thấy bài viết.');

        return formatToolJson({
          article: {
            ...data,
            url: `${baseUrl}/bai-viet/${data.slug}`,
          },
        });
      } catch (err) {
        return formatToolError(err instanceof Error ? err.message : 'Lỗi không xác định.');
      }
    }
  );

  server.tool(
    'list_products_for_linking',
    'Liệt kê sản phẩm Áo Dài đang bán để lấy product id gắn vào related_product_ids trong bài viết.',
    {
      q: z.string().optional().describe('Từ khóa tìm tên sản phẩm'),
      limit: z.number().int().min(1).max(50).optional().default(20),
    },
    async ({ q, limit }) => {
      try {
        const supabase = createServiceRoleClient();
        let query = supabase
          .from('products')
          .select('id, name, slug, price, fabric, is_active')
          .eq('is_active', true)
          .order('sort_order', { ascending: true })
          .limit(limit);

        if (q && q.trim()) {
          query = query.ilike('name', `%${q.trim()}%`);
        }

        const { data, error } = await query;
        if (error) return formatToolError(`Lỗi Supabase: ${error.message}`);

        return formatToolJson({
          products: (data ?? []).map((p) => ({
            ...p,
            url: `${baseUrl}/san-pham/${p.slug}`,
          })),
        });
      } catch (err) {
        return formatToolError(err instanceof Error ? err.message : 'Lỗi không xác định.');
      }
    }
  );

  server.tool(
    'create_article',
    'Tạo bài viết mới trên website Áo Dài An Tâm. Mặc định lưu ở trạng thái draft (nháp); chỉ đặt status="published" khi người dùng yêu cầu đăng công khai ngay.',
    {
      title: z.string().min(3).describe('Tiêu đề bài viết'),
      slug: z
        .string()
        .optional()
        .describe('Đường dẫn URL thân thiện (tự tạo từ title nếu bỏ trống)'),
      content_html: z
        .string()
        .min(10)
        .describe('Nội dung bài viết dạng HTML chuẩn (dùng <h2>, <h3>, <p>, <ul>, <li>, <strong>)'),
      excerpt: z
        .string()
        .optional()
        .describe('Đoạn mô tả ngắn hiển thị ở danh sách bài viết (tự trích từ nội dung nếu bỏ trống)'),
      category_id: z.string().uuid().optional().describe('UUID chuyên mục bài viết'),
      category_slug: z
        .string()
        .optional()
        .describe('Slug chuyên mục bài viết (dùng nếu không có category_id)'),
      cover_image: z
        .string()
        .optional()
        .default('/images/hero-banner.jpg')
        .describe('URL ảnh bìa bài viết (mặc định /images/hero-banner.jpg)'),
      author_name: z
        .string()
        .optional()
        .default('Áo Dài An Tâm')
        .describe('Tên tác giả'),
      reading_minutes: z
        .number()
        .int()
        .min(1)
        .max(60)
        .optional()
        .describe('Thời gian đọc ước tính (phút); tự tính nếu bỏ trống'),
      related_product_ids: z
        .array(z.string().uuid())
        .optional()
        .default([])
        .describe('Danh sách UUID sản phẩm gợi ý cuối bài'),
      seo_title: z.string().optional().describe('Tiêu đề SEO (tùy chọn)'),
      seo_description: z.string().optional().describe('Meta description SEO (tùy chọn)'),
      focus_keyword: z.string().optional().describe('Từ khóa SEO chính (tùy chọn)'),
      is_pinned: z.boolean().optional().default(false).describe('Ghim bài lên đầu danh sách'),
      status: z
        .enum(['draft', 'published'])
        .optional()
        .default('draft')
        .describe('Trạng thái: draft (nháp - mặc định) hoặc published (đăng công khai)'),
      published_at: z
        .string()
        .optional()
        .describe('Ngày đăng dạng YYYY-MM-DD (mặc định hôm nay)'),
    },
    async (input) => {
      try {
        const supabase = createServiceRoleClient();
        const finalSlug = slugify(input.slug || input.title);
        if (!finalSlug) {
          return formatToolError('Không thể tạo slug hợp lệ từ tiêu đề. Vui lòng truyền slug.');
        }

        const safeHtml = sanitizeArticleHtml(input.content_html);
        const resolvedCategoryId = await resolveCategoryId(
          supabase,
          input.category_id,
          input.category_slug
        );

        const payload: Record<string, unknown> = {
          title: input.title.trim(),
          slug: finalSlug,
          category_id: resolvedCategoryId ?? null,
          excerpt: (input.excerpt || stripHtmlToExcerpt(safeHtml)).trim(),
          content_html: safeHtml,
          cover_image: (input.cover_image || '/images/hero-banner.jpg').trim(),
          author_name: (input.author_name || 'Áo Dài An Tâm').trim(),
          reading_minutes: input.reading_minutes ?? estimateReadingMinutes(safeHtml),
          related_product_ids: input.related_product_ids ?? [],
          is_pinned: input.is_pinned ?? false,
          status: input.status ?? 'draft',
          published_at: input.published_at || new Date().toISOString().slice(0, 10),
        };

        if (input.seo_title !== undefined) payload.seo_title = input.seo_title.trim();
        if (input.seo_description !== undefined) {
          payload.seo_description = input.seo_description.trim();
        }
        if (input.focus_keyword !== undefined) {
          payload.focus_keyword = input.focus_keyword.trim();
        }

        let { data, error } = await supabase
          .from('articles')
          .insert(payload)
          .select()
          .single();

        if (error && (error.code === 'PGRST204' || error.code === '42703')) {
          const fallback = { ...payload };
          for (const f of OPTIONAL_SEO_FIELDS) delete fallback[f];
          const retry = await supabase.from('articles').insert(fallback).select().single();
          data = retry.data;
          error = retry.error;
        }

        if (error) {
          return formatToolError(`Không thể tạo bài viết: ${error.message}`);
        }

        revalidateTag('articles', 'max');
        if (data?.status === 'published' && data?.slug) {
          void submitIndexNowUrls([`/bai-viet/${data.slug}`, '/bai-viet', '/']).catch(() => {});
        }

        console.info('[MCP] create_article', { id: data?.id, slug: data?.slug, status: data?.status });

        return formatToolJson({
          ok: true,
          message:
            data?.status === 'published'
              ? 'Đã đăng bài viết công khai thành công.'
              : 'Đã lưu bài viết nháp (draft) thành công.',
          url: `${baseUrl}/bai-viet/${data?.slug}`,
          article: data,
        });
      } catch (err) {
        return formatToolError(err instanceof Error ? err.message : 'Lỗi không xác định.');
      }
    }
  );

  server.tool(
    'update_article',
    'Cập nhật nội dung, SEO hoặc trạng thái (draft/published) của bài viết đã có theo id hoặc slug.',
    {
      id: z.string().uuid().optional().describe('UUID bài viết cần sửa'),
      slug: z.string().optional().describe('Slug hiện tại của bài viết (nếu không có id)'),
      title: z.string().min(3).optional(),
      new_slug: z.string().optional().describe('Slug mới nếu muốn đổi URL bài viết'),
      content_html: z.string().min(10).optional(),
      excerpt: z.string().optional(),
      category_id: z.string().uuid().optional(),
      category_slug: z.string().optional(),
      cover_image: z.string().optional(),
      author_name: z.string().optional(),
      reading_minutes: z.number().int().min(1).max(60).optional(),
      related_product_ids: z.array(z.string().uuid()).optional(),
      seo_title: z.string().optional(),
      seo_description: z.string().optional(),
      focus_keyword: z.string().optional(),
      is_pinned: z.boolean().optional(),
      status: z.enum(['draft', 'published']).optional(),
      published_at: z.string().optional(),
    },
    async (input) => {
      if (!input.id && !input.slug) {
        return formatToolError('Cần cung cấp id hoặc slug của bài viết cần cập nhật.');
      }

      try {
        const supabase = createServiceRoleClient();
        let targetId = input.id;
        if (!targetId && input.slug) {
          const { data: existing } = await supabase
            .from('articles')
            .select('id')
            .eq('slug', input.slug.trim())
            .maybeSingle();
          targetId = existing?.id;
        }
        if (!targetId) {
          return formatToolError('Không tìm thấy bài viết cần cập nhật.');
        }

        const payload: Record<string, unknown> = {};
        if (input.title !== undefined) payload.title = input.title.trim();
        if (input.new_slug !== undefined) payload.slug = slugify(input.new_slug);
        if (input.content_html !== undefined) {
          const safeHtml = sanitizeArticleHtml(input.content_html);
          payload.content_html = safeHtml;
          if (input.reading_minutes === undefined) {
            payload.reading_minutes = estimateReadingMinutes(safeHtml);
          }
        }
        if (input.reading_minutes !== undefined) payload.reading_minutes = input.reading_minutes;
        if (input.excerpt !== undefined) payload.excerpt = input.excerpt.trim();
        if (input.category_id !== undefined || input.category_slug !== undefined) {
          const resolved = await resolveCategoryId(
            supabase,
            input.category_id,
            input.category_slug
          );
          if (resolved !== undefined) payload.category_id = resolved;
        }
        if (input.cover_image !== undefined) payload.cover_image = input.cover_image.trim();
        if (input.author_name !== undefined) payload.author_name = input.author_name.trim();
        if (input.related_product_ids !== undefined) {
          payload.related_product_ids = input.related_product_ids;
        }
        if (input.seo_title !== undefined) payload.seo_title = input.seo_title.trim();
        if (input.seo_description !== undefined) {
          payload.seo_description = input.seo_description.trim();
        }
        if (input.focus_keyword !== undefined) payload.focus_keyword = input.focus_keyword.trim();
        if (input.is_pinned !== undefined) payload.is_pinned = input.is_pinned;
        if (input.status !== undefined) payload.status = input.status;
        if (input.published_at !== undefined) payload.published_at = input.published_at;

        if (Object.keys(payload).length === 0) {
          return formatToolError('Không có trường nào được truyền để cập nhật.');
        }

        let { data, error } = await supabase
          .from('articles')
          .update(payload)
          .eq('id', targetId)
          .select()
          .single();

        if (error && (error.code === 'PGRST204' || error.code === '42703')) {
          const fallback = { ...payload };
          for (const f of OPTIONAL_SEO_FIELDS) delete fallback[f];
          const retry = await supabase
            .from('articles')
            .update(fallback)
            .eq('id', targetId)
            .select()
            .single();
          data = retry.data;
          error = retry.error;
        }

        if (error) {
          return formatToolError(`Không thể cập nhật bài viết: ${error.message}`);
        }

        revalidateTag('articles', 'max');
        if (data?.status === 'published' && data?.slug) {
          void submitIndexNowUrls([`/bai-viet/${data.slug}`, '/bai-viet', '/']).catch(() => {});
        }

        console.info('[MCP] update_article', { id: data?.id, slug: data?.slug, status: data?.status });

        return formatToolJson({
          ok: true,
          message: 'Đã cập nhật bài viết thành công.',
          url: `${baseUrl}/bai-viet/${data?.slug}`,
          article: data,
        });
      } catch (err) {
        return formatToolError(err instanceof Error ? err.message : 'Lỗi không xác định.');
      }
    }
  );

  return server;
}
