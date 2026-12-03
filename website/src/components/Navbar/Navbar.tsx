'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Menu, Moon, Sun, X } from 'lucide-react';
import BrandMark from '@/components/BrandMark/BrandMark';
import { siteConfig } from '@/config/site';
import { useLocale } from '@/i18n/LocaleContext';
import styles from './Navbar.module.css';

const THEME_KEY = 'ema_website_theme_v1';
const THEME_EVENT = 'ema-website-theme-change';

function subscribeTheme(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(THEME_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(THEME_EVENT, callback);
  };
}

function getThemeSnapshot(): 'light' | 'dark' {
  try {
    if (localStorage.getItem(THEME_KEY) === 'dark') return 'dark';
  } catch {
    // ignore
  }
  return 'light';
}

function getThemeServerSnapshot(): 'light' | 'dark' {
  return 'light';
}

export default function Navbar() {
  const { locale, toggleLocale, t } = useLocale();
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot
  );
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }, [theme]);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // ignore
    }
    window.dispatchEvent(new Event(THEME_EVENT));
  };

  const navItems = [
    { href: '/#product', label: t.nav.product },
    { href: '/#whitelabel', label: t.nav.whitelabel },
    { href: '/security', label: t.nav.security },
    { href: '/#pricing', label: t.nav.pricing },
    { href: '/#faq', label: t.nav.faq },
  ];

  return (
    <header className={`${styles.header} no-print`}>
      <div className="container">
        <div className={styles.bar}>
          <Link href="/" className={styles.brand} onClick={() => setMenuOpen(false)}>
            <BrandMark size={28} />
            <div className={styles.brandText}>
              <span className={styles.brandName}>{siteConfig.brandName}</span>
              <span className={styles.brandEdition}>{siteConfig.editionLabel}</span>
            </div>
          </Link>

          <nav className={styles.desktopNav} aria-label="Main navigation">
            {navItems.map((item) => (
              <Link key={item.href} href={item.href} className={styles.navLink}>
                {item.label}
              </Link>
            ))}
          </nav>

          <div className={styles.actions}>
            <button
              type="button"
              onClick={toggleLocale}
              className="locale-pill"
              aria-label="Switch language"
            >
              {locale === 'fi' ? 'EN' : 'FI'}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className={styles.iconBtn}
              aria-label={t.nav.toggleTheme}
              title={t.nav.toggleTheme}
            >
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </button>

            <Link href="/order" className={`btn btn-primary ${styles.desktopCta}`}>
              {t.nav.orderCta}
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className={`${styles.iconBtn} ${styles.mobileMenuBtn}`}
              aria-label={t.nav.menuOpen}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className={styles.mobileDrawer}>
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={styles.mobileLink}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/order"
              className="btn btn-primary"
              onClick={() => setMenuOpen(false)}
            >
              {t.nav.orderCta}
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
