export type ColorMeta = {
  label: string;
  hex: string;
};

export const COLOR_META: Record<string, ColorMeta> = {
  'hong-nhat': { label: 'Hồng nhạt', hex: '#f8c8d8' },
  trang: { label: 'Trắng', hex: '#ffffff' },
  'vang-nhat': { label: 'Vàng nhạt', hex: '#fdf0a6' },
  'do-do': { label: 'Đỏ đô', hex: '#8b1e2b' },
  'xanh-com': { label: 'Xanh cốm', hex: '#b7e0b0' },
  'xanh-ngoc': { label: 'Xanh ngọc', hex: '#99d5cf' },
  'tim-pastel': { label: 'Tím pastel', hex: '#d8c4eb' },
  den: { label: 'Đen', hex: '#252525' },
};

export const AVAILABLE_SIZES = ['S', 'M', 'L', 'XL', 'Freesize', '35-36', '37-38', '39'];

export type OrderStatus = 'moi' | 'da_goi_tu_van' | 'dang_giao' | 'hoan_tat' | 'da_huy';

export type PaymentMethod = 'cod' | 'bank_transfer';
export type PaymentStatus = 'chua_thanh_toan' | 'cho_xac_nhan' | 'da_thanh_toan';

export const PAYMENT_METHOD_META: Record<PaymentMethod, { label: string }> = {
  cod: { label: 'Thanh toán khi nhận hàng (COD)' },
  bank_transfer: { label: 'Chuyển khoản ngân hàng (VietQR)' },
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; badgeClass: string }
> = {
  chua_thanh_toan: {
    label: 'Chưa thanh toán',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
  },
  cho_xac_nhan: {
    label: 'Chờ xác nhận CK',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  da_thanh_toan: {
    label: 'Đã thanh toán',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
};

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; badgeClass: string }
> = {
  moi: { label: 'Mới', badgeClass: 'bg-amber-100 text-amber-900 border-amber-300' },
  da_goi_tu_van: {
    label: 'Đã gọi tư vấn',
    badgeClass: 'bg-sky-100 text-sky-900 border-sky-300',
  },
  dang_giao: {
    label: 'Đang giao',
    badgeClass: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  },
  hoan_tat: {
    label: 'Hoàn tất',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
  da_huy: {
    label: 'Đã hủy',
    badgeClass: 'bg-rose-100 text-rose-900 border-rose-300',
  },
};

export interface SizeGuideRow {
  size: string;
  weight: string;
  bust: string;
  waist: string;
  hip: string;
}

export interface TestimonialItem {
  name: string;
  location: string;
  quote: string;
}

export interface AboutHighlight {
  title: string;
  desc: string;
}

export interface FilterColorOption {
  key: string;
  label: string;
  hex: string;
}

export interface FilterPriceRange {
  id: string;
  label: string;
  min: number;
  max: number | null;
}

export interface FilterConfig {
  show_search: boolean;
  show_categories: boolean;
  show_colors: boolean;
  show_price_ranges: boolean;
  show_sizes: boolean;
  show_sort: boolean;
  colors: FilterColorOption[];
  price_ranges: FilterPriceRange[];
  sizes: string[];
}

export const DEFAULT_FILTER_CONFIG: FilterConfig = {
  show_search: true,
  show_categories: true,
  show_colors: true,
  show_price_ranges: true,
  show_sizes: true,
  show_sort: true,
  colors: Object.entries(COLOR_META).map(([key, val]) => ({
    key,
    label: val.label,
    hex: val.hex,
  })),
  price_ranges: [
    { id: 'under-500', label: 'Dưới 500.000đ', min: 0, max: 499999 },
    { id: '500-1000', label: '500.000đ – 1.000.000đ', min: 500000, max: 1000000 },
    { id: '1000-1500', label: '1.000.000đ – 1.500.000đ', min: 1000001, max: 1500000 },
    { id: 'over-1500', label: 'Trên 1.500.000đ', min: 1500001, max: null },
  ],
  sizes: AVAILABLE_SIZES,
};

export interface SiteSettings {
  id: string;
  brand_name: string;
  brand_tagline: string;
  announcement_text: string;
  phone: string;
  phone_display: string;
  address: string;
  opening_hours: string;
  map_embed_url: string;
  hero_pill: string;
  hero_title: string;
  hero_highlight: string;
  hero_desc: string;
  hero_image: string;
  about_kicker: string;
  about_title: string;
  about_paragraphs: string[];
  about_highlights: AboutHighlight[];
  size_guide: SizeGuideRow[];
  testimonials: TestimonialItem[];
  free_ship_threshold: number;
  shipping_fee: number;
  bank_name: string;
  bank_bin: string;
  bank_account_number: string;
  bank_account_name: string;
  filter_config?: FilterConfig;
  updated_at?: string;
}

export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
  tag: string;
  description: string;
  banner_theme: 'lemon' | 'white' | string;
  sort_order: number;
  is_active: boolean;
  created_at?: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  category_id: string | null;
  category?: ProductCategory | null;
  price: number;
  old_price: number | null;
  badge: string;
  fabric: string;
  description: string;
  colors: string[];
  sizes: string[];
  images: string[];
  paired_product_ids: string[];
  is_featured: boolean;
  is_active: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface Coupon {
  id: string;
  code: string;
  title: string;
  description: string;
  discount_type: 'percent' | 'fixed';
  discount_value: number;
  min_order_amount: number;
  max_discount_amount: number | null;
  usage_limit: number | null;
  used_count: number;
  starts_at: string | null;
  ends_at: string | null;
  is_featured: boolean;
  is_active: boolean;
  created_at?: string;
}

export interface ArticleCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  sort_order: number;
  is_active: boolean;
  created_at?: string;
}

export interface Article {
  id: string;
  title: string;
  slug: string;
  category_id: string | null;
  category?: ArticleCategory | null;
  excerpt: string;
  content_html: string;
  cover_image: string;
  author_name: string;
  reading_minutes: number;
  related_product_ids: string[];
  seo_title?: string;
  seo_description?: string;
  focus_keyword?: string;
  is_pinned: boolean;
  status: 'draft' | 'published';
  published_at: string;
  created_at?: string;
  updated_at?: string;
}

export interface OrderItem {
  product_id: string;
  slug: string;
  name: string;
  price: number;
  image: string;
  color_key: string;
  color_label: string;
  size: string;
  qty: number;
}

export interface Order {
  id: string;
  order_code: string;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  note: string;
  items: OrderItem[];
  subtotal: number;
  discount_amount: number;
  coupon_code: string | null;
  shipping_fee: number;
  total_amount: number;
  payment_method?: PaymentMethod;
  payment_status?: PaymentStatus;
  status: OrderStatus;
  admin_note: string;
  created_at: string;
  updated_at?: string;
}

export interface ContactMessage {
  id: string;
  customer_name: string;
  customer_phone: string;
  interest_type: string;
  interest_color: string;
  message: string;
  status: Exclude<OrderStatus, 'da_huy'>;
  admin_note: string;
  created_at: string;
  updated_at?: string;
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  price: number;
  image: string;
  size: string;
  colorKey: string;
  colorLabel: string;
  qty: number;
}
