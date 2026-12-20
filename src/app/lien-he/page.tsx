import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Clock, MapPin, MessageCircle, Phone } from 'lucide-react';
import {
  getArticleCategories,
  getProductCategories,
  getSiteSettings,
} from '@/lib/data';
import {
  buildOpeningHoursSpec,
  getSiteBaseUrl,
  safeJsonLd,
  toAbsoluteUrl,
} from '@/lib/seo';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { ContactFormClient } from '@/components/ContactFormClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Liên Hệ Tư Vấn Chọn Mẫu & Số Đo Áo Dài',
  description:
    'Liên hệ Áo Dài An Tâm qua Hotline/Zalo 0972 636 759 hoặc gửi tin nhắn trực tuyến để được tư vấn chọn màu, chọn size chuẩn xác và giao hàng toàn quốc.',
  alternates: { canonical: '/lien-he' },
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    url: '/lien-he',
    title: 'Liên Hệ Tư Vấn | Áo Dài An Tâm',
    description:
      'Liên hệ Áo Dài An Tâm qua Hotline/Zalo 0972 636 759 để được tư vấn chọn màu, chọn size áo dài chuẩn xác.',
    images: [{ url: '/images/hero-banner.jpg', alt: 'Liên hệ Áo Dài An Tâm' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Liên Hệ Tư Vấn | Áo Dài An Tâm',
    description:
      'Liên hệ Áo Dài An Tâm qua Hotline/Zalo 0972 636 759 để được tư vấn chọn màu, chọn size áo dài chuẩn xác.',
    images: ['/images/hero-banner.jpg'],
  },
};

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string; color?: string }>;
}) {
  const [{ product = '', color = '' }, [settings, productCategories, articleCategories]] =
    await Promise.all([
      searchParams,
      Promise.all([getSiteSettings(), getProductCategories(), getArticleCategories()]),
    ]);

  const cleanPhone = settings.phone.replace(/\D/g, '');
  const hasValidMap =
    typeof settings.map_embed_url === 'string' &&
    settings.map_embed_url.startsWith('https://');
  const baseUrl = getSiteBaseUrl();
  const contactJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ContactPage',
        name: `Liên Hệ ${settings.brand_name}`,
        url: `${baseUrl}/lien-he`,
        mainEntity: {
          '@type': 'ClothingStore',
          name: settings.brand_name,
          telephone: settings.phone,
          image: toAbsoluteUrl(settings.hero_image || '/images/hero-banner.jpg'),
          address: {
            '@type': 'PostalAddress',
            streetAddress: settings.address,
            addressLocality: 'Hà Nội',
            addressCountry: 'VN',
          },
          openingHoursSpecification: buildOpeningHoursSpec(settings.opening_hours),
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: baseUrl },
          { '@type': 'ListItem', position: 2, name: 'Liên hệ', item: `${baseUrl}/lien-he` },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(contactJsonLd) }}
      />
      <SiteHeader
        settings={settings}
        productCategories={productCategories}
        articleCategories={articleCategories}
      />

      <main className="flex-1 bg-gradient-to-b from-[#fefff5] to-white">
        <div className="mx-auto max-w-[1220px] px-5 py-10 space-y-10">
          <div className="space-y-2">
            <nav aria-label="Breadcrumb" className="text-xs text-[#7f856f] flex items-center gap-1.5">
              <Link href="/" className="hover:text-[#8c6d00]">
                Trang chủ
              </Link>
              <span>/</span>
              <span className="font-semibold text-[#1f2414]">Liên hệ</span>
            </nav>
            <h1 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#1f2414]">
              Liên Hệ {settings.brand_name}
            </h1>
            <p className="text-sm text-[#535844] max-w-2xl">
              Chúng tôi chuyên tư vấn và giao hàng online toàn quốc. Hãy gọi trực tiếp, nhắn
              Zalo hoặc gửi tin nhắn bên dưới để nhận gợi ý chọn màu &amp; size chuẩn nhất.
            </p>
          </div>

          <div className="grid lg:grid-cols-12 gap-8 items-start">
            {/* Shop Info + Map */}
            <div className="lg:col-span-5 space-y-6">
              <div className="rounded-3xl border border-[#eee49b] bg-[#fffbe0] p-6 space-y-5">
                <div className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white border border-[#eee49b] text-[#8c6d00] shrink-0">
                    <MapPin className="h-5 w-5" />
                  </span>
                  <div>
                    <strong className="block text-sm text-[#1f2414]">Địa chỉ cửa hàng</strong>
                    <span className="text-sm text-[#535844]">{settings.address}</span>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white border border-[#eee49b] text-[#8c6d00] shrink-0">
                    <Phone className="h-5 w-5" />
                  </span>
                  <div>
                    <strong className="block text-sm text-[#1f2414]">Hotline / Zalo</strong>
                    <a
                      href={`tel:${settings.phone}`}
                      className="text-base font-bold text-[#8c6d00] hover:underline"
                    >
                      {settings.phone_display}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white border border-[#eee49b] text-[#8c6d00] shrink-0">
                    <Clock className="h-5 w-5" />
                  </span>
                  <div>
                    <strong className="block text-sm text-[#1f2414]">Giờ hỗ trợ tư vấn</strong>
                    <span className="text-sm text-[#535844]">{settings.opening_hours}</span>
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap gap-2.5">
                  <a
                    href={`tel:${settings.phone}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#f4d618] px-4 py-2.5 text-xs font-bold text-[#1f2414] hover:bg-[#e5c400] transition"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    Gọi Ngay
                  </a>
                  <a
                    href={`https://zalo.me/${cleanPhone}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full border border-sky-300 bg-white px-4 py-2.5 text-xs font-bold text-sky-800 hover:bg-sky-50 transition"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Nhắn Zalo
                  </a>
                </div>
              </div>

              {hasValidMap && (
                <div className="overflow-hidden rounded-3xl border border-[#eee49b] bg-white shadow-xs">
                  <iframe
                    src={settings.map_embed_url}
                    title={`Bản đồ ${settings.brand_name}`}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="h-64 w-full border-0"
                  />
                </div>
              )}
            </div>

            {/* Consultation Form */}
            <div className="lg:col-span-7">
              <ContactFormClient
                categories={productCategories}
                colorOptions={settings.filter_config?.colors}
                phoneDisplay={settings.phone_display}
                initialProduct={product}
                initialColor={color}
              />
            </div>
          </div>
        </div>
      </main>

      <SiteFooter
        settings={settings}
        productCategories={productCategories}
        articleCategories={articleCategories}
      />
    </div>
  );
}
