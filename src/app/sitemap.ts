import type { MetadataRoute } from 'next';
import {
  getArticleCategories,
  getArticles,
  getProductCategories,
  getProducts,
} from '@/lib/data';
import { getSiteBaseUrl, toAbsoluteUrl } from '@/lib/seo';

export const dynamic = 'force-dynamic';

function latestUpdatedAt(items: { updated_at?: string }[]): Date | null {
  return items.reduce<Date | null>((acc, item) => {
    if (!item.updated_at) return acc;
    const d = new Date(item.updated_at);
    return !acc || d > acc ? d : acc;
  }, null);
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteBaseUrl();

  const [productCategories, products, articleCategories, articles] = await Promise.all([
    getProductCategories(),
    getProducts(),
    getArticleCategories(),
    getArticles(),
  ]);

  const now = new Date();
  const latestProductDate = latestUpdatedAt(products);
  const latestArticleDate = latestUpdatedAt(articles);

  const siteLastMod =
    latestProductDate || latestArticleDate
      ? new Date(
          Math.max(
            latestProductDate?.getTime() ?? 0,
            latestArticleDate?.getTime() ?? 0
          )
        )
      : now;

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: siteLastMod, changeFrequency: 'daily', priority: 1 },
    {
      url: `${baseUrl}/san-pham`,
      lastModified: latestProductDate ?? now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/bai-viet`,
      lastModified: latestArticleDate ?? now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    { url: `${baseUrl}/lien-he`, lastModified: siteLastMod, changeFrequency: 'monthly', priority: 0.6 },
  ];

  const productCatRoutes: MetadataRoute.Sitemap = productCategories.map((c) => {
    const latestInCat = latestUpdatedAt(products.filter((p) => p.category_id === c.id));
    return {
      url: `${baseUrl}/san-pham/chuyen-muc/${c.slug}`,
      lastModified: latestInCat ?? siteLastMod,
      changeFrequency: 'weekly',
      priority: 0.8,
    };
  });

  const productRoutes: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${baseUrl}/san-pham/${p.slug}`,
    lastModified: p.updated_at ? new Date(p.updated_at) : now,
    changeFrequency: 'weekly',
    priority: 0.8,
    images: (p.images.length ? p.images : ['/images/hero-banner.jpg'])
      .slice(0, 5)
      .map(toAbsoluteUrl),
  }));

  const articleCatRoutes: MetadataRoute.Sitemap = articleCategories.map((c) => {
    const latestInCat = latestUpdatedAt(articles.filter((a) => a.category_id === c.id));
    return {
      url: `${baseUrl}/bai-viet/chuyen-muc/${c.slug}`,
      lastModified: latestInCat ?? siteLastMod,
      changeFrequency: 'weekly',
      priority: 0.7,
    };
  });

  const articleRoutes: MetadataRoute.Sitemap = articles.map((a) => ({
    url: `${baseUrl}/bai-viet/${a.slug}`,
    lastModified: a.updated_at ? new Date(a.updated_at) : now,
    changeFrequency: 'monthly',
    priority: 0.7,
    images: [toAbsoluteUrl(a.cover_image || '/images/hero-banner.jpg')],
  }));

  return [
    ...staticRoutes,
    ...productCatRoutes,
    ...productRoutes,
    ...articleCatRoutes,
    ...articleRoutes,
  ];
}
