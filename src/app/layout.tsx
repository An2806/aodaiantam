import type { Metadata } from 'next';
import { Be_Vietnam_Pro, Playfair_Display } from 'next/font/google';
import './globals.css';
import { CartProvider } from '@/components/CartProvider';
import { AuthRecoveryRedirect } from '@/components/AuthRecoveryRedirect';
import { getSiteBaseUrl } from '@/lib/seo';

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-sans',
});

const playfairDisplay = Playfair_Display({
  subsets: ['latin', 'vietnamese'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-serif',
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteBaseUrl()),
  title: {
    default: 'Áo Dài An Tâm — Cách Tân, Truyền Thống, Quần & Phụ Kiện | Hà Nội',
    template: '%s | Áo Dài An Tâm',
  },
  description:
    'Áo Dài An Tâm tại Ba Lăng - Thượng Phúc - Hà Nội (SĐT: 0972636759). Chuyên áo dài cách tân, áo dài truyền thống, áo dài mẹ & bé, quần áo dài và phụ kiện đa sắc màu.',
  keywords: [
    'áo dài an tâm',
    'áo dài cách tân',
    'áo dài truyền thống',
    'áo dài mẹ và bé',
    'quần lụa áo dài',
    'phụ kiện áo dài',
    'áo dài hà nội',
  ],
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    siteName: 'Áo Dài An Tâm',
    title: 'Áo Dài An Tâm — Cách Tân, Truyền Thống, Quần & Phụ Kiện',
    description:
      'Chuyên áo dài cách tân, áo dài truyền thống, áo dài mẹ & bé, quần lụa và phụ kiện đa sắc màu đặt hàng online toàn quốc.',
    images: [
      {
        url: '/images/hero-banner.jpg',
        width: 1200,
        height: 630,
        alt: 'Áo Dài An Tâm — Tinh Khôi Nét Việt',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Áo Dài An Tâm — Cách Tân, Truyền Thống, Quần & Phụ Kiện',
    description:
      'Chuyên áo dài cách tân, áo dài truyền thống, áo dài mẹ & bé, quần lụa và phụ kiện đa sắc màu.',
    images: ['/images/hero-banner.jpg'],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${beVietnamPro.variable} ${playfairDisplay.variable}`}>
      <body className="min-h-screen flex flex-col bg-white text-[#1f2414]">
        <AuthRecoveryRedirect />
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
