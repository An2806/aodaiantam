import { NextRequest } from 'next/server';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import {
  checkMcpBearer,
  getMcpCorsHeaders,
  isMcpBearerConfigured,
  withMcpCors,
} from '@/lib/mcp/auth';
import { buildAoDaiMcpServer } from '@/lib/mcp/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: getMcpCorsHeaders(),
  });
}

export async function POST(request: NextRequest) {
  if (!isMcpBearerConfigured()) {
    return withMcpCors(
      Response.json(
        {
          error:
            'MCP server chưa được cấu hình MCP_BEARER_TOKEN trên máy chủ.',
        },
        { status: 503 }
      )
    );
  }

  if (!checkMcpBearer(request)) {
    return withMcpCors(
      Response.json({ error: 'Unauthorized: Bearer token không hợp lệ.' }, { status: 401 })
    );
  }

  const server = buildAoDaiMcpServer();
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  await server.connect(transport);
  const response = await transport.handleRequest(request);
  return withMcpCors(response);
}

export async function GET() {
  return withMcpCors(
    new Response('Method Not Allowed: MCP server hoạt động ở chế độ stateless POST.', {
      status: 405,
      headers: { Allow: 'POST, OPTIONS' },
    })
  );
}

export async function DELETE() {
  return withMcpCors(
    new Response('Method Not Allowed: Stateless MCP server không lưu session.', {
      status: 405,
      headers: { Allow: 'POST, OPTIONS' },
    })
  );
}
