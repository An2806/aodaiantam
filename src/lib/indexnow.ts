import { getSiteBaseUrl } from '@/lib/seo';

export interface IndexNowResult {
  submitted: boolean;
  status?: number;
  count: number;
  reason?: string;
}

/**
 * Returns the configured IndexNow key from environment variables, if any.
 */
export function getIndexNowKey(): string {
  return (process.env.INDEXNOW_KEY || '').trim();
}

/**
 * Submits one or more site paths or absolute URLs to IndexNow (Bing, Yandex, Naver, Seznam).
 * No-ops gracefully when INDEXNOW_KEY is not configured.
 */
export async function submitIndexNowUrls(pathsOrUrls: string[]): Promise<IndexNowResult> {
  const key = getIndexNowKey();
  if (!key) {
    return { submitted: false, count: 0, reason: 'INDEXNOW_KEY is not configured' };
  }

  const baseUrl = getSiteBaseUrl();
  const host = new URL(baseUrl).host;
  const urlList = Array.from(
    new Set(
      pathsOrUrls
        .map((item) => item.trim())
        .filter(Boolean)
        .map((item) => {
          if (item.startsWith('http://') || item.startsWith('https://')) {
            return item;
          }
          const normalized = item.startsWith('/') ? item : `/${item}`;
          return `${baseUrl}${normalized}`;
        })
    )
  ).slice(0, 100);

  if (urlList.length === 0) {
    return { submitted: false, count: 0, reason: 'No valid URLs provided' };
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    const response = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host,
        key,
        keyLocation: `${baseUrl}/api/indexnow-key`,
        urlList,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    return {
      submitted: response.ok,
      status: response.status,
      count: urlList.length,
    };
  } catch (err) {
    return {
      submitted: false,
      count: urlList.length,
      reason: err instanceof Error ? err.message : 'IndexNow request failed',
    };
  }
}
