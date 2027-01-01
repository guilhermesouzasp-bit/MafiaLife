import React, { useId } from 'react';

interface PrisonGripHandProps {
  x: number;
  y: number;
  rotation?: number;
  scale?: number;
  skin?: string;
}

function shadeHex(hex: string, amount: number): string {
  const raw = hex.replace('#', '');
  if (raw.length !== 6) return hex;
  const channel = (start: number) =>
    Math.max(0, Math.min(255, parseInt(raw.slice(start, start + 2), 16) + amount))
      .toString(16)
      .padStart(2, '0');
  return `#${channel(0)}${channel(2)}${channel(4)}`;
}

export const PrisonGripHand: React.FC<PrisonGripHandProps> = ({
  x,
  y,
  rotation = -24,
  scale = 1,
  skin = '#C68863',
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const shadow = shadeHex(skin, -38);
  const highlight = shadeHex(skin, 28);

  return (
    <g
      transform={`translate(${x} ${y}) rotate(${rotation}) scale(${scale})`}
      data-prison-tool-grip="true"
    >
      <defs>
        <linearGradient id={`prisonGripSkin${uid}`} x1="0" y1="0" x2="1" y2="0.7">
          <stop offset="0" stopColor={shadow} />
          <stop offset="0.38" stopColor={skin} />
          <stop offset="0.68" stopColor={highlight} />
          <stop offset="1" stopColor={shadow} />
        </linearGradient>
      </defs>
      <path
        d="M-11,-11 Q-10,-16 -5,-15 L5,-13 Q13,-11 13,-4 L10,8 Q7,15 -2,14 L-10,9 Q-15,4 -12,-5Z"
        fill={`url(#prisonGripSkin${uid})`}
        stroke={shadow}
        strokeOpacity="0.75"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <path
        d="M-9,-7 Q-4,-3 3,-4 M-10,-2 Q-4,2 4,1 M-8,3 Q-2,7 6,5"
        fill="none"
        stroke={shadow}
        strokeOpacity="0.72"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <path
        d="M-9,-10 Q-14,-8 -13,-3 Q-12,0 -8,1 M2,-12 Q4,-7 9,-5"
        fill="none"
        stroke={highlight}
        strokeOpacity="0.7"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M-5,-12 Q-1,-14 3,-11 M4,-10 Q8,-11 10,-7"
        fill="none"
        stroke="#FFF4E1"
        strokeOpacity="0.38"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </g>
  );
};
