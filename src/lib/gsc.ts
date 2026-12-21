import crypto from 'node:crypto';
import { getSiteBaseUrl } from '@/lib/seo';

export interface GscCredentials {
  clientEmail: string;
  privateKey: string;
}

export interface GscConfigStatus {
  apiConfigured: boolean;
  verificationMetaSet: boolean;
  siteUrl: string;
  clientEmail: string | null;
}

export interface GscQueryRow {
  key: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscAnalyticsSummary {
  startDate: string;
  endDate: string;
  totals: {
    clicks: number;
    impressions: number;
    ctr: number;
    position: number;
  };
  topQueries: GscQueryRow[];
  topPages: GscQueryRow[];
}

export interface GscSitemapInfo {
  path: string;
  lastSubmitted?: string;
  lastDownloaded?: string;
  isPending?: boolean;
  warnings?: string;
  errors?: string;
}

export interface GscUrlInspectionResult {
  inspectionResultLink?: string;
  verdict?: string;
  coverageState?: string;
  indexingState?: string;
  lastCrawlTime?: string;
  googleCanonical?: string;
  userCanonical?: string;
  crawledAs?: string;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

export function getGscSiteUrl(): string {
  const configured = (process.env.GSC_SITE_URL || '').trim();
  if (configured) return configured;
  return `${getSiteBaseUrl()}/`;
}

export function getGscCredentials(): GscCredentials | null {
  const rawJson = (process.env.GOOGLE_SERVICE_ACCOUNT_JSON || '').trim();
  if (rawJson) {
    try {
      const decoded = rawJson.startsWith('{')
        ? rawJson
        : Buffer.from(rawJson, 'base64').toString('utf8');
      const parsed = JSON.parse(decoded) as {
        client_email?: string;
        private_key?: string;
      };
      if (parsed.client_email && parsed.private_key) {
        return {
          clientEmail: parsed.client_email.trim(),
          privateKey: parsed.private_key.replace(/\\n/g, '\n'),
        };
      }
    } catch {
      return null;
    }
  }

  const clientEmail = (process.env.GOOGLE_CLIENT_EMAIL || '').trim();
  const privateKey = (process.env.GOOGLE_PRIVATE_KEY || '').trim().replace(/\\n/g, '\n');
  if (clientEmail && privateKey) {
    return { clientEmail, privateKey };
  }

  return null;
}

export function getGscConfigStatus(): GscConfigStatus {
  const creds = getGscCredentials();
  return {
    apiConfigured: Boolean(creds),
    verificationMetaSet: Boolean(
      (
        process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ||
        'hBzu0dDIhKe0LMBQQK1LaDUf-LHaoNRuP4wI8WA7obs'
      ).trim()
    ),
    siteUrl: getGscSiteUrl(),
    clientEmail: creds?.clientEmail ?? null,
  };
}

async function getGscAccessToken(): Promise<string> {
  const creds = getGscCredentials();
  if (!creds) {
    throw new Error(
      'Chưa cấu hình GOOGLE_SERVICE_ACCOUNT_JSON hoặc GOOGLE_CLIENT_EMAIL / GOOGLE_PRIVATE_KEY.'
    );
  }

  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      iss: creds.clientEmail,
      scope: 'https://www.googleapis.com/auth/webmasters',
      aud: 'https://oauth2.googleapis.com/token',
      exp: now + 3600,
      iat: now,
    })
  );

  const unsignedToken = `${header}.${payload}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsignedToken);
  signer.end();
  const signature = base64UrlEncode(signer.sign(creds.privateKey));
  const assertion = `${unsignedToken}.${signature}`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });

  const tokenJson = (await tokenRes.json()) as {
    access_token?: string;
    error_description?: string;
    error?: string;
  };

  if (!tokenRes.ok || !tokenJson.access_token) {
    throw new Error(
      tokenJson.error_description || tokenJson.error || 'Không thể lấy OAuth2 token từ Google.'
    );
  }

  return tokenJson.access_token;
}

function formatDateIso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

async function querySearchAnalytics(
  accessToken: string,
  siteUrl: string,
  body: Record<string, unknown>
) {
  const endpoint = `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const data = (await res.json()) as {
    rows?: Array<{
      keys?: string[];
      clicks?: number;
      impressions?: number;
      ctr?: number;
      position?: number;
    }>;
    error?: { message?: string };
  };

  if (!res.ok) {
    throw new Error(data.error?.message || `GSC API lỗi (${res.status})`);
  }

  return data.rows ?? [];
}

export async function fetchGscAnalytics(days = 28): Promise<GscAnalyticsSummary> {
  const accessToken = await getGscAccessToken();
  const siteUrl = getGscSiteUrl();

  const end = new Date();
  end.setUTCDate(end.getUTCDate() - 2);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - (days - 1));

  const startDate = formatDateIso(start);
  const endDate = formatDateIso(end);

  const [totalRows, queryRows, pageRows] = await Promise.all([
    querySearchAnalytics(accessToken, siteUrl, { startDate, endDate }),
    querySearchAnalytics(accessToken, siteUrl, {
      startDate,
      endDate,
      dimensions: ['query'],
      rowLimit: 15,
    }),
    querySearchAnalytics(accessToken, siteUrl, {
      startDate,
      endDate,
      dimensions: ['page'],
      rowLimit: 15,
    }),
  ]);

  const summaryRow = totalRows[0] ?? {};

  return {
    startDate,
    endDate,
    totals: {
      clicks: summaryRow.clicks ?? 0,
      impressions: summaryRow.impressions ?? 0,
      ctr: summaryRow.ctr ?? 0,
      position: summaryRow.position ?? 0,
    },
    topQueries: queryRows.map((r) => ({
      key: r.keys?.[0] ?? '',
      clicks: r.clicks ?? 0,
      impressions: r.impressions ?? 0,
      ctr: r.ctr ?? 0,
      position: r.position ?? 0,
    })),
    topPages: pageRows.map((r) => ({
      key: r.keys?.[0] ?? '',
      clicks: r.clicks ?? 0,
      impressions: r.impressions ?? 0,
      ctr: r.ctr ?? 0,
      position: r.position ?? 0,
    })),
  };
}

export async function listGscSitemaps(): Promise<GscSitemapInfo[]> {
  const accessToken = await getGscAccessToken();
  const siteUrl = getGscSiteUrl();
  const endpoint = `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/sitemaps`;

  const res = await fetch(endpoint, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const data = (await res.json()) as {
    sitemap?: GscSitemapInfo[];
    error?: { message?: string };
  };

  if (!res.ok) {
    throw new Error(data.error?.message || `Không thể tải danh sách sitemap (${res.status})`);
  }

  return data.sitemap ?? [];
}

export async function submitGscSitemap(feedPath = '/sitemap.xml'): Promise<{ feedUrl: string }> {
  const accessToken = await getGscAccessToken();
  const siteUrl = getGscSiteUrl();
  const baseUrl = getSiteBaseUrl();
  const normalizedPath = feedPath.startsWith('/') ? feedPath : `/${feedPath}`;
  const feedUrl = `${baseUrl}${normalizedPath}`;

  const endpoint = `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/sitemaps/${encodeURIComponent(feedUrl)}`;
  const res = await fetch(endpoint, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
    throw new Error(err.error?.message || `Không thể gửi sitemap tới GSC (${res.status})`);
  }

  return { feedUrl };
}

export async function inspectGscUrl(pathOrUrl: string): Promise<GscUrlInspectionResult> {
  const accessToken = await getGscAccessToken();
  const siteUrl = getGscSiteUrl();
  const baseUrl = getSiteBaseUrl();
  const trimmed = pathOrUrl.trim();
  const inspectionUrl =
    trimmed.startsWith('http://') || trimmed.startsWith('https://')
      ? trimmed
      : `${baseUrl}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`;

  const res = await fetch('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      inspectionUrl,
      siteUrl,
      languageCode: 'vi-VN',
    }),
  });

  const data = (await res.json()) as {
    inspectionResult?: {
      inspectionResultLink?: string;
      indexStatusResult?: {
        verdict?: string;
        coverageState?: string;
        indexingState?: string;
        lastCrawlTime?: string;
        googleCanonical?: string;
        userCanonical?: string;
        crawledAs?: string;
      };
    };
    error?: { message?: string };
  };

  if (!res.ok) {
    throw new Error(data.error?.message || `URL Inspection lỗi (${res.status})`);
  }

  const status = data.inspectionResult?.indexStatusResult;
  return {
    inspectionResultLink: data.inspectionResult?.inspectionResultLink,
    verdict: status?.verdict,
    coverageState: status?.coverageState,
    indexingState: status?.indexingState,
    lastCrawlTime: status?.lastCrawlTime,
    googleCanonical: status?.googleCanonical,
    userCanonical: status?.userCanonical,
    crawledAs: status?.crawledAs,
  };
}
