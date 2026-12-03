import type { Metadata } from 'next';
import { LocaleProvider } from '@/i18n/LocaleContext';
import Navbar from '@/components/Navbar/Navbar';
import Footer from '@/components/Footer/Footer';
import './globals.css';

export const metadata: Metadata = {
  title: 'EMA Hub — Ecological Momentary Assessment for Research',
  description:
    'GDPR-anonymous Ecological Momentary Assessment (EMA) platform for universities, clinics, and clinical research studies. Open-source AGPLv3, Managed EU Cloud, and White-Label Institutional Licences.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fi">
      <body>
        <LocaleProvider>
          <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <Navbar />
            <main style={{ flex: 1 }}>{children}</main>
            <Footer />
          </div>
        </LocaleProvider>
      </body>
    </html>
  );
}
