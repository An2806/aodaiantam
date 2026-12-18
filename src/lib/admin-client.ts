export interface AdminApiResult<T = unknown> {
  data: T | null;
  error: string | null;
}

/**
 * Sends an authenticated JSON request to a Next.js Admin API route.
 */
export async function adminRequest<T = unknown>(
  url: string,
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  body?: Record<string, unknown>
): Promise<AdminApiResult<T>> {
  try {
    const res = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });

    const json = (await res.json().catch(() => ({}))) as {
      error?: string;
    } & T;

    if (!res.ok) {
      return {
        data: null,
        error: json.error || `Yêu cầu thất bại (${res.status})`,
      };
    }

    return { data: json, error: null };
  } catch {
    return {
      data: null,
      error: 'Không thể kết nối tới máy chủ API.',
    };
  }
}
