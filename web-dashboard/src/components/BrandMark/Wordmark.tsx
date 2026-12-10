import { brand } from '@/config/brand';

const DEFAULT_NAME = 'EMA Survey Studio';

/**
 * The product name as lettered in the logo: a heavy "EMA" with a spaced
 * "Survey Studio" beneath it. A custom NEXT_PUBLIC_BRAND_NAME is shown as plain text.
 */
export default function Wordmark({ size = 24 }: { size?: number }) {
  if (brand.appName !== DEFAULT_NAME) {
    return (
      <span style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-lg)', fontWeight: 700, lineHeight: 1.1 }}>
        {brand.appName}
      </span>
    );
  }
  return (
    <span
      style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-start', fontFamily: 'var(--font-display)', color: 'var(--foreground)' }}
    >
      <span style={{ fontSize: size, fontWeight: 800, lineHeight: 0.9, letterSpacing: '0.04em' }}>EMA</span>
      <span style={{ fontSize: size * 0.375, fontWeight: 500, lineHeight: 1.2, letterSpacing: '0.02em', marginTop: size * 0.08 }}>
        Survey Studio
      </span>
    </span>
  );
}
