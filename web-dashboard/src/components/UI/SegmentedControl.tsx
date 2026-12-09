'use client';

import React, { useId } from 'react';
import { motion } from 'motion/react';
import clsx from 'clsx';
import styles from './SegmentedControl.module.css';

interface SegmentedOption<T extends string> {
  value: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
  count?: number;
  ariaLabel?: string;
}

interface SegmentedControlProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: SegmentedOption<T>[];
  ariaLabel: string;
  size?: 'md' | 'sm';
  variant?: 'rounded' | 'pill';
  fullWidth?: boolean;
  className?: string;
}

/**
 * Apple-style segmented control with a critically damped spring thumb
 * (`bounce: 0, duration: 0.26`) scoped per control instance.
 */
export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
  size = 'md',
  variant = 'rounded',
  fullWidth = false,
  className,
}: SegmentedControlProps<T>) {
  const thumbId = useId();

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const dir = e.key === 'ArrowRight' ? 1 : -1;
    const nextIdx = (idx + dir + options.length) % options.length;
    onChange(options[nextIdx].value);
    // Focus follows the selection, as in a native radio group.
    (e.currentTarget.parentElement?.children[nextIdx] as HTMLElement | undefined)?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={clsx(
        styles.track,
        variant === 'pill' && styles.pill,
        size === 'sm' && styles.compact,
        fullWidth && styles.fullWidth,
        className
      )}
    >
      {options.map((opt, idx) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={opt.ariaLabel}
            data-active={active ? 'true' : undefined}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(opt.value)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={styles.item}
          >
            {active && (
              <motion.span
                layoutId={thumbId}
                className={styles.thumb}
                transition={{ type: 'spring', bounce: 0, duration: 0.26 }}
              />
            )}
            {opt.icon}
            <span
              className={styles.label}
              data-text={typeof opt.label === 'string' ? opt.label : undefined}
            >
              {opt.label}
            </span>
            {typeof opt.count === 'number' && (
              <span className={styles.badge}>{opt.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
