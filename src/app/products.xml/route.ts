import { getProducts, getSiteSettings } from '@/lib/data';
import { escapeXml, getSiteBaseUrl, toAbsoluteUrl } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function GET() {
  const baseUrl = getSiteBaseUrl();
  const [settings, products] = await Promise.all([getSiteSettings(), getProducts()]);

  const itemsXml = products
    .map((p) => {
      const link = `${baseUrl}/san-pham/${p.slug}`;
      const imageLink = toAbsoluteUrl(p.images[0] || '/images/hero-banner.jpg');
      const desc = (p.description || p.fabric || p.name).slice(0, 5000);
      const additionalImages = p.images
        .slice(1, 5)
        .map((img) => `      <g:additional_image_link>${escapeXml(toAbsoluteUrl(img))}</g:additional_image_link>`)
        .join('\n');

      return `    <item>
      <g:id>${escapeXml(p.slug)}</g:id>
      <g:title>${escapeXml(p.name)}</g:title>
      <g:description>${escapeXml(desc)}</g:description>
      <g:link>${escapeXml(link)}</g:link>
      <g:image_link>${escapeXml(imageLink)}</g:image_link>
${additionalImages ? `${additionalImages}\n` : ''}      <g:condition>new</g:condition>
      <g:availability>in_stock</g:availability>
      <g:price>${p.price} VND</g:price>
      <g:brand>${escapeXml(settings.brand_name)}</g:brand>
      ${p.category?.name ? `<g:product_type>${escapeXml(p.category.name)}</g:product_type>` : ''}
    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${escapeXml(`${settings.brand_name} — Danh Mục Sản Phẩm`)}</title>
    <link>${escapeXml(`${baseUrl}/san-pham`)}</link>
    <description>${escapeXml(settings.hero_desc)}</description>
${itemsXml}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
