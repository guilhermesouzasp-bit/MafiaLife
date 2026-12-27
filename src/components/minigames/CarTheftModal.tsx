import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Car, Clock, DoorOpen, KeyRound, ShieldAlert, X, Zap } from 'lucide-react';
import { formatCurrency } from '../../game/engine';
import {
  CAR_THEFT_TARGETS,
  PETTY_CRIME_CONFIGS,
  computeCrimePayout,
  type CarTheftTarget,
} from '../../game/minigames';
import { playError, playSuccess, playUiClick } from '../../game/sound';

export { CAR_THEFT_TARGETS, type CarTheftTarget };

type WireColorId = 'red' | 'amber' | 'blue' | 'green' | 'violet';

interface WireDef {
  id: WireColorId;
  label: string;
  stroke: string;
  highlight: string;
  socketBg: string;
  socketRing: string;
}

const ALL_WIRES: WireDef[] = [
  {
    id: 'red',
    label: 'Vermelho',
    stroke: '#EF4444',
    highlight: '#FCA5A5',
    socketBg: 'bg-red-500/20',
    socketRing: 'border-red-400',
  },
  {
    id: 'amber',
    label: 'Amarelo',
    stroke: '#F59E0B',
    highlight: '#FDE68A',
    socketBg: 'bg-amber-500/20',
    socketRing: 'border-amber-300',
  },
  {
    id: 'blue',
    label: 'Azul',
    stroke: '#38BDF8',
    highlight: '#BAE6FD',
    socketBg: 'bg-sky-500/20',
    socketRing: 'border-sky-300',
  },
  {
    id: 'green',
    label: 'Verde',
    stroke: '#10B981',
    highlight: '#A7F3D0',
    socketBg: 'bg-emerald-500/20',
    socketRing: 'border-emerald-300',
  },
  {
    id: 'violet',
    label: 'Roxo',
    stroke: '#A855F7',
    highlight: '#E9D5FF',
    socketBg: 'bg-purple-500/20',
    socketRing: 'border-purple-300',
  },
];

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Ensures the right column is thoroughly scrambled and never starts aligned with the left column */
function createDerangedOrder<T extends { id: string }>(left: T[]): T[] {
  for (let attempt = 0; attempt < 20; attempt++) {
    const candidate = shuffleArray(left);
    const sameCount = candidate.filter((item, idx) => item.id === left[idx].id).length;
    if (sameCount === 0) return candidate;
  }
  // Guaranteed derangement rotation fallback
  return [...left.slice(1), left[0]];
}

/** Builds a smooth tangled bezier cable path connecting two panel points */
function buildTangledCablePath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  seed: number,
  tangled = true
): string {
  const dx = x2 - x1;
  if (!tangled) {
    return `M ${x1} ${y1} C ${x1 + dx * 0.42} ${y1}, ${x2 - dx * 0.42} ${y2}, ${x2} ${y2}`;
  }
  const wave = seed % 2 === 0 ? -1 : 1;
  const amp = 24 + (seed % 3) * 14;
  const c1x = x1 + dx * 0.3;
  const c1y = Math.max(18, Math.min(262, y1 + wave * amp));
  const c2x = x2 - dx * 0.3;
  const c2y = Math.max(18, Math.min(262, y2 - wave * (amp * 0.85)));
  return `M ${x1} ${y1} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${x2} ${y2}`;
}

interface CarTheftModalProps {
  orgName?: string;
  tributeRate?: number;
  /** Fugir depois de começar (tem consequência de fuga). */
  onCancel: () => void;
  /** Fechar no X antes de começar: só não iniciar, sem consequência. */
  onCloseWithoutStarting?: () => void;
  onComplete: (result: {
    success: boolean;
    caughtByPolice: boolean;
    payoutMultiplier: number;
    suspicionMultiplier: number;
    baseReward: number;
    vehicleLabel: string;
  }) => void;
}

const SVG_W = 360;
const SVG_H = 280;
const LEFT_X = 36;
const RIGHT_X = 324;

export const CarTheftModal: React.FC<CarTheftModalProps> = ({
  orgName,
  tributeRate = 0,
  onCancel,
  onCloseWithoutStarting,
  onComplete,
}) => {
  const [selectedCar, setSelectedCar] = useState<CarTheftTarget | null>(null);
  const [puzzleSeed, setPuzzleSeed] = useState(0);
  const [timeLeft, setTimeLeft] = useState(10);
  const [mistakes, setMistakes] = useState(0);
  const [selectedLeft, setSelectedLeft] = useState<WireColorId | null>(null);
  const [draggingFrom, setDraggingFrom] = useState<WireColorId | null>(null);
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number } | null>(null);
  const [connected, setConnected] = useState<Partial<Record<WireColorId, boolean>>>({});
  const [wrongFlash, setWrongFlash] = useState<string | null>(null);
  const [sparkBursts, setSparkBursts] = useState<
    Array<{ id: number; x: number; y: number; color: string; highlight: string }>
  >([]);
  const [status, setStatus] = useState<'select' | 'playing' | 'won' | 'caught'>('select');

  const resolvedRef = useRef(false);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const sparkIdRef = useRef(0);

  const activeWires = useMemo(() => {
    const count = selectedCar?.wireCount ?? 4;
    return ALL_WIRES.slice(0, count);
  }, [selectedCar]);

  // Left and Right wire terminals shuffled differently so wires start visibly scrambled
  const { leftOrder, rightOrder, scrambledPreviewLinks } = useMemo(() => {
    void puzzleSeed;
    const left = shuffleArray(activeWires);
    const right = createDerangedOrder(left);
    // Initial messy crossed preview showing each wire tangled toward a WRONG socket
    const wrongLinks = left.map((wire, idx) => {
      const wrongTargetIdx = (idx + 1 + (idx % 2)) % right.length;
      return {
        wire,
        fromIdx: idx,
        toIdx: wrongTargetIdx,
        seed: idx + 1,
      };
    });
    return { leftOrder: left, rightOrder: right, scrambledPreviewLinks: wrongLinks };
  }, [activeWires, puzzleSeed]);

  const getRowY = (index: number, total: number) => {
    const topPad = total === 5 ? 36 : 44;
    const usable = SVG_H - topPad * 2;
    if (total <= 1) return SVG_H / 2;
    return topPad + (usable / (total - 1)) * index;
  };

  // Countdown timer (no escalating siren sound during minigame)
  useEffect(() => {
    if (status !== 'playing' || !selectedCar) return;
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        const next = Math.max(0, prev - 0.1);
        if (next <= 0 && !resolvedRef.current) {
          resolvedRef.current = true;
          playError();
          setStatus('caught');
        }
        return next;
      });
    }, 100);
    return () => {
      window.clearInterval(interval);
    };
  }, [status, selectedCar]);

  const handleChooseCar = (car: CarTheftTarget) => {
    playUiClick();
    resolvedRef.current = false;
    setSelectedCar(car);
    setPuzzleSeed((s) => s + 1);
    setMistakes(0);
    setConnected({});
    setSelectedLeft(null);
    setDraggingFrom(null);
    setPointerPos(null);
    setWrongFlash(null);
    setTimeLeft(car.timeLimitSec);
    setStatus('playing');
  };

  const tryConnectPair = (leftId: WireColorId, rightId: WireColorId) => {
    if (status !== 'playing' || !selectedCar || resolvedRef.current) return;
    if (connected[leftId] || connected[rightId]) return;

    if (leftId === rightId) {
      playUiClick();
      const matchedWire = activeWires.find((w) => w.id === leftId);
      const rightIdx = rightOrder.findIndex((r) => r.id === rightId);
      const leftIdx = leftOrder.findIndex((l) => l.id === leftId);
      if (matchedWire && rightIdx >= 0) {
        const sparkId = ++sparkIdRef.current;
        const rx = RIGHT_X;
        const ry = getRowY(rightIdx, rightOrder.length);
        const ly = leftIdx >= 0 ? getRowY(leftIdx, leftOrder.length) : ry;
        const bursts = [
          { id: sparkId * 2, x: rx, y: ry, color: matchedWire.stroke, highlight: matchedWire.highlight },
          { id: sparkId * 2 + 1, x: LEFT_X, y: ly, color: matchedWire.stroke, highlight: matchedWire.highlight },
        ];
        setSparkBursts((prev) => [...prev, ...bursts]);
        window.setTimeout(() => {
          setSparkBursts((prev) => prev.filter((b) => b.id !== bursts[0].id && b.id !== bursts[1].id));
        }, 520);
      }

      const nextConnected = { ...connected, [leftId]: true };
      setConnected(nextConnected);
      setSelectedLeft(null);
      setDraggingFrom(null);
      setPointerPos(null);

      const totalDone = activeWires.filter((w) => nextConnected[w.id]).length;
      if (totalDone >= activeWires.length) {
        resolvedRef.current = true;
        playSuccess();
        setStatus('won');
      }
    } else {
      playError();
      setMistakes((m) => m + 1);
      setWrongFlash(`${leftId}-${rightId}`);
      window.setTimeout(() => setWrongFlash(null), 320);
      setSelectedLeft(null);
      setDraggingFrom(null);
      setPointerPos(null);
      setTimeLeft((prev) => {
        const next = Math.max(0, prev - 1.2);
        if (next <= 0 && !resolvedRef.current) {
          resolvedRef.current = true;
          setStatus('caught');
        }
        return next;
      });
    }
  };

  const toSvgCoords = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * SVG_W,
      y: ((clientY - rect.top) / rect.height) * SVG_H,
    };
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingFrom) return;
    const pt = toSvgCoords(e.clientX, e.clientY);
    if (pt) setPointerPos(pt);
  };

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingFrom) return;
    const pt = toSvgCoords(e.clientX, e.clientY);
    if (pt) {
      // Check if pointer was released near any right terminal socket
      let hitRight: WireColorId | null = null;
      let bestDist = 36;
      rightOrder.forEach((wire, idx) => {
        if (connected[wire.id]) return;
        const ry = getRowY(idx, rightOrder.length);
        const dist = Math.hypot(pt.x - RIGHT_X, pt.y - ry);
        if (dist < bestDist) {
          bestDist = dist;
          hitRight = wire.id;
        }
      });
      if (hitRight) {
        tryConnectPair(draggingFrom, hitRight);
        return;
      }
    }
    setDraggingFrom(null);
    setPointerPos(null);
  };

  const handleFlee = () => {
    if (status === 'playing' && timeLeft <= 2) return;
    onCancel();
  };

  const handleFinish = () => {
    if (!selectedCar) return;
    if (status === 'won') {
      const cleanBonus = mistakes === 0 ? 1.25 : Math.max(0.85, 1.1 - mistakes * 0.1);
      onComplete({
        success: true,
        caughtByPolice: false,
        payoutMultiplier: cleanBonus,
        suspicionMultiplier: mistakes === 0 ? 0.8 : 1.15,
        baseReward: selectedCar.baseReward,
        vehicleLabel: `Roubo: ${selectedCar.name} ${selectedCar.year}`,
      });
    } else {
      onComplete({
        success: false,
        caughtByPolice: true,
        payoutMultiplier: 0,
        suspicionMultiplier: 1.35,
        baseReward: selectedCar.baseReward,
        vehicleLabel: `Roubo: ${selectedCar.name} ${selectedCar.year}`,
      });
    }
  };

  const connectedCount = activeWires.filter((w) => connected[w.id]).length;
  const canFlee = status !== 'playing' || timeLeft > 2;
  const activeDragId = draggingFrom || selectedLeft;
  const activeDragWire = activeDragId ? ALL_WIRES.find((w) => w.id === activeDragId) : null;
  const activeLeftIdx = activeDragId ? leftOrder.findIndex((w) => w.id === activeDragId) : -1;

  return createPortal(
    <div
      data-testid="car-theft-modal"
      className="fixed inset-0 z-[92] bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
    >
      <div
        className={`w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-[#D4AF37]/40 bg-[#101015] shadow-2xl transition-transform ${
          wrongFlash ? 'translate-x-1' : ''
        }`}
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-white/10 bg-[#16161D] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Car className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-sm font-bold text-[#F4F1EA] leading-tight">
                Roubo de Carros
              </h2>
              <p className="text-[11px] text-[#A6A199] leading-tight break-words">
                {status === 'select'
                  ? 'Escolha o veículo alvo em New Nort'
                  : selectedCar
                  ? `${selectedCar.name} (${selectedCar.year}) · ${selectedCar.district}`
                  : ''}
              </p>
            </div>
          </div>
          {status === 'select' && (
            <button
              type="button"
              aria-label="Fechar"
              data-testid="car-theft-close-btn"
              onClick={() => (onCloseWithoutStarting ?? onCancel)()}
              className="w-9 h-9 shrink-0 inline-flex items-center justify-center rounded-lg border border-white/10 bg-[#17171E] text-[#C5C0B8] hover:border-[#D4AF37]/60 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* STAGE 1: Vehicle Selection with Real Isometric Images */}
        {status === 'select' && (
          <div className="p-3.5 space-y-3">
            <p className="text-xs text-[#C5C0B8] leading-snug">
              Selecione o alvo. Carros mais valiosos têm mais fios embaralhados e menos tempo{orgName ? ` (${orgName})` : ''}.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {CAR_THEFT_TARGETS.map((car) => (
                <button
                  key={car.id}
                  type="button"
                  data-testid={`car-target-${car.id}`}
                  onClick={() => handleChooseCar(car)}
                  className="btn-tactile group text-left rounded-xl border border-white/10 bg-[#17171E] hover:border-[#D4AF37]/65 p-2.5 space-y-2 cursor-pointer transition-colors"
                >
                  <div className="h-20 w-full rounded-lg bg-gradient-to-b from-[#1D1D26] to-[#0D0D12] border border-white/5 flex items-center justify-center overflow-hidden p-1.5">
                    <img
                      src={car.image}
                      alt={`${car.name} ${car.year}`}
                      className="max-h-full max-w-full object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)] group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-xs font-bold text-[#F4F1EA] leading-tight break-words">
                      {car.name}
                    </div>
                    <div className="text-[10px] text-[#9C978E] leading-tight">
                      {car.year} · {car.district}
                    </div>
                    <div className="flex items-center justify-between gap-1 pt-1 border-t border-white/8 text-[11px] font-mono-num">
                      <span className="text-emerald-400 font-bold">
                        {formatCurrency(computeCrimePayout(car.baseReward, 1, tributeRate).netProfit)}
                        {tributeRate > 0 ? ' líquido' : ''}
                      </span>
                      <span className="text-[#D4AF37] inline-flex items-center gap-0.5 whitespace-nowrap">
                        <Clock className="w-2.5 h-2.5" />
                        {car.timeLimitSec} segundos
                      </span>
                    </div>
                    <div className="text-[10px] text-amber-300/90 leading-tight">
                      {car.riskLabel} · {car.wireCount} fios
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STAGE 2: Tangled Colored Wire Routing Puzzle */}
        {status === 'playing' && selectedCar && (
          <div className="p-4 space-y-3.5">
            {/* Target Vehicle Banner */}
            <div className="rounded-xl border border-white/10 bg-gradient-to-b from-[#1B1B24] to-[#0E0E13] p-2.5 flex items-center gap-3">
              <div className="w-20 h-14 rounded-lg bg-black/35 border border-white/5 flex items-center justify-center p-1 shrink-0">
                <img
                  src={selectedCar.image}
                  alt={selectedCar.name}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="text-xs font-bold text-[#F4F1EA] leading-tight break-words">
                  {selectedCar.name} {selectedCar.year}
                </div>
                <div className="text-[11px] font-mono-num text-emerald-400 font-semibold">
                  Valor estimado: {formatCurrency(computeCrimePayout(selectedCar.baseReward, 1, tributeRate).netProfit)}
                </div>
                <div className="text-[10px] text-[#A6A199]">
                  Fios alinhados: {connectedCount}/{activeWires.length}
                </div>
              </div>
            </div>

            {/* Countdown Timer */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs font-mono-num">
                <span className="inline-flex items-center gap-1.5 text-[#D4AF37] font-semibold">
                  <Zap className="w-3.5 h-3.5" />
                  <span>Ligue cada fio na cor correspondente</span>
                </span>
                <span
                  className={`whitespace-nowrap shrink-0 ${
                    timeLeft <= selectedCar.timeLimitSec * 0.3 ? 'text-red-400 font-bold' : 'text-[#D4AF37] font-bold'
                  }`}
                >
                  {timeLeft.toFixed(1)} segundos
                </span>
              </div>
              <div className="h-2 rounded-full bg-black/60 border border-white/10 overflow-hidden">
                <div
                  className={`h-full transition-all duration-100 ${
                    timeLeft <= selectedCar.timeLimitSec * 0.3
                      ? 'bg-red-500'
                      : timeLeft <= selectedCar.timeLimitSec * 0.6
                      ? 'bg-amber-400'
                      : 'bg-[#D4AF37]'
                  }`}
                  style={{ width: `${Math.max(0, (timeLeft / selectedCar.timeLimitSec) * 100)}%` }}
                />
              </div>
            </div>

            {/* Open Fuse Box Panel with Scrambled / Tangled Wires */}
            <div className="rounded-xl border border-[#D4AF37]/30 bg-[#0B0C10] p-2 shadow-inner">
              <div className="text-[10px] text-center text-[#9C978E] pb-1.5">
                Arraste ou toque no terminal esquerdo e depois na mesma cor à direita
              </div>

              <svg
                ref={svgRef}
                data-testid="car-wire-board"
                viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                className="w-full h-auto block select-none touch-none rounded-lg bg-[#111218] border border-white/8"
                onPointerMove={handleSvgPointerMove}
                onPointerUp={handleSvgPointerUp}
                onPointerLeave={() => {
                  setDraggingFrom(null);
                  setPointerPos(null);
                }}
              >
                {/* Fuse Box Metal Ribs */}
                <g stroke="#FFFFFF" strokeOpacity="0.04" strokeWidth="1">
                  <line x1="88" y1="0" x2="88" y2={SVG_H} />
                  <line x1="180" y1="0" x2="180" y2={SVG_H} />
                  <line x1="272" y1="0" x2="272" y2={SVG_H} />
                  <line x1="0" y1="70" x2={SVG_W} y2="70" />
                  <line x1="0" y1="140" x2={SVG_W} y2="140" />
                  <line x1="0" y1="210" x2={SVG_W} y2="210" />
                </g>

                {/* Tangled Unsorted Wire Shadows (Background Mess showing shuffled wires!) */}
                <g data-testid="car-tangled-cables">
                  {scrambledPreviewLinks.map((link) => {
                    if (connected[link.wire.id]) return null;
                    const y1 = getRowY(link.fromIdx, leftOrder.length);
                    const y2 = getRowY(link.toIdx, rightOrder.length);
                    const d = buildTangledCablePath(LEFT_X, y1, RIGHT_X, y2, link.seed, true);
                    return (
                      <g key={`tangle-${link.wire.id}`} opacity="0.26">
                        <path d={d} fill="none" stroke="#000000" strokeWidth="9" strokeLinecap="round" />
                        <path
                          d={d}
                          fill="none"
                          stroke={link.wire.stroke}
                          strokeWidth="4.5"
                          strokeDasharray="7 6"
                          strokeLinecap="round"
                        />
                      </g>
                    );
                  })}
                </g>

                {/* Player-Solved Connected Colored Cables */}
                <g data-testid="car-connected-cables">
                  {leftOrder.map((wire, leftIdx) => {
                    if (!connected[wire.id]) return null;
                    const rightIdx = rightOrder.findIndex((r) => r.id === wire.id);
                    const y1 = getRowY(leftIdx, leftOrder.length);
                    const y2 = getRowY(rightIdx, rightOrder.length);
                    const d = buildTangledCablePath(LEFT_X, y1, RIGHT_X, y2, leftIdx + 2, false);
                    return (
                      <g key={`done-${wire.id}`}>
                        <path d={d} fill="none" stroke="#000000" strokeOpacity="0.65" strokeWidth="11" strokeLinecap="round" />
                        <path d={d} fill="none" stroke={wire.stroke} strokeWidth="7" strokeLinecap="round" />
                        <path d={d} fill="none" stroke={wire.highlight} strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" />
                      </g>
                    );
                  })}
                </g>

                {/* Live Wire Being Dragged */}
                {activeDragWire && activeLeftIdx >= 0 && pointerPos && draggingFrom && (
                  <g>
                    <path
                      d={buildTangledCablePath(
                        LEFT_X,
                        getRowY(activeLeftIdx, leftOrder.length),
                        pointerPos.x,
                        pointerPos.y,
                        activeLeftIdx + 1,
                        false
                      )}
                      fill="none"
                      stroke={activeDragWire.stroke}
                      strokeWidth="7"
                      strokeLinecap="round"
                    />
                    <path
                      d={buildTangledCablePath(
                        LEFT_X,
                        getRowY(activeLeftIdx, leftOrder.length),
                        pointerPos.x,
                        pointerPos.y,
                        activeLeftIdx + 1,
                        false
                      )}
                      fill="none"
                      stroke={activeDragWire.highlight}
                      strokeWidth="2"
                      strokeOpacity="0.7"
                      strokeLinecap="round"
                    />
                  </g>
                )}

                {/* Left Side Terminals */}
                {leftOrder.map((wire, idx) => {
                  const y = getRowY(idx, leftOrder.length);
                  const isDone = Boolean(connected[wire.id]);
                  const isSelected = activeDragId === wire.id;
                  return (
                    <g
                      key={`left-${wire.id}`}
                      data-testid={`car-wire-left-${wire.id}`}
                      role="button"
                      tabIndex={isDone ? -1 : 0}
                      aria-label={`Terminal esquerdo ${wire.label}`}
                      className="outline-none focus:outline-none focus-visible:outline-none"
                      style={{ cursor: isDone ? 'default' : 'pointer', outline: 'none' }}
                      onPointerDown={(e) => {
                        if (isDone) return;
                        e.stopPropagation();
                        playUiClick();
                        setSelectedLeft(wire.id);
                        setDraggingFrom(wire.id);
                        const pt = toSvgCoords(e.clientX, e.clientY);
                        setPointerPos(pt);
                      }}
                    >
                      {/* Wide hit target for touch comfort */}
                      <circle cx={LEFT_X} cy={y} r="24" fill="transparent" />
                      {/* Housing block */}
                      <rect
                        x={6}
                        y={y - 16}
                        width={32}
                        height={32}
                        rx="7"
                        fill="#1B1C26"
                        stroke={isSelected ? '#FFFFFF' : isDone ? wire.stroke : 'rgba(255,255,255,0.18)'}
                        strokeWidth={isSelected ? '2.5' : '1.4'}
                      />
                      {/* Colored terminal ring */}
                      <circle
                        cx={LEFT_X}
                        cy={y}
                        r={isSelected ? 11.5 : 10}
                        fill={wire.stroke}
                        stroke={isDone ? wire.highlight : '#0B0C10'}
                        strokeWidth="2.5"
                      />
                      <circle cx={LEFT_X - 2} cy={y - 2} r="3" fill={wire.highlight} opacity="0.7" />
                      {/* Brass mounting screw */}
                      <circle cx={19} cy={y} r="3.6" fill="#2A2B36" stroke="#8C7B48" strokeWidth="1" />
                      <line x1={16.8} y1={y - 1.5} x2={21.2} y2={y + 1.5} stroke="#8C7B48" strokeWidth="1" />
                    </g>
                  );
                })}

                {/* Right Side Terminals (Shuffled!) */}
                {rightOrder.map((wire, idx) => {
                  const y = getRowY(idx, rightOrder.length);
                  const isDone = Boolean(connected[wire.id]);
                  const isHighlighted = activeDragId === wire.id && !isDone;
                  return (
                    <g
                      key={`right-${wire.id}`}
                      data-testid={`car-wire-right-${wire.id}`}
                      role="button"
                      tabIndex={isDone ? -1 : 0}
                      aria-label={`Terminal direito ${wire.label}`}
                      className="outline-none focus:outline-none focus-visible:outline-none"
                      style={{ cursor: isDone ? 'default' : 'pointer', outline: 'none' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isDone || !selectedLeft) return;
                        tryConnectPair(selectedLeft, wire.id);
                      }}
                    >
                      <circle cx={RIGHT_X} cy={y} r="24" fill="transparent" />
                      <rect
                        x={SVG_W - 38}
                        y={y - 16}
                        width={32}
                        height={32}
                        rx="7"
                        fill="#1B1C26"
                        stroke={isDone ? wire.stroke : isHighlighted ? wire.highlight : 'rgba(255,255,255,0.18)'}
                        strokeWidth={isDone || isHighlighted ? '2.2' : '1.4'}
                      />
                      <circle
                        cx={RIGHT_X}
                        cy={y}
                        r={10}
                        fill={wire.stroke}
                        stroke={isDone ? wire.highlight : '#0B0C10'}
                        strokeWidth="2.5"
                      />
                      <circle cx={RIGHT_X - 2} cy={y - 2} r="3" fill={wire.highlight} opacity="0.7" />
                      {/* Brass mounting screw */}
                      <circle cx={SVG_W - 19} cy={y} r="3.6" fill="#2A2B36" stroke="#8C7B48" strokeWidth="1" />
                      <line x1={SVG_W - 21.2} y1={y - 1.5} x2={SVG_W - 16.8} y2={y + 1.5} stroke="#8C7B48" strokeWidth="1" />
                    </g>
                  );
                })}

                {/* Electrical Spark Bursts on Successful Wire Match */}
                {sparkBursts.length > 0 && (
                  <g data-testid="car-wire-sparks" className="pointer-events-none">
                    {sparkBursts.map((burst) => (
                      <g key={burst.id} transform={`translate(${burst.x}, ${burst.y})`}>
                        <circle
                          cx="0"
                          cy="0"
                          r="13"
                          fill={burst.highlight}
                          opacity="0.7"
                          className="animate-wire-spark-flash"
                        />
                        <circle
                          cx="0"
                          cy="0"
                          r="7"
                          fill="#FFFFFF"
                          className="animate-wire-spark-flash"
                        />
                        {[
                          { dx: -24, dy: -16 },
                          { dx: -12, dy: -26 },
                          { dx: 8, dy: -25 },
                          { dx: 23, dy: -15 },
                          { dx: 26, dy: 4 },
                          { dx: 18, dy: 21 },
                          { dx: -4, dy: 26 },
                          { dx: -22, dy: 16 },
                          { dx: -28, dy: -1 },
                        ].map((ray, rIdx) => (
                          <line
                            key={rIdx}
                            x1="0"
                            y1="0"
                            x2={ray.dx * 0.42}
                            y2={ray.dy * 0.42}
                            stroke={rIdx % 2 === 0 ? '#FEF08A' : burst.highlight}
                            strokeWidth={rIdx % 3 === 0 ? 2.8 : 2}
                            strokeLinecap="round"
                            className="animate-wire-spark-ray"
                            style={
                              {
                                '--spark-dx': `${ray.dx}px`,
                                '--spark-dy': `${ray.dy}px`,
                              } as React.CSSProperties
                            }
                          />
                        ))}
                      </g>
                    ))}
                  </g>
                )}
              </svg>
            </div>

            <div className="pt-0.5 flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#9C978E]">
                Erros: {mistakes} (-1,2 segundos cada)
              </span>
              <button
                type="button"
                data-testid="car-theft-flee-btn"
                disabled={!canFlee}
                onClick={handleFlee}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/15 bg-[#1B1B22] hover:bg-[#24242E] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-[#E4E0D8] cursor-pointer"
              >
                <DoorOpen className="w-3.5 h-3.5" />
                <span>Fugir</span>
              </button>
            </div>
          </div>
        )}

        {/* STAGE 3: Result */}
        {(status === 'won' || status === 'caught') && selectedCar && (
          <div className="p-5 text-center space-y-4">
            <div className="w-28 h-20 mx-auto rounded-xl bg-[#17171E] border border-white/10 flex items-center justify-center p-2">
              <img
                src={selectedCar.image}
                alt={selectedCar.name}
                className="max-h-full max-w-full object-contain"
              />
            </div>
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 font-display text-lg font-bold text-[#F4F1EA]">
                {status === 'won' ? (
                  <>
                    <KeyRound className="w-5 h-5 text-emerald-400" />
                    <span>Motor Ligado!</span>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="w-5 h-5 text-red-400" />
                    <span>Polícia Chegou!</span>
                  </>
                )}
              </div>
              {status === 'won' ? (
                (() => {
                  const cleanBonus = mistakes === 0 ? 1.25 : Math.max(0.85, 1.1 - mistakes * 0.1);
                  const payout = computeCrimePayout(selectedCar.baseReward, cleanBonus, tributeRate);
                  return (
                    <div
                      data-testid="car-theft-payout-breakdown"
                      className="mt-2 rounded-lg border border-white/10 bg-[#17171E] px-3 py-2 text-[11px] font-mono-num space-y-0.5 text-left"
                    >
                      <div className="flex justify-between gap-2 text-[#A6A199]">
                        <span>Ganho</span>
                        <span>{formatCurrency(payout.grossReward)}</span>
                      </div>
                      {payout.tribute > 0 && (
                        <div className="flex justify-between gap-2 text-amber-300/90">
                          <span>Tributo ({Math.round(payout.tributeRate * 100)}%)</span>
                          <span>-{formatCurrency(payout.tribute)}</span>
                        </div>
                      )}
                      <div className="flex justify-between gap-2 text-emerald-400 font-bold pt-0.5 border-t border-white/10">
                        <span>Líquido</span>
                        <span>+{formatCurrency(payout.netProfit)}</span>
                      </div>
                    </div>
                  );
                })()
              ) : (
                <p className="text-xs text-[#C5C0B8] leading-relaxed">
                  {`O tempo acabou enquanto você desembaraçava os fios do ${selectedCar.name}.`}
                </p>
              )}
            </div>
            <button
              type="button"
              data-testid="car-theft-confirm-btn"
              onClick={handleFinish}
              className="btn-tactile w-full py-2.5 px-4 rounded-xl bg-[#D4AF37] hover:bg-[#E2BE48] text-[#09090B] text-xs font-bold cursor-pointer"
            >
              {status === 'won' ? 'Recolher Pagamento' : 'Encarar Consequências'}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
