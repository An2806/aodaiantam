'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  Bold,
  CheckCircle2,
  CircleAlert,
  Edit3,
  Eye,
  FolderPlus,
  Globe,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  Pin,
  Plus,
  Quote,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { Article, ArticleCategory, Product } from '@/types/database';
import {
  estimateReadingMinutes,
  formatDateVN,
  processArticleHtml,
  slugify,
} from '@/lib/format';
import { adminRequest } from '@/lib/admin-client';
import { ImageUploader } from '@/components/admin/ImageUploader';

interface ArticlesTabProps {
  articles: Article[];
  categories: ArticleCategory[];
  products: Product[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function ArticlesTab({
  articles,
  categories,
  products,
  onRefresh,
  onToast,
}: ArticlesTabProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [showEditor, setShowEditor] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [contentHtml, setContentHtml] = useState('');
  const [coverImage, setCoverImage] = useState('/images/hero-banner.jpg');
  const [authorName, setAuthorName] = useState('Áo Dài An Tâm');
  const [relatedProductIds, setRelatedProductIds] = useState<string[]>([]);
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [focusKeyword, setFocusKeyword] = useState('');
  const [inlineImageAlt, setInlineImageAlt] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [status, setStatus] = useState<'published' | 'draft'>('published');
  const [publishedAt, setPublishedAt] = useState('');
  const [saving, setSaving] = useState(false);

  // Category manager
  const [showCatPanel, setShowCatPanel] = useState(false);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catSortOrder, setCatSortOrder] = useState(0);

  const filteredArticles = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return articles.filter((a) => {
      const matchStatus = statusFilter === 'all' || a.status === statusFilter;
      const matchQ =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q) ||
        a.slug.toLowerCase().includes(q);
      return matchStatus && matchQ;
    });
  }, [articles, searchTerm, statusFilter]);

  function openNewArticle() {
    setEditingId(null);
    setTitle('');
    setSlug('');
    setCategoryId(categories[0]?.id || '');
    setExcerpt('');
    setContentHtml(
      '<h2>1. Mở đầu câu chuyện</h2>\n<p>Viết nội dung bài viết tại đây...</p>'
    );
    setCoverImage('/images/hero-banner.jpg');
    setAuthorName('Áo Dài An Tâm');
    setRelatedProductIds([]);
    setSeoTitle('');
    setSeoDescription('');
    setFocusKeyword('');
    setInlineImageAlt('');
    setIsPinned(false);
    setStatus('published');
    setPublishedAt(new Date().toISOString().slice(0, 10));
    setPreviewMode(false);
    setShowEditor(true);
  }

  function openEditArticle(a: Article) {
    setEditingId(a.id);
    setTitle(a.title);
    setSlug(a.slug);
    setCategoryId(a.category_id || categories[0]?.id || '');
    setExcerpt(a.excerpt);
    setContentHtml(a.content_html);
    setCoverImage(a.cover_image || '/images/hero-banner.jpg');
    setAuthorName(a.author_name || 'Áo Dài An Tâm');
    setRelatedProductIds(a.related_product_ids || []);
    setSeoTitle(a.seo_title || '');
    setSeoDescription(a.seo_description || '');
    setFocusKeyword(a.focus_keyword || '');
    setInlineImageAlt('');
    setIsPinned(a.is_pinned);
    setStatus(a.status);
    setPublishedAt(a.published_at ? a.published_at.slice(0, 10) : new Date().toISOString().slice(0, 10));
    setPreviewMode(false);
    setShowEditor(true);
  }

  function insertSnippet(before: string, after = '', placeholder = 'Nội dung') {
    const el = textareaRef.current;
    if (!el) {
      setContentHtml((prev) => `${prev}\n${before}${placeholder}${after}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = contentHtml.slice(start, end) || placeholder;
    const updated =
      contentHtml.slice(0, start) + before + selected + after + contentHtml.slice(end);
    setContentHtml(updated);
    window.setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selected.length);
    }, 0);
  }

  async function handleSaveArticle(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        slug: (slug || slugify(title)).trim(),
        category_id: categoryId || null,
        excerpt: excerpt.trim(),
        content_html: contentHtml,
        cover_image: coverImage.trim() || '/images/hero-banner.jpg',
        author_name: authorName.trim() || 'Áo Dài An Tâm',
        reading_minutes: estimateReadingMinutes(contentHtml),
        related_product_ids: relatedProductIds,
        seo_title: seoTitle.trim(),
        seo_description: seoDescription.trim(),
        focus_keyword: focusKeyword.trim(),
        is_pinned: isPinned,
        status,
        published_at: publishedAt
          ? new Date(`${publishedAt}T09:00:00`).toISOString()
          : new Date().toISOString(),
      };

      const res = editingId
        ? await adminRequest<{ warning?: string }>('/api/admin/articles', 'PATCH', {
            id: editingId,
            ...payload,
          })
        : await adminRequest<{ warning?: string }>('/api/admin/articles', 'POST', payload);

      if (res.error) {
        onToast(`Lỗi lưu bài viết: ${res.error}`);
        return;
      }

      onToast(
        res.data?.warning || (editingId ? 'Đã cập nhật bài viết!' : 'Đã đăng bài viết mới!')
      );
      setShowEditor(false);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  }

  async function togglePin(a: Article) {
    const { error } = await adminRequest('/api/admin/articles', 'PATCH', {
      id: a.id,
      is_pinned: !a.is_pinned,
    });
    if (error) {
      onToast(`Lỗi ghim bài: ${error}`);
      return;
    }
    await onRefresh();
  }

  async function handleDelete(a: Article) {
    if (!window.confirm(`Xóa bài viết "${a.title}"?`)) return;
    const { error } = await adminRequest('/api/admin/articles', 'DELETE', { id: a.id });
    if (error) {
      onToast(`Lỗi xóa bài viết: ${error}`);
      return;
    }
    onToast(`Đã xóa bài "${a.title}"`);
    await onRefresh();
  }

  async function handleSaveCategory(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      name: catName.trim(),
      slug: (catSlug || slugify(catName)).trim(),
      description: catDesc.trim(),
      sort_order: Number(catSortOrder) || 0,
      is_active: true,
    };
    const res = editingCatId
      ? await adminRequest('/api/admin/article-categories', 'PATCH', {
          id: editingCatId,
          ...payload,
        })
      : await adminRequest('/api/admin/article-categories', 'POST', payload);

    if (res.error) {
      onToast(`Lỗi chuyên mục bài viết: ${res.error}`);
      return;
    }
    setEditingCatId(null);
    setCatName('');
    setCatSlug('');
    setCatDesc('');
    setCatSortOrder(0);
    onToast('Đã lưu chuyên mục bài viết!');
    await onRefresh();
  }

  async function handleDeleteCategory(c: ArticleCategory) {
    if (!window.confirm(`Xóa chuyên mục "${c.name}"?`)) return;
    const { error } = await adminRequest('/api/admin/article-categories', 'DELETE', {
      id: c.id,
    });
    if (error) {
      onToast(`Lỗi xóa chuyên mục: ${error}`);
      return;
    }
    onToast(`Đã xóa chuyên mục "${c.name}"`);
    await onRefresh();
  }

  const { html: previewHtml, headings: previewHeadings } = processArticleHtml(contentHtml);
  const autoReadingMins = estimateReadingMinutes(contentHtml);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif-display text-2xl font-bold text-[#1f2414]">
            Quản Lý Bài Viết &amp; Tạp Chí
          </h2>
          <p className="text-xs text-[#7f856f]">
            Soạn bài chuẩn tạp chí với mục lục tự động, ảnh minh họa, ghim nổi bật và gắn sản phẩm mua ngay
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setShowCatPanel((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#eee49b] bg-white px-4 py-2 text-xs font-bold hover:bg-[#fffbe0]"
          >
            <FolderPlus className="h-4 w-4 text-[#8c6d00]" />
            Chuyên Mục ({categories.length})
          </button>
          <button
            type="button"
            onClick={openNewArticle}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#f4d618] px-5 py-2 text-xs font-bold text-[#1f2414] hover:bg-[#e5c400]"
          >
            <Plus className="h-4 w-4" /> Viết Bài Mới
          </button>
        </div>
      </div>

      {/* Article Categories Manager */}
      {showCatPanel && (
        <div className="rounded-3xl border border-[#eee49b] bg-[#fefff5] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm">Chuyên Mục Bài Viết</h3>
            <button
              type="button"
              onClick={() => setShowCatPanel(false)}
              className="text-xs text-[#7f856f]"
            >
              Đóng ✕
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <div
                key={c.id}
                className="inline-flex items-center gap-2 rounded-full border border-[#eee49b] bg-white px-3.5 py-1.5 text-xs"
              >
                <span className="font-bold">{c.name}</span>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCatId(c.id);
                    setCatName(c.name);
                    setCatSlug(c.slug);
                    setCatDesc(c.description);
                    setCatSortOrder(c.sort_order ?? 0);
                  }}
                  className="text-[#8c6d00] font-semibold"
                >
                  Sửa
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(c)}
                  className="text-rose-600"
                >
                  Xóa
                </button>
              </div>
            ))}
          </div>
          <form onSubmit={handleSaveCategory} className="grid sm:grid-cols-5 gap-3 pt-2 border-t border-[#eee49b]">
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => {
                setCatName(e.target.value);
                if (!editingCatId) setCatSlug(slugify(e.target.value));
              }}
              placeholder="Tên chuyên mục *"
              className="rounded-xl border border-[#eee49b] bg-white px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              value={catSlug}
              onChange={(e) => setCatSlug(e.target.value)}
              placeholder="Slug URL *"
              className="rounded-xl border border-[#eee49b] bg-white px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Mô tả ngắn"
              className="rounded-xl border border-[#eee49b] bg-white px-3 py-2 text-xs"
            />
            <input
              type="number"
              value={catSortOrder}
              onChange={(e) => setCatSortOrder(Number(e.target.value) || 0)}
              placeholder="Thứ tự"
              className="rounded-xl border border-[#eee49b] bg-white px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="rounded-full bg-[#f4d618] px-4 py-2 text-xs font-bold text-[#1f2414]"
            >
              {editingCatId ? 'Cập nhật mục' : '+ Thêm chuyên mục'}
            </button>
          </form>
        </div>
      )}

      {/* Smart Article Editor */}
      {showEditor && (
        <form
          onSubmit={handleSaveArticle}
          className="rounded-3xl border-2 border-[#f4d618] bg-white p-6 space-y-5 shadow-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eee49b] pb-3">
            <div>
              <h3 className="font-serif-display text-xl font-bold text-[#1f2414]">
                {editingId ? 'Chỉnh Sửa Bài Viết' : 'Soạn Bài Viết Mới'}
              </h3>
              <span className="text-[11px] text-[#7f856f]">
                Ước tính thời gian đọc tự động: <strong>{autoReadingMins} phút</strong>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewMode((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#eee49b] bg-[#fffbe0] px-4 py-1.5 text-xs font-bold"
              >
                <Eye className="h-3.5 w-3.5 text-[#8c6d00]" />
                {previewMode ? 'Quay lại soạn thảo' : 'Xem trước (Live Preview)'}
              </button>
              <button
                type="button"
                onClick={() => setShowEditor(false)}
                className="rounded-full p-1.5 hover:bg-[#fffbe0]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {previewMode ? (
            <div className="rounded-2xl border border-[#eee49b] bg-[#fefff5] p-6 space-y-5">
              <div className="space-y-2 text-center max-w-2xl mx-auto">
                <span className="inline-block rounded-full border border-[#eee49b] bg-[#fffbe0] px-3 py-0.5 text-[11px] font-bold text-[#8c6d00]">
                  {categories.find((c) => c.id === categoryId)?.name || 'Cẩm nang'}
                </span>
                <h1 className="font-serif-display text-3xl font-bold text-[#1f2414]">
                  {title || 'Tiêu đề bài viết'}
                </h1>
                {excerpt && <p className="text-sm text-[#535844]">{excerpt}</p>}
                <p className="text-xs text-[#7f856f]">
                  {authorName || 'Áo Dài An Tâm'} • {publishedAt || 'Hôm nay'} • {autoReadingMins}{' '}
                  phút đọc
                </p>
              </div>
              {coverImage && (
                <img
                  src={coverImage}
                  alt={title || 'Ảnh bìa'}
                  className="max-h-72 w-full rounded-2xl border border-[#eee49b] object-cover object-top"
                />
              )}
              {previewHeadings.length > 0 && (
                <div className="rounded-xl border border-[#eee49b] bg-white p-4 text-xs space-y-1">
                  <strong className="text-[#8c6d00] block mb-1">
                    Mục lục tự động (phát hiện {previewHeadings.length} tiêu đề):
                  </strong>
                  {previewHeadings.map((h) => (
                    <div key={h.id} className={h.level === 3 ? 'pl-4' : 'font-semibold'}>
                      • {h.text}
                    </div>
                  ))}
                </div>
              )}
              <div
                className="article-prose"
                dangerouslySetInnerHTML={{ __html: previewHtml }}
              />
            </div>
          ) : (
            <>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2">
                  <label className="block text-xs font-bold mb-1">Tiêu đề bài viết *</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (!editingId) setSlug(slugify(e.target.value));
                    }}
                    placeholder="VD: Bí quyết chọn áo dài tôn dáng..."
                    className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Chuyên mục *</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3.5 py-2 text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Đường dẫn (Slug) *</label>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => setSlug(slugify(e.target.value))}
                    className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Tác giả</label>
                  <input
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Trạng thái</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'published' | 'draft')}
                    className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3.5 py-2 text-sm"
                  >
                    <option value="published">Xuất bản ngay</option>
                    <option value="draft">Lưu nháp</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Ngày đăng</label>
                  <input
                    type="date"
                    value={publishedAt}
                    onChange={(e) => setPublishedAt(e.target.value)}
                    className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              {/* Cover Image */}
              <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#eee49b] bg-[#fefff5] p-3.5">
                <img
                  src={coverImage || '/images/hero-banner.jpg'}
                  alt="Ảnh bìa"
                  className="h-16 w-24 rounded-xl object-cover border border-[#eee49b]"
                />
                <div className="flex-1 min-w-[200px] space-y-1.5">
                  <label className="block text-xs font-bold">Ảnh bìa bài viết</label>
                  <input
                    type="text"
                    value={coverImage}
                    onChange={(e) => setCoverImage(e.target.value)}
                    className="w-full rounded-xl border border-[#eee49b] bg-white px-3 py-1.5 text-xs"
                  />
                </div>
                <ImageUploader
                  folder="articles"
                  label="Tải ảnh bìa"
                  onUploaded={(url) => setCoverImage(url)}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Tóm tắt ngắn (Excerpt)</label>
                <textarea
                  rows={2}
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="Mô tả ngắn hiển thị ngoài danh sách bài viết..."
                  className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3.5 py-2 text-sm"
                />
              </div>

              {/* Rich Formatting Toolbar + Content */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-t-2xl border border-[#eee49b] bg-[#fffbe0] px-3 py-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => insertSnippet('\n<h2>', '</h2>\n', 'Tiêu đề lớn')}
                      className="inline-flex items-center gap-1 rounded-lg bg-white border border-[#eee49b] px-2.5 py-1 text-xs font-bold hover:bg-[#f4d618]"
                      title="Tiêu đề H2 (tạo Mục lục)"
                    >
                      <Heading2 className="h-3.5 w-3.5" /> H2
                    </button>
                    <button
                      type="button"
                      onClick={() => insertSnippet('\n<h3>', '</h3>\n', 'Tiêu đề nhỏ')}
                      className="inline-flex items-center gap-1 rounded-lg bg-white border border-[#eee49b] px-2.5 py-1 text-xs font-bold hover:bg-[#f4d618]"
                      title="Tiêu đề H3"
                    >
                      <Heading3 className="h-3.5 w-3.5" /> H3
                    </button>
                    <button
                      type="button"
                      onClick={() => insertSnippet('<strong>', '</strong>', 'chữ in đậm')}
                      className="rounded-lg bg-white border border-[#eee49b] p-1.5 hover:bg-[#f4d618]"
                      title="In đậm"
                    >
                      <Bold className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => insertSnippet('<em>', '</em>', 'chữ in nghiêng')}
                      className="rounded-lg bg-white border border-[#eee49b] p-1.5 hover:bg-[#f4d618]"
                      title="In nghiêng"
                    >
                      <Italic className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        insertSnippet('\n<blockquote>', '</blockquote>\n', 'Câu trích dẫn nổi bật...')
                      }
                      className="rounded-lg bg-white border border-[#eee49b] p-1.5 hover:bg-[#f4d618]"
                      title="Trích dẫn"
                    >
                      <Quote className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        insertSnippet('\n<ul>\n  <li>', '</li>\n  <li>Ý tiếp theo</li>\n</ul>\n', 'Ý đầu tiên')
                      }
                      className="rounded-lg bg-white border border-[#eee49b] p-1.5 hover:bg-[#f4d618]"
                      title="Danh sách gạch đầu dòng"
                    >
                      <List className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => insertSnippet('<a href="/san-pham">', '</a>', 'Xem mẫu áo dài')}
                      className="rounded-lg bg-white border border-[#eee49b] p-1.5 hover:bg-[#f4d618]"
                      title="Chèn liên kết"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={inlineImageAlt}
                      onChange={(e) => setInlineImageAlt(e.target.value)}
                      placeholder="Alt ảnh (SEO)"
                      className="w-36 rounded-full border border-[#eee49b] bg-white px-3 py-1 text-xs focus:border-[#8c6d00] focus:outline-none"
                    />
                    <ImageUploader
                      folder="articles"
                      label="+ Chèn ảnh vào bài"
                      onUploaded={(url) => {
                        const safeAlt = (inlineImageAlt.trim() || title.trim() || 'Áo Dài An Tâm')
                          .replace(/"/g, '&quot;');
                        insertSnippet(`\n<img src="${url}" alt="${safeAlt}" />\n`, '', '');
                      }}
                    />
                  </div>
                </div>

                <textarea
                  ref={textareaRef}
                  rows={12}
                  value={contentHtml}
                  onChange={(e) => setContentHtml(e.target.value)}
                  className="w-full rounded-b-2xl border border-t-0 border-[#eee49b] bg-[#fefff5] p-4 font-mono text-xs leading-relaxed focus:outline-none"
                />
              </div>

              {/* Related Products Tagging */}
              <div>
                <label className="block text-xs font-bold mb-2">
                  Gắn thẻ sản phẩm liên quan trong bài (khách bấm mua ngay khi đọc bài)
                </label>
                <div className="max-h-36 overflow-y-auto rounded-2xl border border-[#eee49b] bg-[#fefff5] p-3 grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {products.map((p) => {
                    const checked = relatedProductIds.includes(p.id);
                    return (
                      <label key={p.id} className="inline-flex items-center gap-2 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setRelatedProductIds((prev) =>
                              checked ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                            )
                          }
                        />
                        <span className="truncate">{p.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* SEO Optimizer & Google SERP Preview */}
              {(() => {
                const effectiveTitle = (seoTitle || title || 'Tiêu đề bài viết').trim();
                const effectiveDesc = (
                  seoDescription ||
                  excerpt ||
                  'Tóm tắt bài viết sẽ hiển thị tại đây trên kết quả tìm kiếm Google...'
                ).trim();
                const effectiveSlug = (slug || slugify(title) || 'bai-viet-moi').trim();
                const plainWords = contentHtml
                  .replace(/<[^>]+>/g, ' ')
                  .replace(/\s+/g, ' ')
                  .trim()
                  .split(' ')
                  .filter(Boolean).length;
                const kw = focusKeyword.trim().toLowerCase();
                const hasInternalLinks =
                  relatedProductIds.length > 0 ||
                  contentHtml.includes('href="/') ||
                  contentHtml.includes("href='/");

                const checks = [
                  {
                    ok: effectiveTitle.length >= 30 && effectiveTitle.length <= 65,
                    label: `Tiêu đề SEO: ${effectiveTitle.length}/65 ký tự (khuyên 30–65)`,
                  },
                  {
                    ok: effectiveDesc.length >= 80 && effectiveDesc.length <= 160,
                    label: `Mô tả Meta: ${effectiveDesc.length}/160 ký tự (khuyên 80–160)`,
                  },
                  {
                    ok: previewHeadings.some((h) => h.level === 2),
                    label: `Thẻ H2 (tạo mục lục & cấu trúc SEO): ${previewHeadings.filter((h) => h.level === 2).length} thẻ`,
                  },
                  {
                    ok: plainWords >= 300,
                    label: `Độ dài bài viết: ${plainWords} từ (khuyên từ 300 từ trở lên)`,
                  },
                  {
                    ok: hasInternalLinks,
                    label: 'Có liên kết nội bộ hoặc gắn sản phẩm liên quan trong bài',
                  },
                  ...(kw
                    ? [
                        {
                          ok:
                            effectiveTitle.toLowerCase().includes(kw) &&
                            effectiveDesc.toLowerCase().includes(kw),
                          label: `Từ khóa chính "${focusKeyword.trim()}" xuất hiện trong Tiêu đề & Mô tả`,
                        },
                      ]
                    : []),
                ];

                return (
                  <div className="rounded-2xl border border-[#eee49b] bg-[#fefff5] p-4 space-y-4">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#8c6d00] uppercase tracking-wider">
                      <Globe className="h-4 w-4" />
                      Tối Ưu SEO &amp; Xem Trước Google (SERP Preview)
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold mb-1">
                          Từ khóa chính (Focus Keyword)
                        </label>
                        <input
                          type="text"
                          value={focusKeyword}
                          onChange={(e) => setFocusKeyword(e.target.value)}
                          placeholder="VD: áo dài cách tân đẹp"
                          className="w-full rounded-xl border border-[#eee49b] bg-white px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-xs font-bold mb-1">
                          <label>SEO Title (để trống = lấy Tiêu đề bài)</label>
                          <span className="text-[#7f856f]">{effectiveTitle.length}/65</span>
                        </div>
                        <input
                          type="text"
                          value={seoTitle}
                          onChange={(e) => setSeoTitle(e.target.value)}
                          placeholder={title || 'Tiêu đề hiển thị trên Google...'}
                          className="w-full rounded-xl border border-[#eee49b] bg-white px-3 py-2 text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-bold mb-1">
                        <label>Meta Description (để trống = lấy Tóm tắt ngắn)</label>
                        <span className="text-[#7f856f]">{effectiveDesc.length}/160</span>
                      </div>
                      <textarea
                        rows={2}
                        value={seoDescription}
                        onChange={(e) => setSeoDescription(e.target.value)}
                        placeholder={excerpt || 'Mô tả hiển thị dưới link trên Google...'}
                        className="w-full rounded-xl border border-[#eee49b] bg-white px-3 py-2 text-xs"
                      />
                    </div>

                    <div className="grid md:grid-cols-2 gap-4 items-start">
                      <div className="rounded-xl border border-[#eee49b] bg-white p-3.5 space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#7f856f]">
                          Mô phỏng hiển thị trên Google
                        </span>
                        <p className="text-xs text-emerald-700 truncate">
                          ao-dai-an-tam.vercel.app › bai-viet › {effectiveSlug}
                        </p>
                        <p className="text-sm font-semibold text-blue-700 line-clamp-1">
                          {effectiveTitle}
                        </p>
                        <p className="text-xs text-[#535844] line-clamp-2">{effectiveDesc}</p>
                      </div>

                      <div className="rounded-xl border border-[#eee49b] bg-white p-3.5 space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#7f856f]">
                          Kiểm tra chuẩn SEO
                        </span>
                        {checks.map((c) => (
                          <div
                            key={c.label}
                            className={`flex items-center gap-1.5 text-xs ${
                              c.ok ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {c.ok ? (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            ) : (
                              <CircleAlert className="h-3.5 w-3.5 shrink-0" />
                            )}
                            <span>{c.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#eee49b]">
            <label className="inline-flex items-center gap-2 text-xs font-bold">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
              />
              Ghim bài viết nổi bật đầu trang Bài Viết
            </label>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowEditor(false)}
                className="rounded-full border border-[#eee49b] bg-white px-5 py-2.5 text-xs font-semibold"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-[#f4d618] px-7 py-2.5 text-xs font-bold text-[#1f2414] hover:bg-[#e5c400]"
              >
                {saving ? 'Đang lưu...' : 'Lưu Bài Viết'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Search & Status Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#eee49b] bg-[#fefff5] p-3.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#7f856f]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm bài viết theo tiêu đề, tóm tắt..."
            className="w-full rounded-full border border-[#eee49b] bg-white pl-9 pr-4 py-1.5 text-sm focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'published' | 'draft')}
          className="rounded-full border border-[#eee49b] bg-white px-4 py-1.5 text-xs font-semibold"
        >
          <option value="all">Tất cả ({articles.length})</option>
          <option value="published">Đã đăng</option>
          <option value="draft">Bản nháp</option>
        </select>
      </div>

      {/* Articles List */}
      <div className="grid md:grid-cols-2 gap-4">
        {filteredArticles.map((art) => (
          <div
            key={art.id}
            className="rounded-2xl border border-[#eee49b] bg-white p-4 flex gap-4 items-start"
          >
            <img
              src={art.cover_image || '/images/hero-banner.jpg'}
              alt={art.title}
              className="h-22 w-28 rounded-xl object-cover border border-[#eee49b] shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="font-bold text-[#8c6d00]">
                  {art.category?.name || 'Chưa phân loại'}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 font-bold ${
                    art.status === 'published'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {art.status === 'published' ? 'Đã đăng' : 'Bản nháp'}
                </span>
                {art.is_pinned && (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-[#f4d618] px-2 py-0.5 font-bold">
                    <Pin className="h-2.5 w-2.5" /> Ghim
                  </span>
                )}
              </div>
              <h3 className="mt-1 font-serif-display text-base font-bold text-[#1f2414] line-clamp-2">
                {art.title}
              </h3>
              <p className="mt-1 text-[11px] text-[#7f856f]">
                {formatDateVN(art.published_at)} • {art.reading_minutes} phút đọc
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openEditArticle(art)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#eee49b] px-3 py-1 text-xs font-semibold hover:bg-[#fffbe0]"
                >
                  <Edit3 className="h-3 w-3" /> Sửa
                </button>
                <button
                  type="button"
                  onClick={() => togglePin(art)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#eee49b] px-3 py-1 text-xs font-semibold hover:bg-[#fffbe0]"
                >
                  <Pin className="h-3 w-3" /> {art.is_pinned ? 'Bỏ ghim' : 'Ghim'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(art)}
                  className="inline-flex items-center gap-1 rounded-full border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3 w-3" /> Xóa
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
