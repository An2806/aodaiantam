'use client';

import React, { useState } from 'react';
import { Plus, Trash2, Edit3, Tag } from 'lucide-react';
import type { Coupon } from '@/types/database';
import { formatDateVN, formatVND } from '@/lib/format';
import { adminRequest } from '@/lib/admin-client';

interface CouponsTabProps {
  coupons: Coupon[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function CouponsTab({ coupons, onRefresh, onToast }: CouponsTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>('percent');
  const [discountValue, setDiscountValue] = useState(10);
  const [minOrderAmount, setMinOrderAmount] = useState(500000);
  const [maxDiscountAmount, setMaxDiscountAmount] = useState<string>('150000');
  const [usageLimit, setUsageLimit] = useState<string>('200');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [isFeatured, setIsFeatured] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  function openNew() {
    setEditingId(null);
    setCode('');
    setTitle('');
    setDescription('');
    setDiscountType('percent');
    setDiscountValue(10);
    setMinOrderAmount(500000);
    setMaxDiscountAmount('150000');
    setUsageLimit('200');
    setStartsAt('');
    setEndsAt('');
    setIsFeatured(true);
    setIsActive(true);
    setShowForm(true);
  }

  function openEdit(c: Coupon) {
    setEditingId(c.id);
    setCode(c.code);
    setTitle(c.title);
    setDescription(c.description);
    setDiscountType(c.discount_type);
    setDiscountValue(c.discount_value);
    setMinOrderAmount(c.min_order_amount);
    setMaxDiscountAmount(c.max_discount_amount ? String(c.max_discount_amount) : '');
    setUsageLimit(c.usage_limit ? String(c.usage_limit) : '');
    setStartsAt(c.starts_at ? c.starts_at.slice(0, 10) : '');
    setEndsAt(c.ends_at ? c.ends_at.slice(0, 10) : '');
    setIsFeatured(c.is_featured);
    setIsActive(c.is_active);
    setShowForm(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const numericVal = Number(discountValue) || 1;
    if (discountType === 'percent' && (numericVal < 1 || numericVal > 100)) {
      onToast('Giảm theo % phải nằm trong khoảng từ 1% đến 100%.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        code: code.trim().toUpperCase(),
        title: title.trim(),
        description: description.trim(),
        discount_type: discountType,
        discount_value: Math.max(1, numericVal),
        min_order_amount: Math.max(0, Number(minOrderAmount) || 0),
        max_discount_amount: maxDiscountAmount ? Math.max(0, Number(maxDiscountAmount)) : null,
        usage_limit: usageLimit ? Math.max(1, Number(usageLimit)) : null,
        starts_at: startsAt ? new Date(`${startsAt}T00:00:00`).toISOString() : null,
        ends_at: endsAt ? new Date(`${endsAt}T23:59:59`).toISOString() : null,
        is_featured: isFeatured,
        is_active: isActive,
      };

      const res = editingId
        ? await adminRequest('/api/admin/coupons', 'PATCH', {
            id: editingId,
            ...payload,
          })
        : await adminRequest('/api/admin/coupons', 'POST', payload);

      if (res.error) {
        onToast(`Lỗi: ${res.error}`);
        return;
      }

      onToast(editingId ? 'Đã cập nhật mã giảm giá!' : 'Đã thêm mã giảm giá mới!');
      setShowForm(false);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(c: Coupon) {
    const { error } = await adminRequest('/api/admin/coupons', 'PATCH', {
      id: c.id,
      is_active: !c.is_active,
    });
    if (error) {
      onToast(`Lỗi: ${error}`);
      return;
    }
    onToast(c.is_active ? `Đã tắt mã ${c.code}` : `Đã kích hoạt mã ${c.code}`);
    await onRefresh();
  }

  async function handleDelete(c: Coupon) {
    if (!window.confirm(`Xóa mã giảm giá ${c.code}?`)) return;
    const { error } = await adminRequest('/api/admin/coupons', 'DELETE', { id: c.id });
    if (error) {
      onToast(`Lỗi xóa mã: ${error}`);
      return;
    }
    onToast(`Đã xóa mã ${c.code}`);
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif-display text-2xl font-bold text-[#1f2414]">
            Mã Giảm Giá (Đợt Sale Hàng Tháng)
          </h2>
          <p className="text-xs text-[#7f856f]">
            Các mã đang bật sẽ hiển thị trên Trang Sản Phẩm để khách hàng sao chép &amp; áp dụng
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#f4d618] px-5 py-2.5 text-xs font-bold text-[#1f2414] hover:bg-[#e5c400]"
        >
          <Plus className="h-4 w-4" /> Tạo Mã Sale Mới
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="rounded-3xl border border-[#eee49b] bg-[#fefff5] p-6 space-y-4"
        >
          <h3 className="font-bold text-base text-[#1f2414]">
            {editingId ? `Sửa mã ${code}` : 'Thêm Mã Giảm Giá Mới'}
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1">Mã Code (viết liền) *</label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="VD: SALE12, TET2026"
                className="w-full rounded-xl border border-[#eee49b] bg-white px-3.5 py-2 text-sm uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Tiêu đề hiển thị *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Sale Tháng 12 • Giảm 15%"
                className="w-full rounded-xl border border-[#eee49b] bg-white px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Ngày bắt đầu</label>
              <input
                type="date"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                className="w-full rounded-xl border border-[#eee49b] bg-white px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Hạn sử dụng</label>
              <input
                type="date"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                className="w-full rounded-xl border border-[#eee49b] bg-white px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Loại giảm giá</label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as 'percent' | 'fixed')}
                className="w-full rounded-xl border border-[#eee49b] bg-white px-3.5 py-2 text-sm"
              >
                <option value="percent">Theo phần trăm (%)</option>
                <option value="fixed">Số tiền cố định (VNĐ)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">
                Giá trị giảm ({discountType === 'percent' ? '%' : 'VNĐ'}) *
              </label>
              <input
                type="number"
                required
                min={1}
                value={discountValue}
                onChange={(e) => setDiscountValue(Number(e.target.value))}
                className="w-full rounded-xl border border-[#eee49b] bg-white px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Đơn tối thiểu (VNĐ)</label>
              <input
                type="number"
                min={0}
                value={minOrderAmount}
                onChange={(e) => setMinOrderAmount(Number(e.target.value))}
                className="w-full rounded-xl border border-[#eee49b] bg-white px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">
                Giảm tối đa (VNĐ, nếu là %)
              </label>
              <input
                type="number"
                value={maxDiscountAmount}
                onChange={(e) => setMaxDiscountAmount(e.target.value)}
                placeholder="Để trống nếu không giới hạn"
                className="w-full rounded-xl border border-[#eee49b] bg-white px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Giới hạn lượt dùng</label>
              <input
                type="number"
                value={usageLimit}
                onChange={(e) => setUsageLimit(e.target.value)}
                placeholder="VD: 200"
                className="w-full rounded-xl border border-[#eee49b] bg-white px-3.5 py-2 text-sm"
              />
            </div>
            <div className="flex items-center gap-4 pt-5">
              <label className="inline-flex items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />
                Hiện ở banner Sản phẩm
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                Kích hoạt
              </label>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Mô tả chi tiết</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Điều kiện áp dụng..."
              className="w-full rounded-xl border border-[#eee49b] bg-white px-3.5 py-2 text-sm"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-[#f4d618] px-6 py-2 text-xs font-bold text-[#1f2414]"
            >
              {saving ? 'Đang lưu...' : 'Lưu Mã Giảm Giá'}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-full border border-[#eee49b] bg-white px-5 py-2 text-xs font-semibold text-[#535844]"
            >
              Hủy
            </button>
          </div>
        </form>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {coupons.map((c) => (
          <div
            key={c.id}
            className="rounded-2xl border border-[#eee49b] bg-white p-5 flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fffbe0] border border-[#eee49b] px-3 py-1 text-xs font-bold text-[#8c6d00]">
                  <Tag className="h-3.5 w-3.5" /> {c.code}
                </span>
                <button
                  type="button"
                  onClick={() => toggleActive(c)}
                  className={`rounded-full px-3 py-0.5 text-[11px] font-bold ${
                    c.is_active
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {c.is_active ? 'Đang bật' : 'Đã tắt'}
                </button>
              </div>
              <h3 className="mt-2 font-bold text-sm text-[#1f2414]">{c.title}</h3>
              <p className="mt-1 text-xs text-[#535844]">{c.description}</p>
              <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-[#7f856f]">
                <span>
                  Giảm:{' '}
                  <strong className="text-[#8c6d00]">
                    {c.discount_type === 'percent'
                      ? `${c.discount_value}%`
                      : formatVND(c.discount_value)}
                  </strong>
                </span>
                <span>Đơn tối thiểu: {formatVND(c.min_order_amount)}</span>
                <span>
                  Đã dùng: {c.used_count}
                  {c.usage_limit ? `/${c.usage_limit}` : ''}
                </span>
                {c.ends_at && <span>HSD: {formatDateVN(c.ends_at)}</span>}
              </div>
            </div>

            <div className="pt-3 border-t border-[#eee49b] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => openEdit(c)}
                className="inline-flex items-center gap-1 rounded-full border border-[#eee49b] px-3 py-1 text-xs font-semibold hover:bg-[#fffbe0]"
              >
                <Edit3 className="h-3.5 w-3.5" /> Sửa
              </button>
              <button
                type="button"
                onClick={() => handleDelete(c)}
                className="inline-flex items-center gap-1 rounded-full border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Xóa
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
