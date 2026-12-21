import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import {
  getActiveCoupons,
  getArticleCategories,
  getArticles,
  getProductCategories,
  getProducts,
  getSiteSettings,
} from '@/lib/data';
import { COLOR_META } from '@/types/database';
import { formatDateVN, formatVND } from '@/lib/format';
import {
  buildOpeningHoursSpec,
  getSiteBaseUrl,
  safeJsonLd,
  toAbsoluteUrl,
  truncateAtWordBoundary,
} from '@/lib/seo';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { ProductCard } from '@/components/ProductCard';
import { CouponStrip } from '@/components/CouponStrip';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const title = `${settings.brand_name} — ${settings.hero_title} • ${settings.hero_highlight}`;
  const description = truncateAtWordBoundary(settings.hero_desc, 155);
  const ogImage = settings.hero_image || '/images/hero-banner.jpg';

  return {
    title,
    description,
    alternates: { canonical: '/' },
    openGraph: {
      type: 'website',
      locale: 'vi_VN',
      url: '/',
      title,
      description,
      images: [{ url: ogImage, alt: settings.brand_name }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function HomePage() {
  const [settings, productCategories, products, coupons, articleCategories, articles] =
    await Promise.all([
      getSiteSettings(),
      getProductCategories(),
      getProducts(),
      getActiveCoupons(),
      getArticleCategories(),
      getArticles(),
    ]);

  const featuredProducts = products.filter((p) => p.is_featured).slice(0, 8);
  const displayProducts = featuredProducts.length > 0 ? featuredProducts : products.slice(0, 8);
  const latestArticles = articles.slice(0, 3);

  const configuredColors =
    settings.filter_config?.colors && settings.filter_config.colors.length > 0
      ? settings.filter_config.colors
      : Object.entries(COLOR_META).map(([key, val]) => ({
          key,
          label: val.label,
          hex: val.hex,
        }));
  const previewColors = configuredColors.slice(0, 6);
  const baseUrl = getSiteBaseUrl();
  const cleanPhone = settings.phone.replace(/\D/g, '');

  const freeShipText = formatVND(settings.free_ship_threshold);
  const shipFeeText = formatVND(settings.shipping_fee);
  const hasValidMap =
    typeof settings.map_embed_url === 'string' &&
    settings.map_embed_url.startsWith('https://');

  const faqItems = [
    {
      question: `Áo Dài An Tâm có giao hàng toàn quốc và miễn phí ship không?`,
      answer: `Có. ${settings.brand_name} nhận đặt hàng online và giao hàng toàn quốc. Đơn hàng từ ${freeShipText} được miễn phí vận chuyển; đơn dưới ${freeShipText} có phí ship đồng giá ${shipFeeText}.`,
    },
    {
      question: `Làm sao để chọn đúng size áo dài khi đặt mua online?`,
      answer: `Quý khách có thể đối chiếu chiều cao, cân nặng và số đo 3 vòng theo Bảng Size Tham Khảo (S, M, L, XL) hoặc gọi/nhắn Zalo ${settings.phone_display} để được tư vấn số đo miễn phí trước khi gửi hàng.`,
    },
    {
      question: `Nếu mặc không vừa size thì có được hỗ trợ đổi size không?`,
      answer: `Có. Shop hỗ trợ đổi size linh hoạt trong vòng 7 ngày kể từ khi nhận hàng với sản phẩm còn nguyên tem mác, chưa qua giặt ủi hoặc chỉnh sửa.`,
    },
    {
      question: `Shop hỗ trợ những hình thức thanh toán nào?`,
      answer: `Quý khách có thể thanh toán khi nhận hàng (COD) hoặc chuyển khoản ngân hàng qua mã VietQR tiện lợi, nhanh chóng.`,
    },
  ];

  const storeJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ClothingStore',
        name: settings.brand_name,
        description: settings.hero_desc,
        url: baseUrl,
        telephone: settings.phone,
        logo: toAbsoluteUrl('/icon.svg'),
        image: toAbsoluteUrl(settings.hero_image || '/images/hero-banner.jpg'),
        address: {
          '@type': 'PostalAddress',
          streetAddress: settings.address,
          addressLocality: 'Hà Nội',
          addressCountry: 'VN',
        },
        areaServed: 'VN',
        ...(hasValidMap ? { hasMap: settings.map_embed_url } : {}),
        ...(cleanPhone ? { sameAs: [`https://zalo.me/${cleanPhone}`] } : {}),
        contactPoint: {
          '@type': 'ContactPoint',
          telephone: settings.phone,
          contactType: 'customer service',
          availableLanguage: 'Vietnamese',
        },
        openingHoursSpecification: buildOpeningHoursSpec(settings.opening_hours),
        priceRange: '₫₫',
      },
      {
        '@type': 'WebSite',
        name: settings.brand_name,
        url: baseUrl,
        potentialAction: {
          '@type': 'SearchAction',
          target: `${baseUrl}/san-pham?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqItems.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(storeJsonLd) }}
      />
      <SiteHeader
        settings={settings}
        productCategories={productCategories}
        articleCategories={articleCategories}
      />

      <main>
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-[#fefff5] via-white to-[#fffbe0] border-b border-[#eee49b] py-12 lg:py-16">
          <div className="mx-auto max-w-[1220px] px-5 grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <span className="inline-flex items-center rounded-full border border-[#eee49b] bg-[#fffbe0] px-4 py-1.5 text-xs font-semibold text-[#8c6d00]">
                {settings.hero_pill}
              </span>

              <h1 className="font-serif-display text-4xl sm:text-5xl lg:text-[3.3rem] font-bold leading-[1.15] text-[#1f2414]">
                {settings.hero_title} <br />
                <em className="text-[#8c6d00] not-italic underline decoration-[#f4d618] decoration-4 underline-offset-4">
                  {settings.hero_highlight}
                </em>
              </h1>

              <p className="text-base text-[#535844] max-w-2xl leading-relaxed">
                {settings.hero_desc}
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/san-pham"
                  className="rounded-full bg-[#f4d618] px-7 py-3.5 text-sm font-bold text-[#1f2414] shadow-sm hover:bg-[#e5c400] transition"
                >
                  Khám Phá Bộ Sưu Tập
                </Link>
                <a
                  href={`tel:${settings.phone}`}
                  className="rounded-full border border-[#eee49b] bg-white px-6 py-3.5 text-sm font-semibold text-[#1f2414] hover:bg-[#fffbe0] transition"
                >
                  Gọi Tư Vấn: {settings.phone_display}
                </a>
              </div>

              {/* Color Palette Chips */}
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <span className="text-xs font-semibold text-[#5c614d] mr-1">
                  Bảng màu trang phục:
                </span>
                {previewColors.map((meta) => (
                  <Link
                    key={meta.key}
                    href={`/san-pham?color=${encodeURIComponent(meta.key)}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#eee49b] bg-white px-3 py-1 text-xs font-medium text-[#1f2414] hover:bg-[#fffbe0]"
                  >
                    <span
                      className="h-3 w-3 rounded-full border border-[#d8d3b8]"
                      style={{ backgroundColor: meta.hex }}
                    />
                    {meta.label}
                  </Link>
                ))}
              </div>

              {/* Hero Stats */}
              <div className="grid grid-cols-3 gap-4 pt-3 border-t border-[#eee49b]">
                <div>
                  <strong className="block text-lg font-bold text-[#1f2414]">
                    {productCategories.length}+ Chuyên Mục
                  </strong>
                  <span className="text-xs text-[#5c614d]">
                    Cách tân • Truyền thống • Mẹ &amp; Bé
                  </span>
                </div>
                <div>
                  <strong className="block text-lg font-bold text-[#1f2414]">
                    {configuredColors.length}+ Màu Sắc
                  </strong>
                  <span className="text-xs text-[#5c614d]">
                    Hồng nhạt, trắng, vàng, đỏ đô…
                  </span>
                </div>
                <div>
                  <strong className="block text-lg font-bold text-[#1f2414]">S – XL</strong>
                  <span className="text-xs text-[#5c614d]">
                    Giao hàng online toàn quốc
                  </span>
                </div>
              </div>
            </div>

            {/* Hero Image */}
            <div className="lg:col-span-5">
              <div className="relative rounded-3xl border border-[#eee49b] bg-white p-2.5 shadow-[0_18px_40px_rgba(31,36,20,0.08)]">
                <div className="relative aspect-[4/4.8] w-full overflow-hidden rounded-2xl">
                  <Image
                    src={settings.hero_image || '/images/hero-banner.jpg'}
                    alt={settings.brand_name}
                    fill
                    preload
                    fetchPriority="high"
                    sizes="(max-width: 1024px) 100vw, 42vw"
                    className="object-cover object-top"
                  />
                </div>
                <div className="absolute bottom-6 left-6 right-6 rounded-2xl border border-[#eee49b] bg-white/95 backdrop-blur-sm p-3.5 shadow-md flex items-center gap-3">
                  <span className="h-3 w-3 rounded-full bg-emerald-500 shrink-0" />
                  <div>
                    <strong className="block text-xs font-bold text-[#1f2414]">
                      {settings.brand_name} • Đặt Hàng Online
                    </strong>
                    <small className="text-[11px] text-[#535844]">
                      Tư vấn số đo tận tâm &amp; miễn phí ship đơn từ{' '}
                      {formatVND(settings.free_ship_threshold)}
                    </small>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Brand Values Strip */}
        <section className="bg-white py-10 border-b border-[#eee49b]">
          <div className="mx-auto max-w-[1220px] px-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                icon: '🌸',
                title: 'Đủ Bộ Trang Phục',
                desc: 'Từ áo dài cách tân, truyền thống, mẹ & bé đến quần lụa, mấn và guốc mộc.',
              },
              {
                icon: '🎨',
                title: 'Bảng Màu Tôn Da',
                desc: 'Đa dạng gam màu: hồng nhạt, trắng, vàng nhạt, đỏ đô, xanh cốm, tím pastel.',
              },
              {
                icon: '🪡',
                title: 'Lụa Mềm Chuẩn Phom',
                desc: 'Lụa tơ tằm, organza, gấm hoa cao cấp thoáng nhẹ, đường kim mũi chỉ tỉ mỉ.',
              },
              {
                icon: '📦',
                title: 'Giao Hàng Toàn Quốc',
                desc: 'Đặt mua online dễ dàng, đóng gói cẩn thận, hỗ trợ đổi size linh hoạt.',
              },
            ].map((val) => (
              <div
                key={val.title}
                className="rounded-2xl border border-[#eee49b] bg-[#fefff5] p-5"
              >
                <div className="text-2xl mb-2">{val.icon}</div>
                <p className="font-bold text-sm text-[#1f2414]">{val.title}</p>
                <p className="mt-1 text-xs text-[#535844] leading-relaxed">{val.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Dynamic Product Categories Showcase */}
        <section className="py-14 bg-[#fefff5] border-b border-[#eee49b]">
          <div className="mx-auto max-w-[1220px] px-5">
            <div className="text-center mb-9">
              <span className="text-xs font-bold uppercase tracking-widest text-[#8c6d00]">
                Chuyên Mục Sản Phẩm
              </span>
              <h2 className="mt-1 font-serif-display text-3xl font-bold text-[#1f2414]">
                Trọn Bộ Thời Trang Áo Dài An Tâm
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {productCategories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/san-pham/chuyen-muc/${cat.slug}`}
                  className={`group rounded-2xl border border-[#eee49b] p-6 transition hover:-translate-y-1 hover:shadow-md ${
                    cat.banner_theme === 'lemon' ? 'bg-[#fffbe0]' : 'bg-white'
                  }`}
                >
                  {cat.tag && (
                    <span className="inline-block rounded-full bg-white/90 border border-[#eee49b] px-3 py-0.5 text-[11px] font-semibold text-[#8c6d00]">
                      {cat.tag}
                    </span>
                  )}
                  <h3 className="mt-3 font-serif-display text-xl font-bold text-[#1f2414] group-hover:text-[#8c6d00]">
                    {cat.name}
                  </h3>
                  <p className="mt-2 text-sm text-[#535844] line-clamp-2">
                    {cat.description}
                  </p>
                  <span className="mt-4 inline-block text-xs font-bold text-[#8c6d00]">
                    Khám phá {cat.name.toLowerCase()} →
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Monthly Sale Coupon Banner */}
        {coupons.length > 0 && (
          <section className="py-8 bg-white">
            <div className="mx-auto max-w-[1220px] px-5">
              <CouponStrip coupons={coupons.slice(0, 3)} />
            </div>
          </section>
        )}

        {/* Featured Products */}
        <section className="py-14 bg-white border-b border-[#eee49b]">
          <div className="mx-auto max-w-[1220px] px-5">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-[#8c6d00]">
                  Sản Phẩm Nổi Bật
                </span>
                <h2 className="mt-1 font-serif-display text-3xl font-bold text-[#1f2414]">
                  Thiết Kế Được Yêu Thích Nhất
                </h2>
              </div>
              <Link
                href="/san-pham"
                className="rounded-full border border-[#eee49b] bg-[#fffbe0] px-5 py-2.5 text-xs font-bold text-[#1f2414] hover:bg-[#f4d618] transition"
              >
                Xem Tất Cả {products.length} Sản Phẩm →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {displayProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  colorOptions={settings.filter_config?.colors}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Mix & Match Inspiration */}
        <section className="py-14 bg-[#fefff5] border-b border-[#eee49b]">
          <div className="mx-auto max-w-[1220px] px-5">
            <div className="text-center mb-9">
              <span className="text-xs font-bold uppercase tracking-widest text-[#8c6d00]">
                Gợi Ý Phối Đồ
              </span>
              <h2 className="mt-1 font-serif-display text-3xl font-bold text-[#1f2414]">
                Phối Màu Chuẩn Đẹp Tại An Tâm
              </h2>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {[
                {
                  colorKey: 'hong-nhat',
                  colors: ['#f8c8d8', '#ffffff', '#fdf0a6'],
                  title: 'Nàng Thơ Dịu Dàng',
                  desc: 'Áo dài Hồng nhạt phối Quần lụa trắng cùng mấn ngọc trai — ngọt ngào cho buổi chụp ảnh, dạo phố.',
                },
                {
                  colorKey: 'do-do',
                  colors: ['#8b1e2b', '#fdf0a6', '#252525'],
                  title: 'Sang Trọng Lễ Tết',
                  desc: 'Áo dài Đỏ đô kết hợp Quần lụa vàng nhạt hoặc đen, thêm túi gấm thêu tay — quý phái và tôn da.',
                },
                {
                  colorKey: 'vang-nhat',
                  colors: ['#fdf0a6', '#b7e0b0', '#ffffff'],
                  title: 'Tươi Mới Thanh Xuân',
                  desc: 'Áo dài Vàng nhạt hoặc Xanh cốm mix cùng quần xếp ly trắng và trâm cài hoa sen thanh thoát.',
                },
              ].map((mix) => (
                <Link
                  key={mix.title}
                  href={`/san-pham?color=${mix.colorKey}`}
                  className="group rounded-2xl border border-[#eee49b] bg-white p-6 flex flex-col transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="flex gap-2 mb-4">
                    {mix.colors.map((c) => (
                      <span
                        key={c}
                        className="h-7 w-7 rounded-full border border-[#d8d3b8]"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                  <h3 className="font-serif-display text-xl font-bold text-[#1f2414] group-hover:text-[#8c6d00]">
                    {mix.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#535844] leading-relaxed">{mix.desc}</p>
                  <span className="mt-auto pt-4 text-xs font-bold text-[#8c6d00]">
                    Xem mẫu cùng tông màu →
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Merged About / Story + Size Guide Section */}
        <section id="gioi-thieu" className="py-16 bg-white border-b border-[#eee49b] scroll-mt-20">
          <div className="mx-auto max-w-[1220px] px-5 grid lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-6 rounded-3xl border border-[#eee49b] bg-[#fefff5] p-7 sm:p-8 space-y-4">
              <span className="text-xs font-bold uppercase tracking-widest text-[#8c6d00]">
                {settings.about_kicker}
              </span>
              <h2 className="font-serif-display text-3xl font-bold text-[#1f2414]">
                {settings.about_title}
              </h2>

              <div className="space-y-3 text-sm text-[#535844] leading-relaxed">
                {settings.about_paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>

              <div className="grid sm:grid-cols-2 gap-4 pt-3">
                {settings.about_highlights.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-[#eee49b] bg-white p-4"
                  >
                    <strong className="block text-sm font-bold text-[#1f2414]">
                      {item.title}
                    </strong>
                    <span className="mt-1 block text-xs text-[#535844]">{item.desc}</span>
                  </div>
                ))}
              </div>

              <div className="pt-2">
                <Link
                  href="/lien-he"
                  className="inline-block rounded-full bg-[#f4d618] px-6 py-2.5 text-xs font-bold text-[#1f2414] hover:bg-[#e5c400]"
                >
                  Liên Hệ Tư Vấn Chọn Size →
                </Link>
              </div>
            </div>

            {/* Size Guide Card */}
            <div className="lg:col-span-6 rounded-3xl border border-[#eee49b] bg-[#fffbe0] p-7 sm:p-8">
              <h3 className="font-serif-display text-2xl font-bold text-[#1f2414]">
                Bảng Size Tham Khảo
              </h3>
              <p className="mt-1 text-xs text-[#535844]">
                Đơn vị: cm • Chiều dài tà: 118–122cm (Cách tân) / 135–138cm (Truyền thống) •
                Quần dài: 100–103cm
              </p>

              <div className="mt-4 overflow-x-auto rounded-2xl border border-[#eee49b] bg-white">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#fef397] text-xs font-bold text-[#1f2414]">
                    <tr>
                      <th className="px-4 py-3">Size</th>
                      <th className="px-4 py-3">Cân nặng</th>
                      <th className="px-4 py-3">Ngực</th>
                      <th className="px-4 py-3">Eo</th>
                      <th className="px-4 py-3">Mông</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eee49b] text-xs sm:text-sm">
                    {settings.size_guide.map((row) => (
                      <tr key={row.size} className="hover:bg-[#fefff5]">
                        <td className="px-4 py-3 font-bold text-[#8c6d00]">{row.size}</td>
                        <td className="px-4 py-3 text-[#535844]">{row.weight}</td>
                        <td className="px-4 py-3 text-[#535844]">{row.bust}</td>
                        <td className="px-4 py-3 text-[#535844]">{row.waist}</td>
                        <td className="px-4 py-3 text-[#535844]">{row.hip}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="mt-4 text-xs text-[#535844]">
                💡 Cần tư vấn số đo chính xác trước khi đặt online? Nhắn Zalo hoặc gọi{' '}
                <strong className="text-[#1f2414]">{settings.phone_display}</strong> để được
                shop hỗ trợ nhanh nhất.
              </p>
            </div>
          </div>
        </section>

        {/* Latest Articles Section */}
        {latestArticles.length > 0 && (
          <section className="py-14 bg-[#fefff5] border-b border-[#eee49b]">
            <div className="mx-auto max-w-[1220px] px-5">
              <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-[#8c6d00]">
                    Tạp Chí Áo Dài
                  </span>
                  <h2 className="mt-1 font-serif-display text-3xl font-bold text-[#1f2414]">
                    Cẩm Nang &amp; Góc Phối Đồ
                  </h2>
                </div>
                <Link
                  href="/bai-viet"
                  className="rounded-full border border-[#eee49b] bg-white px-5 py-2.5 text-xs font-bold text-[#1f2414] hover:bg-[#fffbe0]"
                >
                  Đọc Tất Cả Bài Viết →
                </Link>
              </div>

              <div className="grid md:grid-cols-3 gap-6">
                {latestArticles.map((art) => (
                  <Link
                    key={art.id}
                    href={`/bai-viet/${art.slug}`}
                    className="group overflow-hidden rounded-2xl border border-[#eee49b] bg-white flex flex-col hover:-translate-y-1 transition hover:shadow-md"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden bg-[#fffbe0]">
                      <Image
                        src={art.cover_image || '/images/hero-banner.jpg'}
                        alt={art.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover object-top transition duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[#8c6d00]">
                        <span>{art.category?.name || 'Cẩm nang'}</span>
                        <span className="text-[#5c614d]">
                          {art.reading_minutes} phút đọc
                        </span>
                      </div>
                      <h3 className="mt-2 font-serif-display text-lg font-bold text-[#1f2414] group-hover:text-[#8c6d00] line-clamp-2">
                        {art.title}
                      </h3>
                      <p className="mt-2 text-xs text-[#535844] line-clamp-2">
                        {art.excerpt}
                      </p>
                      <span className="mt-auto pt-4 text-xs font-semibold text-[#5c614d]">
                        {formatDateVN(art.published_at)} • Đọc tiếp →
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Customer Testimonials */}
        {settings.testimonials.length > 0 && (
          <section className="py-14 bg-white border-b border-[#eee49b]">
            <div className="mx-auto max-w-[1220px] px-5">
              <div className="text-center mb-9">
                <span className="text-xs font-bold uppercase tracking-widest text-[#8c6d00]">
                  Khách Hàng Chia Sẻ
                </span>
                <h2 className="mt-1 font-serif-display text-3xl font-bold text-[#1f2414]">
                  Cảm Nhận Về Áo Dài An Tâm
                </h2>
              </div>
              <div className="grid md:grid-cols-3 gap-6">
                {settings.testimonials.map((t, idx) => (
                  <article
                    key={idx}
                    className="rounded-2xl border border-[#eee49b] bg-[#fefff5] p-6 flex flex-col justify-between"
                  >
                    <div>
                      <div className="text-sm text-[#e5c400] tracking-widest mb-3">
                        ★★★★★
                      </div>
                      <p className="text-sm text-[#535844] italic leading-relaxed">
                        &ldquo;{t.quote}&rdquo;
                      </p>
                    </div>
                    <div className="mt-5 pt-3 border-t border-[#eee49b]">
                      <strong className="block text-sm text-[#1f2414]">{t.name}</strong>
                      <span className="text-xs text-[#5c614d]">{t.location}</span>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* FAQ Section for Users & Rich Results */}
        <section className="py-14 bg-[#fefff5]">
          <div className="mx-auto max-w-[1220px] px-5">
            <div className="text-center mb-9">
              <span className="text-xs font-bold uppercase tracking-widest text-[#8c6d00]">
                Giải Đáp Nhanh
              </span>
              <h2 className="mt-1 font-serif-display text-3xl font-bold text-[#1f2414]">
                Câu Hỏi Thường Gặp
              </h2>
            </div>
            <div className="grid md:grid-cols-2 gap-5">
              {faqItems.map((item) => (
                <details
                  key={item.question}
                  className="group rounded-2xl border border-[#eee49b] bg-white p-5 open:shadow-xs"
                  open
                >
                  <summary className="cursor-pointer list-none font-serif-display text-base font-bold text-[#1f2414] flex items-start justify-between gap-3">
                    <span>{item.question}</span>
                    <span className="text-[#8c6d00] font-sans text-lg leading-none">+</span>
                  </summary>
                  <p className="mt-2.5 text-sm text-[#535844] leading-relaxed">
                    {item.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter
        settings={settings}
        productCategories={productCategories}
        articleCategories={articleCategories}
      />
    </div>
  );
}
