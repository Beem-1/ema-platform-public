'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Command } from 'cmdk';
import {
  Search,
  LayoutDashboard,
  FlaskConical,
  ClipboardList,
  CalendarClock,
  Users,
  MessageSquare,
  Download,
  History,
  Copy,
  Sun,
  Moon,
  Monitor,
  Plus,
} from 'lucide-react';
import { useStudy } from '@/components/StudyContext/StudyContext';
import { useFeedback } from './FeedbackProvider';
import {
  applyVisualSettings,
  loadResearcherSettings,
  saveResearcherSettings,
  type ThemePreference,
} from '@/utils/userSettings';
import styles from './CommandPalette.module.css';

const OPEN_COMMAND_PALETTE_EVENT = 'ema:open-command-palette';
/** Fired whenever the palette opens or closes, so its trigger can show the state. */
export const COMMAND_PALETTE_STATE_EVENT = 'ema:command-palette-state';

export function triggerCommandPalette() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OPEN_COMMAND_PALETTE_EVENT));
  }
}

/**
 * ⌘K / Ctrl+K Command Palette.
 * Zero open/close animation per Emil's 100+/day & keyboard-initiated rule.
 */
export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { activeStudy, studies, setActiveStudy } = useStudy();
  const { toast } = useFeedback();
  const openerRef = useRef<HTMLElement | null>(null);

  // Tell the trigger the state, and give focus back to whatever opened the
  // palette when it closes, so keyboard users land where they started.
  useEffect(() => {
    window.dispatchEvent(new CustomEvent(COMMAND_PALETTE_STATE_EVENT, { detail: { open } }));
    if (!open) {
      const opener = openerRef.current;
      openerRef.current = null;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    }
  }, [open]);

  useEffect(() => {
    // Remember what had focus before the palette takes it (its input autofocuses).
    const rememberOpener = () => {
      if (!open) {
        openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        rememberOpener();
        setOpen((v) => !v);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    const onCustomOpen = () => {
      rememberOpener();
      setOpen(true);
    };

    document.addEventListener('keydown', onKeyDown);
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, onCustomOpen);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, onCustomOpen);
    };
  }, [open]);

  if (!open) return null;

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  const setTheme = (theme: ThemePreference) => {
    const next = { ...loadResearcherSettings(), theme };
    saveResearcherSettings(next);
    applyVisualSettings(next);
    setOpen(false);
    toast(`Appearance set to ${theme}`, 'info');
  };

  const copyJoinCode = async () => {
    if (!activeStudy?.clinic_code) return;
    setOpen(false);
    try {
      await navigator.clipboard.writeText(activeStudy.clinic_code);
      toast(`Copied study join code ${activeStudy.clinic_code}`, 'success');
    } catch {
      toast(`Study join code: ${activeStudy.clinic_code}`, 'info');
    }
  };

  return (
    <div className={styles.overlay} onClick={() => setOpen(false)}>
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-label="Command menu"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Search">
          <div className={styles.inputRow}>
            <Search size={16} className={styles.searchIcon} aria-hidden="true" />
            <Command.Input
              autoFocus
              placeholder="Jump to page, switch study, or run action..."
              className={styles.input}
            />
            <span className={styles.kbdHint}>ESC</span>
          </div>

          <Command.List className={styles.list}>
            <Command.Empty className={styles.empty}>No matching commands found.</Command.Empty>

            <Command.Group>
              <div className={styles.groupHeading}>Navigation</div>
              <Command.Item className={styles.item} onSelect={() => go('/')}>
                <span className={styles.itemLeft}><LayoutDashboard size={15} />{' '}Overview</span>
                <span className={styles.itemMeta}>/</span>
              </Command.Item>
              <Command.Item className={styles.item} onSelect={() => go('/protocols')}>
                <span className={styles.itemLeft}><FlaskConical size={15} />{' '}Studies</span>
                <span className={styles.itemMeta}>/protocols</span>
              </Command.Item>
              <Command.Item className={styles.item} onSelect={() => go('/surveys')}>
                <span className={styles.itemLeft}><ClipboardList size={15} />{' '}Surveys</span>
                <span className={styles.itemMeta}>/surveys</span>
              </Command.Item>
              <Command.Item className={styles.item} onSelect={() => go('/schedules')}>
                <span className={styles.itemLeft}><CalendarClock size={15} />{' '}All sends (queue)</span>
                <span className={styles.itemMeta}>/schedules</span>
              </Command.Item>
              <Command.Item className={styles.item} onSelect={() => go('/participants')}>
                <span className={styles.itemLeft}><Users size={15} />{' '}Participants</span>
                <span className={styles.itemMeta}>/participants</span>
              </Command.Item>
              <Command.Item className={styles.item} onSelect={() => go('/chat')}>
                <span className={styles.itemLeft}><MessageSquare size={15} />{' '}Participant Messages</span>
                <span className={styles.itemMeta}>/chat</span>
              </Command.Item>
              <Command.Item className={styles.item} onSelect={() => go('/export')}>
                <span className={styles.itemLeft}><Download size={15} />{' '}{'Data Export & Codebooks'}</span>
                <span className={styles.itemMeta}>/export</span>
              </Command.Item>
              <Command.Item className={styles.item} onSelect={() => go('/activity')}>
                <span className={styles.itemLeft}><History size={15} />{' '}Activity Log</span>
                <span className={styles.itemMeta}>/activity</span>
              </Command.Item>
            </Command.Group>

            <Command.Group>
              <div className={styles.groupHeading}>Quick Actions</div>
              <Command.Item className={styles.item} onSelect={() => go('/surveys/create')}>
                <span className={styles.itemLeft}><Plus size={15} />{' '}New survey</span>
              </Command.Item>
              {activeStudy?.clinic_code && (
                <Command.Item className={styles.item} onSelect={copyJoinCode}>
                  <span className={styles.itemLeft}><Copy size={15} />{' '}Copy join code</span>
                  <span className={styles.itemMeta}>{activeStudy.clinic_code}</span>
                </Command.Item>
              )}
              <Command.Item className={styles.item} onSelect={() => setTheme('light')}>
                <span className={styles.itemLeft}><Sun size={15} />{' '}Theme: Light</span>
              </Command.Item>
              <Command.Item className={styles.item} onSelect={() => setTheme('dark')}>
                <span className={styles.itemLeft}><Moon size={15} />{' '}Theme: Dark</span>
              </Command.Item>
              <Command.Item className={styles.item} onSelect={() => setTheme('system')}>
                <span className={styles.itemLeft}><Monitor size={15} />{' '}Theme: Same as system</span>
              </Command.Item>
            </Command.Group>

            {studies.length > 0 && (
              <Command.Group>
                <div className={styles.groupHeading}>Switch Active Study</div>
                {studies.map((s) => (
                  <Command.Item
                    key={s.id}
                    className={styles.item}
                    onSelect={() => {
                      setActiveStudy(s);
                      setOpen(false);
                      toast(`Switched to ${s.name}`, 'info');
                    }}
                  >
                    <span className={styles.itemLeft}>{s.name}</span>
                    <span className={styles.itemMeta}>{s.clinic_code}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
