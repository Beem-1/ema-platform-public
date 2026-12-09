'use client';

import Link from 'next/link';
import { Plus, Smartphone } from 'lucide-react';
import styles from '@/app/page.module.css';

export function QuickActions({
  studyId,
  protocolCount,
  launchingTest,
  onLaunchTest,
}: {
  studyId: string;
  protocolCount: number;
  launchingTest: boolean;
  onLaunchTest: () => void;
}) {
  return (
    <div className={`bento-card ${styles.quickActionsCard}`}>
      <div className={styles.cardTopMeta} style={{ marginBottom: 'var(--space-3)' }}>
        <h3 style={{ margin: 0, fontSize: 'var(--text-base)' }}>Quick Actions</h3>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
        <Link href="/surveys/create" className="btn">
          <Plus size={15} />{' '}New survey
        </Link>
        <Link href="/participants" className="btn">
          <Plus size={15} />{' '}Invite (QR poster)
        </Link>
        <button type="button" onClick={onLaunchTest} disabled={launchingTest} className="btn">
          <Smartphone size={15} />{' '}Try as participant
        </button>
        <Link href={`/protocols/${studyId}`} className="btn">
          Study Schedule ({protocolCount})
        </Link>
      </div>
    </div>
  );
}
