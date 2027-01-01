import React, { useId } from 'react';
import type { AvatarConfig } from '../../game/types';
import { generateNpcAvatar } from '../../game/constants';
import { Stylized3DHeadContent } from '../AvatarPortrait';

interface BoxingStylePrisonerProps {
  x: number;
  y: number;
  scale?: number;
  avatar: AvatarConfig;
  shirt: string;
  sleeve?: string;
  pose?: 'tray' | 'work' | 'back';
  opacity?: number;
  happiness?: number;
}

export interface PrisonerProfile {
  name: string;
  avatar: AvatarConfig;
  shirt: string;
  sleeve: string;
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

export const PRISONER_PROFILES: PrisonerProfile[] = [
  {
    name: 'Detento da Ala A',
    avatar: generateNpcAvatar('M', seededRandom(431)),
    shirt: '#3F3F46',
    sleeve: '#52525B',
  },
  {
    name: 'Detento da Ala B',
    avatar: generateNpcAvatar('M', seededRandom(863)),
    shirt: '#374151',
    sleeve: '#4B5563',
  },
  {
    name: 'Detento da Ala C',
    avatar: generateNpcAvatar('M', seededRandom(1297)),
    shirt: '#44403C',
    sleeve: '#57534E',
  },
  {
    name: 'Detento do Pátio',
    avatar: generateNpcAvatar('M', seededRandom(1733)),
    shirt: '#334155',
    sleeve: '#475569',
  },
];

function shadeHex(hex: string, amount: number): string {
  const raw = hex.replace('#', '');
  if (raw.length !== 6) return hex;
  const channel = (start: number) =>
    Math.max(0, Math.min(255, parseInt(raw.slice(start, start + 2), 16) + amount))
      .toString(16)
      .padStart(2, '0');
  return `#${channel(0)}${channel(2)}${channel(4)}`;
}

/**
 * Segmento muscular orgânico no mesmo desenho dos braços do lutador de boxe
 * (drawOrganicMuscleSegment): ventre com volume assimétrico, extremidades
 * arredondadas e sem contorno duro de boneco articulado.
 */
function muscleSegmentPath(
  x1: number,
  y1: number,
  r1: number,
  x2: number,
  y2: number,
  r2: number,
  bulge: number,
  side: -1 | 1
): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const bulgeT = 0.42;
  const midX = x1 + dx * bulgeT;
  const midY = y1 + dy * bulgeT;
  const midRA = r1 + (r2 - r1) * bulgeT + (side === 1 ? bulge : bulge * 0.55);
  const midRB = r1 + (r2 - r1) * bulgeT + (side === -1 ? bulge : bulge * 0.55);
  const f = (value: number) => Math.round(value * 10) / 10;
  return [
    `M${f(x1 + nx * r1)},${f(y1 + ny * r1)}`,
    `Q${f(midX + nx * midRA)},${f(midY + ny * midRA)} ${f(x2 + nx * r2)},${f(y2 + ny * r2)}`,
    `Q${f(x2 + (dx / len) * r2)},${f(y2 + (dy / len) * r2)} ${f(x2 - nx * r2)},${f(y2 - ny * r2)}`,
    `Q${f(midX - nx * midRB)},${f(midY - ny * midRB)} ${f(x1 - nx * r1)},${f(y1 - ny * r1)}`,
    `Q${f(x1 - (dx / len) * r1)},${f(y1 - (dy / len) * r1)} ${f(x1 + nx * r1)},${f(y1 + ny * r1)}`,
    'Z',
  ].join(' ');
}

/**
 * Personagem prisional no padrão visual dos lutadores de boxe
 * (BoxingMinigameModal): métricas de tronco largo com trapézios inclinados,
 * deltoides em gota fundidos ao ombro, braços em segmentos musculares
 * orgânicos com bíceps, dobra de cotovelo e antebraço afilado, pescoço
 * grosso com tendões e sombras de clavícula. A cabeça frontal usa o mesmo
 * renderizador facial do retrato de personalização.
 */
export const BoxingStylePrisoner: React.FC<BoxingStylePrisonerProps> = ({
  x,
  y,
  scale = 1,
  avatar,
  shirt,
  sleeve,
  pose = 'tray',
  opacity = 1,
  happiness = 55,
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const headId = `prisoner-head-${uid}`;
  const skin = avatar.skinTone;
  const hair = avatar.hairColor;
  const arm = sleeve ?? shirt;
  const back = pose === 'back';

  const skinLight = shadeHex(skin, 28);
  const skinShadow = shadeHex(skin, -36);
  const skinDeep = shadeHex(skin, -58);
  const hairLight = shadeHex(hair, 34);
  const shirtLight = shadeHex(shirt, 30);
  const shirtDark = shadeHex(shirt, -34);
  const armLight = shadeHex(arm, 26);
  const armDark = shadeHex(arm, -30);

  // Articulações por pose: ombro, cotovelo e punho, como a guarda do boxe.
  const joints =
    pose === 'tray'
      ? {
          left: { shoulder: [-47, 12], elbow: [-74, 46], wrist: [-54, 80] },
          right: { shoulder: [47, 12], elbow: [74, 46], wrist: [54, 80] },
        }
      : pose === 'work'
        ? {
            left: { shoulder: [-47, 12], elbow: [-70, 44], wrist: [-57, 72] },
            right: { shoulder: [47, 12], elbow: [76, 34], wrist: [86, 64] },
          }
        : {
            left: { shoulder: [-47, 12], elbow: [-68, 48], wrist: [-55, 78] },
            right: { shoulder: [47, 12], elbow: [68, 48], wrist: [55, 78] },
          };

  const renderArm = (side: -1 | 1) => {
    const joint = side === -1 ? joints.left : joints.right;
    const [sx, sy] = joint.shoulder;
    const [ex, ey] = joint.elbow;
    const [wx, wy] = joint.wrist;
    return (
      <g key={side}>
        {/* Sombra do braço sobre a lateral do tronco */}
        <path
          d={`M${sx - side * 2},${sy + 4} L${ex - side * 2},${ey + 3}`}
          fill="none"
          stroke="#000"
          strokeOpacity="0.22"
          strokeWidth="17"
          strokeLinecap="round"
        />
        {/* Bíceps e tríceps de pele, com manga curta do uniforme por cima */}
        <path
          d={muscleSegmentPath(sx, sy, 14.5, ex, ey, 10.5, 3.4, side)}
          fill={`url(#skinGrad${uid})`}
        />
        <path
          d={muscleSegmentPath(
            sx,
            sy,
            15.4,
            sx + (ex - sx) * 0.52,
            sy + (ey - sy) * 0.52,
            13.2,
            3.2,
            side
          )}
          fill={`url(#armGrad${uid})`}
        />
        <path
          d={`M${sx + side * 3},${sy - 6} Q${(sx + ex) / 2 + side * 8},${(sy + ey) / 2 - 4} ${ex + side * 5},${ey - 5}`}
          fill="none"
          stroke="#FFF4E1"
          strokeOpacity="0.2"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        {/* Barra da manga */}
        <path
          d={muscleSegmentPath(
            sx + (ex - sx) * 0.44,
            sy + (ey - sy) * 0.44,
            13.8,
            sx + (ex - sx) * 0.56,
            sy + (ey - sy) * 0.56,
            12.8,
            2.2,
            side
          )}
          fill={armDark}
          opacity="0.85"
        />
        {/* Antebraço afilado, mais cheio junto ao cotovelo */}
        <path
          d={muscleSegmentPath(ex, ey, 10, wx, wy, 7.6, 2.6, side)}
          fill={`url(#skinGrad${uid})`}
        />
        <path
          d={`M${ex + side * 2},${ey + 3} Q${(ex + wx) / 2 + side * 6},${(ey + wy) / 2} ${wx + side * 3},${wy - 3}`}
          fill="none"
          stroke="#FFF0DC"
          strokeOpacity="0.16"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        {/* Dobra suave do cotovelo */}
        <path
          d={`M${ex - side * 6},${ey - 2} Q${ex - side * 1},${ey + 4} ${ex + side * 5},${ey + 1}`}
          fill="none"
          stroke={skinDeep}
          strokeOpacity="0.32"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        {/* Deltoide em gota fundido ao ombro */}
        <ellipse
          cx={sx + side * 2}
          cy={sy + 4}
          rx="16.5"
          ry="15"
          transform={`rotate(${side * 24} ${sx} ${sy})`}
          fill={`url(#shirtGrad${uid})`}
        />
        <path
          d={`M${sx - side * 8},${sy + 12} Q${sx + side * 2},${sy + 17} ${sx + side * 11},${sy + 8}`}
          fill="none"
          stroke="#000"
          strokeOpacity="0.24"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Mão: palma aberta segurando a bandeja ou punho fechado trabalhando */}
        {pose === 'tray' ? (
          <g>
            <path
              d={`M${wx - 11},${wy + 2} Q${wx - 13},${wy - 5} ${wx - 7},${wy - 7} L${wx - 1},${wy - 5} Q${wx + 4},${wy - 9} ${wx + 10},${wy - 3} L${wx + 13},${wy + 2} Q${wx + 12},${wy + 10} ${wx + 3},${wy + 12} L${wx - 4},${wy + 11} Q${wx - 12},${wy + 9} ${wx - 11},${wy + 2}Z`}
              fill={`url(#skinGrad${uid})`}
            />
            <path
              d={`M${wx - 8},${wy - 4} Q${wx - 12},${wy - 7} ${wx - 15},${wy - 11} Q${wx - 18},${wy - 15} ${wx - 14},${wy - 17} Q${wx - 11},${wy - 18} ${wx - 8},${wy - 12} L${wx - 3},${wy - 6} M${wx - 8},${wy + 4} Q${wx - 2},${wy + 1} ${wx + 4},${wy + 4} M${wx - 5},${wy + 9} L${wx - 4},${wy + 5} M${wx},${wy + 10} L${wx + 1},${wy + 5} M${wx + 5},${wy + 9} L${wx + 6},${wy + 4}`}
              fill="none"
              stroke={skinDeep}
              strokeOpacity="0.48"
              strokeWidth="1.35"
              strokeLinecap="round"
            />
            <path
              d={`M${wx - 7},${wy - 1} Q${wx - 2},${wy - 3} ${wx + 2},${wy - 1}`}
              fill="none"
              stroke="#FFF4E1"
              strokeOpacity="0.28"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
          </g>
        ) : (
          <g>
            <path
              d={`M${wx - 9},${wy - 4} Q${wx - 9},${wy - 11} ${wx - 4},${wy - 11} Q${wx},${wy - 14} ${wx + 4},${wy - 10} Q${wx + 11},${wy - 9} ${wx + 11},${wy - 2} L${wx + 8},${wy + 8} Q${wx + 2},${wy + 14} ${wx - 6},${wy + 9} Q${wx - 13},${wy + 5} ${wx - 9},${wy - 4}Z`}
              fill={`url(#skinGrad${uid})`}
            />
            <path
              d={`M${wx - 8},${wy - 5} Q${wx - 2},${wy - 1} ${wx + 7},${wy - 4} M${wx - 7},${wy - 1} Q${wx},${wy + 3} ${wx + 7},${wy} M${wx - 5},${wy + 3} Q${wx},${wy + 7} ${wx + 5},${wy + 4} M${wx + 4},${wy - 9} Q${wx + 3},${wy - 4} ${wx + 6},${wy - 1}`}
              fill="none"
              stroke={skinDeep}
              strokeOpacity="0.46"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
            <path
              d={`M${wx - side * 8},${wy + 5} Q${wx - side * 13},${wy + 1} ${wx - side * 11},${wy - 3} Q${wx - side * 8},${wy - 6} ${wx - side * 5},${wy - 2} L${wx - side * 3},${wy + 3}`}
              fill={`url(#skinGrad${uid})`}
              stroke={skinDeep}
              strokeOpacity="0.28"
              strokeWidth="1"
              strokeLinejoin="round"
            />
          </g>
        )}
      </g>
    );
  };

  const torsoPath =
    'M-16,-16 C-27,-6 -46,-1 -54,12 C-62,21 -58,38 -52,52 C-47,64 -44,74 -42,84 Q0,94 42,84 C44,74 47,64 52,52 C58,38 62,22 54,14 C46,-1 27,-6 16,-16 Q0,-9 -16,-16Z';

  return (
    <g
      transform={`translate(${x} ${y}) scale(${scale})`}
      opacity={opacity}
      data-boxing-style-character="true"
    >
      <defs>
        <linearGradient id={`skinGrad${uid}`} x1="0" y1="0" x2="1" y2="0.35">
          <stop offset="0" stopColor={skinShadow} />
          <stop offset="0.34" stopColor={skin} />
          <stop offset="0.58" stopColor={skinLight} />
          <stop offset="1" stopColor={skinShadow} />
        </linearGradient>
        <linearGradient id={`shirtGrad${uid}`} x1="0" y1="0" x2="1" y2="0.2">
          <stop offset="0" stopColor={shirtDark} />
          <stop offset="0.3" stopColor={shirt} />
          <stop offset="0.55" stopColor={shirtLight} />
          <stop offset="0.82" stopColor={shirt} />
          <stop offset="1" stopColor={shirtDark} />
        </linearGradient>
        <linearGradient id={`armGrad${uid}`} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor={armDark} />
          <stop offset="0.45" stopColor={arm} />
          <stop offset="0.68" stopColor={armLight} />
          <stop offset="1" stopColor={armDark} />
        </linearGradient>
        <radialGradient id={`deltoidGrad${uid}`} cx="0.4" cy="0.3" r="0.9">
          <stop offset="0" stopColor={armLight} />
          <stop offset="0.58" stopColor={arm} />
          <stop offset="1" stopColor={armDark} />
        </radialGradient>
        <clipPath id={`torsoClip${uid}`}>
          <path d={torsoPath} />
        </clipPath>
      </defs>

      <ellipse cx="0" cy="90" rx="62" ry="10" fill="#000" opacity="0.38" />

      {/* Tronco largo de lutador: trapézios inclinados, dorsais e cintura */}
      <path d={torsoPath} fill={`url(#shirtGrad${uid})`} />
      <g clipPath={`url(#torsoClip${uid})`}>
        {/* Sombreamento cilíndrico lateral, como no tronco do boxe */}
        <path d="M-62,-10 L-38,-10 L-34,96 L-62,96Z" fill="#000" opacity="0.26" />
        <path d="M62,-10 L38,-10 L34,96 L62,96Z" fill="#000" opacity="0.26" />
        <path d="M-16,-10 L14,-10 L10,96 L-12,96Z" fill="#FFF4E1" opacity="0.09" />
        {/* Trapézios */}
        <path d="M-15,-8 Q-34,2 -50,13 Q-30,16 -14,8Z" fill="#000" opacity="0.2" />
        <path d="M15,-8 Q34,2 50,13 Q30,16 14,8Z" fill="#000" opacity="0.2" />
        <path d="M-15,-8 Q0,0 15,-8 L13,4 Q0,10 -13,4Z" fill="#FFF4E1" opacity="0.1" />
        {back ? (
          <>
            {/* Costas: trapézio em losango, escápulas e linha da coluna */}
            <path d="M0,-4 L30,20 L0,52 L-30,20Z" fill="#000" opacity="0.16" />
            <ellipse cx="-24" cy="34" rx="15" ry="20" fill="#000" opacity="0.18" transform="rotate(14 -24 34)" />
            <ellipse cx="24" cy="34" rx="15" ry="20" fill="#000" opacity="0.18" transform="rotate(-14 24 34)" />
            <path d="M0,8 L0,84" stroke="#000" strokeOpacity="0.3" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M-40,58 Q-22,74 -6,80 M40,58 Q22,74 6,80" fill="none" stroke="#000" strokeOpacity="0.22" strokeWidth="2.6" strokeLinecap="round" />
          </>
        ) : (
          <>
            {/* Peitoral sob o uniforme */}
            <ellipse cx="-20" cy="30" rx="19" ry="13" fill="#FFF4E1" opacity="0.06" transform="rotate(-8 -20 30)" />
            <ellipse cx="20" cy="30" rx="19" ry="13" fill="#FFF4E1" opacity="0.06" transform="rotate(8 20 30)" />
            <path
              d="M-2,16 Q-3,30 -4,42 Q-20,48 -40,40 M2,16 Q3,30 4,42 Q20,48 40,40"
              fill="none"
              stroke="#000"
              strokeOpacity="0.28"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            {/* Bolso do uniforme com costura */}
            <path d="M14,52 L34,52 L32,68 L16,68Z" fill="#000" opacity="0.18" />
            <path
              d="M15.5,53.5 L32.5,53.5 L31,66.5 L17,66.5Z"
              fill="none"
              stroke="#FFF4E1"
              strokeOpacity="0.22"
              strokeWidth="1.1"
              strokeDasharray="3 2.4"
            />
          </>
        )}
        {/* Dobras do tecido */}
        <path
          d="M-30,50 Q-26,68 -30,86 M28,48 Q32,66 28,86 M-8,58 Q-6,72 -8,88"
          fill="none"
          stroke="#000"
          strokeOpacity="0.2"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M-22,52 Q-19,68 -22,84 M20,54 Q23,68 20,84"
          fill="none"
          stroke="#FFF4E1"
          strokeOpacity="0.09"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        {/* Barra inferior do uniforme */}
        <path d="M-46,78 Q0,90 46,78 L46,96 L-46,96Z" fill="#000" opacity="0.24" />
      </g>

      {renderArm(-1)}
      {renderArm(1)}

      {/* Gola do uniforme com pele do peito */}
      {!back && (
        <>
          <path d="M-14,-9 L0,14 L14,-9 Q0,-3 -14,-9Z" fill={`url(#skinGrad${uid})`} />
          <path
            d="M-16,-10 L0,16 L16,-10 L11,-13 L0,7 L-11,-13Z"
            fill={shirtDark}
          />
          <path d="M-7,-2 Q0,3 7,-2" fill="none" stroke={skinShadow} strokeOpacity="0.5" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
      {back && <path d="M-16,-10 Q0,-2 16,-10 L14,-15 Q0,-8 -14,-15Z" fill={shirtDark} />}

      {/* Pescoço grosso com tendões e sombra do queixo */}
      <path
        d="M-16,-40 L16,-40 Q18,-24 23,-11 Q0,-3 -23,-11 Q-18,-24 -16,-40Z"
        fill={`url(#skinGrad${uid})`}
      />
      <path
        d="M-13,-34 Q-10,-20 -4,-11 M13,-34 Q10,-20 4,-11"
        fill="none"
        stroke={skinShadow}
        strokeOpacity="0.42"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <ellipse cx="0" cy="-33" rx="15" ry="5.5" fill={skinDeep} opacity="0.34" />
      <path d="M-16,-14 Q0,-7 16,-14 L18,-8 Q0,-1 -18,-8Z" fill="#000" opacity="0.16" />

      {back ? (
        <g>
          <path
            d="M-25,-73 Q-29,-100 0,-103 Q29,-100 25,-73 L21,-39 Q0,-29 -21,-39Z"
            fill={`url(#skinGrad${uid})`}
          />
          <path
            d="M-27,-71 Q-31,-101 0,-105 Q31,-101 27,-71 L22,-53 Q12,-59 0,-57 Q-12,-59 -22,-53Z"
            fill={hair}
          />
          <path d="M-21,-91 Q-7,-101 8,-98 M-18,-84 Q-4,-94 13,-91" fill="none" stroke={hairLight} strokeOpacity="0.45" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M-24,-61 Q-27,-53 -23,-48 M24,-61 Q27,-53 23,-48" fill="none" stroke={skinDeep} strokeOpacity="0.5" strokeWidth="2" strokeLinecap="round" />
        </g>
      ) : (
        <g transform="translate(-51.2 -110) scale(0.64)" data-prisoner-avatar-face="true">
          <Stylized3DHeadContent
            uid={headId}
            avatar={avatar}
            age={32}
            gender={avatar.gender ?? 'M'}
            alive
            health={100}
            happiness={happiness}
          />
        </g>
      )}
    </g>
  );
};
