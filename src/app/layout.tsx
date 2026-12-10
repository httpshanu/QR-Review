import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'QR Review Booster | Smart 10-Second Google Reviews for Local Shops',
  description: 'Boost Google Reviews for your shop with permanent QR codes, AI-generated custom review drafts, and automatic subscription management.',
  icons: {
    icon: '/logo.png',
    apple: '/logo.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
        <link rel="icon" href="/logo.png" />
      </head>
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased selection:bg-emerald-500 selection:text-white">
        {children}
      </body>
    </html>
  );
}
