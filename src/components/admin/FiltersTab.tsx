'use client';

import React, { useEffect, useState } from 'react';
import { Plus, RotateCcw, Save, SlidersHorizontal, Trash2 } from 'lucide-react';
import {
  DEFAULT_FILTER_CONFIG,
  type FilterConfig,
} from '@/types/database';
import { slugify } from '@/lib/format';
import { adminRequest } from '@/lib/admin-client';

interface FiltersTabProps {
  filterConfig: FilterConfig;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function FiltersTab({
  filterConfig,
  onRefresh,
  onToast,
}: FiltersTabProps) {
  const [config, setConfig] = useState<FilterConfig>(filterConfig);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setConfig(filterConfig);
  }, [filterConfig]);

  // Add color form
  const [newColorLabel, setNewColorLabel] = useState('');
  const [newColorHex, setNewColorHex] = useState('#e8a2b8');

  // Add price range form
  const [newRangeLabel, setNewRangeLabel] = useState('');
  const [newRangeMin, setNewRangeMin] = useState('0');
  const [newRangeMax, setNewRangeMax] = useState('');

  // Add size form
  const [newSize, setNewSize] = useState('');

  async function saveConfig(nextConfig: FilterConfig) {
    setSaving(true);
    try {
      const { error } = await adminRequest('/api/admin/settings', 'PATCH', {
        filter_config: nextConfig,
      });

      if (error) {
        onToast(`Lỗi lưu bộ lọc: ${error}`);
        return;
      }
      onToast('Đã cập nhật Thanh công cụ Bộ lọc trên trang Sản phẩm!');
      await onRefresh();
    } finally {
      setSaving(false);
    }
  }

  function handleAddColor() {
    const label = newColorLabel.trim();
    if (!label) return;
    const key = slugify(label);
    if (!key || config.colors.some((c) => c.key === key)) {
      onToast('Màu này đã tồn tại trong bộ lọc.');
      return;
    }
    setConfig({
      ...config,
      colors: [...config.colors, { key, label, hex: newColorHex }],
    });
    setNewColorLabel('');
  }

  function handleAddPriceRange() {
    const label = newRangeLabel.trim();
    if (!label) return;
    const min = Math.max(0, Number(newRangeMin) || 0);
    const max = newRangeMax.trim() === '' ? null : Math.max(min, Number(newRangeMax) || 0);
    const id = slugify(label) || `range-${Date.now()}`;
    setConfig({
      ...config,
      price_ranges: [...config.price_ranges, { id, label, min, max }],
    });
    setNewRangeLabel('');
    setNewRangeMin('0');
    setNewRangeMax('');
  }

  function handleAddSize() {
    const sz = newSize.trim();
    if (!sz) return;
    if (config.sizes.includes(sz)) {
      onToast('Size này đã có sẵn.');
      return;
    }
    setConfig({ ...config, sizes: [...config.sizes, sz] });
    setNewSize('');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif-display text-2xl font-bold text-[#1f2414]">
            Chỉnh Sửa Thanh Công Cụ Bộ Lọc
          </h2>
          <p className="text-xs text-[#7f856f]">
            Bật/tắt các khối lọc, thêm/sửa màu sắc, khoảng giá và kích cỡ hiển thị tại trang Sản phẩm
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setConfig(DEFAULT_FILTER_CONFIG)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#eee49b] bg-white px-4 py-2 text-xs font-bold text-[#535844] hover:bg-[#fffbe0]"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Khôi phục mặc định
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => saveConfig(config)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#f4d618] px-6 py-2 text-xs font-bold text-[#1f2414] hover:bg-[#e5c400] disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Đang lưu...' : 'Lưu Cấu Hình Bộ Lọc'}
          </button>
        </div>
      </div>

      {/* Section Visibility Toggles */}
      <div className="rounded-3xl border border-[#eee49b] bg-white p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-[#8c6d00] uppercase tracking-wider">
          <SlidersHorizontal className="h-4 w-4" />
          1. Bật / Tắt Các Mục Trên Thanh Bộ Lọc
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            { key: 'show_search', label: 'Ô tìm kiếm từ khóa trong bộ lọc' },
            { key: 'show_categories', label: 'Lọc theo Chuyên mục sản phẩm' },
            { key: 'show_colors', label: 'Lọc theo Màu sắc trang phục' },
            { key: 'show_price_ranges', label: 'Lọc theo Mức giá (Khoảng giá)' },
            { key: 'show_sizes', label: 'Lọc theo Kích cỡ (Size)' },
            { key: 'show_sort', label: 'Thanh Sắp xếp (Nổi bật / Giá)' },
          ].map((item) => {
            const k = item.key as keyof Pick<
              FilterConfig,
              | 'show_search'
              | 'show_categories'
              | 'show_colors'
              | 'show_price_ranges'
              | 'show_sizes'
              | 'show_sort'
            >;
            return (
              <label
                key={item.key}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#eee49b] bg-[#fefff5] px-4 py-3 text-xs font-semibold cursor-pointer"
              >
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(config[k])}
                  onChange={(e) => setConfig({ ...config, [k]: e.target.checked })}
                  className="h-4 w-4 accent-[#8c6d00]"
                />
              </label>
            );
          })}
        </div>
      </div>

      {/* Color Swatches Editor */}
      <div className="rounded-3xl border border-[#eee49b] bg-white p-6 space-y-4">
        <h3 className="text-sm font-bold text-[#8c6d00] uppercase tracking-wider">
          2. Danh Sách Màu Sắc Bộ Lọc (Đồng Bộ Với Form Sản Phẩm)
        </h3>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {config.colors.map((c, idx) => (
            <div
              key={c.key}
              className="flex items-center gap-2 rounded-2xl border border-[#eee49b] bg-[#fefff5] p-2.5"
            >
              <input
                type="color"
                value={c.hex}
                onChange={(e) => {
                  const next = [...config.colors];
                  next[idx] = { ...next[idx], hex: e.target.value };
                  setConfig({ ...config, colors: next });
                }}
                className="h-7 w-7 cursor-pointer rounded-full border border-[#d8d3b8] bg-transparent p-0 shrink-0"
              />
              <input
                type="text"
                value={c.label}
                onChange={(e) => {
                  const next = [...config.colors];
                  next[idx] = { ...next[idx], label: e.target.value };
                  setConfig({ ...config, colors: next });
                }}
                className="flex-1 min-w-0 rounded-lg border border-[#eee49b] bg-white px-2 py-1 text-xs font-medium"
              />
              <button
                type="button"
                onClick={() =>
                  setConfig({
                    ...config,
                    colors: config.colors.filter((_, i) => i !== idx),
                  })
                }
                className="text-rose-600 p-1 hover:bg-rose-50 rounded-full"
                title="Xóa màu"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#eee49b]">
          <input
            type="color"
            value={newColorHex}
            onChange={(e) => setNewColorHex(e.target.value)}
            className="h-9 w-9 cursor-pointer rounded-full border border-[#eee49b] bg-white p-0.5"
          />
          <input
            type="text"
            value={newColorLabel}
            onChange={(e) => setNewColorLabel(e.target.value)}
            placeholder="Tên màu mới (VD: Xanh dương, Be kem...)"
            className="flex-1 min-w-[200px] rounded-xl border border-[#eee49b] bg-[#fefff5] px-3.5 py-2 text-xs"
          />
          <button
            type="button"
            onClick={handleAddColor}
            className="inline-flex items-center gap-1 rounded-full bg-[#fffbe0] border border-[#eee49b] px-4 py-2 text-xs font-bold hover:bg-[#f4d618]"
          >
            <Plus className="h-3.5 w-3.5" /> Thêm màu mới
          </button>
        </div>
      </div>

      {/* Price Ranges Editor */}
      <div className="rounded-3xl border border-[#eee49b] bg-white p-6 space-y-4">
        <h3 className="text-sm font-bold text-[#8c6d00] uppercase tracking-wider">
          3. Các Mốc Lọc Theo Giá (VNĐ)
        </h3>

        <div className="space-y-2.5">
          {config.price_ranges.map((range, idx) => (
            <div
              key={range.id}
              className="grid sm:grid-cols-12 gap-2 items-center rounded-2xl border border-[#eee49b] bg-[#fefff5] p-3"
            >
              <input
                type="text"
                value={range.label}
                onChange={(e) => {
                  const next = [...config.price_ranges];
                  next[idx] = { ...next[idx], label: e.target.value };
                  setConfig({ ...config, price_ranges: next });
                }}
                placeholder="Nhãn hiển thị"
                className="sm:col-span-5 rounded-xl border border-[#eee49b] bg-white px-3 py-1.5 text-xs font-medium"
              />
              <input
                type="number"
                value={range.min}
                onChange={(e) => {
                  const next = [...config.price_ranges];
                  next[idx] = { ...next[idx], min: Number(e.target.value) || 0 };
                  setConfig({ ...config, price_ranges: next });
                }}
                placeholder="Từ (VNĐ)"
                className="sm:col-span-3 rounded-xl border border-[#eee49b] bg-white px-3 py-1.5 text-xs"
              />
              <input
                type="number"
                value={range.max ?? ''}
                onChange={(e) => {
                  const next = [...config.price_ranges];
                  next[idx] = {
                    ...next[idx],
                    max: e.target.value === '' ? null : Number(e.target.value),
                  };
                  setConfig({ ...config, price_ranges: next });
                }}
                placeholder="Đến (trống = không giới hạn)"
                className="sm:col-span-3 rounded-xl border border-[#eee49b] bg-white px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setConfig({
                    ...config,
                    price_ranges: config.price_ranges.filter((_, i) => i !== idx),
                  })
                }
                className="sm:col-span-1 justify-self-end rounded-full border border-rose-200 p-1.5 text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="grid sm:grid-cols-12 gap-2 pt-2 border-t border-[#eee49b]">
          <input
            type="text"
            value={newRangeLabel}
            onChange={(e) => setNewRangeLabel(e.target.value)}
            placeholder="Tên mốc giá mới (VD: 300k – 700k)"
            className="sm:col-span-5 rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-xs"
          />
          <input
            type="number"
            value={newRangeMin}
            onChange={(e) => setNewRangeMin(e.target.value)}
            placeholder="Giá từ"
            className="sm:col-span-2 rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-xs"
          />
          <input
            type="number"
            value={newRangeMax}
            onChange={(e) => setNewRangeMax(e.target.value)}
            placeholder="Đến (tùy chọn)"
            className="sm:col-span-3 rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-xs"
          />
          <button
            type="button"
            onClick={handleAddPriceRange}
            className="sm:col-span-2 rounded-full bg-[#fffbe0] border border-[#eee49b] px-3 py-2 text-xs font-bold hover:bg-[#f4d618]"
          >
            + Thêm mốc
          </button>
        </div>
      </div>

      {/* Sizes Editor */}
      <div className="rounded-3xl border border-[#eee49b] bg-white p-6 space-y-4">
        <h3 className="text-sm font-bold text-[#8c6d00] uppercase tracking-wider">
          4. Danh Sách Kích Cỡ (Size)
        </h3>

        <div className="flex flex-wrap gap-2">
          {config.sizes.map((sz, idx) => (
            <span
              key={sz}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#eee49b] bg-[#fefff5] px-3.5 py-1 text-xs font-bold"
            >
              {sz}
              <button
                type="button"
                onClick={() =>
                  setConfig({
                    ...config,
                    sizes: config.sizes.filter((_, i) => i !== idx),
                  })
                }
                className="text-rose-600 hover:underline"
              >
                ✕
              </button>
            </span>
          ))}
        </div>

        <div className="flex gap-2 pt-2 border-t border-[#eee49b] max-w-md">
          <input
            type="text"
            value={newSize}
            onChange={(e) => setNewSize(e.target.value)}
            placeholder="Thêm size (VD: XXL, Cho bé 2-4 tuổi...)"
            className="flex-1 rounded-xl border border-[#eee49b] bg-[#fefff5] px-3.5 py-2 text-xs"
          />
          <button
            type="button"
            onClick={handleAddSize}
            className="rounded-full bg-[#fffbe0] border border-[#eee49b] px-4 py-2 text-xs font-bold hover:bg-[#f4d618]"
          >
            + Thêm size
          </button>
        </div>
      </div>
    </div>
  );
}
