'use client';

import BrandMark from '@/components/BrandMark/BrandMark';

// A single centered card for the sign-in steps after the password.
export function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--background)',
        padding: 'var(--space-6)',
      }}
    >
      <div
        className="bento-card fade-in"
        style={{
          width: '100%',
          maxWidth: '440px',
          borderRadius: 'var(--radius-xl)',
          padding: 'var(--space-10)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-4)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <BrandMark size={32} />
          <div>
            <h1
              style={{
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: 'var(--text-lg)',
                margin: 0,
                textWrap: 'balance',
              }}
            >
              {title}
            </h1>
            {subtitle && (
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--foreground-muted)', margin: 0, textWrap: 'pretty' }}>
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}

export function AuthError({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p role="alert" style={{ color: 'var(--danger)', fontSize: 'var(--text-sm)', margin: 0, fontWeight: 500 }}>
      {message}
    </p>
  );
}

export function AuthNotice({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div
      role="status"
      style={{
        padding: 'var(--space-3) var(--space-4)',
        borderRadius: 'var(--radius-md)',
        background: 'var(--success-bg)',
        color: 'var(--success)',
        fontSize: 'var(--text-sm)',
      }}
    >
      {message}
    </div>
  );
}
