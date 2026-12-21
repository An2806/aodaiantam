'use client';

import React, { useEffect, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  CircleAlert,
  Copy,
  KeyRound,
  RefreshCw,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { adminRequest } from '@/lib/admin-client';

interface McpStatusResponse {
  ready: boolean;
  hasBearerToken: boolean;
  hasServiceRoleKey: boolean;
  endpointUrl: string;
  shortEndpointUrl: string;
  tools: string[];
}

interface McpTabProps {
  onToast: (msg: string) => void;
}

const TOOL_DESCRIPTIONS: Record<string, string> = {
  list_article_categories: 'Lấy danh sách chuyên mục bài viết (category_id, slug).',
  list_articles: 'Tìm kiếm & liệt kê bài viết hiện có (nháp và đã xuất bản).',
  get_article: 'Đọc chi tiết nội dung HTML, SEO và sản phẩm liên kết của 1 bài viết.',
  list_products_for_linking: 'Tìm sản phẩm Áo Dài để gắn vào related_product_ids cuối bài.',
  create_article: 'Tạo bài viết mới (mặc định draft, hoặc published khi yêu cầu đăng ngay).',
  update_article: 'Cập nhật nội dung, SEO hoặc chuyển trạng thái nháp <-> công khai.',
};

export function McpTab({ onToast }: McpTabProps) {
  const [status, setStatus] = useState<McpStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [tokenPreview, setTokenPreview] = useState('<DAN_MCP_BEARER_TOKEN_CUA_BAN>');
  const [activeClient, setActiveClient] = useState<'antigravity' | 'gemini' | 'chatgpt'>(
    'antigravity'
  );

  async function loadStatus() {
    setLoading(true);
    const { data, error } = await adminRequest<McpStatusResponse>('/api/admin/mcp-status', 'GET');
    if (error || !data) {
      onToast(error || 'Không thể kiểm tra trạng thái MCP.');
    } else {
      setStatus(data);
    }
    setLoading(false);
  }

  useEffect(() => {
    void loadStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const endpointUrl = status?.endpointUrl || 'https://aodaiantam.ap.vn/api/mcp';
  const cleanToken = tokenPreview.trim() || '<DAN_MCP_BEARER_TOKEN_CUA_BAN>';

  const antigravityConfig = JSON.stringify(
    {
      mcpServers: {
        'aodaiantam-cms': {
          serverUrl: endpointUrl,
          headers: {
            Authorization: `Bearer ${cleanToken}`,
          },
        },
      },
    },
    null,
    2
  );

  const geminiCliConfig = JSON.stringify(
    {
      mcpServers: {
        'aodaiantam-cms': {
          httpUrl: endpointUrl,
          headers: {
            Authorization: `Bearer ${cleanToken}`,
          },
        },
      },
    },
    null,
    2
  );

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      onToast(`Đã sao chép ${label}.`);
    } catch {
      onToast('Không thể sao chép tự động, vui lòng bôi đen và copy thủ công.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-[#eee49b] bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-serif-display text-2xl font-bold text-[#1f2414] flex items-center gap-2.5">
              <Bot className="h-6 w-6 text-[#946b00]" />
              Kết nối MCP (Đăng bài từ ChatGPT / Gemini / Antigravity)
            </h1>
            <p className="mt-1 text-sm text-[#5c614d]">
              Cho phép trợ lý AI đọc chuyên mục, tìm sản phẩm liên kết và tạo/cập nhật bài viết trực
              tiếp vào hệ thống CMS qua giao thức chuẩn Model Context Protocol (Streamable HTTP).
            </p>
          </div>
          <button
            type="button"
            onClick={loadStatus}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#eee49b] bg-[#fffbe0] px-4 py-2 text-xs font-bold text-[#1f2414] hover:bg-[#f4d618] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Kiểm tra lại
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 pt-2">
          <div
            className={`rounded-2xl border p-4 flex items-start gap-3 ${
              status?.hasBearerToken
                ? 'border-emerald-200 bg-emerald-50/70'
                : 'border-amber-200 bg-amber-50/70'
            }`}
          >
            {status?.hasBearerToken ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <CircleAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            )}
            <div>
              <p className="text-sm font-bold text-[#1f2414]">Biến MCP_BEARER_TOKEN</p>
              <p className="text-xs text-[#5c614d] mt-0.5">
                {status?.hasBearerToken
                  ? 'Đã cấu hình trên máy chủ.'
                  : 'Chưa cấu hình. Thêm MCP_BEARER_TOKEN trong Netlify Environment Variables.'}
              </p>
            </div>
          </div>

          <div
            className={`rounded-2xl border p-4 flex items-start gap-3 ${
              status?.hasServiceRoleKey
                ? 'border-emerald-200 bg-emerald-50/70'
                : 'border-amber-200 bg-amber-50/70'
            }`}
          >
            {status?.hasServiceRoleKey ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <CircleAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            )}
            <div>
              <p className="text-sm font-bold text-[#1f2414]">Biến SUPABASE_SERVICE_ROLE_KEY</p>
              <p className="text-xs text-[#5c614d] mt-0.5">
                {status?.hasServiceRoleKey
                  ? 'Đã cấu hình để ghi bài viết vào Supabase.'
                  : 'Chưa cấu hình. Cần thêm SUPABASE_SERVICE_ROLE_KEY (chỉ ở server) để MCP ghi bài.'}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#eee49b] bg-[#fefff5] p-4 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#7a6b24]">
            Địa chỉ MCP Endpoint
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <code className="text-sm font-mono font-semibold text-[#1f2414] break-all">
              {endpointUrl}
            </code>
            <button
              type="button"
              onClick={() => copyText(endpointUrl, 'URL MCP Endpoint')}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#f4d618] px-3.5 py-1.5 text-xs font-bold text-[#1f2414] hover:bg-[#e5c70e]"
            >
              <Copy className="h-3.5 w-3.5" /> Copy URL
            </button>
          </div>
          <p className="text-xs text-[#5c614d]">
            Đường dẫn rút gọn tương đương:{' '}
            <code className="font-mono">{status?.shortEndpointUrl || 'https://aodaiantam.ap.vn/mcp'}</code>
          </p>
        </div>
      </div>

      <div className="rounded-3xl border border-[#eee49b] bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif-display text-lg font-bold text-[#1f2414] flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-[#946b00]" />
            Cấu hình nhanh cho từng AI Client
          </h2>
          <div className="flex items-center gap-1.5 rounded-full bg-[#fffbe0] p-1 border border-[#eee49b]">
            {(
              [
                { id: 'antigravity', label: 'Antigravity' },
                { id: 'gemini', label: 'Gemini CLI' },
                { id: 'chatgpt', label: 'ChatGPT' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveClient(tab.id)}
                className={`rounded-full px-3.5 py-1 text-xs font-bold transition ${
                  activeClient === tab.id
                    ? 'bg-[#f4d618] text-[#1f2414]'
                    : 'text-[#5c614d] hover:text-[#1f2414]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#5c614d] mb-1">
            Dán tạm MCP_BEARER_TOKEN của bạn vào đây để điền sẵn vào file cấu hình (chỉ hiển thị
            trên trình duyệt, không gửi đi đâu):
          </label>
          <input
            type="text"
            value={tokenPreview}
            onChange={(e) => setTokenPreview(e.target.value)}
            placeholder="Nhập token bí mật..."
            className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3.5 py-2 text-xs font-mono text-[#1f2414] focus:border-[#946b00] focus:outline-none"
          />
        </div>

        {activeClient === 'antigravity' && (
          <div className="space-y-2">
            <p className="text-xs text-[#5c614d]">
              Mở <strong>Manage MCP Servers → View raw config</strong> trong Antigravity (hoặc file{' '}
              <code className="font-mono">mcp_config.json</code>) và thêm đoạn sau:
            </p>
            <div className="relative">
              <pre className="overflow-x-auto rounded-2xl bg-[#1f2414] p-4 text-xs font-mono text-[#fffbe0]">
                {antigravityConfig}
              </pre>
              <button
                type="button"
                onClick={() => copyText(antigravityConfig, 'cấu hình Antigravity')}
                className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#f4d618] px-3 py-1 text-[11px] font-bold text-[#1f2414]"
              >
                <Copy className="h-3 w-3" /> Copy JSON
              </button>
            </div>
          </div>
        )}

        {activeClient === 'gemini' && (
          <div className="space-y-2">
            <p className="text-xs text-[#5c614d]">
              Với <strong>Gemini CLI</strong>, thêm vào{' '}
              <code className="font-mono">~/.gemini/settings.json</code>:
            </p>
            <div className="relative">
              <pre className="overflow-x-auto rounded-2xl bg-[#1f2414] p-4 text-xs font-mono text-[#fffbe0]">
                {geminiCliConfig}
              </pre>
              <button
                type="button"
                onClick={() => copyText(geminiCliConfig, 'cấu hình Gemini CLI')}
                className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#f4d618] px-3 py-1 text-[11px] font-bold text-[#1f2414]"
              >
                <Copy className="h-3 w-3" /> Copy JSON
              </button>
            </div>
          </div>
        )}

        {activeClient === 'chatgpt' && (
          <div className="rounded-2xl border border-[#eee49b] bg-[#fefff5] p-4 space-y-2 text-xs text-[#535844]">
            <p className="font-bold text-[#1f2414] flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-[#946b00]" />
              Kết nối từ ChatGPT (Connectors / Developer Mode)
            </p>
            <ol className="list-decimal pl-5 space-y-1.5">
              <li>
                Vào <strong>ChatGPT → Settings → Connectors</strong> (bật Developer mode nếu cần) →
                chọn <strong>Create</strong>.
              </li>
              <li>
                Nhập <strong>MCP Server URL</strong>:{' '}
                <code className="font-mono font-semibold text-[#1f2414]">{endpointUrl}</code>
              </li>
              <li>
                Chọn xác thực <strong>Bearer Token / Custom Header</strong> với header{' '}
                <code className="font-mono">Authorization: Bearer {cleanToken}</code>.
              </li>
              <li>
                Sau khi kết nối, bạn có thể ra lệnh trực tiếp cho ChatGPT:{' '}
                <em>
                  &ldquo;Hãy viết một bài tư vấn chọn áo dài lụa tơ tằm dự tiệc và lưu nháp lên
                  aodaiantam.ap.vn&rdquo;
                </em>
                .
              </li>
            </ol>
          </div>
        )}
      </div>

      <div className="rounded-3xl border border-[#eee49b] bg-white p-6 space-y-3">
        <h2 className="font-serif-display text-lg font-bold text-[#1f2414] flex items-center gap-2">
          <Terminal className="h-5 w-5 text-[#946b00]" />
          Danh sách công cụ (MCP Tools) hỗ trợ
        </h2>
        <div className="grid sm:grid-cols-2 gap-3">
          {(status?.tools ?? Object.keys(TOOL_DESCRIPTIONS)).map((tool) => (
            <div key={tool} className="rounded-2xl border border-[#eee49b] bg-[#fefff5] p-3.5">
              <code className="text-xs font-mono font-bold text-[#946b00]">{tool}</code>
              <p className="mt-1 text-xs text-[#5c614d]">{TOOL_DESCRIPTIONS[tool] || ''}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
