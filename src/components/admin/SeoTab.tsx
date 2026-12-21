'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Globe,
  RefreshCw,
  Search,
  Send,
  Sparkles,
} from 'lucide-react';
import { adminRequest } from '@/lib/admin-client';

interface GscQueryRow {
  key: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

interface GscResponse {
  config: {
    apiConfigured: boolean;
    verificationMetaSet: boolean;
    siteUrl: string;
    clientEmail: string | null;
  };
  analytics: {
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
  } | null;
  sitemaps: Array<{
    path: string;
    lastSubmitted?: string;
    lastDownloaded?: string;
    isPending?: boolean;
    warnings?: string;
    errors?: string;
  }>;
  apiError: string | null;
}

interface SeoAuditIssue {
  type: 'product' | 'article' | 'config';
  id: string;
  title: string;
  url?: string;
  issues: string[];
}

interface SeoAuditResponse {
  baseUrl: string;
  score: number;
  summary: {
    totalProducts: number;
    productsWithIssues: number;
    totalArticles: number;
    articlesWithIssues: number;
    configWarnings: number;
  };
  endpoints: {
    sitemap: string;
    robots: string;
    rssFeed: string;
    productFeed: string;
    llmsTxt: string;
    indexNowConfigured: boolean;
  };
  configIssues: string[];
  productIssues: SeoAuditIssue[];
  articleIssues: SeoAuditIssue[];
}

interface UrlInspectionResult {
  inspectionResultLink?: string;
  verdict?: string;
  coverageState?: string;
  indexingState?: string;
  lastCrawlTime?: string;
  googleCanonical?: string;
  userCanonical?: string;
  crawledAs?: string;
}

interface SeoTabProps {
  onToast: (msg: string) => void;
}

export function SeoTab({ onToast }: SeoTabProps) {
  const [loading, setLoading] = useState(true);
  const [gscData, setGscData] = useState<GscResponse | null>(null);
  const [auditData, setAuditData] = useState<SeoAuditResponse | null>(null);
  const [submittingSitemap, setSubmittingSitemap] = useState(false);
  const [pingingIndexNow, setPingingIndexNow] = useState(false);
  const [inspectPath, setInspectPath] = useState('/');
  const [inspecting, setInspecting] = useState(false);
  const [inspectionResult, setInspectionResult] = useState<UrlInspectionResult | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [gscRes, auditRes] = await Promise.all([
      adminRequest<GscResponse>('/api/admin/gsc?days=28', 'GET'),
      adminRequest<SeoAuditResponse>('/api/admin/seo-audit', 'GET'),
    ]);

    if (gscRes.data) setGscData(gscRes.data);
    else if (gscRes.error) onToast(gscRes.error);

    if (auditRes.data) setAuditData(auditRes.data);
    else if (auditRes.error) onToast(auditRes.error);

    setLoading(false);
  }, [onToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleSubmitSitemap(feedPath = '/sitemap.xml') {
    setSubmittingSitemap(true);
    const { data, error } = await adminRequest<{ ok?: boolean; feedUrl?: string }>(
      '/api/admin/gsc',
      'POST',
      { action: 'submit_sitemap', feedPath }
    );
    setSubmittingSitemap(false);

    if (error || !data?.ok) {
      onToast(error || 'Không thể gửi sitemap tới Google Search Console.');
      return;
    }

    onToast(`Đã gửi sitemap tới Google Search Console: ${data.feedUrl}`);
    void loadData();
  }

  async function handleInspectUrl(e: React.FormEvent) {
    e.preventDefault();
    if (!inspectPath.trim()) return;
    setInspecting(true);
    setInspectionResult(null);

    const { data, error } = await adminRequest<{
      ok?: boolean;
      inspection?: UrlInspectionResult;
    }>('/api/admin/gsc', 'POST', {
      action: 'inspect_url',
      url: inspectPath.trim(),
    });
    setInspecting(false);

    if (error || !data?.inspection) {
      onToast(error || 'Không thể kiểm tra URL trên Google Search Console.');
      return;
    }

    setInspectionResult(data.inspection);
  }

  async function handlePingIndexNow() {
    setPingingIndexNow(true);
    const { data, error } = await adminRequest<{
      submitted?: boolean;
      count?: number;
      status?: number;
      reason?: string;
    }>('/api/indexnow', 'POST', {});
    setPingingIndexNow(false);

    if (error) {
      onToast(error);
      return;
    }

    if (data?.submitted) {
      onToast(`Đã gửi ${data.count ?? 0} URL tới IndexNow (HTTP ${data.status ?? 200}).`);
    } else {
      onToast(data?.reason || 'Chưa cấu hình INDEXNOW_KEY để gửi IndexNow.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#1f2414]">
            SEO &amp; Google Search Console
          </h1>
          <p className="text-sm text-[#535844]">
            Theo dõi hiệu suất tìm kiếm Google, gửi sitemap, kiểm tra index URL và rà soát sức khỏe
            SEO toàn trang.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-full border border-[#eee49b] bg-white px-4 py-2 text-xs font-bold text-[#1f2414] hover:bg-[#fffbe0] disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Làm mới dữ liệu
        </button>
      </div>

      {/* GSC Connection Status */}
      <div className="rounded-3xl border border-[#eee49b] bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#fffbe0] border border-[#eee49b] text-[#8c6d00]">
              <Globe className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-serif-display text-lg font-bold text-[#1f2414]">
                Kết Nối Google Search Console (GSC)
              </h2>
              <p className="text-xs text-[#7f856f]">
                Property: <code className="font-mono">{gscData?.config.siteUrl || '...'}</code>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                gscData?.config.verificationMetaSet
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
            >
              {gscData?.config.verificationMetaSet ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" />
              )}
              Meta Verification:{' '}
              {gscData?.config.verificationMetaSet ? 'Đã gắn' : 'Chưa gắn'}
            </span>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                gscData?.config.apiConfigured
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
            >
              {gscData?.config.apiConfigured ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" />
              )}
              GSC API: {gscData?.config.apiConfigured ? 'Đã kết nối' : 'Chưa cấu hình'}
            </span>
          </div>
        </div>

        {!gscData?.config.apiConfigured && !loading && (
          <div className="rounded-2xl border border-[#eee49b] bg-[#fefff5] p-4 space-y-2 text-xs text-[#535844]">
            <p className="font-bold text-[#1f2414]">
              Hướng dẫn bật đồng bộ dữ liệu Google Search Console trực tiếp:
            </p>
            <ol className="list-decimal pl-5 space-y-1">
              <li>
                Thêm biến môi trường{' '}
                <code className="rounded bg-white px-1.5 py-0.5 border border-[#eee49b]">
                  NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
                </code>{' '}
                (mã xác minh HTML tag từ GSC) để xác thực quyền sở hữu website.
              </li>
              <li>
                Tạo Google Cloud Service Account, bật <strong>Google Search Console API</strong>,
                và thêm email Service Account làm người dùng (Full/Owner) trong Google Search
                Console.
              </li>
              <li>
                Cấu hình{' '}
                <code className="rounded bg-white px-1.5 py-0.5 border border-[#eee49b]">
                  GOOGLE_SERVICE_ACCOUNT_JSON
                </code>{' '}
                (hoặc{' '}
                <code className="rounded bg-white px-1.5 py-0.5 border border-[#eee49b]">
                  GOOGLE_CLIENT_EMAIL
                </code>{' '}
                +{' '}
                <code className="rounded bg-white px-1.5 py-0.5 border border-[#eee49b]">
                  GOOGLE_PRIVATE_KEY
                </code>
                ) và{' '}
                <code className="rounded bg-white px-1.5 py-0.5 border border-[#eee49b]">
                  GSC_SITE_URL
                </code>{' '}
                (ví dụ <code className="font-mono">https://aodaiantam.ap.vn/</code> hoặc{' '}
                <code className="font-mono">sc-domain:aodaiantam.ap.vn</code>).
              </li>
            </ol>
          </div>
        )}

        {gscData?.apiError && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
            <strong>Lỗi kết nối GSC API:</strong> {gscData.apiError}
            {gscData.config.clientEmail && (
              <p className="mt-1">
                Kiểm tra xem email <code className="font-mono">{gscData.config.clientEmail}</code> đã
                được cấp quyền trong Search Console chưa.
              </p>
            )}
          </div>
        )}

        {gscData?.analytics && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#7f856f]">
              <span>
                Dữ liệu từ {gscData.analytics.startDate} đến {gscData.analytics.endDate} (28 ngày)
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleSubmitSitemap('/sitemap.xml')}
                  disabled={submittingSitemap}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#f4d618] px-4 py-1.5 text-xs font-bold text-[#1f2414] hover:bg-[#e5c400] disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  {submittingSitemap ? 'Đang gửi...' : 'Gửi Sitemap lên GSC'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-[#eee49b] bg-[#fefff5] p-4">
                <span className="text-xs font-medium text-[#7f856f]">Tổng lượt nhấp</span>
                <p className="mt-1 font-serif-display text-2xl font-bold text-[#1f2414]">
                  {gscData.analytics.totals.clicks.toLocaleString('vi-VN')}
                </p>
              </div>
              <div className="rounded-2xl border border-[#eee49b] bg-[#fefff5] p-4">
                <span className="text-xs font-medium text-[#7f856f]">Lượt hiển thị</span>
                <p className="mt-1 font-serif-display text-2xl font-bold text-[#1f2414]">
                  {gscData.analytics.totals.impressions.toLocaleString('vi-VN')}
                </p>
              </div>
              <div className="rounded-2xl border border-[#eee49b] bg-[#fefff5] p-4">
                <span className="text-xs font-medium text-[#7f856f]">CTR trung bình</span>
                <p className="mt-1 font-serif-display text-2xl font-bold text-[#1f2414]">
                  {(gscData.analytics.totals.ctr * 100).toFixed(2)}%
                </p>
              </div>
              <div className="rounded-2xl border border-[#eee49b] bg-[#fefff5] p-4">
                <span className="text-xs font-medium text-[#7f856f]">Vị trí trung bình</span>
                <p className="mt-1 font-serif-display text-2xl font-bold text-[#1f2414]">
                  {gscData.analytics.totals.position > 0
                    ? gscData.analytics.totals.position.toFixed(1)
                    : '—'}
                </p>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-5">
              <div className="rounded-2xl border border-[#eee49b] p-4 space-y-3">
                <h3 className="text-sm font-bold text-[#1f2414]">Top Từ Khóa Tìm Kiếm</h3>
                {gscData.analytics.topQueries.length === 0 ? (
                  <p className="text-xs text-[#7f856f]">Chưa có dữ liệu từ khóa.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-[#eee49b] text-left text-[#7f856f]">
                          <th className="pb-2 font-semibold">Từ khóa</th>
                          <th className="pb-2 text-right font-semibold">Click</th>
                          <th className="pb-2 text-right font-semibold">Hiển thị</th>
                          <th className="pb-2 text-right font-semibold">Vị trí</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f6f1c9]">
                        {gscData.analytics.topQueries.map((row) => (
                          <tr key={row.key}>
                            <td className="py-2 pr-2 font-medium text-[#1f2414]">{row.key}</td>
                            <td className="py-2 text-right">{row.clicks}</td>
                            <td className="py-2 text-right">{row.impressions}</td>
                            <td className="py-2 text-right">{row.position.toFixed(1)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-[#eee49b] p-4 space-y-3">
                <h3 className="text-sm font-bold text-[#1f2414]">Top Trang Đích</h3>
                {gscData.analytics.topPages.length === 0 ? (
                  <p className="text-xs text-[#7f856f]">Chưa có dữ liệu trang đích.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-[#eee49b] text-left text-[#7f856f]">
                          <th className="pb-2 font-semibold">URL</th>
                          <th className="pb-2 text-right font-semibold">Click</th>
                          <th className="pb-2 text-right font-semibold">Hiển thị</th>
                          <th className="pb-2 text-right font-semibold">Vị trí</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f6f1c9]">
                        {gscData.analytics.topPages.map((row) => (
                          <tr key={row.key}>
                            <td className="py-2 pr-2 font-medium text-[#1f2414] max-w-[220px] truncate">
                              {row.key}
                            </td>
                            <td className="py-2 text-right">{row.clicks}</td>
                            <td className="py-2 text-right">{row.impressions}</td>
                            <td className="py-2 text-right">{row.position.toFixed(1)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Sitemaps + URL Inspection */}
            <div className="grid lg:grid-cols-2 gap-5">
              <div className="rounded-2xl border border-[#eee49b] p-4 space-y-3">
                <h3 className="text-sm font-bold text-[#1f2414]">Sitemaps Đã Khai Báo</h3>
                {gscData.sitemaps.length === 0 ? (
                  <p className="text-xs text-[#7f856f]">
                    Chưa có sitemap nào trên GSC. Bấm &ldquo;Gửi Sitemap lên GSC&rdquo; để khai báo.
                  </p>
                ) : (
                  <ul className="space-y-2 text-xs">
                    {gscData.sitemaps.map((sm) => (
                      <li
                        key={sm.path}
                        className="rounded-xl border border-[#eee49b] bg-[#fefff5] p-3 space-y-1"
                      >
                        <div className="font-semibold text-[#1f2414] break-all">{sm.path}</div>
                        <div className="text-[#7f856f] flex flex-wrap gap-3">
                          <span>Gửi lúc: {sm.lastSubmitted?.slice(0, 10) || '—'}</span>
                          <span>Đọc gần nhất: {sm.lastDownloaded?.slice(0, 10) || '—'}</span>
                          <span>Lỗi: {sm.errors || '0'}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-2xl border border-[#eee49b] p-4 space-y-3">
                <h3 className="text-sm font-bold text-[#1f2414]">Kiểm Tra Index URL (Live)</h3>
                <form onSubmit={handleInspectUrl} className="flex gap-2">
                  <input
                    type="text"
                    value={inspectPath}
                    onChange={(e) => setInspectPath(e.target.value)}
                    placeholder="/san-pham/ao-dai-..."
                    className="flex-1 rounded-full border border-[#eee49b] bg-white px-4 py-1.5 text-xs focus:border-[#8c6d00] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={inspecting}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#1f2414] px-4 py-1.5 text-xs font-bold text-[#fffbe0] hover:bg-[#343b24] disabled:opacity-50"
                  >
                    <Search className="h-3.5 w-3.5" />
                    {inspecting ? 'Đang check...' : 'Kiểm tra'}
                  </button>
                </form>

                {inspectionResult && (
                  <div className="rounded-xl border border-[#eee49b] bg-[#fefff5] p-3 text-xs space-y-1">
                    <p>
                      <strong>Trạng thái:</strong> {inspectionResult.coverageState || '—'} (
                      {inspectionResult.verdict || '—'})
                    </p>
                    <p>
                      <strong>Canonical Google chọn:</strong>{' '}
                      {inspectionResult.googleCanonical || '—'}
                    </p>
                    <p>
                      <strong>Thu thập gần nhất:</strong>{' '}
                      {inspectionResult.lastCrawlTime || 'Chưa thu thập'}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* SEO Health Audit & IndexNow */}
      {auditData && (
        <div className="rounded-3xl border border-[#eee49b] bg-white p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#fffbe0] border border-[#eee49b] text-[#8c6d00]">
                <Sparkles className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-serif-display text-lg font-bold text-[#1f2414]">
                  Sức Khỏe SEO &amp; IndexNow
                </h2>
                <p className="text-xs text-[#7f856f]">
                  Điểm hoàn thiện metadata: <strong>{auditData.score}/100</strong> •{' '}
                  {auditData.summary.totalProducts} sản phẩm • {auditData.summary.totalArticles} bài
                  viết
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handlePingIndexNow()}
              disabled={pingingIndexNow}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#eee49b] bg-[#fffbe0] px-4 py-2 text-xs font-bold text-[#1f2414] hover:bg-[#f4d618] disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {pingingIndexNow ? 'Đang gửi IndexNow...' : 'Ping IndexNow (Bing/Yandex)'}
            </button>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            {[
              { label: 'sitemap.xml', href: auditData.endpoints.sitemap },
              { label: 'robots.txt', href: auditData.endpoints.robots },
              { label: 'feed.xml (RSS)', href: auditData.endpoints.rssFeed },
              { label: 'products.xml', href: auditData.endpoints.productFeed },
              { label: 'llms.txt', href: auditData.endpoints.llmsTxt },
            ].map((ep) => (
              <a
                key={ep.label}
                href={ep.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-[#eee49b] bg-[#fefff5] px-3 py-1 font-semibold text-[#1f2414] hover:bg-[#fffbe0]"
              >
                {ep.label} <ExternalLink className="h-3 w-3 text-[#8c6d00]" />
              </a>
            ))}
          </div>

          {auditData.configIssues.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-1.5 text-xs text-amber-900">
              <strong className="block">Cảnh báo cấu hình môi trường:</strong>
              <ul className="list-disc pl-5 space-y-0.5">
                {auditData.configIssues.map((msg) => (
                  <li key={msg}>{msg}</li>
                ))}
              </ul>
            </div>
          )}

          {(auditData.productIssues.length > 0 || auditData.articleIssues.length > 0) && (
            <div className="grid lg:grid-cols-2 gap-4 text-xs">
              {auditData.productIssues.length > 0 && (
                <div className="rounded-2xl border border-[#eee49b] bg-[#fefff5] p-4 space-y-2">
                  <strong className="block text-[#1f2414]">
                    Sản phẩm cần bổ sung SEO ({auditData.productIssues.length})
                  </strong>
                  <ul className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                    {auditData.productIssues.slice(0, 10).map((item) => (
                      <li key={item.id} className="border-b border-[#eee49b] pb-1.5">
                        <span className="font-semibold text-[#1f2414]">{item.title}</span>
                        <span className="block text-[#7f856f]">{item.issues.join(' • ')}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {auditData.articleIssues.length > 0 && (
                <div className="rounded-2xl border border-[#eee49b] bg-[#fefff5] p-4 space-y-2">
                  <strong className="block text-[#1f2414]">
                    Bài viết cần bổ sung SEO ({auditData.articleIssues.length})
                  </strong>
                  <ul className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                    {auditData.articleIssues.slice(0, 10).map((item) => (
                      <li key={item.id} className="border-b border-[#eee49b] pb-1.5">
                        <span className="font-semibold text-[#1f2414]">{item.title}</span>
                        <span className="block text-[#7f856f]">{item.issues.join(' • ')}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
