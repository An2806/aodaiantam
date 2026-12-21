export function getSiteBaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : 'https://aodaiantam.ap.vn');
  return raw.replace(/\/+$/, '');
}

export function toAbsoluteUrl(pathOrUrl: string): string {
  const trimmed = (pathOrUrl || '').trim();
  if (!trimmed) return `${getSiteBaseUrl()}/images/hero-banner.jpg`;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${getSiteBaseUrl()}${normalizedPath}`;
}

export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

const ALL_DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export function buildOpeningHoursSpec(openingHoursText?: string) {
  const match = (openingHoursText || '').match(/(\d{1,2}:\d{2})\s*[–-]\s*(\d{1,2}:\d{2})/);
  const opens = match ? match[1].padStart(5, '0') : '08:00';
  const closes = match ? match[2].padStart(5, '0') : '21:00';

  return [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ALL_DAYS_OF_WEEK,
      opens,
      closes,
    },
  ];
}

export function getPriceValidUntilDate(): string {
  const d = new Date();
  d.setUTCFullYear(d.getUTCFullYear() + 1);
  return d.toISOString().slice(0, 10);
}

export function countWordsFromHtml(html: string): number {
  const plain = (html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-zA-Z0-9#]+;/g, ' ')
    .trim();
  if (!plain) return 0;
  return plain.split(/\s+/).filter(Boolean).length;
}

export function truncateAtWordBoundary(text: string, maxLength = 155): string {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;
  const sliced = clean.slice(0, maxLength);
  const lastSpace = sliced.lastIndexOf(' ');
  const base = lastSpace > Math.floor(maxLength * 0.6) ? sliced.slice(0, lastSpace) : sliced;
  return `${base.replace(/[,.;:!?-]+$/, '')}…`;
}

export function escapeXml(value: string): string {
  return (value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
