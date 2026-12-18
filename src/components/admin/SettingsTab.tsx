'use client';

import React, { useEffect, useState } from 'react';
import { Plus, QrCode, Save, Trash2, Truck } from 'lucide-react';
import type { SiteSettings } from '@/types/database';
import { buildVietQrUrl, formatVND } from '@/lib/format';
import { adminRequest } from '@/lib/admin-client';
import { ImageUploader } from '@/components/admin/ImageUploader';

const POPULAR_VN_BANKS = [
  { bin: '970422', name: 'MB Bank' },
  { bin: '970436', name: 'Vietcombank' },
  { bin: '970407', name: 'Techcombank' },
  { bin: '970415', name: 'VietinBank' },
  { bin: '970418', name: 'BIDV' },
  { bin: '970416', name: 'ACB' },
  { bin: '970432', name: 'VPBank' },
  { bin: '970423', name: 'TPBank' },
  { bin: '970405', name: 'Agribank' },
  { bin: '970403', name: 'Sacombank' },
];

interface SettingsTabProps {
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function SettingsTab({
  settings,
  onRefresh,
  onToast,
}: SettingsTabProps) {
  const [form, setForm] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const { data, error } = await adminRequest<{ warning?: string }>(
        '/api/admin/settings',
        'PATCH',
        {
          brand_name: form.brand_name,
          brand_tagline: form.brand_tagline,
          announcement_text: form.announcement_text,
          phone: form.phone,
          phone_display: form.phone_display,
          address: form.address,
          opening_hours: form.opening_hours,
          map_embed_url: form.map_embed_url,
          hero_pill: form.hero_pill,
          hero_title: form.hero_title,
          hero_highlight: form.hero_highlight,
          hero_desc: form.hero_desc,
          hero_image: form.hero_image,
          about_kicker: form.about_kicker,
          about_title: form.about_title,
          about_paragraphs: form.about_paragraphs,
          about_highlights: form.about_highlights,
          size_guide: form.size_guide,
          testimonials: form.testimonials,
          free_ship_threshold: Math.max(0, Number(form.free_ship_threshold) || 0),
          shipping_fee: Math.max(0, Number(form.shipping_fee) || 0),
          bank_name: form.bank_name.trim(),
          bank_bin: form.bank_bin.trim(),
          bank_account_number: form.bank_account_number.trim(),
          bank_account_name: form.bank_account_name.trim(),
        }
      );

      if (error) {
        onToast(`Lỗi lưu cài đặt: ${error}`);
        return;
      }

      onToast(data?.warning || 'Đã lưu cài đặt nội dung Trang Chủ & Liên Hệ!');
      await onRefresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif-display text-2xl font-bold text-[#1f2414]">
            Cài Đặt Nội Dung Trang Chủ &amp; Thông Tin Shop
          </h2>
          <p className="text-xs text-[#7f856f]">
            Chỉnh sửa trực tiếp Hero, Giới thiệu, Bảng size, Đánh giá &amp; Thông tin liên hệ
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-[#f4d618] px-6 py-2.5 text-xs font-bold text-[#1f2414] hover:bg-[#e5c400] disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Đang lưu...' : 'Lưu Tất Cả Thay Đổi'}
        </button>
      </div>

      {/* Brand & Contact */}
      <div className="rounded-3xl border border-[#eee49b] bg-white p-6 space-y-4">
        <h3 className="font-bold text-sm text-[#8c6d00] uppercase tracking-wider">
          1. Thương hiệu &amp; Liên hệ
        </h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold mb-1">Tên thương hiệu</label>
            <input
              type="text"
              value={form.brand_name}
              onChange={(e) => setForm({ ...form, brand_name: e.target.value })}
              className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Tagline dưới logo</label>
            <input
              type="text"
              value={form.brand_tagline}
              onChange={(e) => setForm({ ...form, brand_tagline: e.target.value })}
              className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Giờ mở cửa</label>
            <input
              type="text"
              value={form.opening_hours}
              onChange={(e) => setForm({ ...form, opening_hours: e.target.value })}
              className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">SĐT (gọi trực tiếp)</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">SĐT hiển thị</label>
            <input
              type="text"
              value={form.phone_display}
              onChange={(e) => setForm({ ...form, phone_display: e.target.value })}
              className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Địa chỉ</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">Thanh thông báo đầu trang</label>
          <input
            type="text"
            value={form.announcement_text}
            onChange={(e) => setForm({ ...form, announcement_text: e.target.value })}
            className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">
            Link nhúng Google Maps (hiển thị tại trang Liên hệ)
          </label>
          <input
            type="url"
            value={form.map_embed_url}
            onChange={(e) => setForm({ ...form, map_embed_url: e.target.value })}
            placeholder="https://www.google.com/maps?q=...&output=embed"
            className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-sm"
          />
        </div>
      </div>

      {/* Hero Section */}
      <div className="rounded-3xl border border-[#eee49b] bg-white p-6 space-y-4">
        <h3 className="font-bold text-sm text-[#8c6d00] uppercase tracking-wider">
          2. Banner Đầu Trang Chủ (Hero)
        </h3>
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold mb-1">Nhãn nhỏ (Pill)</label>
            <input
              type="text"
              value={form.hero_pill}
              onChange={(e) => setForm({ ...form, hero_pill: e.target.value })}
              className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Tiêu đề chính dòng 1</label>
            <input
              type="text"
              value={form.hero_title}
              onChange={(e) => setForm({ ...form, hero_title: e.target.value })}
              className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Tiêu đề nhấn dòng 2</label>
            <input
              type="text"
              value={form.hero_highlight}
              onChange={(e) => setForm({ ...form, hero_highlight: e.target.value })}
              className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">Đoạn giới thiệu Hero</label>
          <textarea
            rows={3}
            value={form.hero_desc}
            onChange={(e) => setForm({ ...form, hero_desc: e.target.value })}
            className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-sm"
          />
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <img
            src={form.hero_image || '/images/hero-banner.jpg'}
            alt="Hero"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = '/images/hero-banner.jpg';
            }}
            className="h-20 w-16 rounded-xl object-cover border border-[#eee49b]"
          />
          <input
            type="text"
            value={form.hero_image}
            onChange={(e) => setForm({ ...form, hero_image: e.target.value })}
            className="flex-1 min-w-[200px] rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-xs"
          />
          <ImageUploader
            folder="hero"
            label="Đổi ảnh Hero"
            onUploaded={(url) => setForm({ ...form, hero_image: url })}
          />
        </div>
      </div>

      {/* Merged About Section */}
      <div className="rounded-3xl border border-[#eee49b] bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm text-[#8c6d00] uppercase tracking-wider">
            3. Phần Giới Thiệu Trên Trang Chủ
          </h3>
          <button
            type="button"
            onClick={() =>
              setForm({
                ...form,
                about_paragraphs: [...form.about_paragraphs, 'Đoạn giới thiệu mới...'],
              })
            }
            className="inline-flex items-center gap-1 rounded-full border border-[#eee49b] px-3 py-1 text-xs font-bold hover:bg-[#fffbe0]"
          >
            <Plus className="h-3.5 w-3.5" /> Thêm đoạn
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold mb-1">Tiêu đề nhỏ</label>
            <input
              type="text"
              value={form.about_kicker}
              onChange={(e) => setForm({ ...form, about_kicker: e.target.value })}
              className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Tiêu đề lớn</label>
            <input
              type="text"
              value={form.about_title}
              onChange={(e) => setForm({ ...form, about_title: e.target.value })}
              className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="space-y-2.5">
          {form.about_paragraphs.map((para, idx) => (
            <div key={idx} className="flex gap-2 items-start">
              <textarea
                rows={2}
                value={para}
                onChange={(e) => {
                  const next = [...form.about_paragraphs];
                  next[idx] = e.target.value;
                  setForm({ ...form, about_paragraphs: next });
                }}
                className="flex-1 rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    about_paragraphs: form.about_paragraphs.filter((_, i) => i !== idx),
                  })
                }
                className="rounded-full border border-rose-200 p-2 text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        {/* About Highlights Editor */}
        <div className="pt-3 border-t border-[#eee49b] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#1f2414]">
              Các ô điểm nổi bật dưới phần Giới thiệu
            </span>
            <button
              type="button"
              onClick={() =>
                setForm({
                  ...form,
                  about_highlights: [
                    ...form.about_highlights,
                    { title: 'Điểm nổi bật mới', desc: 'Mô tả ngắn...' },
                  ],
                })
              }
              className="inline-flex items-center gap-1 rounded-full border border-[#eee49b] px-3 py-1 text-xs font-bold hover:bg-[#fffbe0]"
            >
              <Plus className="h-3.5 w-3.5" /> Thêm ô nổi bật
            </button>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {form.about_highlights.map((hl, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-[#eee49b] bg-[#fefff5] p-3 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={hl.title}
                    onChange={(e) => {
                      const next = [...form.about_highlights];
                      next[idx] = { ...next[idx], title: e.target.value };
                      setForm({ ...form, about_highlights: next });
                    }}
                    placeholder="Tiêu đề"
                    className="flex-1 rounded-lg border border-[#eee49b] bg-white px-2.5 py-1.5 text-xs font-bold"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        about_highlights: form.about_highlights.filter((_, i) => i !== idx),
                      })
                    }
                    className="rounded-full border border-rose-200 p-1 text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={hl.desc}
                  onChange={(e) => {
                    const next = [...form.about_highlights];
                    next[idx] = { ...next[idx], desc: e.target.value };
                    setForm({ ...form, about_highlights: next });
                  }}
                  placeholder="Mô tả chi tiết"
                  className="w-full rounded-lg border border-[#eee49b] bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Size Guide Table Editor */}
      <div className="rounded-3xl border border-[#eee49b] bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm text-[#8c6d00] uppercase tracking-wider">
            4. Bảng Quy Đổi Size
          </h3>
          <button
            type="button"
            onClick={() =>
              setForm({
                ...form,
                size_guide: [
                  ...form.size_guide,
                  { size: 'XXL', weight: '67 – 72 kg', bust: '101 – 106', waist: '83 – 88', hip: '107 – 112' },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-full border border-[#eee49b] px-3 py-1 text-xs font-bold hover:bg-[#fffbe0]"
          >
            <Plus className="h-3.5 w-3.5" /> Thêm dòng size
          </button>
        </div>

        <div className="space-y-2">
          {form.size_guide.map((row, idx) => (
            <div key={idx} className="grid grid-cols-6 gap-2 items-center">
              <input
                type="text"
                value={row.size}
                onChange={(e) => {
                  const next = [...form.size_guide];
                  next[idx] = { ...next[idx], size: e.target.value };
                  setForm({ ...form, size_guide: next });
                }}
                placeholder="Size"
                className="rounded-lg border border-[#eee49b] bg-[#fefff5] px-2.5 py-1.5 text-xs font-bold"
              />
              <input
                type="text"
                value={row.weight}
                onChange={(e) => {
                  const next = [...form.size_guide];
                  next[idx] = { ...next[idx], weight: e.target.value };
                  setForm({ ...form, size_guide: next });
                }}
                placeholder="Cân nặng"
                className="rounded-lg border border-[#eee49b] bg-[#fefff5] px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={row.bust}
                onChange={(e) => {
                  const next = [...form.size_guide];
                  next[idx] = { ...next[idx], bust: e.target.value };
                  setForm({ ...form, size_guide: next });
                }}
                placeholder="Ngực"
                className="rounded-lg border border-[#eee49b] bg-[#fefff5] px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={row.waist}
                onChange={(e) => {
                  const next = [...form.size_guide];
                  next[idx] = { ...next[idx], waist: e.target.value };
                  setForm({ ...form, size_guide: next });
                }}
                placeholder="Eo"
                className="rounded-lg border border-[#eee49b] bg-[#fefff5] px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={row.hip}
                onChange={(e) => {
                  const next = [...form.size_guide];
                  next[idx] = { ...next[idx], hip: e.target.value };
                  setForm({ ...form, size_guide: next });
                }}
                placeholder="Mông"
                className="rounded-lg border border-[#eee49b] bg-[#fefff5] px-2.5 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    size_guide: form.size_guide.filter((_, i) => i !== idx),
                  })
                }
                className="justify-self-end rounded-full border border-rose-200 p-1.5 text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Customer Testimonials Editor */}
      <div className="rounded-3xl border border-[#eee49b] bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm text-[#8c6d00] uppercase tracking-wider">
            5. Cảm Nhận Khách Hàng Trên Trang Chủ
          </h3>
          <button
            type="button"
            onClick={() =>
              setForm({
                ...form,
                testimonials: [
                  ...form.testimonials,
                  {
                    name: 'Khách hàng mới',
                    location: 'Hà Nội',
                    quote: 'Áo dài mặc rất vừa vặn và thoáng mát...',
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-full border border-[#eee49b] px-3 py-1 text-xs font-bold hover:bg-[#fffbe0]"
          >
            <Plus className="h-3.5 w-3.5" /> Thêm đánh giá
          </button>
        </div>

        {form.testimonials.length === 0 ? (
          <p className="text-xs text-[#7f856f]">
            Chưa có đánh giá nào. Bấm &ldquo;Thêm đánh giá&rdquo; để hiển thị mục Cảm nhận khách hàng trên Trang chủ.
          </p>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {form.testimonials.map((t, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-[#eee49b] bg-[#fefff5] p-4 space-y-2.5"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={t.name}
                    onChange={(e) => {
                      const next = [...form.testimonials];
                      next[idx] = { ...next[idx], name: e.target.value };
                      setForm({ ...form, testimonials: next });
                    }}
                    placeholder="Tên khách hàng"
                    className="flex-1 rounded-lg border border-[#eee49b] bg-white px-2.5 py-1.5 text-xs font-bold"
                  />
                  <input
                    type="text"
                    value={t.location}
                    onChange={(e) => {
                      const next = [...form.testimonials];
                      next[idx] = { ...next[idx], location: e.target.value };
                      setForm({ ...form, testimonials: next });
                    }}
                    placeholder="Khu vực / Ghi chú"
                    className="flex-1 rounded-lg border border-[#eee49b] bg-white px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        testimonials: form.testimonials.filter((_, i) => i !== idx),
                      })
                    }
                    className="rounded-full border border-rose-200 p-1.5 text-rose-600"
                    title="Xóa đánh giá"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={t.quote}
                  onChange={(e) => {
                    const next = [...form.testimonials];
                    next[idx] = { ...next[idx], quote: e.target.value };
                    setForm({ ...form, testimonials: next });
                  }}
                  placeholder="Nội dung cảm nhận..."
                  className="w-full rounded-lg border border-[#eee49b] bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Shipping & VietQR Payment Settings */}
      <div className="rounded-3xl border border-[#eee49b] bg-white p-6 space-y-5">
        <div className="flex items-center gap-2 text-sm font-bold text-[#8c6d00] uppercase tracking-wider">
          <Truck className="h-4 w-4" />
          6. Chính Sách Vận Chuyển &amp; Chuyển Khoản VietQR
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold mb-1">
              Miễn phí giao hàng cho đơn từ (VNĐ)
            </label>
            <input
              type="number"
              min={0}
              step={10000}
              value={form.free_ship_threshold}
              onChange={(e) =>
                setForm({ ...form, free_ship_threshold: Number(e.target.value) || 0 })
              }
              className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-sm font-bold text-[#8c6d00]"
            />
            <span className="mt-1 block text-[11px] text-[#7f856f]">
              Hiện tại: miễn phí ship từ {formatVND(form.free_ship_threshold)}
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">
              Phí giao hàng mặc định (VNĐ)
            </label>
            <input
              type="number"
              min={0}
              step={5000}
              value={form.shipping_fee}
              onChange={(e) =>
                setForm({ ...form, shipping_fee: Number(e.target.value) || 0 })
              }
              className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-sm"
            />
            <span className="mt-1 block text-[11px] text-[#7f856f]">
              Áp dụng cho đơn dưới ngưỡng miễn phí ship
            </span>
          </div>
        </div>

        <div className="pt-3 border-t border-[#eee49b] space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[#1f2414]">
            <QrCode className="h-4 w-4 text-[#8c6d00]" />
            Tài khoản nhận chuyển khoản VietQR (tùy chọn — bật tính năng quét mã QR khi đặt hàng)
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Chọn nhanh ngân hàng</label>
              <select
                value={
                  POPULAR_VN_BANKS.some((b) => b.bin === form.bank_bin) ? form.bank_bin : ''
                }
                onChange={(e) => {
                  const chosen = POPULAR_VN_BANKS.find((b) => b.bin === e.target.value);
                  if (chosen) {
                    setForm({ ...form, bank_bin: chosen.bin, bank_name: chosen.name });
                  }
                }}
                className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-xs"
              >
                <option value="">-- Chọn ngân hàng --</option>
                {POPULAR_VN_BANKS.map((b) => (
                  <option key={b.bin} value={b.bin}>
                    {b.name} ({b.bin})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Mã BIN / Tên hiển thị</label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={form.bank_bin}
                  onChange={(e) => setForm({ ...form, bank_bin: e.target.value })}
                  placeholder="BIN (VD: 970422)"
                  className="w-28 rounded-xl border border-[#eee49b] bg-[#fefff5] px-2.5 py-2 text-xs"
                />
                <input
                  type="text"
                  value={form.bank_name}
                  onChange={(e) => setForm({ ...form, bank_name: e.target.value })}
                  placeholder="Tên ngân hàng"
                  className="flex-1 min-w-0 rounded-xl border border-[#eee49b] bg-[#fefff5] px-2.5 py-2 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Số tài khoản</label>
              <input
                type="text"
                value={form.bank_account_number}
                onChange={(e) => setForm({ ...form, bank_account_number: e.target.value })}
                placeholder="VD: 0123456789"
                className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Tên chủ tài khoản</label>
              <input
                type="text"
                value={form.bank_account_name}
                onChange={(e) => setForm({ ...form, bank_account_name: e.target.value })}
                placeholder="VD: NGUYEN AN TAM"
                className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-3 py-2 text-xs uppercase"
              />
            </div>
          </div>

          {form.bank_bin.trim() && form.bank_account_number.trim() && (
            <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#eee49b] bg-[#fefff5] p-3">
              <img
                src={buildVietQrUrl({
                  bankBin: form.bank_bin,
                  accountNumber: form.bank_account_number,
                  accountName: form.bank_account_name,
                  amount: 500000,
                  addInfo: 'THANH TOAN DON HANG',
                })}
                alt="Xem trước VietQR"
                className="h-28 w-28 rounded-xl border border-[#eee49b] bg-white object-contain"
              />
              <div className="text-xs text-[#535844] space-y-1">
                <strong className="block text-[#1f2414]">Xem trước mã VietQR tự động</strong>
                <p>
                  Khách chọn &ldquo;Chuyển khoản VietQR&rdquo; khi đặt hàng sẽ thấy mã QR kèm
                  đúng tổng tiền và mã đơn hàng của mình.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </form>
  );
}
