import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-api';
import { getArticles, getProducts, getSiteSettings } from '@/lib/data';
import { getIndexNowKey } from '@/lib/indexnow';
import { getSiteBaseUrl } from '@/lib/seo';

export const dynamic = 'force-dynamic';

interface SeoAuditIssue {
  type: 'product' | 'article' | 'config';
  id: string;
  title: string;
  url?: string;
  issues: string[];
}

export async function GET() {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  const [settings, products, articles] = await Promise.all([
    getSiteSettings(),
    getProducts(),
    getArticles(),
  ]);

  const baseUrl = getSiteBaseUrl();
  const productIssues: SeoAuditIssue[] = [];
  const articleIssues: SeoAuditIssue[] = [];
  const configIssues: string[] = [];

  for (const product of products) {
    const issues: string[] = [];
    if (!product.description || product.description.trim().length < 40) {
      issues.push('Mô tả sản phẩm quá ngắn (< 40 ký tự)');
    }
    if (!product.images || product.images.length === 0) {
      issues.push('Thiếu ảnh sản phẩm');
    }
    if (!product.fabric || product.fabric.trim().length === 0) {
      issues.push('Thiếu thông tin chất liệu (material schema)');
    }
    if (issues.length > 0) {
      productIssues.push({
        type: 'product',
        id: product.id,
        title: product.name,
        url: `/san-pham/${product.slug}`,
        issues,
      });
    }
  }

  for (const article of articles) {
    const issues: string[] = [];
    if (!article.seo_title || article.seo_title.trim().length < 15) {
      issues.push('Thiếu hoặc SEO Title quá ngắn');
    }
    if (!article.seo_description || article.seo_description.trim().length < 50) {
      issues.push('Thiếu hoặc Meta Description quá ngắn (< 50 ký tự)');
    }
    if (!article.focus_keyword || article.focus_keyword.trim().length === 0) {
      issues.push('Chưa đặt Focus Keyword');
    }
    if (!article.cover_image) {
      issues.push('Thiếu ảnh đại diện bài viết');
    }
    if (issues.length > 0) {
      articleIssues.push({
        type: 'article',
        id: article.id,
        title: article.title,
        url: `/bai-viet/${article.slug}`,
        issues,
      });
    }
  }

  if (!process.env.NEXT_PUBLIC_SITE_URL) {
    configIssues.push('Chưa cấu hình NEXT_PUBLIC_SITE_URL (đang dùng mặc định)');
  }
  if (!(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || 'G-D33X7VQ41S').trim()) {
    configIssues.push('Chưa cấu hình NEXT_PUBLIC_GA_MEASUREMENT_ID (GA4 & Web Vitals)');
  }
  if (
    !(
      process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ||
      'hBzu0dDIhKe0LMBQQK1LaDUf-LHaoNRuP4wI8WA7obs'
    ).trim()
  ) {
    configIssues.push('Chưa cấu hình NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION (Search Console)');
  }
  if (!getIndexNowKey()) {
    configIssues.push('Chưa cấu hình INDEXNOW_KEY (tự động ping Bing/Yandex)');
  }
  if (!settings.hero_image) {
    configIssues.push('Chưa cấu hình ảnh Hero trang chủ');
  }

  const totalItems = products.length + articles.length;
  const healthyItems =
    products.length - productIssues.length + (articles.length - articleIssues.length);
  const score =
    totalItems > 0 ? Math.round((healthyItems / totalItems) * 100) : 100;

  return NextResponse.json({
    baseUrl,
    score,
    summary: {
      totalProducts: products.length,
      productsWithIssues: productIssues.length,
      totalArticles: articles.length,
      articlesWithIssues: articleIssues.length,
      configWarnings: configIssues.length,
    },
    endpoints: {
      sitemap: `${baseUrl}/sitemap.xml`,
      robots: `${baseUrl}/robots.txt`,
      rssFeed: `${baseUrl}/feed.xml`,
      productFeed: `${baseUrl}/products.xml`,
      llmsTxt: `${baseUrl}/llms.txt`,
      indexNowConfigured: Boolean(getIndexNowKey()),
    },
    configIssues,
    productIssues,
    articleIssues,
  });
}
