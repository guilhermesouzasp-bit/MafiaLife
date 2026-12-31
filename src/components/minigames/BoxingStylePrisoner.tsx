import React from 'react';

interface BoxingStylePrisonerProps {
  x: number;
  y: number;
  scale?: number;
  skin: string;
  hair: string;
  shirt: string;
  sleeve?: string;
  pose?: 'tray' | 'work' | 'back';
  opacity?: number;
  smiling?: boolean;
}

/**
 * Personagem prisional no padrão visual dos lutadores de boxe: tronco largo,
 * trapézios, deltoides, braços articulados com bíceps e antebraço, pescoço
 * grosso, mandíbula marcada, orelhas, nariz sombreado e sobrancelhas.
 * Este é o padrão de aparência dos personagens daqui para frente.
 */
export const BoxingStylePrisoner: React.FC<BoxingStylePrisonerProps> = ({
  x,
  y,
  scale = 1,
  skin,
  hair,
  shirt,
  sleeve,
  pose = 'tray',
  opacity = 1,
  smiling = false,
}) => {
  const arm = sleeve ?? shirt;
  const back = pose === 'back';
  return (
    <g
      transform={`translate(${x} ${y}) scale(${scale})`}
      opacity={opacity}
      data-boxing-style-character="true"
    >
      <ellipse cx="0" cy="78" rx="58" ry="10" fill="#000" opacity="0.35" />
      {/* Braços articulados atrás do tronco, como guarda de boxe adaptada */}
      {pose === 'tray' ? (
        <>
          <path d="M-48,8 Q-78,34 -92,76 L-70,86 Q-54,52 -34,28 Z" fill={arm} stroke="#101014" strokeWidth="2.4" />
          <path d="M48,8 Q78,34 92,76 L70,86 Q54,52 34,28 Z" fill={arm} stroke="#101014" strokeWidth="2.4" />
          <path d="M-70,78 Q-58,88 -44,84 L-48,72 Q-60,68 -70,78Z" fill={skin} stroke="#101014" strokeWidth="1.6" />
          <path d="M70,78 Q58,88 44,84 L48,72 Q60,68 70,78Z" fill={skin} stroke="#101014" strokeWidth="1.6" />
        </>
      ) : pose === 'work' ? (
        <>
          <path d="M-48,8 Q-76,30 -70,62 L-48,66 Q-46,40 -32,24 Z" fill={arm} stroke="#101014" strokeWidth="2.4" />
          <path d="M48,8 Q76,26 88,54 L68,66 Q54,42 34,24 Z" fill={arm} stroke="#101014" strokeWidth="2.4" />
          <circle cx="-58" cy="66" r="11" fill={skin} stroke="#101014" strokeWidth="1.6" />
          <circle cx="78" cy="62" r="11" fill={skin} stroke="#101014" strokeWidth="1.6" />
        </>
      ) : (
        <>
          <path d="M-48,8 Q-72,34 -64,70 L-42,68 Q-42,38 -30,22 Z" fill={arm} stroke="#101014" strokeWidth="2.4" />
          <path d="M48,8 Q72,34 64,70 L42,68 Q42,38 30,22 Z" fill={arm} stroke="#101014" strokeWidth="2.4" />
        </>
      )}
      {/* Deltoides e tronco largo de lutador */}
      <ellipse cx="-49" cy="12" rx="21" ry="25" fill={shirt} stroke="#101014" strokeWidth="2.2" />
      <ellipse cx="49" cy="12" rx="21" ry="25" fill={shirt} stroke="#101014" strokeWidth="2.2" />
      <path
        d="M-56,78 L-48,8 Q-30,-10 0,-10 Q30,-10 48,8 L56,78 Q28,88 0,88 Q-28,88 -56,78Z"
        fill={shirt}
        stroke="#101014"
        strokeWidth="2.4"
      />
      {/* Trapézios, peitoral e dobras do uniforme */}
      <path d="M-38,-4 Q0,12 38,-4 L30,18 Q0,28 -30,18Z" fill="#000" opacity="0.18" />
      <path d="M-42,24 Q-20,38 -4,30 M42,24 Q20,38 4,30" fill="none" stroke="#000" opacity="0.28" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M-18,34 Q-14,58 -20,80 M18,34 Q14,58 20,80" fill="none" stroke="#fff" opacity="0.08" strokeWidth="3" />
      {!back && <path d="M-13,-8 L0,12 L13,-8 L7,-13 L-7,-13Z" fill="#17171D" />}
      {/* Pescoço grosso */}
      <path d="M-15,-34 L15,-34 L18,-8 Q0,2 -18,-8Z" fill={skin} stroke="#101014" strokeWidth="1.8" />
      <path d="M-15,-22 Q0,-14 15,-22 L16,-10 Q0,-2 -16,-10Z" fill="#000" opacity="0.16" />
      {/* Orelhas e cabeça com mandíbula */}
      <ellipse cx="-27" cy="-48" rx="7" ry="11" fill={skin} stroke="#101014" strokeWidth="1.5" />
      <ellipse cx="27" cy="-48" rx="7" ry="11" fill={skin} stroke="#101014" strokeWidth="1.5" />
      <path
        d="M-26,-72 Q-25,-96 0,-98 Q25,-96 26,-72 Q27,-48 18,-34 Q10,-24 0,-24 Q-10,-24 -18,-34 Q-27,-48 -26,-72Z"
        fill={skin}
        stroke="#101014"
        strokeWidth="2"
      />
      <path d="M-25,-62 Q-18,-34 -6,-27 L-14,-78 Q-23,-74 -25,-62Z" fill="#fff" opacity="0.10" />
      <path d="M18,-38 Q12,-27 0,-25 Q14,-31 20,-48Z" fill="#000" opacity="0.12" />
      {/* Cabelo recortado */}
      <path
        d={back
          ? 'M-27,-66 Q-28,-99 0,-100 Q28,-99 27,-66 Q18,-82 0,-82 Q-18,-82 -27,-66Z'
          : 'M-27,-68 Q-27,-99 0,-100 Q27,-99 27,-68 Q18,-84 4,-82 Q-14,-84 -27,-68Z'}
        fill={hair}
      />
      {!back && (
        <>
          <path d="M-19,-61 Q-12,-65 -5,-61 M5,-61 Q12,-65 19,-61" fill="none" stroke="#171717" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="-12" cy="-54" rx="4.2" ry="3.2" fill="#fff" />
          <ellipse cx="12" cy="-54" rx="4.2" ry="3.2" fill="#fff" />
          <circle cx="-12" cy="-54" r="2" fill="#171717" />
          <circle cx="12" cy="-54" r="2" fill="#171717" />
          <path d="M1,-54 L-3,-42 Q0,-38 5,-41" fill="none" stroke="#00000066" strokeWidth="2.2" strokeLinecap="round" />
          <path
            d={smiling ? 'M-11,-32 Q0,-24 11,-32' : 'M-10,-31 Q0,-28 10,-31'}
            fill="none"
            stroke="#40291B"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path d="M-20,-44 Q-16,-38 -19,-33 M20,-44 Q16,-38 19,-33" fill="none" stroke="#00000033" strokeWidth="1.8" />
        </>
      )}
    </g>
  );
};
