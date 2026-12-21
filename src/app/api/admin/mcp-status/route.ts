import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-api';
import { isMcpBearerConfigured } from '@/lib/mcp/auth';
import { getSiteBaseUrl } from '@/lib/seo';

export async function GET() {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  const hasBearerToken = isMcpBearerConfigured();
  const hasServiceRoleKey = Boolean((process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim());
  const baseUrl = getSiteBaseUrl();

  return NextResponse.json({
    ready: hasBearerToken && hasServiceRoleKey,
    hasBearerToken,
    hasServiceRoleKey,
    endpointUrl: `${baseUrl}/api/mcp`,
    shortEndpointUrl: `${baseUrl}/mcp`,
    tools: [
      'list_article_categories',
      'list_articles',
      'get_article',
      'list_products_for_linking',
      'create_article',
      'update_article',
    ],
  });
}
