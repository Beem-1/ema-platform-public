'use client';

import { Switch as BaseSwitch } from '@base-ui/react/switch';
import clsx from 'clsx';
import styles from './Switch.module.css';

interface SwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  ariaLabel?: string;
  id?: string;
  disabled?: boolean;
  className?: string;
}

/**
 * Apple-style tactile toggle switch built on Base UI Switch.
 */
export function Switch({
  checked,
  onCheckedChange,
  ariaLabel,
  id,
  disabled,
  className,
}: SwitchProps) {
  return (
    <BaseSwitch.Root
      id={id}
      checked={checked}
      onCheckedChange={onCheckedChange}
      aria-label={ariaLabel}
      disabled={disabled}
      className={clsx(styles.root, className)}
    >
      <BaseSwitch.Thumb className={styles.thumb} />
    </BaseSwitch.Root>
  );
}
