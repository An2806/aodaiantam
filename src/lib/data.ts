import { createClient } from '@/lib/supabase/server';
import {
  DEFAULT_FILTER_CONFIG,
  type Article,
  type ArticleCategory,
  type Coupon,
  type Product,
  type ProductCategory,
  type SiteSettings,
} from '@/types/database';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: 'main',
  brand_name: 'Áo Dài An Tâm',
  brand_tagline: 'Ba Lăng • Thượng Phúc • Hà Nội',
  announcement_text:
    'Miễn phí giao hàng toàn quốc đơn từ 500.000đ • Ba Lăng - Thượng Phúc - Hà Nội',
  phone: '0972636759',
  phone_display: '0972 636 759',
  address: 'Ba Lăng - Thượng Phúc - Hà Nội',
  opening_hours: '08:00 – 21:00 (Tất cả các ngày trong tuần)',
  map_embed_url: 'https://www.google.com/maps?q=Thuong+Tin+Ha+Noi&output=embed',
  hero_pill: '✨ Áo Dài An Tâm • BST Mới 2026',
  hero_title: 'Tinh Khôi Nét Việt',
  hero_highlight: 'Rạng Rỡ Sắc Xuân',
  hero_desc:
    'Tại Áo Dài An Tâm (Ba Lăng - Thượng Phúc - Hà Nội), chúng tôi mang đến trọn bộ áo dài cách tân, áo dài truyền thống, quần áo dài, áo dài mẹ & bé và phụ kiện với bảng màu đa dạng: hồng nhạt, trắng, vàng nhạt, đỏ đô, xanh cốm… giúp nàng tỏa sáng trong mọi khoảnh khắc.',
  hero_image: '/images/hero-banner.jpg',
  about_kicker: 'Về Áo Dài An Tâm',
  about_title: 'Giữ Trọn Nét Duyên Dáng Việt',
  about_paragraphs: [
    'Tọa lạc tại Ba Lăng - Thượng Phúc - Hà Nội, Áo Dài An Tâm chuyên cung cấp áo dài cách tân, áo dài truyền thống, áo dài mẹ & bé, quần áo dài và phụ kiện đi kèm với chất liệu mềm mại, thoáng mát và đường may chỉn chu.',
  ],
  about_highlights: [
    {
      title: 'Trọn bộ từ A–Z',
      desc: 'Áo dài + Quần lụa + Mấn, trâm, túi gấm, guốc mộc phối chuẩn màu.',
    },
    {
      title: 'Tư vấn đặt hàng online',
      desc: 'Nhắn Zalo hoặc gọi 0972 636 759 để được tư vấn số đo miễn phí & giao tận nơi.',
    },
  ],
  size_guide: [
    { size: 'S', weight: '42 – 47 kg', bust: '80 – 84', waist: '62 – 66', hip: '86 – 90' },
    { size: 'M', weight: '48 – 53 kg', bust: '85 – 89', waist: '67 – 71', hip: '91 – 95' },
    { size: 'L', weight: '54 – 59 kg', bust: '90 – 94', waist: '72 – 76', hip: '96 – 100' },
    { size: 'XL', weight: '60 – 66 kg', bust: '95 – 100', waist: '77 – 82', hip: '101 – 106' },
  ],
  testimonials: [],
  free_ship_threshold: 500000,
  shipping_fee: 30000,
  bank_name: '',
  bank_bin: '',
  bank_account_number: '',
  bank_account_name: '',
  filter_config: DEFAULT_FILTER_CONFIG,
};

export async function getSiteSettings(): Promise<SiteSettings> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('site_settings')
    .select('*')
    .eq('id', 'main')
    .maybeSingle();

  if (!data) return DEFAULT_SITE_SETTINGS;
  return {
    ...DEFAULT_SITE_SETTINGS,
    ...data,
    about_paragraphs: Array.isArray(data.about_paragraphs) ? data.about_paragraphs : [],
    about_highlights: Array.isArray(data.about_highlights) ? data.about_highlights : [],
    size_guide: Array.isArray(data.size_guide) ? data.size_guide : [],
    testimonials: Array.isArray(data.testimonials) ? data.testimonials : [],
    free_ship_threshold:
      typeof data.free_ship_threshold === 'number' && data.free_ship_threshold >= 0
        ? data.free_ship_threshold
        : DEFAULT_SITE_SETTINGS.free_ship_threshold,
    shipping_fee:
      typeof data.shipping_fee === 'number' && data.shipping_fee >= 0
        ? data.shipping_fee
        : DEFAULT_SITE_SETTINGS.shipping_fee,
    bank_name: typeof data.bank_name === 'string' ? data.bank_name : '',
    bank_bin: typeof data.bank_bin === 'string' ? data.bank_bin : '',
    bank_account_number:
      typeof data.bank_account_number === 'string' ? data.bank_account_number : '',
    bank_account_name:
      typeof data.bank_account_name === 'string' ? data.bank_account_name : '',
    filter_config:
      data.filter_config && typeof data.filter_config === 'object'
        ? { ...DEFAULT_FILTER_CONFIG, ...data.filter_config }
        : DEFAULT_FILTER_CONFIG,
  } as SiteSettings;
}

export async function getProductCategories(): Promise<ProductCategory[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('product_categories')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });
  return (data ?? []) as ProductCategory[];
}

export async function getProducts(): Promise<Product[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('products')
    .select('*, category:product_categories(*)')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });
  return (data ?? []) as Product[];
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('products')
    .select('*, category:product_categories(*)')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();
  return (data as Product) ?? null;
}

export async function getProductsByIds(ids: string[]): Promise<Product[]> {
  if (!ids.length) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from('products')
    .select('*, category:product_categories(*)')
    .in('id', ids)
    .eq('is_active', true);
  return (data ?? []) as Product[];
}

export async function getActiveCoupons(): Promise<Coupon[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('coupons')
    .select('*')
    .eq('is_active', true)
    .order('is_featured', { ascending: false })
    .order('created_at', { ascending: false });
  return (data ?? []) as Coupon[];
}

export async function getArticleCategories(): Promise<ArticleCategory[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('article_categories')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });
  return (data ?? []) as ArticleCategory[];
}

export async function getArticles(): Promise<Article[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('articles')
    .select('*, category:article_categories(*)')
    .eq('status', 'published')
    .order('is_pinned', { ascending: false })
    .order('published_at', { ascending: false });
  return (data ?? []) as Article[];
}

export async function getArticleBySlug(slug: string): Promise<Article | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('articles')
    .select('*, category:article_categories(*)')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();
  return (data as Article) ?? null;
}
