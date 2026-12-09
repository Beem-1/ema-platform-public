import type { Metadata } from 'next';
import { connection } from 'next/server';
import Sidebar from '@/components/Sidebar/Sidebar';
import AuthGate from '@/components/AuthGate/AuthGate';
import { StudyProvider } from '@/components/StudyContext/StudyContext';
import { FeedbackProvider } from '@/components/UI/FeedbackProvider';
import { PageHelpProvider } from '@/components/UI/PageHelpContext';
import { brand } from '@/config/brand';
import './globals.css';

export const metadata: Metadata = {
  title: `${brand.appName} — ${brand.organizationName}`,
  description: 'Institutional Ecological Momentary Assessment Researcher Workspace',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Every page is rendered per request: the Content-Security-Policy set in
  // src/proxy.ts carries a fresh nonce, which a prebuilt page cannot have.
  await connection();
  return (
    <html lang="en">
      <body>
        <FeedbackProvider>
          <AuthGate>
            <StudyProvider>
              <PageHelpProvider>
                <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
                  <a href="#main-content" className="skip-link">
                    Skip to main content
                  </a>
                  <Sidebar />
                  <main
                    id="main-content"
                    tabIndex={-1}
                    style={{
                      flex: 1,
                      width: '100%',
                      maxWidth: '1380px',
                      margin: '0 auto',
                      padding: 'var(--space-6) var(--space-7) var(--space-12)',
                      minWidth: 0,
                    }}
                  >
                    {children}
                  </main>
                </div>
              </PageHelpProvider>
            </StudyProvider>
          </AuthGate>
        </FeedbackProvider>
      </body>
    </html>
  );
}
