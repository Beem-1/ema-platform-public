'use client';

import React from 'react';
import { Popover as BasePopover } from '@base-ui/react/popover';
import clsx from 'clsx';
import styles from './Popover.module.css';

export const PopoverRoot = BasePopover.Root;
export const PopoverTrigger = BasePopover.Trigger;
export const PopoverClose = BasePopover.Close;

interface PopoverContentProps {
  children: React.ReactNode;
  side?: 'top' | 'bottom' | 'left' | 'right';
  align?: 'start' | 'center' | 'end';
  sideOffset?: number;
  className?: string;
  ariaLabel?: string;
}

/**
 * Frosted glass popover anchored to its trigger via `transform-origin: var(--transform-origin)`.
 */
export function PopoverContent({
  children,
  side = 'bottom',
  align = 'end',
  sideOffset = 10,
  className,
  ariaLabel,
}: PopoverContentProps) {
  return (
    <BasePopover.Portal>
      <BasePopover.Positioner side={side} align={align} sideOffset={sideOffset} className={styles.positioner}>
        <BasePopover.Popup aria-label={ariaLabel} className={clsx(styles.popup, className)}>
          {children}
        </BasePopover.Popup>
      </BasePopover.Positioner>
    </BasePopover.Portal>
  );
}
