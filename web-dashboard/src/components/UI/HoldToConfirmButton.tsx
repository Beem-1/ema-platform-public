'use client';

import React, { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import styles from './HoldToConfirmButton.module.css';

interface HoldToConfirmButtonProps {
  onConfirm: () => void;
  children: React.ReactNode;
  holdLabel?: string;
  holdMs?: number;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
  title?: string;
}

/**
 * Emil's asymmetric hold-to-confirm button:
 * - Deliberate 1.4s linear clip-path fill while holding (pointer or Space/Enter).
 * - Snappy 200ms ease-out snap-back if released early.
 */
export function HoldToConfirmButton({
  onConfirm,
  children,
  holdLabel,
  holdMs = 1400,
  disabled,
  className,
  ariaLabel,
  title,
}: HoldToConfirmButtonProps) {
  const [holding, setHolding] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancel = () => {
    setHolding(false);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const start = () => {
    if (disabled || timerRef.current) return;
    setHolding(true);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      setHolding(false);
      onConfirm();
    }, holdMs);
  };

  useEffect(() => cancel, []);

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={ariaLabel}
      title={title || 'Press and hold to confirm'}
      onPointerDown={start}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          start();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          cancel();
        }
      }}
      className={clsx(styles.btnHold, holding && styles.holding, className)}
    >
      {children}
      <span className={styles.fill} aria-hidden="true">
        {holdLabel ?? 'Keep holding…'}
      </span>
    </button>
  );
}
