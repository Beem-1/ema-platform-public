'use client';

import React from 'react';
import { MotionConfig } from 'motion/react';
import { Tooltip } from '@base-ui/react/tooltip';

/**
 * Client-side motion and tooltip context providers.
 * - MotionConfig respects the user's OS reduced-motion setting across all Motion springs.
 * - Tooltip.Provider gives 450ms initial delay and instant subsequent tooltip transitions.
 */
export function ClientProviders({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <Tooltip.Provider delay={450} closeDelay={0}>
        {children}
      </Tooltip.Provider>
    </MotionConfig>
  );
}
