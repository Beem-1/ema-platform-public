'use client';

import React, { Fragment, useSyncExternalStore } from 'react';
import { getDisplayPreferences, subscribeDisplayPreferences } from '@/utils/format';
// Loading the settings module applies the stored time zone and clock.
import '@/utils/userSettings';

const snapshot = () => {
  const { timeZone, hour12 } = getDisplayPreferences();
  return `${timeZone}|${hour12}`;
};

/** Redraws the page when the time zone or clock setting changes, so no date is left in the old one. */
export function DisplayTimeBoundary({ children }: { children: React.ReactNode }) {
  const key = useSyncExternalStore(subscribeDisplayPreferences, snapshot, snapshot);
  return <Fragment key={key}>{children}</Fragment>;
}
