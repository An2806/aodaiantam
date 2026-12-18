'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  FolderPlus,
  Images,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  DEFAULT_FILTER_CONFIG,
  type FilterConfig,
  type Product,
  type ProductCategory,
} from '@/types/database';
import { formatVND, slugify } from '@/lib/format';
import { adminRequest } from '@/lib/admin-client';
import { ImageUploader } from '@/components/admin/ImageUploader';

const BUILTIN_SHOP_IMAGES = [
  '/images/hero-banner.jpg',
  '/images/cach-tan-hong-nhat.jpg',
  '/images/cach-tan-nang-mai.jpg',
  '/images/cach-tan-cuc-hoa-mi.jpg',
  '/images/cach-tan-xanh-com.jpg',
  '/images/cach-tan-to-ngoc.jpg',
  '/images/truyen-thong-do-do.jpg',
  '/images/truyen-thong-bach-lien.jpg',
  '/images/truyen-thong-hoang-yen.jpg',
  '/images/truyen-thong-ngoc-mai.jpg',
  '/images/me-va-be-hoa-nang.jpg',
  '/images/quan-lua-ong-suong.jpg',
  '/images/quan-xep-ly.jpg',
  '/images/phu-kien-ao-dai.jpg',
  '/images/phu-kien-tui-guoc.jpg',
  '/images/blog-phoi-do.jpg',
];

interface ProductsTabProps {
  products: Product[];
  categories: ProductCategory[];
  filterConfig?: FilterConfig;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function ProductsTab({
  products,
  categories,
  filterConfig = DEFAULT_FILTER_CONFIG,
  onRefresh,
  onToast,
}: ProductsTabProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [catFilter, setCatFilter] = useState('all');

  // Inline quick price editor
  const [quickPriceId, setQuickPriceId] = useState<string | null>(null);
  const [quickPriceVal, setQuickPriceVal] = useState('');
  const [quickOldPriceVal, setQuickOldPriceVal] = useState('');

  // Product Form Modal state
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState(950000);
  const [oldPrice, setOldPrice] = useState('');
  const [badge, setBadge] = useState('');
  const [fabric, setFabric] = useState('');
  const [description, setDescription] = useState('');
  const [colors, setColors] = useState<string[]>(['hong-nhat', 'trang']);
  const [sizes, setSizes] = useState<string[]>(['S', 'M', 'L', 'XL']);
  const [images, setImages] = useState<string[]>(['/images/hero-banner.jpg']);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [showLibraryPicker, setShowLibraryPicker] = useState(false);
  const [uploadedMedia, setUploadedMedia] = useState<
    { name: string; path: string; folder: string; url: string }[]
  >([]);
  const [loadingMedia, setLoadingMedia] = useState(false);
  const [pairedIds, setPairedIds] = useState<string[]>([]);
  const [sortOrder, setSortOrder] = useState(0);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [savingProduct, setSavingProduct] = useState(false);

  // Category Manager state
  const [showCatPanel, setShowCatPanel] = useState(false);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catTag, setCatTag] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catBannerTheme, setCatBannerTheme] = useState<'lemon' | 'white'>('lemon');
  const [catSortOrder, setCatSortOrder] = useState(0);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = catFilter === 'all' || p.category_id === catFilter;
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.fabric.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [products, searchTerm, catFilter]);

  function openNewProduct() {
    setEditingProductId(null);
    setName('');
    setSlug('');
    setCategoryId(categories[0]?.id || '');
    setPrice(950000);
    setOldPrice('');
    setBadge('Mới về');
    setFabric('');
    setDescription('');
    setColors(['hong-nhat', 'trang']);
    setSizes(['S', 'M', 'L', 'XL']);
    setImages(['/images/hero-banner.jpg']);
    setShowLibraryPicker(false);
    setPairedIds([]);
    setSortOrder(0);
    setIsFeatured(false);
    setIsActive(true);
    setShowProductForm(true);
  }

  function openEditProduct(p: Product) {
    setEditingProductId(p.id);
    setName(p.name);
    setSlug(p.slug);
    setCategoryId(p.category_id || categories[0]?.id || '');
    setPrice(p.price);
    setOldPrice(p.old_price ? String(p.old_price) : '');
    setBadge(p.badge || '');
    setFabric(p.fabric || '');
    setDescription(p.description || '');
    setColors(p.colors.length ? p.colors : ['trang']);
    setSizes(p.sizes.length ? p.sizes : ['M']);
    setImages(p.images.length ? p.images : ['/images/hero-banner.jpg']);
    setShowLibraryPicker(false);
    setPairedIds(p.paired_product_ids || []);
    setSortOrder(p.sort_order ?? 0);
    setIsFeatured(p.is_featured);
    setIsActive(p.is_active);
    setShowProductForm(true);
  }

  async function loadUploadedMedia() {
    setLoadingMedia(true);
    try {
      const { data } = await adminRequest<{
        files: { name: string; path: string; folder: string; url: string }[];
      }>('/api/admin/media', 'GET');
      if (data && Array.isArray(data.files)) {
        setUploadedMedia(data.files);
      }
    } finally {
      setLoadingMedia(false);
    }
  }

  async function handleDeleteMedia(path: string, url: string) {
    if (!window.confirm('Xóa tệp ảnh này khỏi Supabase Storage?')) return;
    const { error } = await adminRequest('/api/admin/media', 'DELETE', { path });
    if (error) {
      onToast(`Không thể xóa ảnh: ${error}`);
      return;
    }
    setUploadedMedia((prev) => prev.filter((f) => f.path !== path));
    setImages((prev) => prev.filter((img) => img !== url));
    onToast('Đã xóa ảnh khỏi kho lưu trữ.');
  }

  async function saveQuickPrice(p: Product) {
    const newP = Math.max(0, Number(quickPriceVal) || 0);
    const newOld = quickOldPriceVal.trim() === '' ? null : Math.max(0, Number(quickOldPriceVal) || 0);
    const { error } = await adminRequest('/api/admin/products', 'PATCH', {
      id: p.id,
      price: newP,
      old_price: newOld,
    });

    if (error) {
      onToast(`Lỗi sửa giá: ${error}`);
      return;
    }
    setQuickPriceId(null);
    onToast(`Đã cập nhật giá cho "${p.name}"!`);
    await onRefresh();
  }

  async function handleDuplicate(p: Product) {
    const suffix = Math.random().toString(36).slice(2, 6);
    const { error } = await adminRequest('/api/admin/products', 'POST', {
      name: `${p.name} (Bản sao)`,
      slug: `${p.slug}-${suffix}`,
      category_id: p.category_id,
      price: p.price,
      old_price: p.old_price,
      badge: p.badge,
      fabric: p.fabric,
      description: p.description,
      colors: p.colors,
      sizes: p.sizes,
      images: p.images,
      paired_product_ids: p.paired_product_ids,
      is_featured: false,
      is_active: false,
      sort_order: p.sort_order + 1,
    });
    if (error) {
      onToast(`Không thể nhân bản: ${error}`);
      return;
    }
    onToast(`Đã nhân bản "${p.name}" (đang tạm ẩn để bạn chỉnh sửa).`);
    await onRefresh();
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    setSavingProduct(true);
    try {
      const cleanSlug = (slug || slugify(name)).trim();
      const payload = {
        name: name.trim(),
        slug: cleanSlug,
        category_id: categoryId || null,
        price: Number(price) || 0,
        old_price: oldPrice ? Number(oldPrice) : null,
        badge: badge.trim(),
        fabric: fabric.trim(),
        description: description.trim(),
        colors: colors.length ? colors : ['trang'],
        sizes: sizes.length ? sizes : ['M'],
        images: images.length ? images : ['/images/hero-banner.jpg'],
        paired_product_ids: pairedIds,
        sort_order: Number(sortOrder) || 0,
        is_featured: isFeatured,
        is_active: isActive,
      };

      const res = editingProductId
        ? await adminRequest('/api/admin/products', 'PATCH', {
            id: editingProductId,
            ...payload,
          })
        : await adminRequest('/api/admin/products', 'POST', payload);

      if (res.error) {
        onToast(`Lỗi lưu sản phẩm: ${res.error}`);
        return;
      }

      onToast(editingProductId ? 'Đã cập nhật sản phẩm!' : 'Đã thêm sản phẩm mới!');
      setShowProductForm(false);
      await onRefresh();
    } finally {
      setSavingProduct(false);
    }
  }

  async function toggleProductFlag(p: Product, field: 'is_active' | 'is_featured') {
    const { error } = await adminRequest('/api/admin/products', 'PATCH', {
      id: p.id,
      [field]: !p[field],
    });
    if (error) {
      onToast(`Lỗi cập nhật: ${error}`);
      return;
    }
    await onRefresh();
  }

  async function handleDeleteProduct(p: Product) {
    if (!window.confirm(`Xóa sản phẩm "${p.name}"?`)) return;
    const { error } = await adminRequest('/api/admin/products', 'DELETE', { id: p.id });
    if (error) {
      onToast(`Lỗi xóa sản phẩm: ${error}`);
      return;
    }
    onToast(`Đã xóa "${p.name}"`);
    await onRefresh();
  }

  async function handleSaveCategory(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      name: catName.trim(),
      slug: (catSlug || slugify(catName)).trim(),
      tag: catTag.trim(),
      description: catDesc.trim(),
      banner_theme: catBannerTheme,
      sort_order: Number(catSortOrder) || 0,
      is_active: true,
    };

    const res = editingCatId
      ? await adminRequest('/api/admin/product-categories', 'PATCH', {
          id: editingCatId,
          ...payload,
        })
      : await adminRequest('/api/admin/product-categories', 'POST', payload);

    if (res.error) {
      onToast(`Lỗi chuyên mục: ${res.error}`);
      return;
    }

    setEditingCatId(null);
    setCatName('');
    setCatSlug('');
    setCatTag('');
    setCatDesc('');
    setCatBannerTheme('lemon');
    setCatSortOrder(0);
    onToast('Đã lưu chuyên mục sản phẩm!');
    await onRefresh();
  }

  async function handleDeleteCategory(c: ProductCategory) {
    if (!window.confirm(`Xóa chuyên mục "${c.name}"?`)) return;
    const { error } = await adminRequest('/api/admin/product-categories', 'DELETE', {
      id: c.id,
    });
    if (error) {
      onToast(`Lỗi xóa chuyên mục: ${error}`);
      return;
    }
    onToast(`Đã xóa chuyên mục "${c.name}"`);
    await onRefresh();
  }

  const discountPct =
    oldPrice && Number(oldPrice) > price
      ? Math.round(((Number(oldPrice) - price) / Number(oldPrice)) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif-display text-2xl font-bold text-[#1f2414]">
            Quản Lý Sản Phẩm (Hình Ảnh, Giá &amp; Chuyên Mục)
          </h2>
          <p className="text-xs text-[#7f856f]">
            Bấm trực tiếp vào giá để sửa nhanh, hoặc bấm &ldquo;Sửa ảnh &amp; giá&rdquo; để thay bộ ảnh, mô tả, màu và size
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowCatPanel((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#eee49b] bg-white px-4 py-2 text-xs font-bold text-[#1f2414] hover:bg-[#fffbe0]"
          >
            <FolderPlus className="h-4 w-4 text-[#8c6d00]" />
            Chuyên Mục ({categories.length})
          </button>
          <button
            type="button"
            onClick={openNewProduct}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#f4d618] px-5 py-2 text-xs font-bold text-[#1f2414] hover:bg-[#e5c400]"
          >
            <Plus className="h-4 w-4" /> Thêm Sản Phẩm Mới
          </button>
        </div>
      </div>

      {/* Dynamic Categories Panel */}
      {showCatPanel && (
        <div className="rounded-3xl border border-[#eee49b] bg-[#fefff5] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-[#1f2414]">Quản Lý Chuyên Mục Sản Phẩm</h3>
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
                <span className="text-[#7f856f]">({c.slug})</span>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCatId(c.id);
                    setCatName(c.name);
                    setCatSlug(c.slug);
                    setCatTag(c.tag);
                    setCatDesc(c.description);
                    setCatBannerTheme(c.banner_theme === 'white' ? 'white' : 'lemon');
                    setCatSortOrder(c.sort_order ?? 0);
                  }}
                  className="text-[#8c6d00] font-semibold hover:underline"
                >
                  Sửa
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(c)}
                  className="text-rose-600 hover:underline"
                >
                  Xóa
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSaveCategory}
            className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-[#eee49b]"
          >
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
              value={catTag}
              onChange={(e) => setCatTag(e.target.value)}
              placeholder="Tag ngắn"
              className="rounded-xl border border-[#eee49b] bg-white px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Mô tả ngắn"
              className="rounded-xl border border-[#eee49b] bg-white px-3 py-2 text-xs"
            />
            <select
              value={catBannerTheme}
              onChange={(e) => setCatBannerTheme(e.target.value === 'white' ? 'white' : 'lemon')}
              aria-label="Màu nền thẻ chuyên mục"
              className="rounded-xl border border-[#eee49b] bg-white px-3 py-2 text-xs"
            >
              <option value="lemon">Nền vàng chanh</option>
              <option value="white">Nền trắng</option>
            </select>
            <input
              type="number"
              value={catSortOrder}
              onChange={(e) => setCatSortOrder(Number(e.target.value) || 0)}
              placeholder="Thứ tự"
              title="Thứ tự hiển thị"
              className="rounded-xl border border-[#eee49b] bg-white px-3 py-2 text-xs"
            />
            <div className="flex gap-2 sm:col-span-2 lg:col-span-5">
              <button
                type="submit"
                className="rounded-full bg-[#f4d618] px-5 py-2 text-xs font-bold text-[#1f2414]"
              >
                {editingCatId ? 'Cập nhật chuyên mục' : '+ Thêm chuyên mục'}
              </button>
              {editingCatId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCatId(null);
                    setCatName('');
                    setCatSlug('');
                    setCatTag('');
                    setCatDesc('');
                    setCatBannerTheme('lemon');
                    setCatSortOrder(0);
                  }}
                  className="rounded-full border border-[#eee49b] bg-white px-4 py-2 text-xs"
                >
                  Hủy
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* Search & Category Filter */}
      <div className="flex flex-wrap gap-3 items-center justify-between rounded-2xl border border-[#eee49b] bg-[#fefff5] p-3.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#7f856f]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo tên sản phẩm, chất liệu, slug..."
            className="w-full rounded-full border border-[#eee49b] bg-white pl-9 pr-4 py-1.5 text-sm focus:outline-none"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="rounded-full border border-[#eee49b] bg-white px-4 py-1.5 text-xs font-semibold"
        >
          <option value="all">Tất cả chuyên mục ({products.length})</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Product Editor Form */}
      {showProductForm && (
        <form
          onSubmit={handleSaveProduct}
          className="rounded-3xl border-2 border-[#f4d618] bg-white p-6 space-y-5 shadow-md"
        >
          <div className="flex items-center justify-between border-b border-[#eee49b] pb-3">
            <h3 className="font-serif-display text-xl font-bold text-[#1f2414]">
              {editingProductId ? `Chỉnh sửa: ${name}` : 'Thêm Sản Phẩm Mới'}
            </h3>
            <button
              type="button"
              onClick={() => setShowProductForm(false)}
              className="rounded-full p-1.5 hover:bg-[#fffbe0]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1">Tên sản phẩm *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!editingProductId) setSlug(slugify(e.target.value));
                }}
                placeholder="Áo Dài Cách Tân..."
                className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Đường dẫn URL (Slug) *</label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(slugify(e.target.value))}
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
              <label className="block text-xs font-bold mb-1">Giá bán (VNĐ) *</label>
              <input
                type="number"
                required
                min={0}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3.5 py-2 text-sm font-bold text-[#8c6d00]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">
                Giá gốc (để hiện % giảm)
                {discountPct > 0 && (
                  <span className="text-rose-600 ml-1">(-{discountPct}%)</span>
                )}
              </label>
              <input
                type="number"
                value={oldPrice}
                onChange={(e) => setOldPrice(e.target.value)}
                placeholder="Ví dụ: 1150000"
                className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Nhãn nổi bật (Badge)</label>
              <input
                type="text"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                placeholder="Bán chạy, Mới về, Giới hạn..."
                className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Chất liệu &amp; Điểm nhấn</label>
            <input
              type="text"
              value={fabric}
              onChange={(e) => setFabric(e.target.value)}
              placeholder="Lụa tơ mềm • Thêu hoa mai trắng • Tay lửng"
              className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Mô tả chi tiết sản phẩm</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3.5 py-2 text-sm"
            />
          </div>

          {/* Dynamic Colors & Sizes from Filter Config */}
          <div className="grid md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold mb-2">
                Màu sắc có sẵn (từ cấu hình Bộ lọc)
              </label>
              <div className="flex flex-wrap gap-2">
                {filterConfig.colors.map((c) => {
                  const selected = colors.includes(c.key);
                  return (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() =>
                        setColors((prev) =>
                          selected
                            ? prev.filter((k) => k !== c.key)
                            : [...prev, c.key]
                        )
                      }
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                        selected
                          ? 'border-[#1f2414] bg-[#fffbe0] font-bold'
                          : 'border-[#eee49b] bg-white text-[#7f856f]'
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-[#d8d3b8]"
                        style={{ backgroundColor: c.hex }}
                      />
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-2">Kích cỡ (Size)</label>
              <div className="flex flex-wrap gap-2">
                {filterConfig.sizes.map((sz) => {
                  const selected = sizes.includes(sz);
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() =>
                        setSizes((prev) =>
                          selected ? prev.filter((s) => s !== sz) : [...prev, sz]
                        )
                      }
                      className={`rounded-lg border px-3 py-1 text-xs font-semibold ${
                        selected
                          ? 'border-[#1f2414] bg-[#f4d618]'
                          : 'border-[#eee49b] bg-white text-[#7f856f]'
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Multi-angle Image Gallery Manager */}
          <div className="rounded-2xl border border-[#eee49b] bg-[#fefff5] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-[#1f2414]">
                Bộ Ảnh Sản Phẩm (Upload từ máy, chọn thư viện shop, hoặc dán link)
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = !showLibraryPicker;
                    setShowLibraryPicker(next);
                    if (next) loadUploadedMedia();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#eee49b] bg-white px-3.5 py-1.5 text-xs font-bold text-[#1f2414] hover:bg-[#fffbe0]"
                >
                  <Images className="h-3.5 w-3.5 text-[#8c6d00]" />
                  {showLibraryPicker ? 'Đóng thư viện ảnh' : 'Chọn ảnh có sẵn của shop'}
                </button>
                <ImageUploader
                  folder="products"
                  label="+ Tải ảnh mới từ máy"
                  onUploaded={(url) => {
                    setImages((prev) => [...prev, url]);
                    if (showLibraryPicker) loadUploadedMedia();
                  }}
                />
              </div>
            </div>

            {showLibraryPicker && (
              <div className="rounded-xl border border-[#eee49b] bg-white p-3 space-y-3">
                <div>
                  <span className="block text-[11px] font-bold text-[#8c6d00] mb-2">
                    Ảnh mẫu có sẵn của shop
                  </span>
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                    {BUILTIN_SHOP_IMAGES.map((src) => (
                      <button
                        key={src}
                        type="button"
                        onClick={() => {
                          if (!images.includes(src)) {
                            setImages((prev) => [...prev, src]);
                          }
                        }}
                        className="group relative aspect-square overflow-hidden rounded-lg border border-[#eee49b] hover:ring-2 hover:ring-[#f4d618]"
                        title={`Thêm ${src}`}
                      >
                        <img src={src} alt={src} className="h-full w-full object-cover" />
                        <span className="absolute inset-x-0 bottom-0 bg-black/55 py-0.5 text-[9px] text-white opacity-0 group-hover:opacity-100">
                          + Chọn
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-[#eee49b]">
                  <span className="block text-[11px] font-bold text-[#8c6d00] mb-2">
                    Ảnh đã tải lên Supabase Storage ({uploadedMedia.length})
                  </span>
                  {loadingMedia ? (
                    <p className="text-xs text-[#7f856f]">Đang tải danh sách ảnh...</p>
                  ) : uploadedMedia.length === 0 ? (
                    <p className="text-xs text-[#7f856f]">
                      Chưa có ảnh nào tải lên Supabase Storage.
                    </p>
                  ) : (
                    <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                      {uploadedMedia.map((f) => (
                        <div
                          key={f.path}
                          className="group relative aspect-square overflow-hidden rounded-lg border border-[#eee49b]"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              if (!images.includes(f.url)) {
                                setImages((prev) => [...prev, f.url]);
                              }
                            }}
                            className="h-full w-full"
                            title={`Chọn ${f.name}`}
                          >
                            <img src={f.url} alt={f.name} className="h-full w-full object-cover" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMedia(f.path, f.url)}
                            title="Xóa ảnh khỏi Storage"
                            className="absolute right-1 top-1 rounded-full bg-rose-600 px-1.5 text-[10px] font-bold text-white opacity-0 group-hover:opacity-100"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="text"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                placeholder="Hoặc dán đường dẫn ảnh (/images/... hoặc https://...)"
                className="flex-1 rounded-xl border border-[#eee49b] bg-white px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newImageUrl.trim()) return;
                  setImages((prev) => [...prev, newImageUrl.trim()]);
                  setNewImageUrl('');
                }}
                className="rounded-full border border-[#eee49b] bg-white px-4 py-1.5 text-xs font-bold hover:bg-[#fffbe0]"
              >
                Thêm URL
              </button>
            </div>

            <div className="flex flex-wrap gap-3">
              {images.map((img, idx) => (
                <div
                  key={`${img}-${idx}`}
                  className="relative w-24 rounded-xl border border-[#eee49b] bg-white p-1"
                >
                  <img
                    src={img}
                    alt={`Ảnh ${idx + 1}`}
                    className="h-24 w-full rounded-lg object-cover"
                  />
                  <div className="mt-1 flex items-center justify-between text-[10px]">
                    {idx === 0 ? (
                      <span className="font-bold text-[#8c6d00]">Ảnh chính</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setImages((prev) => [img, ...prev.filter((_, i) => i !== idx)])
                        }
                        className="text-[#8c6d00] underline"
                      >
                        Đặt chính
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-rose-600 font-bold"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Outfit Pairing Picker */}
          <div>
            <label className="block text-xs font-bold mb-2">
              Gợi ý Phối đồ đi kèm (hiển thị dưới trang Chi tiết sản phẩm)
            </label>
            <div className="max-h-36 overflow-y-auto rounded-2xl border border-[#eee49b] bg-[#fefff5] p-3 grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {products
                .filter((other) => other.id !== editingProductId)
                .map((other) => {
                  const checked = pairedIds.includes(other.id);
                  return (
                    <label
                      key={other.id}
                      className="inline-flex items-center gap-2 text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setPairedIds((prev) =>
                            checked
                              ? prev.filter((id) => id !== other.id)
                              : [...prev, other.id]
                          )
                        }
                      />
                      <span className="truncate">{other.name}</span>
                    </label>
                  );
                })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#eee49b]">
            <div className="flex flex-wrap items-center gap-5">
              <label className="inline-flex items-center gap-2 text-xs font-bold">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />
                Hiển thị nổi bật ở Trang Chủ
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-bold">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                Đang mở bán công khai
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-bold">
                Thứ tự:
                <input
                  type="number"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
                  className="w-16 rounded-lg border border-[#eee49b] bg-[#fefff5] px-2 py-1 text-xs"
                />
              </label>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowProductForm(false)}
                className="rounded-full border border-[#eee49b] bg-white px-5 py-2.5 text-xs font-semibold"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={savingProduct}
                className="rounded-full bg-[#f4d618] px-7 py-2.5 text-xs font-bold text-[#1f2414] hover:bg-[#e5c400]"
              >
                {savingProduct ? 'Đang lưu...' : 'Lưu Sản Phẩm'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Products Table with Quick Inline Price Editor */}
      <div className="overflow-x-auto rounded-2xl border border-[#eee49b] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#fffbe0] text-xs font-bold text-[#1f2414] border-b border-[#eee49b]">
            <tr>
              <th className="px-4 py-3">Sản phẩm &amp; Hình ảnh</th>
              <th className="px-4 py-3">Chuyên mục</th>
              <th className="px-4 py-3">Giá bán (Bấm để sửa nhanh)</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#eee49b]">
            {filteredProducts.map((p) => {
              const isEditingQuickPrice = quickPriceId === p.id;
              return (
                <tr key={p.id} className="hover:bg-[#fefff5]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={p.images[0] || '/images/hero-banner.jpg'}
                        alt={p.name}
                        className="h-12 w-10 rounded-lg object-cover border border-[#eee49b] shrink-0"
                      />
                      <div>
                        <strong className="block text-sm text-[#1f2414]">{p.name}</strong>
                        <span className="text-[11px] text-[#7f856f]">
                          {p.images.length} ảnh • /{p.slug}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#535844]">
                    {p.category?.name || '—'}
                  </td>
                  <td className="px-4 py-3">
                    {isEditingQuickPrice ? (
                      <div className="flex items-center gap-1.5">
                        <div className="space-y-1">
                          <input
                            type="number"
                            value={quickPriceVal}
                            onChange={(e) => setQuickPriceVal(e.target.value)}
                            placeholder="Giá bán"
                            className="w-24 rounded-lg border border-[#8c6d00] bg-white px-2 py-1 text-xs font-bold"
                          />
                          <input
                            type="number"
                            value={quickOldPriceVal}
                            onChange={(e) => setQuickOldPriceVal(e.target.value)}
                            placeholder="Giá gốc"
                            className="w-24 rounded-lg border border-[#eee49b] bg-white px-2 py-1 text-[11px]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => saveQuickPrice(p)}
                          className="rounded-full bg-[#f4d618] p-1.5 text-[#1f2414]"
                          title="Lưu giá"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuickPriceId(null)}
                          className="rounded-full border border-[#eee49b] p-1.5 text-[#7f856f]"
                          title="Hủy"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setQuickPriceId(p.id);
                          setQuickPriceVal(String(p.price));
                          setQuickOldPriceVal(p.old_price ? String(p.old_price) : '');
                        }}
                        className="text-left group"
                        title="Bấm để sửa giá nhanh"
                      >
                        <strong className="text-xs text-[#8c6d00] group-hover:underline">
                          {formatVND(p.price)} ✎
                        </strong>
                        {p.old_price && (
                          <span className="block text-[11px] text-[#7f856f] line-through">
                            {formatVND(p.old_price)}
                          </span>
                        )}
                      </button>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleProductFlag(p, 'is_active')}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          p.is_active
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {p.is_active ? (
                          <Eye className="h-3 w-3" />
                        ) : (
                          <EyeOff className="h-3 w-3" />
                        )}
                        {p.is_active ? 'Đang bán' : 'Đang ẩn'}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleProductFlag(p, 'is_featured')}
                        title="Ghim nổi bật trang chủ"
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          p.is_featured
                            ? 'bg-[#f4d618] text-[#1f2414]'
                            : 'bg-[#fefff5] border border-[#eee49b] text-[#7f856f]'
                        }`}
                      >
                        <Star className="h-3 w-3" />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditProduct(p)}
                        className="rounded-full border border-[#eee49b] bg-[#fffbe0] px-3 py-1 text-xs font-bold hover:bg-[#f4d618]"
                      >
                        <Edit3 className="inline h-3 w-3 mr-1" />
                        Sửa ảnh &amp; giá
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicate(p)}
                        title="Nhân bản nhanh"
                        className="rounded-full border border-[#eee49b] px-2.5 py-1 text-xs hover:bg-[#fffbe0]"
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p)}
                        className="rounded-full border border-rose-200 px-2.5 py-1 text-xs text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
