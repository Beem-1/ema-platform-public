'use client';

import React, { createContext, useContext, useEffect, useSyncExternalStore } from 'react';
import { fi, type Dictionary } from './fi';
import { en } from './en';

export type Locale = 'fi' | 'en';

interface LocaleContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  t: Dictionary;
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: 'fi',
  setLocale: () => {},
  toggleLocale: () => {},
  t: fi,
});

const STORAGE_KEY = 'ema_website_locale_v1';
const LOCALE_EVENT = 'ema-website-locale-change';

function subscribeLocale(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(LOCALE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(LOCALE_EVENT, callback);
  };
}

function getLocaleSnapshot(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'fi') return saved;
  } catch {
    // ignore
  }
  return 'fi';
}

function getLocaleServerSnapshot(): Locale {
  return 'fi';
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const locale = useSyncExternalStore(
    subscribeLocale,
    getLocaleSnapshot,
    getLocaleServerSnapshot
  );

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = (next: Locale) => {
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
    window.dispatchEvent(new Event(LOCALE_EVENT));
  };

  const toggleLocale = () => {
    setLocale(locale === 'fi' ? 'en' : 'fi');
  };

  return (
    <LocaleContext.Provider
      value={{
        locale,
        setLocale,
        toggleLocale,
        t: locale === 'fi' ? fi : en,
      }}
    >
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  return useContext(LocaleContext);
}
