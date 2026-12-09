import { type ReactNode } from 'react';
import styles from './EmptyState.module.css';

/** Says why there is nothing here yet and offers the one thing to do about it. */
export function EmptyState({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <section className={`bento-card ${styles.empty}`} aria-label={title}>
      <h2>{title}</h2>
      <p>{text}</p>
      {children && <div className={styles.actions}>{children}</div>}
    </section>
  );
}
