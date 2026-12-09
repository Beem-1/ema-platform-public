import React from 'react';
import Svg, { Circle, Line } from 'react-native-svg';

export function SunburstMark({ inkColor, sageColor }: { inkColor: string; sageColor: string }) {
  const rays = Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8);
  return (
    <Svg width={32} height={32} viewBox="0 0 36 36">
      <Circle
        cx="18"
        cy="18"
        r="17"
        stroke={inkColor}
        strokeOpacity="0.18"
        strokeWidth="1.2"
        fill="none"
      />
      {rays.map((rad, idx) => {
        const rOuter = idx % 2 === 0 ? 14 : 11.5;
        const rInner = 5.5;
        const sin = Math.sin(rad);
        const cos = Math.cos(rad);
        return (
          <Line
            key={idx}
            x1={18 + rInner * sin}
            y1={18 - rInner * cos}
            x2={18 + rOuter * sin}
            y2={18 - rOuter * cos}
            stroke={inkColor}
            strokeWidth={idx % 2 === 0 ? '1.6' : '1.15'}
            strokeLinecap="round"
          />
        );
      })}
      <Circle cx="18" cy="18" r="3.4" fill={sageColor} />
    </Svg>
  );
}
