import type { Metadata } from 'next';
import Script from 'next/script';
import { Be_Vietnam_Pro, Playfair_Display } from 'next/font/google';
import './globals.css';
import { CartProvider } from '@/components/CartProvider';
import { AuthRecoveryRedirect } from '@/components/AuthRecoveryRedirect';
import { WebVitalsReporter } from '@/components/WebVitalsReporter';
import { getSiteBaseUrl } from '@/lib/seo';

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-sans',
});

const playfairDisplay = Playfair_Display({
  subsets: ['latin', 'vietnamese'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  display: 'swap',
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
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
  alternates: {
    types: {
      'application/rss+xml': '/feed.xml',
    },
  },
  verification: {
    google:
      process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ||
      'hBzu0dDIhKe0LMBQQK1LaDUf-LHaoNRuP4wI8WA7obs',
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
  const gaId = (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || 'G-D33X7VQ41S').trim();

  return (
    <html lang="vi" className={`${beVietnamPro.variable} ${playfairDisplay.variable}`}>
      <head>
        <link
          rel="preconnect"
          href="https://jwujgsjpslxrxnhlvffh.supabase.co"
          crossOrigin="anonymous"
        />
        <link rel="dns-prefetch" href="https://jwujgsjpslxrxnhlvffh.supabase.co" />
      </head>
      <body className="min-h-screen flex flex-col bg-white text-[#1f2414]">
        {gaId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${gaId.replace(/'/g, '')}');`}
            </Script>
            <WebVitalsReporter />
          </>
        )}
        <AuthRecoveryRedirect />
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
