import React, { useId } from 'react';

interface PrisonerFigureProps {
  x: number;
  y: number;
  scale?: number;
  skin: string;
  hair: string;
  shirt: string;
  pose?: 'serve' | 'work' | 'stand';
  opacity?: number;
}

interface PrisonGripHandProps {
  x: number;
  y: number;
  skin: string;
  scale?: number;
  pose?: 'tray' | 'tool';
  rotation?: number;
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

export const PrisonerFigure: React.FC<PrisonerFigureProps> = ({
  x,
  y,
  scale = 1,
  skin,
  hair,
  shirt,
  pose = 'stand',
  opacity = 1,
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const skinLight = shadeHex(skin, 28);
  const skinMid = shadeHex(skin, -12);
  const skinShadow = shadeHex(skin, -38);
  const shirtLight = shadeHex(shirt, 24);
  const shirtShadow = shadeHex(shirt, -34);
  const trouser = shadeHex(shirt, -16);
  const leftElbow = pose === 'serve' ? [-43, 74] : pose === 'work' ? [-48, 71] : [-41, 77];
  const rightElbow = pose === 'serve' ? [43, 74] : pose === 'work' ? [47, 68] : [41, 77];
  const leftWrist = pose === 'serve' ? [-49, 102] : pose === 'work' ? [-34, 96] : [-43, 107];
  const rightWrist = pose === 'serve' ? [49, 102] : pose === 'work' ? [60, 94] : [43, 107];

  const renderArm = (
    side: -1 | 1,
    elbow: number[],
    wrist: number[]
  ) => {
    const sx = side * 29;
    const sy = 51;
    const ex = elbow[0];
    const ey = elbow[1];
    const wx = wrist[0];
    const wy = wrist[1];
    const cuffX = sx + (ex - sx) * 0.53;
    const cuffY = sy + (ey - sy) * 0.53;
    return (
      <g key={side}>
        <path
          d={`M${sx},${sy} Q${sx + side * 10},${sy + 8} ${ex},${ey} Q${ex + side * 5},${ey + 13} ${wx},${wy}`}
          fill="none"
          stroke="#09090B"
          strokeOpacity="0.28"
          strokeWidth="17"
          strokeLinecap="round"
        />
        <path
          d={`M${sx},${sy} Q${sx + side * 10},${sy + 8} ${ex},${ey}`}
          fill="none"
          stroke={`url(#skin${uid})`}
          strokeWidth="15"
          strokeLinecap="round"
        />
        <path
          d={`M${ex},${ey} Q${(ex + wx) / 2 + side * 3},${(ey + wy) / 2} ${wx},${wy}`}
          fill="none"
          stroke={`url(#skin${uid})`}
          strokeWidth="11"
          strokeLinecap="round"
        />
        <path
          d={`M${sx},${sy} Q${sx + side * 10},${sy + 8} ${cuffX},${cuffY}`}
          fill="none"
          stroke={`url(#shirt${uid})`}
          strokeWidth="19"
          strokeLinecap="round"
        />
        <path
          d={`M${cuffX - side * 6},${cuffY + 4} Q${cuffX},${cuffY + 7} ${cuffX + side * 5},${cuffY + 2}`}
          fill="none"
          stroke={shirtShadow}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d={`M${ex - side * 4},${ey - 1} Q${ex},${ey + 3} ${ex + side * 4},${ey}`}
          fill="none"
          stroke={skinShadow}
          strokeOpacity="0.55"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d={`M${(ex + wx) / 2 - side * 3},${(ey + wy) / 2} Q${(ex + wx) / 2},${(ey + wy) / 2 - 3} ${wx + side},${wy - 5}`}
          fill="none"
          stroke={skinLight}
          strokeOpacity="0.48"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <ellipse cx={wx} cy={wy + 5} rx="8" ry="9" fill={`url(#skin${uid})`} />
        <path
          d={`M${wx - 5},${wy + 3} Q${wx - 3},${wy + 7} ${wx - 4},${wy + 9} M${wx},${wy + 2} Q${wx + 2},${wy + 6} ${wx + 1},${wy + 9} M${wx + 5},${wy + 3} Q${wx + 7},${wy + 6} ${wx + 6},${wy + 8}`}
          fill="none"
          stroke={skinShadow}
          strokeOpacity="0.62"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </g>
    );
  };

  return (
    <g
      transform={`translate(${x} ${y}) scale(${scale})`}
      opacity={opacity}
      data-prisoner-figure="true"
    >
      <defs>
        <linearGradient id={`skin${uid}`} x1="0" y1="0" x2="1" y2="0.2">
          <stop offset="0" stopColor={skinShadow} />
          <stop offset="0.3" stopColor={skin} />
          <stop offset="0.58" stopColor={skinLight} />
          <stop offset="1" stopColor={skinMid} />
        </linearGradient>
        <linearGradient id={`shirt${uid}`} x1="0" y1="0" x2="1" y2="0.25">
          <stop offset="0" stopColor={shirtShadow} />
          <stop offset="0.35" stopColor={shirt} />
          <stop offset="0.6" stopColor={shirtLight} />
          <stop offset="1" stopColor={shirtShadow} />
        </linearGradient>
      </defs>

      {pose !== 'serve' && (
        <g>
          <path d="M-20,99 L-18,139 L-4,139 L0,108 L4,139 L19,139 L20,99Z" fill={trouser} />
          <path d="M-18,137 L-19,145 L-2,145 L-1,138 M5,138 L7,145 L22,145 L19,137" fill="#17181D" />
          <path d="M-15,105 L-8,108 M8,108 L15,105" stroke="#111217" strokeWidth="2" opacity="0.6" />
        </g>
      )}

      <path d="M-8,34 L-8,51 L8,51 L8,34Z" fill={`url(#skin${uid})`} />
      <path
        d="M-15,41 Q-25,45 -37,52 L-43,81 Q-38,94 -31,104 Q0,114 31,104 Q38,94 43,81 L37,52 Q25,45 15,41 Q0,48 -15,41Z"
        fill={`url(#shirt${uid})`}
      />
      <path d="M-14,43 Q0,55 14,43 M-22,60 Q-8,67 0,64 Q8,67 22,60" fill="none" stroke="#F8FAFC" strokeOpacity="0.14" strokeWidth="2" />
      <path d="M-29,52 Q-34,73 -31,89 M29,52 Q34,73 31,89" fill="none" stroke={shirtShadow} strokeOpacity="0.7" strokeWidth="2" />
      <path d="M-8,45 L0,53 L8,45" fill="none" stroke={shirtShadow} strokeWidth="2.2" strokeLinejoin="round" />

      {renderArm(-1, leftElbow, leftWrist)}
      {renderArm(1, rightElbow, rightWrist)}

      <path
        d="M-14,15 Q-17,1 -5,-3 Q10,-8 15,5 Q18,17 13,29 Q7,39 0,39 Q-9,38 -13,29Z"
        fill={`url(#skin${uid})`}
      />
      <ellipse cx="-14" cy="18" rx="3.2" ry="5" fill={skinMid} />
      <ellipse cx="14" cy="18" rx="3.2" ry="5" fill={skinMid} />
      <path
        d={`M-15,12 Q-14,-4 0,-5 Q15,-4 16,11 Q9,5 4,2 Q-4,9 -15,12Z`}
        fill={hair}
      />
      <path d="M-10,15 Q-7,13 -4,15 M4,15 Q7,13 10,15" fill="none" stroke={shadeHex(hair, -14)} strokeWidth="1.7" strokeLinecap="round" />
      <ellipse cx="-7" cy="19" rx="1.8" ry="1.3" fill="#171717" />
      <ellipse cx="7" cy="19" rx="1.8" ry="1.3" fill="#171717" />
      <path d="M0,18 L-1.6,25 Q0,26 2,25" fill="none" stroke={skinShadow} strokeOpacity="0.65" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M-4,31 Q0,33 4,31" fill="none" stroke="#542F27" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M-11,6 Q-5,0 1,1" fill="none" stroke="#FFFFFF" strokeOpacity="0.14" strokeWidth="1.5" strokeLinecap="round" />
    </g>
  );
};

export const PrisonGripHand: React.FC<PrisonGripHandProps> = ({
  x,
  y,
  skin,
  scale = 1,
  pose = 'tool',
  rotation = 0,
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const shadow = shadeHex(skin, -40);
  const light = shadeHex(skin, 24);

  return (
    <g transform={`translate(${x} ${y}) rotate(${rotation}) scale(${scale})`} data-prison-grip={pose}>
      <defs>
        <linearGradient id={`gripSkin${uid}`} x1="0" y1="0" x2="1" y2="0.7">
          <stop offset="0" stopColor={shadow} />
          <stop offset="0.42" stopColor={skin} />
          <stop offset="0.72" stopColor={light} />
          <stop offset="1" stopColor={shadow} />
        </linearGradient>
      </defs>
      {pose === 'tray' ? (
        <g>
          <path
            d="M-9,-8 Q-9,-15 -4,-15 Q0,-15 0,-8 L1,-14 Q2,-19 6,-18 Q10,-17 9,-11 L9,-5 Q14,-10 17,-6 Q19,-3 16,2 L13,11 Q10,17 1,17 L-7,14 Q-13,9 -12,2Z"
            fill={`url(#gripSkin${uid})`}
            stroke={shadow}
            strokeOpacity="0.7"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path d="M-5,-8 L-4,-1 M2,-9 L3,-1 M9,-7 L8,-1 M-8,5 Q-2,9 6,8" fill="none" stroke={shadow} strokeOpacity="0.72" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M-7,-11 Q-3,-13 0,-11" fill="none" stroke="#FFF4E1" strokeOpacity="0.34" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <path
            d="M-12,-11 Q-10,-17 -5,-15 L5,-13 Q13,-11 13,-3 L10,8 Q6,15 -3,14 L-11,9 Q-16,3 -12,-11Z"
            fill={`url(#gripSkin${uid})`}
            stroke={shadow}
            strokeOpacity="0.65"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path d="M-10,-7 Q-5,-4 2,-5 M-11,-2 Q-5,1 3,0 M-9,3 Q-3,6 5,4 M2,-12 Q4,-5 10,-3" fill="none" stroke={shadow} strokeOpacity="0.72" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M-4,-12 Q1,-14 6,-11" fill="none" stroke="#FFF4E1" strokeOpacity="0.32" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      )}
    </g>
  );
};
