import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Bell,
  Cherry,
  Citrus,
  Coins,
  Crown,
  Gem,
  ShieldAlert,
  Trophy,
  Wallet,
} from 'lucide-react';
import { formatCurrency } from '../../game/engine';
import {
  CASINO_MINIMUM_STAKE,
  CASINO_PRESET_STAKES,
  SLOT_SYMBOLS,
  SlotMachineBetResult,
  SlotSymbolId,
  getSlotPaylineHalfHeight,
  getSlotReelFaceAngleRadians,
  planSlotReelRotation,
  resolveSlotMachineBet,
} from '../../game/casinoGames';
import {
  playCashGain,
  playDiceRollShake,
  playError,
  playSafeDialTick,
  playSafeTumblerClick,
  playSuccess,
  playUiClick,
} from '../../game/sound';

interface SlotMachineBetModalProps {
  cash: number;
  initialStake?: number;
  onResolveBet: (stake: number, result: SlotMachineBetResult) => void;
  onClose: () => void;
}

const FACE_COUNT = 12;
const REEL_DURATIONS_MS = [1700, 2300, 2900];
const REEL_FULL_TURNS = [3, 4, 5];
const SETTLE_FALLBACK_MS = 3900;

/** Ordem dos símbolos em cada cilindro; cada símbolo aparece duas vezes por cilindro. */
const REEL_STRIPS: ReadonlyArray<readonly SlotSymbolId[]> = [
  ['sete', 'cerejas', 'sino', 'limao', 'diamante', 'coroa', 'cerejas', 'limao', 'sino', 'diamante', 'coroa', 'sete'],
  ['diamante', 'limao', 'coroa', 'cerejas', 'sete', 'sino', 'limao', 'diamante', 'cerejas', 'coroa', 'sino', 'sete'],
  ['coroa', 'sino', 'cerejas', 'diamante', 'limao', 'sete', 'sino', 'coroa', 'limao', 'cerejas', 'sete', 'diamante'],
];

const INITIAL_SYMBOLS: [SlotSymbolId, SlotSymbolId, SlotSymbolId] = ['cerejas', 'diamante', 'sete'];

const SYMBOL_LABELS: Record<SlotSymbolId, string> = {
  sete: 'Sete da Sorte',
  diamante: 'Diamante',
  coroa: 'Coroa',
  sino: 'Sino Dourado',
  cerejas: 'Cerejas',
  limao: 'Limão',
};

function initialStakeForCash(cash: number, initialStake?: number): number {
  const maxAllowed = Math.max(0, Math.floor(cash));
  if (initialStake && initialStake >= CASINO_MINIMUM_STAKE && initialStake <= maxAllowed) {
    return Math.floor(initialStake);
  }
  const affordable = CASINO_PRESET_STAKES.filter((preset) => preset <= maxAllowed);
  return affordable.length > 0 ? affordable[0] : maxAllowed;
}

function SlotSymbolIcon({
  symbolId,
  sizeClassName,
}: {
  symbolId: SlotSymbolId;
  sizeClassName: string;
}) {
  switch (symbolId) {
    case 'sete':
      return (
        <span
          className={`font-display font-black leading-none text-[#B91C1C] ${sizeClassName}`}
          style={{ textShadow: '0 1px 0 rgba(212,175,55,0.65)' }}
        >
          7
        </span>
      );
    case 'diamante':
      return <Gem className={`${sizeClassName} text-[#0284C7]`} strokeWidth={1.9} />;
    case 'coroa':
      return <Crown className={`${sizeClassName} text-[#B45309]`} strokeWidth={1.9} />;
    case 'sino':
      return <Bell className={`${sizeClassName} text-[#D97706]`} strokeWidth={1.9} />;
    case 'cerejas':
      return <Cherry className={`${sizeClassName} text-[#DC2626]`} strokeWidth={1.9} />;
    case 'limao':
      return <Citrus className={`${sizeClassName} text-[#CA8A04]`} strokeWidth={1.9} />;
  }
}

/* ============================================================================
 * Palco tridimensional do caça-níquel (Three.js)
 *
 * Cada cilindro é um prisma de doze faces planas ao redor do eixo horizontal,
 * seguindo a convenção de `casinoGames.ts`: a face de índice i fica exatamente
 * de frente para o jogador quando a rotação do cilindro é congruente a
 * i * (2π / 12), e cada giro para na rotação planejada por
 * `planSlotReelRotation`. As duas linhas douradas da linha de pagamento ficam
 * a meia-altura exata da faixa do símbolo central — raio do cilindro vezes o
 * seno de meio passo angular, calculado por `getSlotPaylineHalfHeight` — de
 * modo que emolduram o símbolo retornado sem cortá-lo e sem sobrar espaço,
 * na mesma proporção dos cilindros.
 * ========================================================================== */

const REEL_RADIUS = 0.98;
const REEL_WIDTH = 1.02;
const REEL_CENTER_X = [-1.14, 0, 1.14];
const REEL_CENTER_Y = -0.12;
const REEL_CENTER_Z = -0.32;
const PAYLINE_HALF_HEIGHT = getSlotPaylineHalfHeight(REEL_RADIUS, FACE_COUNT);
const PANEL_HEIGHT = PAYLINE_HALF_HEIGHT * 2 * 0.96;

function easeOutQuint(t: number): number {
  return 1 - Math.pow(1 - t, 5);
}

function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

/** Textura procedural de mogno envernizado. */
function createMahoganyTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const base = ctx.createLinearGradient(0, 0, 0, height);
  base.addColorStop(0, '#4A2A18');
  base.addColorStop(0.45, '#331A0E');
  base.addColorStop(1, '#1E0F07');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);

  for (let y = 0; y < height; y += 2) {
    const alpha = 0.06 + ((y * 29) % 11) * 0.014;
    ctx.strokeStyle =
      y % 8 === 0 ? `rgba(150, 84, 42, ${alpha + 0.05})` : `rgba(16, 5, 2, ${alpha})`;
    ctx.lineWidth = y % 8 === 0 ? 2 : 1.2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      width * 0.3,
      y + Math.sin(y * 0.11) * 5,
      width * 0.7,
      y - Math.cos(y * 0.09) * 5,
      width,
      y + Math.sin(y * 0.05) * 3
    );
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

/** Desenha o desenho de cada símbolo no centro da face do cilindro. */
function drawSymbolArtwork(
  ctx: CanvasRenderingContext2D,
  symbolId: SlotSymbolId,
  centerX: number,
  centerY: number
): void {
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (symbolId) {
    case 'sete': {
      ctx.font = '900 168px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(120, 53, 15, 0.45)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 5;
      ctx.fillStyle = '#B91C1C';
      ctx.fillText('7', 0, 6);
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 3;
      ctx.strokeText('7', 0, 6);
      break;
    }
    case 'diamante': {
      const facets: Array<{ points: Array<[number, number]>; fill: string }> = [
        { points: [[-78, -34], [-34, -72], [34, -72], [78, -34]], fill: '#7DD3FC' },
        { points: [[-78, -34], [-34, -72], [-18, -34]], fill: '#38BDF8' },
        { points: [[78, -34], [34, -72], [18, -34]], fill: '#38BDF8' },
        { points: [[-34, -72], [34, -72], [18, -34], [-18, -34]], fill: '#BAE6FD' },
        { points: [[-78, -34], [-18, -34], [0, 82]], fill: '#0284C7' },
        { points: [[78, -34], [18, -34], [0, 82]], fill: '#0369A1' },
        { points: [[-18, -34], [18, -34], [0, 82]], fill: '#0EA5E9' },
      ];
      for (const facet of facets) {
        ctx.beginPath();
        facet.points.forEach(([x, y], index) => {
          if (index === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.closePath();
        ctx.fillStyle = facet.fill;
        ctx.fill();
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.moveTo(-52, -58);
      ctx.lineTo(-40, -58);
      ctx.lineTo(-46, -44);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'coroa': {
      const crownGradient = ctx.createLinearGradient(0, -70, 0, 70);
      crownGradient.addColorStop(0, '#F7E7A8');
      crownGradient.addColorStop(0.55, '#D4AF37');
      crownGradient.addColorStop(1, '#92680F');
      ctx.beginPath();
      ctx.moveTo(-84, 52);
      ctx.lineTo(-92, -48);
      ctx.lineTo(-38, 2);
      ctx.lineTo(0, -66);
      ctx.lineTo(38, 2);
      ctx.lineTo(92, -48);
      ctx.lineTo(84, 52);
      ctx.closePath();
      ctx.fillStyle = crownGradient;
      ctx.fill();
      ctx.strokeStyle = '#7C5410';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillRect(-84, 52, 168, 24);
      ctx.strokeRect(-84, 52, 168, 24);
      const jewels: Array<[number, number, string]> = [
        [-92, -58, '#DC2626'],
        [0, -78, '#DC2626'],
        [92, -58, '#DC2626'],
        [-42, 64, '#0284C7'],
        [0, 64, '#16A34A'],
        [42, 64, '#0284C7'],
      ];
      for (const [x, y, fill] of jewels) {
        ctx.beginPath();
        ctx.arc(x, y, 11, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = 'rgba(124, 84, 16, 0.8)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x - 3.5, y - 3.5, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.fill();
      }
      break;
    }
    case 'sino': {
      const bellGradient = ctx.createLinearGradient(-70, 0, 70, 0);
      bellGradient.addColorStop(0, '#92680F');
      bellGradient.addColorStop(0.35, '#F3D878');
      bellGradient.addColorStop(0.62, '#D4AF37');
      bellGradient.addColorStop(1, '#7C5410');
      ctx.beginPath();
      ctx.arc(0, -62, 15, 0, Math.PI * 2);
      ctx.fillStyle = bellGradient;
      ctx.fill();
      ctx.strokeStyle = '#7C5410';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-26, -48);
      ctx.bezierCurveTo(-52, -30, -56, 6, -62, 38);
      ctx.lineTo(-80, 62);
      ctx.quadraticCurveTo(0, 80, 80, 62);
      ctx.lineTo(62, 38);
      ctx.bezierCurveTo(56, 6, 52, -30, 26, -48);
      ctx.quadraticCurveTo(0, -58, -26, -48);
      ctx.closePath();
      ctx.fillStyle = bellGradient;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-66, 44);
      ctx.quadraticCurveTo(0, 62, 66, 44);
      ctx.strokeStyle = 'rgba(124, 84, 16, 0.65)';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 82, 15, 0, Math.PI * 2);
      ctx.fillStyle = '#92680F';
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.ellipse(-30, -6, 9, 34, 0.18, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'cerejas': {
      ctx.strokeStyle = '#3F6212';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-38, 22);
      ctx.quadraticCurveTo(-16, -42, 34, -70);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(44, 34);
      ctx.quadraticCurveTo(48, -28, 34, -70);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(34, -70);
      ctx.quadraticCurveTo(78, -96, 96, -64);
      ctx.quadraticCurveTo(64, -42, 34, -70);
      ctx.closePath();
      ctx.fillStyle = '#4D7C0F';
      ctx.fill();
      ctx.strokeStyle = '#365314';
      ctx.lineWidth = 3;
      ctx.stroke();
      const cherries: Array<[number, number, number]> = [
        [-42, 48, 42],
        [48, 58, 38],
      ];
      for (const [x, y, radius] of cherries) {
        const cherryGradient = ctx.createRadialGradient(
          x - radius * 0.35,
          y - radius * 0.4,
          radius * 0.15,
          x,
          y,
          radius
        );
        cherryGradient.addColorStop(0, '#FCA5A5');
        cherryGradient.addColorStop(0.4, '#DC2626');
        cherryGradient.addColorStop(1, '#7F1D1D');
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = cherryGradient;
        ctx.fill();
        ctx.strokeStyle = '#7F1D1D';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(x - radius * 0.36, y - radius * 0.42, radius * 0.2, radius * 0.12, -0.6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.fill();
      }
      break;
    }
    case 'limao': {
      ctx.rotate(-0.42);
      const lemonGradient = ctx.createRadialGradient(-26, -30, 12, 0, 0, 92);
      lemonGradient.addColorStop(0, '#FEF9C3');
      lemonGradient.addColorStop(0.45, '#FACC15');
      lemonGradient.addColorStop(1, '#A16207');
      ctx.beginPath();
      ctx.ellipse(0, 0, 88, 58, 0, 0, Math.PI * 2);
      ctx.fillStyle = lemonGradient;
      ctx.fill();
      ctx.strokeStyle = '#854D0E';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-88, 0, 13, 17, 0, 0, Math.PI * 2);
      ctx.ellipse(88, 0, 13, 17, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#EAB308';
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(133, 77, 14, 0.35)';
      for (let index = 0; index < 26; index += 1) {
        const x = ((index * 47) % 130) - 65;
        const y = ((index * 31) % 74) - 37;
        ctx.beginPath();
        ctx.arc(x, y, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.rotate(0.42);
      ctx.beginPath();
      ctx.moveTo(52, -58);
      ctx.quadraticCurveTo(96, -92, 104, -52);
      ctx.quadraticCurveTo(76, -30, 52, -58);
      ctx.closePath();
      ctx.fillStyle = '#4D7C0F';
      ctx.fill();
      ctx.strokeStyle = '#365314';
      ctx.lineWidth = 3;
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

/** Face completa do cilindro: fundo de marfim, desenho e nome do símbolo. */
function createSymbolFaceTexture(
  symbolId: SlotSymbolId,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const width = 536;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const background = ctx.createLinearGradient(0, 0, 0, height);
  background.addColorStop(0, '#FBF6E9');
  background.addColorStop(0.55, '#F3EAD2');
  background.addColorStop(1, '#E2D2AC');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(146, 104, 15, 0.4)';
  ctx.lineWidth = 3;
  ctx.strokeRect(9, 9, width - 18, height - 18);
  ctx.strokeStyle = 'rgba(146, 104, 15, 0.18)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(17, 17, width - 34, height - 34);

  const artworkScale: Record<SlotSymbolId, number> = {
    sete: 1.14,
    diamante: 1.42,
    coroa: 1.3,
    sino: 1.26,
    cerejas: 1.22,
    limao: 1.26,
  };
  ctx.save();
  ctx.translate(width / 2, 102);
  ctx.scale(artworkScale[symbolId], artworkScale[symbolId]);
  ctx.translate(-width / 2, -102);
  drawSymbolArtwork(ctx, symbolId, width / 2, 102);
  ctx.restore();

  ctx.font = '700 40px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#6B5320';
  ctx.fillText(SYMBOL_LABELS[symbolId].toUpperCase(), width / 2, 224);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

/** Letreiro superior da máquina com o nome do jogo. */
function createSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 1024;
  const height = 192;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const background = ctx.createLinearGradient(0, 0, 0, height);
  background.addColorStop(0, '#7F1D1D');
  background.addColorStop(0.55, '#5B1212');
  background.addColorStop(1, '#3B0A0A');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.85)';
  ctx.lineWidth = 5;
  ctx.strokeRect(12, 12, width - 24, height - 24);
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.4)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  ctx.font = '900 104px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 5;
  const letterGradient = ctx.createLinearGradient(0, 36, 0, 156);
  letterGradient.addColorStop(0, '#F7E7A8');
  letterGradient.addColorStop(0.55, '#D4AF37');
  letterGradient.addColorStop(1, '#92680F');
  ctx.fillStyle = letterGradient;
  ctx.fillText('CAÇA-NÍQUEL', width / 2, height / 2 + 4);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

interface SlotStageProps {
  targetSymbols: [SlotSymbolId, SlotSymbolId, SlotSymbolId] | null;
  spinTrigger: number;
  highlightSymbol: SlotSymbolId | null;
  paylineWon: boolean;
  onSpinSettled: () => void;
}

interface SlotAnimationState {
  rotations: [number, number, number];
  startRotations: [number, number, number];
  endRotations: [number, number, number];
  finalFaceIndices: [number, number, number];
  spinning: boolean;
  elapsedSeconds: number;
  spinStartedAtMs: number | null;
  leverPull: number;
  pointerX: number;
  pointerY: number;
}

function initialFaceIndices(): [number, number, number] {
  return REEL_STRIPS.map((strip, reelIndex) =>
    strip.indexOf(INITIAL_SYMBOLS[reelIndex])
  ) as [number, number, number];
}

function initialRotations(): [number, number, number] {
  return initialFaceIndices().map((faceIndex) =>
    getSlotReelFaceAngleRadians(faceIndex, FACE_COUNT)
  ) as [number, number, number];
}

const SlotStage: React.FC<SlotStageProps> = ({
  targetSymbols,
  spinTrigger,
  highlightSymbol,
  paylineWon,
  onSpinSettled,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const callbacksRef = useRef({ onSpinSettled });
  callbacksRef.current = { onSpinSettled };
  const highlightRef = useRef<{ symbol: SlotSymbolId | null; paylineWon: boolean }>({
    symbol: highlightSymbol,
    paylineWon,
  });
  highlightRef.current = { symbol: highlightSymbol, paylineWon };

  const animationRef = useRef<SlotAnimationState>({
    rotations: initialRotations(),
    startRotations: initialRotations(),
    endRotations: initialRotations(),
    finalFaceIndices: initialFaceIndices(),
    spinning: false,
    elapsedSeconds: 0,
    spinStartedAtMs: null,
    leverPull: 0,
    pointerX: 0,
    pointerY: 0,
  });

  // Planeja a rotação final de cada cilindro a partir do símbolo sorteado.
  useEffect(() => {
    if (spinTrigger <= 0 || targetSymbols === null) return;
    const animation = animationRef.current;
    animation.finalFaceIndices = REEL_STRIPS.map((strip, reelIndex) => {
      const occurrences = strip
        .map((symbolId, faceIndex) => (symbolId === targetSymbols[reelIndex] ? faceIndex : -1))
        .filter((faceIndex) => faceIndex >= 0);
      return occurrences[spinTrigger % occurrences.length];
    }) as [number, number, number];
    animation.startRotations = [...animation.rotations] as [number, number, number];
    animation.endRotations = animation.finalFaceIndices.map((faceIndex, reelIndex) =>
      planSlotReelRotation({
        faceIndex,
        facesPerReel: FACE_COUNT,
        currentRotationRadians: animation.rotations[reelIndex],
        fullTurns: REEL_FULL_TURNS[reelIndex],
      })
    ) as [number, number, number];
    animation.elapsedSeconds = 0;
    animation.spinStartedAtMs = null;
    animation.spinning = true;
  }, [spinTrigger, targetSymbols]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const probeCanvas = document.createElement('canvas');
    const probeGl =
      probeCanvas.getContext('webgl2') ||
      probeCanvas.getContext('webgl') ||
      probeCanvas.getContext('experimental-webgl');
    if (!probeGl) {
      setWebglError(true);
      return;
    }
    const debugInfo = (probeGl as WebGLRenderingContext).getExtension(
      'WEBGL_debug_renderer_info'
    );
    const rendererName = debugInfo
      ? String(
          (probeGl as WebGLRenderingContext).getParameter(
            debugInfo.UNMASKED_RENDERER_WEBGL
          ) || ''
        )
      : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|Software|Mesa/i.test(rendererName);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initialWidth = Math.max(260, container.clientWidth || 400);
    const initialHeight = Math.max(180, container.clientHeight || 246);
    renderer.setSize(initialWidth, initialHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    // Fundo escuro neutro, sem cor: só a máquina no meio do quadro.
    scene.background = new THREE.Color(0x0a0a0b);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnvironment = new RoomEnvironment();
    const environmentTarget = pmrem.fromScene(roomEnvironment, 0.04);
    scene.environment = environmentTarget.texture;
    scene.environmentIntensity = 0.38;
    roomEnvironment.dispose();
    pmrem.dispose();
    disposables.push(environmentTarget);

    // Câmera perto da máquina, na altura dos cilindros, com a máquina
    // ocupando quase todo o quadro.
    const camera = new THREE.PerspectiveCamera(38, initialWidth / initialHeight, 0.1, 60);
    let cameraDistance = 5.3;
    const fitCamera = (aspect: number) => {
      const visibleHeight = Math.max(3.8, 5.38 / Math.max(0.4, aspect));
      cameraDistance =
        visibleHeight / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    };
    fitCamera(initialWidth / initialHeight);
    camera.position.set(-0.32, 0.36, cameraDistance);
    camera.lookAt(0, -0.04, 0);

    const hemisphereLight = new THREE.HemisphereLight(0xe8ecf4, 0x17171c, 0.5);
    scene.add(hemisphereLight);

    const keyLight = new THREE.DirectionalLight(0xfff0d4, 2.6);
    keyLight.position.set(3.2, 6.2, 5.4);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1536, 1536);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 22;
      keyLight.shadow.camera.left = -4.6;
      keyLight.shadow.camera.right = 4.6;
      keyLight.shadow.camera.top = 4.6;
      keyLight.shadow.camera.bottom = -4.6;
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xf3c96b, 12, 18, 1.8);
    rimLight.position.set(-4.2, 3.4, 2.6);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0xbfd8ff, 5, 16, 1.9);
    fillLight.position.set(4.2, 1.4, 4.8);
    scene.add(fillLight);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const woodTexture = track(createMahoganyTexture(maxAnisotropy));

    const woodMaterial = track(
      new THREE.MeshPhysicalMaterial({
        map: woodTexture,
        roughness: 0.34,
        metalness: 0.04,
        clearcoat: 0.85,
        clearcoatRoughness: 0.22,
      })
    );
    const brassMaterial = track(
      new THREE.MeshStandardMaterial({ color: 0xd9b44a, roughness: 0.22, metalness: 0.92 })
    );
    const polishedBrassMaterial = track(
      new THREE.MeshStandardMaterial({ color: 0xf0cd6e, roughness: 0.13, metalness: 0.95 })
    );
    const darkInteriorMaterial = track(
      new THREE.MeshStandardMaterial({ color: 0x100d0c, roughness: 0.85, metalness: 0.05 })
    );
    const lacquerMaterial = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x161216,
        roughness: 0.26,
        metalness: 0.06,
        clearcoat: 1,
        clearcoatRoughness: 0.14,
      })
    );
    const burgundyMaterial = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x4a0f16,
        roughness: 0.38,
        metalness: 0.05,
        clearcoat: 0.8,
        clearcoatRoughness: 0.2,
      })
    );

    // Sem mesa e sem cor de fundo: só uma sombra suave sob a máquina.
    const shadowCatcherGeometry = track(new THREE.PlaneGeometry(24, 24));
    const shadowCatcherMaterial = track(
      new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.4 })
    );
    const shadowCatcher = new THREE.Mesh(shadowCatcherGeometry, shadowCatcherMaterial);
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.position.y = -1.86;
    shadowCatcher.receiveShadow = true;
    scene.add(shadowCatcher);

    const machineGroup = new THREE.Group();
    // Desloca para o conjunto gabinete + alavanca ficar centrado no quadro.
    machineGroup.position.x = -0.16;
    scene.add(machineGroup);

    // Gabinete largo de laca escura com cantos arredondados, painel frontal
    // bordô, colunas de latão nas laterais e base de mogno.
    const cabinetGeometry = track(new RoundedBoxGeometry(4.5, 3.3, 1.0, 4, 0.1));
    const cabinet = new THREE.Mesh(cabinetGeometry, lacquerMaterial);
    cabinet.position.set(0, 0, -0.6);
    cabinet.castShadow = true;
    cabinet.receiveShadow = true;
    machineGroup.add(cabinet);

    const frontPanelGeometry = track(new RoundedBoxGeometry(4.24, 3.04, 0.08, 3, 0.05));
    const frontPanel = new THREE.Mesh(frontPanelGeometry, burgundyMaterial);
    frontPanel.position.set(0, 0, -0.08);
    frontPanel.receiveShadow = true;
    machineGroup.add(frontPanel);

    const plinthGeometry = track(new RoundedBoxGeometry(4.72, 0.2, 1.18, 3, 0.05));
    const plinth = new THREE.Mesh(plinthGeometry, woodMaterial);
    plinth.position.set(0, -1.74, -0.42);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    machineGroup.add(plinth);

    const columnGeometry = track(new THREE.CylinderGeometry(0.085, 0.085, 3.06, 20));
    for (const sideX of [-1, 1]) {
      const column = new THREE.Mesh(columnGeometry, brassMaterial);
      column.position.set(sideX * 2.13, 0, -0.02);
      column.castShadow = true;
      machineGroup.add(column);
    }

    // Moldura dourada ao redor da frente do gabinete
    const frameBarGeometries = {
      horizontal: track(new THREE.BoxGeometry(4.24, 0.07, 0.05)),
      vertical: track(new THREE.BoxGeometry(0.07, 3.04, 0.05)),
    };
    for (const sideY of [-1, 1]) {
      const bar = new THREE.Mesh(frameBarGeometries.horizontal, brassMaterial);
      bar.position.set(0, sideY * 1.5, -0.03);
      machineGroup.add(bar);
    }
    for (const sideX of [-1, 1]) {
      const bar = new THREE.Mesh(frameBarGeometries.vertical, brassMaterial);
      bar.position.set(sideX * 2.1, 0, -0.03);
      machineGroup.add(bar);
    }

    // Letreiro superior com lâmpadas ao redor
    const signTexture = track(createSignTexture(maxAnisotropy));
    const signFaceMaterial = track(
      new THREE.MeshStandardMaterial({ map: signTexture, roughness: 0.38, metalness: 0.12 })
    );
    const signSideMaterial = track(
      new THREE.MeshStandardMaterial({ color: 0x3b0a0a, roughness: 0.5, metalness: 0.1 })
    );
    const signGeometry = track(new THREE.BoxGeometry(3.9, 0.6, 0.22));
    const sign = new THREE.Mesh(signGeometry, [
      signSideMaterial,
      signSideMaterial,
      signSideMaterial,
      signSideMaterial,
      signFaceMaterial,
      signSideMaterial,
    ]);
    sign.position.set(0, 1.24, 0.04);
    sign.castShadow = true;
    machineGroup.add(sign);

    const bulbGeometry = track(new THREE.SphereGeometry(0.052, 18, 14));
    const bulbMaterials: THREE.MeshStandardMaterial[] = [];
    const bulbPositions: Array<[number, number]> = [];
    for (let index = 0; index < 13; index += 1) {
      bulbPositions.push([-1.92 + index * 0.32, 1.62]);
    }
    for (let index = 0; index < 3; index += 1) {
      bulbPositions.push([-2.06, 1.42 - index * 0.2]);
      bulbPositions.push([2.06, 1.42 - index * 0.2]);
    }
    bulbPositions.forEach(([x, y], bulbIndex) => {
      const bulbColor = bulbIndex % 2 === 0 ? 0xf3d878 : 0xdc2626;
      const bulbMaterial = track(
        new THREE.MeshStandardMaterial({
          color: bulbColor,
          emissive: bulbColor,
          emissiveIntensity: 0.9,
          roughness: 0.3,
          metalness: 0.05,
        })
      );
      bulbMaterials.push(bulbMaterial);
      const bulb = new THREE.Mesh(bulbGeometry, bulbMaterial);
      bulb.position.set(x, y, 0.14);
      machineGroup.add(bulb);
    });

    // Fundo escuro da janela dos cilindros
    const windowBackGeometry = track(new THREE.BoxGeometry(3.86, 1.9, 0.08));
    const windowBack = new THREE.Mesh(windowBackGeometry, darkInteriorMaterial);
    windowBack.position.set(0, REEL_CENTER_Y, -0.02);
    machineGroup.add(windowBack);

    // Cilindros de doze faces planas com os símbolos desenhados
    const symbolTextures = new Map<SlotSymbolId, THREE.CanvasTexture>();
    for (const symbol of SLOT_SYMBOLS) {
      symbolTextures.set(symbol.id, track(createSymbolFaceTexture(symbol.id, maxAnisotropy)));
    }
    const panelSideMaterial = track(
      new THREE.MeshStandardMaterial({ color: 0xd8c69a, roughness: 0.55, metalness: 0.05 })
    );
    const panelGeometry = track(new THREE.BoxGeometry(REEL_WIDTH, PANEL_HEIGHT, 0.06));
    const reelGroups: THREE.Group[] = [];
    const panelFrontMaterials: THREE.MeshStandardMaterial[][] = [];

    REEL_STRIPS.forEach((strip, reelIndex) => {
      const reelGroup = new THREE.Group();
      reelGroup.position.set(REEL_CENTER_X[reelIndex], REEL_CENTER_Y, REEL_CENTER_Z);
      const frontMaterials: THREE.MeshStandardMaterial[] = [];

      strip.forEach((symbolId, faceIndex) => {
        const faceAngle = getSlotReelFaceAngleRadians(faceIndex, FACE_COUNT);
        const frontMaterial = track(
          new THREE.MeshStandardMaterial({
            map: symbolTextures.get(symbolId),
            roughness: 0.42,
            metalness: 0.03,
            emissive: 0xd4af37,
            emissiveIntensity: 0,
          })
        );
        frontMaterials.push(frontMaterial);
        const panel = new THREE.Mesh(panelGeometry, [
          panelSideMaterial,
          panelSideMaterial,
          panelSideMaterial,
          panelSideMaterial,
          frontMaterial,
          panelSideMaterial,
        ]);
        panel.position.set(0, Math.sin(faceAngle) * REEL_RADIUS, Math.cos(faceAngle) * REEL_RADIUS);
        panel.rotation.x = -faceAngle;
        panel.castShadow = true;
        panel.receiveShadow = true;
        reelGroup.add(panel);
      });

      // Tampas laterais do cilindro com cubo de latão
      const capGeometry = track(new THREE.CylinderGeometry(REEL_RADIUS * 0.99, REEL_RADIUS * 0.99, 0.05, 40));
      for (const sideX of [-1, 1]) {
        const cap = new THREE.Mesh(capGeometry, darkInteriorMaterial);
        cap.rotation.z = Math.PI / 2;
        cap.position.x = sideX * (REEL_WIDTH / 2 + 0.015);
        reelGroup.add(cap);
        const hubGeometry = track(new THREE.CylinderGeometry(0.13, 0.13, 0.09, 24));
        const hub = new THREE.Mesh(hubGeometry, polishedBrassMaterial);
        hub.rotation.z = Math.PI / 2;
        hub.position.x = sideX * (REEL_WIDTH / 2 + 0.04);
        reelGroup.add(hub);
      }

      panelFrontMaterials.push(frontMaterials);
      reelGroups.push(reelGroup);
      machineGroup.add(reelGroup);
    });

    // Separadores de latão entre os cilindros
    const separatorGeometry = track(new THREE.BoxGeometry(0.09, 1.72, 0.8));
    for (const separatorX of [-0.57, 0.57]) {
      const separator = new THREE.Mesh(separatorGeometry, brassMaterial);
      separator.position.set(separatorX, REEL_CENTER_Y, 0.22);
      separator.castShadow = true;
      machineGroup.add(separator);
    }

    // Moldura da janela: barras de mogno com filete dourado que recortam a
    // vista para três símbolos por cilindro
    const windowTopGeometry = track(new RoundedBoxGeometry(4.02, 0.3, 0.62, 3, 0.05));
    const windowBottomGeometry = track(new RoundedBoxGeometry(4.02, 0.3, 0.62, 3, 0.05));
    const windowSideGeometry = track(new RoundedBoxGeometry(0.36, 1.86, 0.62, 3, 0.05));
    const windowTop = new THREE.Mesh(windowTopGeometry, woodMaterial);
    windowTop.position.set(0, REEL_CENTER_Y + 0.86, 0.36);
    windowTop.castShadow = true;
    machineGroup.add(windowTop);
    const windowBottom = new THREE.Mesh(windowBottomGeometry, woodMaterial);
    windowBottom.position.set(0, REEL_CENTER_Y - 0.86, 0.36);
    windowBottom.castShadow = true;
    machineGroup.add(windowBottom);
    for (const sideX of [-1, 1]) {
      const windowSide = new THREE.Mesh(windowSideGeometry, woodMaterial);
      windowSide.position.set(sideX * 1.86, REEL_CENTER_Y, 0.36);
      windowSide.castShadow = true;
      machineGroup.add(windowSide);
    }
    const windowTrimGeometry = track(new THREE.BoxGeometry(3.72, 0.045, 0.05));
    for (const sideY of [-1, 1]) {
      const trim = new THREE.Mesh(windowTrimGeometry, polishedBrassMaterial);
      trim.position.set(0, REEL_CENTER_Y + sideY * 0.72, 0.68);
      machineGroup.add(trim);
    }

    // Vidro da janela com um reflexo diagonal discreto sobre os cilindros
    const glassCanvas = document.createElement('canvas');
    glassCanvas.width = 512;
    glassCanvas.height = 256;
    const glassCtx = glassCanvas.getContext('2d')!;
    const glassGradient = glassCtx.createLinearGradient(0, 0, 512, 256);
    glassGradient.addColorStop(0, 'rgba(255,255,255,0.22)');
    glassGradient.addColorStop(0.28, 'rgba(255,255,255,0.03)');
    glassGradient.addColorStop(0.55, 'rgba(255,255,255,0)');
    glassGradient.addColorStop(0.8, 'rgba(255,255,255,0.05)');
    glassGradient.addColorStop(1, 'rgba(255,255,255,0)');
    glassCtx.fillStyle = glassGradient;
    glassCtx.fillRect(0, 0, 512, 256);
    const glassTexture = track(new THREE.CanvasTexture(glassCanvas));
    const glassMaterial = track(
      new THREE.MeshBasicMaterial({
        map: glassTexture,
        transparent: true,
        depthWrite: false,
      })
    );
    const glassGeometry = track(new THREE.PlaneGeometry(3.72, 1.62));
    const glass = new THREE.Mesh(glassGeometry, glassMaterial);
    glass.position.set(0, REEL_CENTER_Y, 0.71);
    machineGroup.add(glass);

    // Linha de pagamento: duas linhas douradas exatamente nas bordas da
    // faixa do símbolo central, com ponteiros triangulares nas laterais
    const paylineMaterial = track(
      new THREE.MeshStandardMaterial({
        color: 0xf0cd6e,
        emissive: 0xd4af37,
        emissiveIntensity: 0.35,
        roughness: 0.18,
        metalness: 0.9,
      })
    );
    const paylineBarGeometry = track(new THREE.BoxGeometry(3.62, 0.026, 0.03));
    for (const sideY of [-1, 1]) {
      const paylineBar = new THREE.Mesh(paylineBarGeometry, paylineMaterial);
      paylineBar.position.set(
        0,
        REEL_CENTER_Y + sideY * PAYLINE_HALF_HEIGHT,
        REEL_CENTER_Z + REEL_RADIUS + 0.06
      );
      machineGroup.add(paylineBar);
    }
    const pointerGeometry = track(new THREE.ConeGeometry(0.11, 0.26, 4));
    for (const sideX of [-1, 1]) {
      const pointer = new THREE.Mesh(pointerGeometry, paylineMaterial);
      pointer.position.set(sideX * 1.92, REEL_CENTER_Y, REEL_CENTER_Z + REEL_RADIUS + 0.06);
      pointer.rotation.z = sideX > 0 ? Math.PI / 2 : -Math.PI / 2;
      pointer.rotation.y = Math.PI / 4;
      machineGroup.add(pointer);
    }

    // Bandeja de moedas na base com fichas douradas
    const trayGeometry = track(new RoundedBoxGeometry(2.7, 0.15, 0.58, 3, 0.05));
    const tray = new THREE.Mesh(trayGeometry, darkInteriorMaterial);
    tray.position.set(0, -1.44, 0.22);
    tray.castShadow = true;
    tray.receiveShadow = true;
    machineGroup.add(tray);
    const trayLipGeometry = track(new RoundedBoxGeometry(2.78, 0.07, 0.1, 2, 0.03));
    const trayLip = new THREE.Mesh(trayLipGeometry, brassMaterial);
    trayLip.position.set(0, -1.4, 0.5);
    machineGroup.add(trayLip);

    const coinGeometry = track(new THREE.CylinderGeometry(0.11, 0.11, 0.028, 22));
    const coinPositions: Array<[number, number, number]> = [
      [-0.85, -1.35, 0.34],
      [-0.6, -1.35, 0.2],
      [0.12, -1.35, 0.38],
      [0.72, -1.35, 0.24],
      [0.98, -1.35, 0.4],
    ];
    coinPositions.forEach(([x, y, z], coinIndex) => {
      const coin = new THREE.Mesh(coinGeometry, polishedBrassMaterial);
      coin.position.set(x, y, z);
      coin.rotation.y = coinIndex * 0.7;
      coin.castShadow = true;
      machineGroup.add(coin);
    });

    // Alavanca lateral com bola vermelha, que desce ao girar
    const leverBaseGeometry = track(new THREE.CylinderGeometry(0.17, 0.2, 0.22, 24));
    const leverBase = new THREE.Mesh(leverBaseGeometry, brassMaterial);
    leverBase.rotation.z = Math.PI / 2;
    leverBase.position.set(2.3, -0.5, 0.02);
    machineGroup.add(leverBase);

    const leverPivot = new THREE.Group();
    leverPivot.position.set(2.42, -0.5, 0.02);
    machineGroup.add(leverPivot);

    const leverRodGeometry = track(new THREE.CylinderGeometry(0.045, 0.055, 1.55, 16));
    const leverRod = new THREE.Mesh(leverRodGeometry, polishedBrassMaterial);
    leverRod.position.y = 0.78;
    leverRod.castShadow = true;
    leverPivot.add(leverRod);

    const leverBallGeometry = track(new THREE.SphereGeometry(0.2, 28, 22));
    const leverBallMaterial = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xb91c1c,
        roughness: 0.18,
        metalness: 0.03,
        clearcoat: 1,
        clearcoatRoughness: 0.1,
      })
    );
    const leverBall = new THREE.Mesh(leverBallGeometry, leverBallMaterial);
    leverBall.position.y = 1.62;
    leverBall.castShadow = true;
    leverPivot.add(leverBall);

    const onContextLost = (event: Event) => {
      event.preventDefault();
      setWebglError(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    const onPointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      animationRef.current.pointerX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      animationRef.current.pointerY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    const onPointerLeave = () => {
      animationRef.current.pointerX = 0;
      animationRef.current.pointerY = 0;
    };
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerleave', onPointerLeave);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const width = Math.max(220, Math.floor(entry.contentRect.width));
      const height = Math.max(150, Math.floor(entry.contentRect.height));
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      fitCamera(camera.aspect);
      renderer.setSize(width, height);
    });
    resizeObserver.observe(container);

    const lookTarget = new THREE.Vector3(0, -0.04, 0);
    let stopped = false;
    let rafId = 0;
    let timerId = 0;
    let lastTimestamp = performance.now();

    const scheduleNext = (fn: (timestamp: number) => void) => {
      if (stopped) return;
      if (isSoftwareGl) {
        rafId = requestAnimationFrame(() => {
          if (stopped) return;
          timerId = window.setTimeout(() => fn(performance.now()), 0);
        });
      } else {
        rafId = requestAnimationFrame(fn);
      }
    };

    const tick = (now: number) => {
      if (stopped) return;
      const deltaSeconds = Math.min(0.05, Math.max(0.004, (now - lastTimestamp) / 1000));
      lastTimestamp = now;
      const animation = animationRef.current;

      if (animation.spinning) {
        // Relógio de parede: os cilindros param no tempo previsto mesmo
        // num aparelho lento, junto com o resultado indicado.
        if (animation.spinStartedAtMs === null) animation.spinStartedAtMs = now;
        animation.elapsedSeconds = (now - animation.spinStartedAtMs) / 1000;
        let allSettled = true;
        for (let reelIndex = 0; reelIndex < 3; reelIndex += 1) {
          const progress = Math.min(
            1,
            animation.elapsedSeconds / (REEL_DURATIONS_MS[reelIndex] / 1000)
          );
          if (progress < 1) allSettled = false;
          animation.rotations[reelIndex] =
            progress >= 1
              ? animation.endRotations[reelIndex]
              : lerp(
                  animation.startRotations[reelIndex],
                  animation.endRotations[reelIndex],
                  easeOutQuint(progress)
                );
        }
        if (allSettled) {
          animation.spinning = false;
          callbacksRef.current.onSpinSettled();
        }
      }

      for (let reelIndex = 0; reelIndex < 3; reelIndex += 1) {
        reelGroups[reelIndex].rotation.x = animation.rotations[reelIndex];
      }

      // Alavanca desce rápido no começo do giro e volta devagar
      const leverTarget = animation.spinning && animation.elapsedSeconds < 0.55 ? 1 : 0;
      const leverSpeed = leverTarget > animation.leverPull ? 7 : 2.2;
      animation.leverPull +=
        (leverTarget - animation.leverPull) * Math.min(1, deltaSeconds * leverSpeed);
      leverPivot.rotation.z = -animation.leverPull * 0.62;

      // Lâmpadas piscam alternadas durante o giro e ficam acesas no repouso
      bulbMaterials.forEach((material, bulbIndex) => {
        material.emissiveIntensity = animation.spinning
          ? Math.floor(now / 160 + bulbIndex) % 2 === 0
            ? 1.6
            : 0.25
          : 0.95 + Math.sin(now * 0.003 + bulbIndex) * 0.18;
      });

      // Destaque dourado nos símbolos premiados e na linha de pagamento
      const { symbol: highlightSymbol, paylineWon } = highlightRef.current;
      panelFrontMaterials.forEach((frontMaterials, reelIndex) => {
        frontMaterials.forEach((material, faceIndex) => {
          const isWinningFace =
            !animation.spinning &&
            highlightSymbol !== null &&
            animation.finalFaceIndices[reelIndex] === faceIndex &&
            REEL_STRIPS[reelIndex][faceIndex] === highlightSymbol;
          material.emissiveIntensity = isWinningFace
            ? 0.42 + Math.sin(now * 0.006) * 0.16
            : 0;
        });
      });
      paylineMaterial.emissive.setHex(paylineWon ? 0x34d399 : 0xd4af37);
      paylineMaterial.color.setHex(paylineWon ? 0xa7f3d0 : 0xf0cd6e);
      paylineMaterial.emissiveIntensity = paylineWon
        ? 0.75 + Math.sin(now * 0.006) * 0.25
        : 0.35;

      const targetCameraX = -0.32 + animation.pointerX * 0.3;
      const targetCameraY = 0.36 - animation.pointerY * 0.18;
      const targetCameraZ = cameraDistance;
      const cameraBlend = Math.min(1, deltaSeconds * 3.2);
      camera.position.x += (targetCameraX - camera.position.x) * cameraBlend;
      camera.position.y += (targetCameraY - camera.position.y) * cameraBlend;
      camera.position.z += (targetCameraZ - camera.position.z) * cameraBlend;
      camera.lookAt(lookTarget);

      renderer.render(scene, camera);
      scheduleNext(tick);
    };

    scheduleNext(tick);

    return () => {
      stopped = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      resizeObserver.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      for (const item of disposables) {
        item.dispose();
      }
      renderer.dispose();
      container.innerHTML = '';
    };
  }, []);

  if (webglError) {
    const shownSymbols = targetSymbols ?? INITIAL_SYMBOLS;
    return (
      <div
        data-testid="slot-machine-visual"
        className="relative h-[302px] sm:h-[322px] rounded-xl border border-[#D4AF37]/25 overflow-hidden flex flex-col items-center justify-center gap-3"
        style={{
          background:
            'radial-gradient(ellipse 92% 84% at 50% 38%, #1C1C21 0%, #101014 55%, #0A0A0B 100%)',
        }}
      >
        <div className="font-display text-sm font-black tracking-[0.22em] text-[#F3D878]">
          CAÇA-NÍQUEL
        </div>
        <div className="flex items-center gap-2">
          {shownSymbols.map((symbolId, reelIndex) => (
            <div
              key={reelIndex}
              className="w-[76px] h-[76px] rounded-lg border-2 border-[#D4AF37] bg-[#F3EAD2] flex flex-col items-center justify-center gap-1"
            >
              <SlotSymbolIcon symbolId={symbolId} sizeClassName="w-8 h-8 text-[32px]" />
              <span className="text-[8px] font-bold uppercase tracking-wider text-[#6B5320] leading-none">
                {SYMBOL_LABELS[symbolId]}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="slot-machine-visual"
      className="relative h-[302px] sm:h-[322px] rounded-xl border border-[#D4AF37]/25 overflow-hidden bg-[#0A0A0B]"
      style={{ boxShadow: 'inset 0 0 42px rgba(0,0,0,0.55)' }}
    >
      <div ref={mountRef} className="w-full h-full" />
    </div>
  );
};

export const SlotMachineBetModal: React.FC<SlotMachineBetModalProps> = ({
  cash,
  initialStake,
  onResolveBet,
  onClose,
}) => {
  const [stake, setStake] = useState<number>(() => initialStakeForCash(cash, initialStake));
  const [spinning, setSpinning] = useState(false);
  const [spinTrigger, setSpinTrigger] = useState(0);
  const [targetSymbols, setTargetSymbols] = useState<
    [SlotSymbolId, SlotSymbolId, SlotSymbolId] | null
  >(null);
  const [lastOutcome, setLastOutcome] = useState<SlotMachineBetResult | null>(null);

  const pendingOutcomeRef = useRef<SlotMachineBetResult | null>(null);
  const timersRef = useRef<number[]>([]);

  const maxStake = Math.max(0, Math.floor(cash));
  const effectiveStake = Math.min(stake, maxStake);
  const canSpin = !spinning && effectiveStake >= CASINO_MINIMUM_STAKE && effectiveStake <= maxStake;

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
    timersRef.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const commitSettledOutcome = useCallback(() => {
    const result = pendingOutcomeRef.current;
    if (!result) return;
    pendingOutcomeRef.current = null;
    clearTimers();
    setSpinning(false);
    setLastOutcome(result);
    if (result.won) {
      playCashGain();
    } else if (result.refunded) {
      playSuccess();
    } else {
      playError();
    }
    onResolveBet(result.stake, result);
  }, [clearTimers, onResolveBet]);

  const handleSpin = () => {
    if (!canSpin) return;
    playSafeTumblerClick();
    playDiceRollShake();
    setLastOutcome(null);

    const outcome = resolveSlotMachineBet(effectiveStake);
    pendingOutcomeRef.current = outcome;
    setTargetSymbols(outcome.symbols);
    setSpinTrigger((count) => count + 1);
    setSpinning(true);

    // Cliques mecânicos dos cilindros enquanto giram.
    for (let elapsed = 90; elapsed < REEL_DURATIONS_MS[2] - 120; elapsed += 115) {
      timersRef.current.push(window.setTimeout(() => playSafeDialTick(0.1), elapsed));
    }
    // Travamento sonoro de cada cilindro ao parar, um de cada vez.
    REEL_DURATIONS_MS.forEach((duration) => {
      timersRef.current.push(window.setTimeout(playSafeTumblerClick, duration + 30));
    });
    // Rede de segurança: se o palco tridimensional não confirmar o
    // assentamento (por exemplo, sem WebGL), o resultado é entregue mesmo
    // assim, um pouco depois do fim previsto da animação.
    timersRef.current.push(window.setTimeout(commitSettledOutcome, SETTLE_FALLBACK_MS));
  };

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="slot-machine-bet-title"
      data-testid="slot-machine-bet-modal"
      className="fixed inset-0 z-[80] bg-black/90 flex items-center justify-center p-2 sm:p-3 overflow-y-auto"
    >
      <div className="animate-modal-pop w-full max-w-[min(96vw,450px)] rounded-2xl border border-[#D4AF37]/45 noir-surface p-3 sm:p-3.5 shadow-2xl space-y-2.5 overflow-hidden my-auto">
        {/* Cabeçalho compacto com saldo em dinheiro vivo */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#D4AF37] uppercase tracking-wider leading-none">
              <Coins className="w-3.5 h-3.5 shrink-0" />
              <span>Cassino</span>
            </div>
            <h3
              id="slot-machine-bet-title"
              className="font-display text-sm font-bold text-[#F4F1EA] leading-tight mt-0.5"
            >
              Caça-Níquel da Família
            </h3>
          </div>

          <div className="rounded-lg border border-[#D4AF37]/30 bg-[#14141B] px-2.5 py-1 flex items-center gap-1.5 text-[11px] shrink-0">
            <Wallet className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
            <span
              data-testid="slot-machine-cash-display"
              className="font-mono-num font-bold text-[#D4AF37]"
            >
              {formatCurrency(cash)}
            </span>
          </div>
        </div>

        {/* Palco tridimensional da máquina com barra de estado sobreposta */}
        <div className="relative">
          <SlotStage
            targetSymbols={targetSymbols}
            spinTrigger={spinTrigger}
            highlightSymbol={!spinning && lastOutcome ? lastOutcome.winningSymbol : null}
            paylineWon={!spinning && Boolean(lastOutcome?.won)}
            onSpinSettled={commitSettledOutcome}
          />

          <div className="pointer-events-none absolute top-2 left-2 flex items-center gap-2 text-[10px]">
            <span className="px-2 py-0.5 rounded-md bg-black/65 border border-white/10 text-[#D4D0C8]">
              {spinning
                ? 'Os cilindros estão girando.'
                : lastOutcome
                ? lastOutcome.symbolLabels.join(' · ')
                : 'Trinca paga · Par devolve a aposta'}
            </span>
          </div>

          {lastOutcome && !spinning && (
            <div
              data-testid="slot-machine-outcome-banner"
              className={`absolute bottom-2 left-2 right-2 rounded-lg border px-2.5 py-1.5 text-[11px] flex items-center gap-1.5 shadow-lg ${
                lastOutcome.won
                  ? 'border-emerald-400/60 bg-emerald-950/90 text-emerald-100'
                  : lastOutcome.refunded
                  ? 'border-[#D4AF37]/60 bg-[#292212]/95 text-[#F3D878]'
                  : 'border-red-500/60 bg-red-950/90 text-red-100'
              }`}
            >
              {lastOutcome.won || lastOutcome.refunded ? (
                <Trophy className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
              ) : (
                <ShieldAlert className="w-3.5 h-3.5 text-red-300 shrink-0" />
              )}
              <span className="leading-tight font-medium">
                {lastOutcome.won
                  ? `Trinca de ${lastOutcome.symbolLabels[0]}! +${formatCurrency(
                      lastOutcome.netDelta
                    )} (retorno de ${formatCurrency(lastOutcome.totalReturn)})`
                  : lastOutcome.refunded
                  ? `Par formado. A máquina devolveu ${formatCurrency(
                      lastOutcome.totalReturn
                    )}, exatamente o valor apostado.`
                  : `Sem trinca e sem par. Perdeu ${formatCurrency(lastOutcome.stake)}.`}
              </span>
            </div>
          )}
        </div>

        {/* Tabela de prêmios da trinca */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#E4E0D8]">Tabela de Prêmios da Trinca</span>
            <span className="text-[#D4AF37] font-semibold">Par devolve a aposta</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5" data-testid="slot-machine-paytable">
            {SLOT_SYMBOLS.map((symbol) => (
              <div
                key={symbol.id}
                className="rounded-lg border border-white/10 bg-[#15151C] px-2 py-1.5 flex items-center gap-1.5"
              >
                <span className="flex w-6 h-6 shrink-0 items-center justify-center rounded-md bg-[#EFE5CB]">
                  <SlotSymbolIcon symbolId={symbol.id} sizeClassName="w-4.5 h-4.5 text-[17px]" />
                </span>
                <span className="min-w-0 leading-tight">
                  <span className="block break-words text-[10px] font-semibold text-[#E4E0D8]">
                    {symbol.label}
                  </span>
                  <span className="block font-mono-num text-[10px] font-bold text-[#D4AF37]">
                    {symbol.tripleMultiplier} vezes
                  </span>
                </span>
              </div>
            ))}
          </div>
          <p className="text-[10px] leading-snug text-[#B5B0A8]">
            Três símbolos iguais na linha central retornam o valor da tabela. Qualquer par
            devolve exatamente o valor apostado. Três símbolos diferentes perdem a aposta.
          </p>
        </div>

        {/* Valor da aposta, igual ao jogo de dados */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#E4E0D8]">Aposta</span>
            <span className="font-mono-num text-[#B5B0A8] font-semibold">
              {formatCurrency(effectiveStake)}
            </span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1">
            {CASINO_PRESET_STAKES.map((preset) => {
              const disabled = preset > maxStake || spinning;
              const active = effectiveStake === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  data-testid={`slot-machine-stake-${preset}`}
                  disabled={disabled}
                  onClick={() => {
                    playUiClick();
                    setStake(preset);
                  }}
                  className={`btn-tactile py-1.5 px-1 rounded-lg border font-mono-num text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                    active
                      ? 'border-[#D4AF37] bg-[#292212] text-[#F3D878]'
                      : 'border-white/12 bg-[#15151C] text-[#D0CBC2] hover:border-[#D4AF37]/45'
                  }`}
                >
                  {formatCurrency(preset)}
                </button>
              );
            })}
            <button
              type="button"
              data-testid="slot-machine-stake-tudo"
              disabled={spinning || maxStake <= 0}
              onClick={() => {
                playUiClick();
                setStake(maxStake);
              }}
              className={`btn-tactile py-1.5 px-1 rounded-lg border font-mono-num text-[11px] font-bold cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                maxStake > 0 &&
                effectiveStake === maxStake &&
                !CASINO_PRESET_STAKES.includes(maxStake)
                  ? 'border-red-500 bg-red-950/60 text-red-200'
                  : 'border-red-700/50 bg-[#1F1215] text-red-300 hover:border-red-500'
              }`}
            >
              Tudo
            </button>
          </div>
        </div>

        {/* Botões de ação */}
        <div className="flex items-center gap-2 pt-0.5">
          <button
            type="button"
            data-testid="slot-machine-spin-btn"
            disabled={!canSpin}
            onClick={handleSpin}
            className="btn-tactile flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#991B1B] to-[#7D1515] hover:from-[#B91C1C] hover:to-[#991B1B] disabled:opacity-45 disabled:cursor-not-allowed text-[#F4F1EA] text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5 shadow-lg shadow-[#991B1B]/30"
          >
            <Coins className={`w-4 h-4 shrink-0 ${spinning ? 'animate-spin' : ''}`} />
            <span className="leading-tight">
              {spinning
                ? 'Girando os Cilindros'
                : maxStake < CASINO_MINIMUM_STAKE
                ? `Sem Saldo Mínimo (${formatCurrency(CASINO_MINIMUM_STAKE)})`
                : `Girar (${formatCurrency(effectiveStake)})`}
            </span>
          </button>

          <button
            type="button"
            onClick={onClose}
            disabled={spinning}
            className="btn-tactile py-2.5 px-3.5 rounded-xl border border-white/12 bg-[#15151C] hover:bg-[#1F1F28] disabled:opacity-40 text-xs font-semibold text-[#C5C0B8] cursor-pointer whitespace-nowrap shrink-0"
          >
            Sair
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
