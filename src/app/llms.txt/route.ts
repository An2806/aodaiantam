import {
  getArticleCategories,
  getArticles,
  getProductCategories,
  getProducts,
  getSiteSettings,
} from '@/lib/data';
import { formatVND } from '@/lib/format';
import { getSiteBaseUrl } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function GET() {
  const baseUrl = getSiteBaseUrl();
  const [settings, productCategories, products, articleCategories, articles] =
    await Promise.all([
      getSiteSettings(),
      getProductCategories(),
      getProducts(),
      getArticleCategories(),
      getArticles(),
    ]);

  const lines: string[] = [
    `# ${settings.brand_name}`,
    '',
    `> ${settings.hero_desc}`,
    '',
    '## Thông Tin Cửa Hàng',
    `- Thương hiệu: ${settings.brand_name}`,
    `- Địa chỉ: ${settings.address}`,
    `- Hotline / Zalo: ${settings.phone_display} (${settings.phone})`,
    `- Giờ hỗ trợ: ${settings.opening_hours}`,
    `- Giao hàng: Toàn quốc (Miễn phí ship đơn từ ${formatVND(settings.free_ship_threshold)}, phí ship mặc định ${formatVND(settings.shipping_fee)})`,
    `- Đổi size: Hỗ trợ đổi size trong vòng 7 ngày`,
    `- Thanh toán: COD hoặc chuyển khoản VietQR`,
    '',
    '## Liên Kết Chính',
    `- [Trang chủ](${baseUrl}/)`,
    `- [Tất cả sản phẩm](${baseUrl}/san-pham)`,
    `- [Tạp chí & Cẩm nang áo dài](${baseUrl}/bai-viet)`,
    `- [Liên hệ tư vấn](${baseUrl}/lien-he)`,
    `- [RSS Bài viết](${baseUrl}/feed.xml)`,
    `- [Product Feed (XML)](${baseUrl}/products.xml)`,
    '',
    '## Chuyên Mục Sản Phẩm',
    ...productCategories.map(
      (c) =>
        `- [${c.name}](${baseUrl}/san-pham/chuyen-muc/${c.slug})${c.description ? `: ${c.description}` : ''}`
    ),
    '',
    '## Sản Phẩm Nổi Bật',
    ...products.slice(0, 30).map(
      (p) =>
        `- [${p.name}](${baseUrl}/san-pham/${p.slug}) — ${formatVND(p.price)}${p.fabric ? ` (${p.fabric})` : ''}`
    ),
    '',
    '## Chuyên Mục Bài Viết',
    ...articleCategories.map(
      (c) =>
        `- [${c.name}](${baseUrl}/bai-viet/chuyen-muc/${c.slug})${c.description ? `: ${c.description}` : ''}`
    ),
    '',
    '## Cẩm Nang & Bài Viết Mới Nhất',
    ...articles.slice(0, 20).map(
      (a) => `- [${a.title}](${baseUrl}/bai-viet/${a.slug})${a.excerpt ? `: ${a.excerpt}` : ''}`
    ),
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
