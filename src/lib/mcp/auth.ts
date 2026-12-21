import { timingSafeEqual } from 'node:crypto';

export function getMcpCorsHeaders(): Record<string, string> {
  const allowedOrigin = (process.env.MCP_ALLOWED_ORIGIN || '*').trim() || '*';
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Methods': 'POST, GET, DELETE, OPTIONS',
    'Access-Control-Allow-Headers':
      'Authorization, Content-Type, Accept, Mcp-Session-Id, mcp-protocol-version',
    'Access-Control-Expose-Headers': 'Mcp-Session-Id',
  };
}

export function withMcpCors(response: Response): Response {
  const headers = new Headers(response.headers);
  const cors = getMcpCorsHeaders();
  for (const [key, value] of Object.entries(cors)) {
    headers.set(key, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export function isMcpBearerConfigured(): boolean {
  return Boolean((process.env.MCP_BEARER_TOKEN || '').trim());
}

/**
 * Verifies Authorization: Bearer <token> against MCP_BEARER_TOKEN in constant time.
 */
export function checkMcpBearer(req: Request): boolean {
  const expected = (process.env.MCP_BEARER_TOKEN || '').trim();
  if (!expected) return false;

  const authHeader = req.headers.get('authorization') || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return false;

  const provided = match[1].trim();
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}
