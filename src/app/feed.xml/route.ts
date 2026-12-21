import { getArticles, getSiteSettings } from '@/lib/data';
import { escapeXml, getSiteBaseUrl, toAbsoluteUrl } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function GET() {
  const baseUrl = getSiteBaseUrl();
  const [settings, articles] = await Promise.all([getSiteSettings(), getArticles()]);

  const lastBuildDate = articles[0]?.updated_at || articles[0]?.published_at;
  const buildDateRfc = lastBuildDate
    ? new Date(lastBuildDate).toUTCString()
    : new Date().toUTCString();

  const itemsXml = articles
    .map((art) => {
      const url = `${baseUrl}/bai-viet/${art.slug}`;
      const pubDate = (art.published_at || art.created_at)
        ? new Date((art.published_at || art.created_at) as string).toUTCString()
        : new Date().toUTCString();
      const imageUrl = toAbsoluteUrl(art.cover_image || '/images/hero-banner.jpg');
      const desc = art.seo_description || art.excerpt || art.title;

      return `    <item>
      <title>${escapeXml(art.title)}</title>
      <link>${escapeXml(url)}</link>
      <guid isPermaLink="true">${escapeXml(url)}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${escapeXml(desc)}</description>
      ${art.category?.name ? `<category>${escapeXml(art.category.name)}</category>` : ''}
      <enclosure url="${escapeXml(imageUrl)}" length="0" type="image/jpeg" />
    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`${settings.brand_name} — Tạp Chí & Cẩm Nang Áo Dài`)}</title>
    <link>${escapeXml(`${baseUrl}/bai-viet`)}</link>
    <description>${escapeXml(settings.hero_desc)}</description>
    <language>vi-vn</language>
    <lastBuildDate>${buildDateRfc}</lastBuildDate>
    <atom:link href="${escapeXml(`${baseUrl}/feed.xml`)}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
