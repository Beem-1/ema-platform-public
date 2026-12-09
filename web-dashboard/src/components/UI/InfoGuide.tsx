'use client';

import { useEffect } from 'react';
import { X } from 'lucide-react';
import { usePageHelp } from './PageHelpContext';
import { PopoverRoot, PopoverTrigger, PopoverContent, PopoverClose } from './Popover';

export interface InfoExample {
  label: string;
  text: string;
}

interface InfoGuideProps {
  /** Unique key used to identify this page's guide */
  storageKey: string;
  /** Short headline, e.g. "What is Data Export?" */
  title: string;
  /** Plain-language explanation for someone who has never used an EMA platform */
  summary: string;
  /** Concrete real-world examples */
  examples?: InfoExample[];
  /** Optional quick tip shown at the bottom */
  tip?: string;
  /** Kept for backwards compatibility */
  defaultOpen?: boolean;
}

/**
 * Registers the current page's plain-language guide into the top-right (?) Help
 * circle button in the header so pages stay clean and uncluttered.
 */
export function InfoGuide({
  storageKey,
  title,
  summary,
  examples = [],
  tip,
}: InfoGuideProps) {
  const { setGuide } = usePageHelp();
  const examplesKey = JSON.stringify(examples);

  useEffect(() => {
    setGuide({
      storageKey,
      title,
      summary,
      examples: JSON.parse(examplesKey),
      tip,
    });
    return () => {
      setGuide(null);
    };
  }, [storageKey, title, summary, examplesKey, tip, setGuide]);

  return null;
}

interface FieldHelpProps {
  title: string;
  body: string;
  example?: string;
}

/** Inline (?) popover button for individual form fields or metric headers, anchored to its trigger. */
export function FieldHelp({ title, body, example }: FieldHelpProps) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', marginLeft: 'var(--space-1)' }}>
      <PopoverRoot>
        <PopoverTrigger
          aria-label={`Explain ${title}`}
          style={{
            width: 24,
            height: 24,
            borderRadius: 'var(--radius-full)',
            border: '1px solid var(--surface-border-strong)',
            background: 'var(--surface)',
            color: 'var(--foreground-muted)',
            fontSize: 'var(--text-xs)',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            padding: 0,
            lineHeight: 1,
          }}
        >
          ?
        </PopoverTrigger>
        <PopoverContent side="bottom" align="start" sideOffset={8} ariaLabel={title}>
          <div style={{ width: '280px', padding: 'var(--space-3) var(--space-4)', textAlign: 'left', fontWeight: 400 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-1)' }}>
              <strong style={{ fontSize: 'var(--text-sm)', color: 'var(--foreground)' }}>{title}</strong>
              <PopoverClose
                aria-label="Close help"
                style={{
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                  color: 'var(--foreground-muted)',
                  padding: 2,
                  display: 'inline-flex',
                }}
              >
                <X size={13} />
              </PopoverClose>
            </div>
            <p style={{ margin: 0, fontSize: 'var(--text-sm)', lineHeight: 1.5, color: 'var(--foreground-muted)' }}>
              {body}
            </p>
            {example && (
              <div
                style={{
                  marginTop: 'var(--space-2)',
                  padding: 'var(--space-2)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--surface-muted)',
                  fontSize: 'var(--text-xs)',
                  lineHeight: 1.45,
                  color: 'var(--foreground)',
                }}
              >
                <strong>Example:</strong> {example}
              </div>
            )}
          </div>
        </PopoverContent>
      </PopoverRoot>
    </span>
  );
}
