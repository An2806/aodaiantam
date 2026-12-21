'use client';

import React, { useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { COLOR_META, type FilterColorOption, type ProductCategory } from '@/types/database';
import { useCart } from '@/components/CartProvider';

interface ContactFormClientProps {
  categories: ProductCategory[];
  colorOptions?: FilterColorOption[];
  phoneDisplay: string;
  initialProduct?: string;
  initialColor?: string;
}

export function ContactFormClient({
  categories,
  colorOptions,
  phoneDisplay,
  initialProduct = '',
  initialColor = '',
}: ContactFormClientProps) {
  const colors =
    colorOptions && colorOptions.length > 0
      ? colorOptions
      : Object.entries(COLOR_META).map(([key, val]) => ({
          key,
          label: val.label,
          hex: val.hex,
        }));

  const { showToast } = useCart();
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [interestType, setInterestType] = useState(categories[0]?.name || 'Áo dài cách tân');
  const [interestColor, setInterestColor] = useState(
    initialColor && colors.some((c) => c.label === initialColor)
      ? initialColor
      : colors[0]?.label || 'Hồng nhạt'
  );
  const [message, setMessage] = useState(
    initialProduct
      ? `Mình muốn tư vấn đặt mẫu "${initialProduct}"${initialColor ? ` (màu ${initialColor})` : ''}: `
      : ''
  );
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.trim();
    const phoneDigits = cleanPhone.replace(/\D/g, '');
    if (cleanName.length < 2) {
      setErrorMsg('Vui lòng nhập họ và tên (tối thiểu 2 ký tự).');
      return;
    }
    if (phoneDigits.length < 8 || phoneDigits.length > 15) {
      setErrorMsg('Vui lòng nhập số điện thoại / Zalo hợp lệ (8–15 chữ số).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: cleanName,
          customer_phone: cleanPhone,
          interest_type: interestType,
          interest_color: interestColor,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Không thể gửi tin nhắn lúc này.');
        return;
      }
      setSent(true);
      setCustomerName('');
      setCustomerPhone('');
      setMessage('');
      showToast(`Đã gửi tin nhắn tư vấn! Shop sẽ liên hệ lại qua ${phoneDisplay}.`);
    } catch {
      setErrorMsg('Lỗi kết nối khi gửi tin nhắn. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  }

  if (sent) {
    return (
      <div className="rounded-3xl border border-[#eee49b] bg-[#fefff5] p-8 text-center space-y-3">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h3 className="font-serif-display text-2xl font-bold text-[#1f2414]">
          Đã Gửi Tin Nhắn Tư Vấn!
        </h3>
        <p className="text-sm text-[#535844]">
          Cảm ơn bạn đã liên hệ <strong>Áo Dài An Tâm</strong>. Yêu cầu của bạn đã được chuyển
          tới bộ phận tư vấn và chúng tôi sẽ phản hồi qua Zalo / SĐT{' '}
          <strong>{phoneDisplay}</strong> trong thời gian sớm nhất.
        </p>
        <button
          type="button"
          onClick={() => setSent(false)}
          className="rounded-full bg-[#f4d618] px-6 py-2.5 text-xs font-bold text-[#1f2414] hover:bg-[#e5c400]"
        >
          Gửi Tin Nhắn Khác
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-[#eee49b] bg-white p-6 sm:p-8 shadow-xs space-y-4"
    >
      <div>
        <h2 className="font-serif-display text-2xl font-bold text-[#1f2414]">
          Gửi Tin Nhắn Tư Vấn Chọn Mẫu &amp; Size
        </h2>
        <p className="mt-1 text-xs text-[#5c614d]">
          Để lại số đo hoặc mẫu áo dài bạn đang quan tâm, shop sẽ gọi/nhắn Zalo tư vấn ngay.
        </p>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {errorMsg}
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="contact-customer-name" className="block text-xs font-bold text-[#1f2414] mb-1">
            Họ và tên *
          </label>
          <input
            id="contact-customer-name"
            type="text"
            required
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Ví dụ: Nguyễn Ngọc Anh"
            className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-4 py-2.5 text-sm focus:border-[#8c6d00] focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="contact-customer-phone" className="block text-xs font-bold text-[#1f2414] mb-1">
            Số điện thoại / Zalo *
          </label>
          <input
            id="contact-customer-phone"
            type="tel"
            required
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            placeholder="0972 xxx xxx"
            className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-4 py-2.5 text-sm focus:border-[#8c6d00] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="contact-interest-type" className="block text-xs font-bold text-[#1f2414] mb-1">
            Dòng sản phẩm quan tâm
          </label>
          <select
            id="contact-interest-type"
            value={interestType}
            onChange={(e) => setInterestType(e.target.value)}
            className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-4 py-2.5 text-sm focus:border-[#8c6d00] focus:outline-none"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
            <option value="Trọn bộ áo dài & phụ kiện">Trọn bộ áo dài &amp; phụ kiện</option>
          </select>
        </div>
        <div>
          <label htmlFor="contact-interest-color" className="block text-xs font-bold text-[#1f2414] mb-1">
            Màu sắc yêu thích
          </label>
          <select
            id="contact-interest-color"
            value={interestColor}
            onChange={(e) => setInterestColor(e.target.value)}
            className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-4 py-2.5 text-sm focus:border-[#8c6d00] focus:outline-none"
          >
            {colors.map((c) => (
              <option key={c.key} value={c.label}>
                {c.label}
              </option>
            ))}
            <option value="Tư vấn thêm màu phù hợp">Tư vấn thêm màu phù hợp</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="contact-message" className="block text-xs font-bold text-[#1f2414] mb-1">
          Nội dung tin nhắn &amp; số đo tham khảo
        </label>
        <textarea
          id="contact-message"
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Ví dụ: Mình cao 1m60, nặng 50kg, muốn hỏi mẫu áo dài đỏ đô phối quần lụa trắng giao về Hà Nội..."
          className="w-full rounded-xl border border-[#eee49b] bg-[#fefff5] px-4 py-2.5 text-sm focus:border-[#8c6d00] focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#f4d618] py-3.5 text-sm font-bold text-[#1f2414] hover:bg-[#e5c400] disabled:opacity-50 transition"
      >
        <Send className="h-4 w-4" />
        {submitting ? 'Đang gửi...' : 'Gửi Tin Nhắn Tư Vấn'}
      </button>
    </form>
  );
}
