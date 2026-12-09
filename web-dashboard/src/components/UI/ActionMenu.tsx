'use client';

import React from 'react';
import { Menu } from '@base-ui/react/menu';
import clsx from 'clsx';
import styles from './ActionMenu.module.css';

export const MenuRoot = Menu.Root;
export const MenuTrigger = Menu.Trigger;

interface MenuContentProps {
  children: React.ReactNode;
  side?: 'top' | 'bottom' | 'left' | 'right';
  align?: 'start' | 'center' | 'end';
  sideOffset?: number;
  className?: string;
}

export function MenuContent({
  children,
  side = 'bottom',
  align = 'end',
  sideOffset = 8,
  className,
}: MenuContentProps) {
  return (
    <Menu.Portal>
      <Menu.Positioner side={side} align={align} sideOffset={sideOffset} className={styles.positioner}>
        <Menu.Popup className={clsx(styles.popup, className)}>
          {children}
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  );
}

interface MenuItemProps {
  children: React.ReactNode;
  onClick?: () => void;
  danger?: boolean;
  active?: boolean;
  disabled?: boolean;
  className?: string;
  title?: string;
}

export function MenuItem({
  children,
  onClick,
  danger,
  active,
  disabled,
  className,
  title,
}: MenuItemProps) {
  return (
    <Menu.Item
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={clsx(
        styles.item,
        active && styles.itemActive,
        danger && styles.itemDanger,
        className
      )}
    >
      {children}
    </Menu.Item>
  );
}
