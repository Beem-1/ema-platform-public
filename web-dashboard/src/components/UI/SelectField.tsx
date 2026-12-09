'use client';

import { Select } from '@base-ui/react/select';
import { Check, ChevronDown } from 'lucide-react';
import clsx from 'clsx';
import styles from './SelectField.module.css';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectFieldProps {
  /** Lets a visible <label htmlFor> point at the trigger. */
  id?: string;
  value: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  ariaLabel: string;
  placeholder?: string;
  variant?: 'default' | 'pill';
  className?: string;
  disabled?: boolean;
}

/**
 * Accessible, frosted Base UI Select replacing native OS <select> dropdowns.
 */
export function SelectField({
  id,
  value,
  onValueChange,
  options,
  ariaLabel,
  placeholder = 'Select...',
  variant = 'default',
  className,
  disabled,
}: SelectFieldProps) {
  const selected = options.find((o) => o.value === value);

  return (
    <Select.Root
      value={value}
      onValueChange={(next) => {
        if (typeof next === 'string') onValueChange(next);
      }}
      disabled={disabled}
    >
      <Select.Trigger
        id={id}
        aria-label={ariaLabel}
        className={clsx(styles.trigger, variant === 'pill' && styles.pillTrigger, className)}
      >
        <span className={styles.value}>{selected ? selected.label : placeholder}</span>
        <ChevronDown size={14} className={styles.chevron} aria-hidden="true" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner sideOffset={6} align="start" className={styles.positioner}>
          <Select.Popup className={styles.popup}>
            {options.map((opt) => (
              <Select.Item key={opt.value} value={opt.value} className={styles.item}>
                <span className={styles.check} aria-hidden="true">
                  <Select.ItemIndicator>
                    <Check size={13} />
                  </Select.ItemIndicator>
                </span>
                <Select.ItemText>{opt.label}</Select.ItemText>
              </Select.Item>
            ))}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}
