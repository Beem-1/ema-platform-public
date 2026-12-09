import React, { useEffect } from 'react';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { EASE_OUT } from '../constants/motion';

export function SubtleReveal({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: any;
}) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(withTiming(1, { duration: 160, easing: EASE_OUT }));
  }, [progress]);

  const animStyle = useAnimatedStyle(() => {
    const p = progress.get();
    if (reduced) return { opacity: p };
    return {
      opacity: p,
      transform: [{ scale: 0.95 + 0.05 * p }],
    };
  });

  return <Animated.View style={[style, animStyle]}>{children}</Animated.View>;
}
