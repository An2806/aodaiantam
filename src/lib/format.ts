import type { Coupon } from '@/types/database';

export function formatVND(amount: number): string {
  return `${new Intl.NumberFormat('vi-VN').format(Math.round(amount))}đ`;
}

export function formatDateVN(dateStr: string): string {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'Asia/Ho_Chi_Minh',
    }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
}

export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function estimateReadingMinutes(html: string): number {
  const plain = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (!plain) return 1;
  const words = plain.split(' ').length;
  return Math.max(1, Math.ceil(words / 180));
}

export interface TocHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

export function sanitizeArticleHtml(rawHtml: string): string {
  return rawHtml
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\s(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, ' $1="#"');
}

/**
 * Adds deterministic anchor IDs to <h2> and <h3> tags and extracts them for Table of Contents.
 */
export function processArticleHtml(rawHtml: string): {
  html: string;
  headings: TocHeading[];
} {
  const headings: TocHeading[] = [];
  let index = 0;
  const safeHtml = sanitizeArticleHtml(rawHtml);

  const html = safeHtml.replace(
    /<h([23])([^>]*)>([\s\S]*?)<\/h\1>/gi,
    (full, levelStr, attrs, inner) => {
      const level = Number(levelStr) as 2 | 3;
      const plainText = inner.replace(/<[^>]+>/g, '').trim();
      if (!plainText) return full;

      index += 1;
      const baseSlug = slugify(plainText) || `muc-${index}`;
      const id = `sec-${index}-${baseSlug}`;
      headings.push({ id, text: plainText, level });

      const cleanAttrs = attrs.replace(/\sid=["'][^"']*["']/gi, '');
      return `<h${level}${cleanAttrs} id="${id}">${inner}</h${level}>`;
    }
  );

  return { html, headings };
}

export function isCouponCurrentlyValid(coupon: Coupon, subtotal?: number): {
  valid: boolean;
  reason?: string;
} {
  if (!coupon.is_active) {
    return { valid: false, reason: 'Mã giảm giá hiện đã tạm ngưng.' };
  }
  const now = Date.now();
  if (coupon.starts_at && new Date(coupon.starts_at).getTime() > now) {
    return { valid: false, reason: 'Mã giảm giá chưa đến thời gian áp dụng.' };
  }
  if (coupon.ends_at && new Date(coupon.ends_at).getTime() < now) {
    return { valid: false, reason: 'Mã giảm giá đã hết hạn.' };
  }
  if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) {
    return { valid: false, reason: 'Mã giảm giá đã hết lượt sử dụng.' };
  }
  if (typeof subtotal === 'number' && subtotal < coupon.min_order_amount) {
    return {
      valid: false,
      reason: `Đơn tối thiểu ${formatVND(coupon.min_order_amount)} để dùng mã ${coupon.code}.`,
    };
  }
  return { valid: true };
}

export function calculateCouponDiscount(coupon: Coupon, subtotal: number): number {
  const check = isCouponCurrentlyValid(coupon, subtotal);
  if (!check.valid || subtotal <= 0) return 0;

  if (coupon.discount_type === 'fixed') {
    return Math.min(subtotal, coupon.discount_value);
  }
  const raw = Math.round((subtotal * coupon.discount_value) / 100);
  if (coupon.max_discount_amount) {
    return Math.min(subtotal, raw, coupon.max_discount_amount);
  }
  return Math.min(subtotal, raw);
}

export function buildVietQrUrl(params: {
  bankBin: string;
  accountNumber: string;
  accountName?: string;
  amount: number;
  addInfo: string;
}): string {
  const bin = params.bankBin.trim();
  const account = params.accountNumber.trim().replace(/\s+/g, '');
  if (!bin || !account) return '';
  const query = new URLSearchParams({
    amount: String(Math.max(0, Math.round(params.amount))),
    addInfo: params.addInfo,
  });
  if (params.accountName?.trim()) {
    query.set('accountName', params.accountName.trim());
  }
  return `https://img.vietqr.io/image/${encodeURIComponent(bin)}-${encodeURIComponent(account)}-compact2.png?${query.toString()}`;
}
