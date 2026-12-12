'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Copy, Check, AlertTriangle, HelpCircle, Search, ChevronDown, ChevronRight, Ellipsis, FolderKanban } from 'lucide-react';
import { supabase } from '@/utils/supabase';
import { useStudy } from '@/components/StudyContext/StudyContext';
import BrandMark from '@/components/BrandMark/BrandMark';
import Wordmark from '@/components/BrandMark/Wordmark';
import { useFeedback } from '@/components/UI/FeedbackProvider';
import HelpCenter from './HelpCenter';
import { useUnreadMessages } from '@/components/Messaging/useUnreadMessages';
import { ButtonStatusLabel } from '@/components/UI/Button';
import { PopoverRoot, PopoverTrigger, PopoverContent } from '@/components/UI/Popover';
import { MenuRoot, MenuTrigger, MenuContent, MenuItem } from '@/components/UI/ActionMenu';
import { SelectField } from '@/components/UI/SelectField';
import { Tooltip } from '@/components/UI/Tooltip';
import { CommandPalette, triggerCommandPalette, COMMAND_PALETTE_STATE_EVENT } from '@/components/UI/CommandPalette';
import { DEFAULT_SETTINGS, applyVisualSettings, loadResearcherSettings, saveResearcherSettings, type ResearcherSettings } from '@/utils/userSettings';
import { primaryNavItems, governanceNavItems, navIcons, getBreadcrumbs } from './nav';
import { SettingsPopover } from './SettingsPopover';
import { AccountPopover } from './AccountPopover';
import styles from './Sidebar.module.css';

// Same width as the shell grid in globals.css.
const WIDE_QUERY = '(min-width: 1024px) and (min-height: 480px)';

function subscribeToWidth(onChange: () => void) {
  const mq = window.matchMedia(WIDE_QUERY);
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}


const noSubscribe = () => () => {};

function clientSearchShortcut(): '⌘K' | 'Ctrl K' {
  const platform =
    (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ||
    navigator.platform ||
    navigator.userAgent;
  return /mac|iphone|ipad|ipod/i.test(platform) ? '⌘K' : 'Ctrl K';
}

export default function Sidebar() {
  // Wide windows get a left sidebar, narrow ones keep the pill bar under the header.
  const isWide = useSyncExternalStore(
    subscribeToWidth,
    () => window.matchMedia(WIDE_QUERY).matches,
    () => false
  );
  // True after hydration; the tab bar is portaled to <body>, so it needs a document.
  const mounted = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false
  );
  const pathname = usePathname();
  const router = useRouter();
  const [copiedCode, setCopiedCode] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [settings, setSettings] = useState<ResearcherSettings>(() =>
    typeof window !== 'undefined' ? loadResearcherSettings() : DEFAULT_SETTINGS
  );
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  // ⌘K on Apple devices, Ctrl K elsewhere. The server renders ⌘K.
  const searchShortcut = useSyncExternalStore(noSubscribe, clientSearchShortcut, () => '⌘K' as const);

  useEffect(() => {
    const onState = (e: Event) => setPaletteOpen(Boolean((e as CustomEvent<{ open: boolean }>).detail?.open));
    window.addEventListener(COMMAND_PALETTE_STATE_EVENT, onState);
    return () => window.removeEventListener(COMMAND_PALETTE_STATE_EVENT, onState);
  }, []);

  const navRef = useRef<HTMLElement>(null);
  const [pillRect, setPillRect] = useState<{ left: number; width: number; visible: boolean }>({
    left: 0,
    width: 0,
    visible: false,
  });

  const { activeStudy, setActiveStudy, studies, error, retry } = useStudy();
  const { toast } = useFeedback();
  // Scroll edge effect: subtle border + shadow only when content scrolls underneath
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    applyVisualSettings(settings);
  }, [settings]);

  useEffect(() => {
    let cancelled = false;
    supabase.auth.getUser().then(({ data }) => {
      if (!cancelled) setUserEmail(data.user?.email || null);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (settings.theme !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyVisualSettings(settings);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [settings]);

  const updateSetting = <K extends keyof ResearcherSettings>(key: K, value: ResearcherSettings[K]) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: value };
      saveResearcherSettings(next);
      return next; // the effect above applies it
    });
  };

  const activeStudyId = activeStudy?.id ?? null;
  const unreadCount = useUnreadMessages(activeStudyId).count ?? 0;

  // After the first route change, page containers stop fading in (see .page-enter).
  // A layout effect, so the flag lands before the new page is painted.
  const firstPathname = useRef(pathname);
  useLayoutEffect(() => {
    if (pathname !== firstPathname.current) document.documentElement.dataset.navigated = 'true';
  }, [pathname]);

  // Measure active pill for compositor-only sliding indicator
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const activeEl = nav.querySelector<HTMLElement>('[aria-current="page"]');
    if (!activeEl) {
      setPillRect((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }
    setPillRect({
      left: activeEl.offsetLeft,
      width: activeEl.offsetWidth,
      visible: true,
    });
    activeEl.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [pathname, unreadCount, isWide]);

  const handleCopyClinicCode = async () => {
    if (!activeStudy?.clinic_code) return;
    try {
      await navigator.clipboard.writeText(activeStudy.clinic_code);
      setCopiedCode(true);
      toast(`Copied study join code ${activeStudy.clinic_code}`, 'success');
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      toast(`Study join code: ${activeStudy.clinic_code}`, 'info');
    }
  };
  const studyOptions = useMemo(
    () => [
      { value: '__none__', label: '— No study selected —' },
      ...studies.map((s) => ({ value: s.id, label: s.name })),
    ],
    [studies]
  );
  const activeGovItem = governanceNavItems.find((item) => pathname?.startsWith(item.href));
  const isGovernanceActive = Boolean(activeGovItem);
  const breadcrumbs = getBreadcrumbs(pathname);
  // Phone tab bar: the four daily destinations, everything else under "More".
  const phoneTabItems = primaryNavItems.filter((i) => i.href !== '/protocols');
  const moreItems = [{ href: '/protocols', label: 'Studies', icon: FolderKanban }, ...governanceNavItems];
  const isMoreActive = moreItems.some((item) => pathname?.startsWith(item.href));

  const renderNavLink = (
    item: { href: string; label: string; icon?: (typeof navIcons)[string] },
    className: string,
    activeClassName: string
  ) => {
    const isActive =
      pathname === item.href ||
      (item.href !== '/' && pathname?.startsWith(item.href)) ||
      // The queue of all sends belongs under Surveys.
      (item.href === '/surveys' && pathname === '/schedules');
    const Icon = item.icon;
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={isActive ? 'page' : undefined}
        className={`${className} ${isActive ? activeClassName : ''}`}
      >
        {Icon && <Icon size={17} aria-hidden="true" />}
        <span className={styles.navLabel}>{item.label}</span>
        {item.href === '/chat' && settings.showUnreadBadge && unreadCount > 0 && (
          <span className={styles.unreadDot} title={`${unreadCount} unread`}>
            <span className="sr-only">{`${unreadCount} unread`}</span>
          </span>
        )}
      </Link>
    );
  };

  const brandLink = (
    <Link href="/" className={styles.brandLink}>
      <BrandMark size={30} />
      <Wordmark />
    </Link>
  );
  const breadcrumbBar = breadcrumbs && (
    <div className={styles.breadcrumbBar} aria-label="Breadcrumb">
      {breadcrumbs.map((crumb, idx) => (
        <span key={idx} style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-1)' }}>
          {idx > 0 && <ChevronRight size={12} aria-hidden="true" />}
          {crumb.href ? (
            <Link href={crumb.href} className={styles.breadcrumbLink}>
              {crumb.label}
            </Link>
          ) : (
            <span className={styles.breadcrumbCurrent}>{crumb.label}</span>
          )}
        </span>
      ))}
    </div>
  );

  return (
    <>
      {isWide && (
        <aside className={styles.rail}>
          <nav className={styles.railNav} aria-label="Primary">
            {primaryNavItems.map((item) =>
              renderNavLink({ ...item, icon: navIcons[item.href] }, styles.railLink, styles.railLinkActive)
            )}
            <span className={styles.railDivider}>
              <span className="sr-only">{'Data & privacy'}</span>
            </span>
            {governanceNavItems.map((item) => renderNavLink(item, styles.railLink, styles.railLinkActive))}
          </nav>
        </aside>
      )}

      <header className={`${styles.shellHeader} ${scrolled ? styles.shellHeaderScrolled : ''}`}>
        <div className={styles.headerInner}>
          <div className={styles.topRow}>
            {/* Brand Identity + Study Context Selector Pill */}
            <div className={styles.brandCluster}>
              {brandLink}

              {studies.length > 0 && (
                <div className={styles.studySelectorPill}>
                  <div className={styles.studySelectWrap}>
                    <SelectField
                      ariaLabel="Active study"
                      variant="pill"
                      value={activeStudy?.id || '__none__'}
                      onValueChange={(val) => {
                        const s = studies.find((st) => st.id === val);
                        setActiveStudy(s || null);
                      }}
                      options={studyOptions}
                    />
                  </div>
                  {activeStudy?.clinic_code && (
                    <Tooltip label="Copy join code">
                      <button
                        type="button"
                        onClick={handleCopyClinicCode}
                        className={styles.clinicCodeBtn}
                        aria-label="Copy join code"
                      >
                        <ButtonStatusLabel
                          active={copiedCode}
                          minWidth="74px"
                          idle={
                            <>
                              <span className={styles.clinicCodeText}>{activeStudy.clinic_code}</span>
                              <Copy size={12} aria-hidden="true" />
                            </>
                          }
                          done={
                            <>
                              <span className={styles.clinicCodeText}>Copied</span>
                              <Check size={12} aria-hidden="true" />
                            </>
                          }
                        />
                      </button>
                    </Tooltip>
                  )}
                </div>
              )}
            </div>

            {isWide && breadcrumbBar}

            {/* Right Utility Actions: ⌘K + Help + Settings + Log Out */}
            <div className={styles.actionsCluster}>
              <Tooltip label={`Search (${searchShortcut})`}>
                <button
                  type="button"
                  onClick={triggerCommandPalette}
                  className={styles.cmdBtn}
                  aria-label="Open command menu"
                  aria-haspopup="dialog"
                  aria-expanded={paletteOpen}
                  aria-keyshortcuts={searchShortcut === '⌘K' ? 'Meta+K' : 'Control+K'}
                >
                  <Search size={14} aria-hidden="true" />
                  <span className={styles.cmdLabel}>Search</span>
                  <kbd className={styles.cmdKbd}>{searchShortcut}</kbd>
                </button>
              </Tooltip>

              {/* Help (?) Popover */}
              <PopoverRoot open={helpOpen} onOpenChange={setHelpOpen}>
                <Tooltip label="Help & guides">
                  <PopoverTrigger
                    className={styles.iconPill}
                    aria-label="Help and guides"
                  >
                    <HelpCircle size={17} />
                  </PopoverTrigger>
                </Tooltip>
                <PopoverContent side="bottom" align="end" ariaLabel="Help and guides">
                  <HelpCenter pathname={pathname} onClose={() => setHelpOpen(false)} />
                </PopoverContent>
              </PopoverRoot>

              <SettingsPopover settings={settings} updateSetting={updateSetting} userEmail={userEmail} studyId={activeStudy?.id ?? null} />

              <AccountPopover userEmail={userEmail} />
            </div>
          </div>

          {/* Primary Frosted Pill Navigation + Governance Overflow Menu */}
          {!isWide && (
            <div className={styles.navRow}>
              <nav ref={navRef} className={`${styles.pillNav} ${styles.pillNavTabletUp}`} aria-label="Primary">
                <span
                  aria-hidden="true"
                  className={styles.activeSlidePill}
                  style={{
                    width: `${pillRect.width}px`,
                    transform: `translateX(${pillRect.left}px)`,
                    opacity: pillRect.visible ? 1 : 0,
                  }}
                />
                {primaryNavItems.map((item) => renderNavLink(item, styles.navPill, styles.navPillActive))}

                {/* Governance Overflow Menu (Data Export, Activity Log) */}
                <MenuRoot>
                  <MenuTrigger
                    className={`${styles.govTrigger} ${isGovernanceActive ? styles.govTriggerActive : ''}`}
                  >
                    <span>{activeGovItem ? activeGovItem.label : 'Data & privacy'}</span>
                    <ChevronDown size={14} aria-hidden="true" />
                  </MenuTrigger>
                  <MenuContent side="bottom" align="end">
                    {governanceNavItems.map((item) => {
                      const Icon = item.icon;
                      const active = pathname?.startsWith(item.href);
                      return (
                        <MenuItem
                          key={item.href}
                          active={active}
                          onClick={() => router.push(item.href)}
                        >
                          <Icon size={15} />
                          <span>{item.label}</span>
                        </MenuItem>
                      );
                    })}
                  </MenuContent>
                </MenuRoot>
              </nav>

              {breadcrumbBar}
            </div>
          )}

          {error && (
            <div role="alert" className={styles.errorBanner}>
              <AlertTriangle size={16} />
              <span>{error}</span>
              <button type="button" onClick={retry} className="btn btn-sm">
                Try again
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Phones: thumb-reach tab bar. Tablets keep the pill bar in the header. */}
      {/* Portaled out of #app-shell-frame: its sheet push-back transform would otherwise
          become the containing block of this fixed bar and carry it to the bottom of the page. */}
      {!isWide && mounted && createPortal(
        <nav className={styles.tabBar} aria-label="Main">
          {phoneTabItems.map((item) => renderNavLink({ ...item, icon: navIcons[item.href] }, styles.tabItem, styles.tabItemActive))}
          <MenuRoot>
            <MenuTrigger className={`${styles.tabItem} ${isMoreActive ? styles.tabItemActive : ''}`}>
              <Ellipsis size={20} aria-hidden="true" />
              <span className={styles.navLabel}>More</span>
            </MenuTrigger>
            <MenuContent side="top" align="end">
              {moreItems.map((item) => {
                const Icon = item.icon;
                return (
                  <MenuItem
                    key={item.href}
                    active={pathname?.startsWith(item.href)}
                    onClick={() => router.push(item.href)}
                  >
                    <Icon size={15} />
                    <span>{item.label}</span>
                  </MenuItem>
                );
              })}
            </MenuContent>
          </MenuRoot>
        </nav>,
        document.body
      )}

      <CommandPalette />
    </>
  );
}