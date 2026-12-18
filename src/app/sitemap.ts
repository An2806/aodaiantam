import type { MetadataRoute } from 'next';
import {
  getArticleCategories,
  getArticles,
  getProductCategories,
  getProducts,
} from '@/lib/data';
import { getSiteBaseUrl } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteBaseUrl();

  const [productCategories, products, articleCategories, articles] = await Promise.all([
    getProductCategories(),
    getProducts(),
    getArticleCategories(),
    getArticles(),
  ]);

  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${baseUrl}/san-pham`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/bai-viet`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/lien-he`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
  ];

  const productCatRoutes: MetadataRoute.Sitemap = productCategories.map((c) => ({
    url: `${baseUrl}/san-pham/chuyen-muc/${c.slug}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const productRoutes: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${baseUrl}/san-pham/${p.slug}`,
    lastModified: p.updated_at ? new Date(p.updated_at) : now,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const articleCatRoutes: MetadataRoute.Sitemap = articleCategories.map((c) => ({
    url: `${baseUrl}/bai-viet/chuyen-muc/${c.slug}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  const articleRoutes: MetadataRoute.Sitemap = articles.map((a) => ({
    url: `${baseUrl}/bai-viet/${a.slug}`,
    lastModified: a.updated_at ? new Date(a.updated_at) : now,
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  return [
    ...staticRoutes,
    ...productCatRoutes,
    ...productRoutes,
    ...articleCatRoutes,
    ...articleRoutes,
  ];
}
