import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Car,
  CheckCircle2,
  Clock,
  LogOut,
  Play,
  X,
} from 'lucide-react';
import { OperationMinigameOutcome, summarizeArcadeOperation } from '../../game/minigames';
import { playCashGain, playCrimeAction, playError, playSuccess, playUiClick } from '../../game/sound';
import { MafiaMissionMinigameType } from '../../game/types';

export type RankOperationModalKind = MafiaMissionMinigameType;

interface RankOperationModalProps {
  kind: RankOperationModalKind;
  rankLabel: string;
  title: string;
  subtitle?: string;
  onComplete: (outcome: OperationMinigameOutcome) => void;
  onClose: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
}

const CANVAS_W = 360;
const CANVAS_H = 220;

const HEADER_META: Record<
  RankOperationModalKind,
  { tag: string; subtitle: string; icon: React.ReactNode }
> = {
  street_patrol: {
    tag: 'Operação de Entrega',
    subtitle: 'Desvie das viaturas e colete malotes na avenida.',
    icon: <Car className="w-3.5 h-3.5 text-[#D4AF37]" />,
  },
};

function spawnBurst(
  particles: Particle[],
  x: number,
  y: number,
  color: string,
  count = 14,
  speed = 110
) {
  for (let i = 0; i < count; i++) {
    const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const spd = speed * (0.45 + Math.random() * 0.75);
    particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      life: 0.45 + Math.random() * 0.25,
      maxLife: 0.7,
      color,
      size: 2 + Math.random() * 2.5,
    });
  }
}

function updateAndDrawFx(
  ctx: CanvasRenderingContext2D,
  dt: number,
  particles: Particle[],
  texts: FloatingText[]
) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 120 * dt;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.font = 'bold 12px ui-monospace, SFMono-Regular, monospace';
  ctx.textAlign = 'center';
  for (let i = texts.length - 1; i >= 0; i--) {
    const t = texts[i];
    t.life -= dt;
    if (t.life <= 0) {
      texts.splice(i, 1);
      continue;
    }
    t.y += t.vy * dt;
    ctx.globalAlpha = Math.min(1, t.life * 1.8);
    ctx.fillStyle = '#09090B';
    ctx.fillText(t.text, t.x + 1, t.y + 1);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}

function getCanvasPoint(
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number
): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / Math.max(1, rect.width)) * CANVAS_W,
    y: ((clientY - rect.top) / Math.max(1, rect.height)) * CANVAS_H,
  };
}

/* ============================================================================
 * 1) STREET PATROL 2D — FUGA NOTURNA (Noir Wet-Asphalt Car Escape — High Quality)
 * ============================================================================ */
const StreetPatrolArcade: React.FC<{
  onFinish: (outcome: OperationMinigameOutcome) => void;
  onTimeChange?: (timeLeftSec: number) => void;
}> = ({ onFinish, onTimeChange }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({
    score: 0,
    timeLeft: 16,
    hits: 0,
    combo: 0,
    speedKmh: 110,
    nitroPct: 0,
  });
  const laneRef = useRef(1);
  const finishedRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;
  const onTimeChangeRef = useRef(onTimeChange);
  onTimeChangeRef.current = onTimeChange;

  const steer = useCallback((delta: -1 | 1) => {
    const next = Math.max(0, Math.min(2, laneRef.current + delta));
    if (next !== laneRef.current) {
      laneRef.current = next;
      playUiClick();
    }
  }, []);

  const setLane = useCallback((lane: number) => {
    const clamped = Math.max(0, Math.min(2, lane));
    if (clamped !== laneRef.current) {
      laneRef.current = clamped;
      playUiClick();
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') steer(-1);
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') steer(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [steer]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const LOG_W = 420;
    const LOG_H = 248;
    const ROAD_LEFT = 68;
    const ROAD_W = 284;
    const LANE_X = [115, 210, 305];
    const TOTAL_TIME = 16;

    let timeLeft = TOTAL_TIME;
    let score = 0;
    let hits = 0;
    let combo = 0;
    let playerX = LANE_X[1];
    let roadOffset = 0;
    let buildingOffset = 0;
    let spawnTimer = 0.06;
    let shake = 0;
    let invuln = 0;
    let nitroLeft = 0;
    let hudTimer = 0;
    let sirenPhase = 0;
    let waveCount = 0;

    type EntityKind = 'police' | 'barricade' | 'civilian' | 'cash' | 'nitro';
    interface RoadEntity {
      lane: number;
      y: number;
      speed: number;
      kind: EntityKind;
      tint?: string;
      taken?: boolean;
      nearMissed?: boolean;
    }

    const entities: RoadEntity[] = [];
    const skids: Array<{ x1: number; y1: number; x2: number; y2: number; life: number }> = [];
    const particles: Particle[] = [];
    const texts: FloatingText[] = [];
    const rain = Array.from({ length: 34 }, () => ({
      x: Math.random() * LOG_W,
      y: Math.random() * LOG_H,
      len: 9 + Math.random() * 11,
    }));

    const buildings = [
      { h: 58, color: '#121521', neon: '#F59E0B', sign: 'JAZZ' },
      { h: 72, color: '#141724', neon: '#EF4444', sign: 'BAR' },
      { h: 64, color: '#10131D', neon: '#38BDF8', sign: 'HOTEL' },
      { h: 56, color: '#151826', neon: '#D4AF37', sign: 'CLUB' },
    ];

    const CIVILIAN_TINTS = ['#334155', '#3B4D61', '#57534E', '#3F4E4F'];

    let rafId = 0;
    let last = performance.now();

    const drawSedan = (
      x: number,
      y: number,
      bodyColor: string,
      roofColor: string,
      opts: {
        isPolice?: boolean;
        isPlayer?: boolean;
        tilt?: number;
        sirenRed?: boolean;
        nitroActive?: boolean;
      }
    ) => {
      ctx.save();
      ctx.translate(x, y);
      if (opts.tilt) ctx.rotate(opts.tilt);

      // Sombra de contato no asfalto molhado
      ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
      ctx.beginPath();
      ctx.roundRect(-16, -24, 32, 50, 8);
      ctx.fill();

      // Faróis frontais (para baixo nos carros de trânsito/polícia, para cima no jogador)
      if (opts.isPlayer) {
        const beamGrad = ctx.createLinearGradient(0, -22, 0, -118);
        beamGrad.addColorStop(0, opts.nitroActive ? 'rgba(253,224,71,0.52)' : 'rgba(254,243,199,0.44)');
        beamGrad.addColorStop(1, 'rgba(254,243,199,0)');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(-12, -22);
        ctx.lineTo(-34, -118);
        ctx.lineTo(34, -118);
        ctx.lineTo(12, -22);
        ctx.closePath();
        ctx.fill();

        // Escudo / aura de Nitro ativo
        if (opts.nitroActive) {
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(0, 0, 22, 31, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Chamas azuis/douradas no escapamento duplo
          const flameLen = 14 + Math.random() * 12;
          for (const ex of [-8, 8]) {
            const fg = ctx.createLinearGradient(ex, 24, ex, 24 + flameLen);
            fg.addColorStop(0, '#FEF08A');
            fg.addColorStop(0.5, '#38BDF8');
            fg.addColorStop(1, 'rgba(56,189,248,0)');
            ctx.fillStyle = fg;
            ctx.beginPath();
            ctx.moveTo(ex - 3.5, 24);
            ctx.lineTo(ex + 3.5, 24);
            ctx.lineTo(ex, 24 + flameLen);
            ctx.closePath();
            ctx.fill();
          }
        }
      } else {
        const oppBeam = ctx.createLinearGradient(0, 22, 0, 68);
        oppBeam.addColorStop(0, 'rgba(254, 249, 195, 0.28)');
        oppBeam.addColorStop(1, 'rgba(254, 249, 195, 0)');
        ctx.fillStyle = oppBeam;
        ctx.beginPath();
        ctx.moveTo(-11, 22);
        ctx.lineTo(-22, 68);
        ctx.lineTo(22, 68);
        ctx.lineTo(11, 22);
        ctx.closePath();
        ctx.fill();
      }

      // Rodas laterais
      ctx.fillStyle = '#09090B';
      ctx.fillRect(-17.5, -16, 3.5, 10);
      ctx.fillRect(14, -16, 3.5, 10);
      ctx.fillRect(-17.5, 7, 3.5, 10);
      ctx.fillRect(14, 7, 3.5, 10);

      // Carroceria esculpida com gradiente metálico
      const bodyGrad = ctx.createLinearGradient(-15, -24, 15, 24);
      bodyGrad.addColorStop(0, bodyColor);
      bodyGrad.addColorStop(0.5, roofColor);
      bodyGrad.addColorStop(1, bodyColor);
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.roundRect(-15, -24, 30, 48, 8);
      ctx.fill();
      ctx.strokeStyle = opts.isPlayer ? '#D4AF37' : 'rgba(255,255,255,0.22)';
      ctx.lineWidth = opts.isPlayer ? 1.5 : 1;
      ctx.stroke();

      // Faixa central esportiva no carro do jogador ou pintura branca na viatura
      if (opts.isPlayer) {
        ctx.fillStyle = 'rgba(15, 15, 20, 0.55)';
        ctx.fillRect(-3.5, -23, 7, 46);
        ctx.fillStyle = 'rgba(212, 175, 55, 0.85)';
        ctx.fillRect(-1, -23, 2, 46);
      } else if (opts.isPolice) {
        ctx.fillStyle = '#E5E7EB';
        ctx.fillRect(-14, -10, 28, 20);
      }

      // Para-brisa e vidro traseiro
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(-11.5, -15, 23, 8.5, 3);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(-11, 8, 22, 6.5, 2.5);
      ctx.fill();

      // Teto central
      ctx.fillStyle = opts.isPolice ? '#F8FAFC' : roofColor;
      ctx.beginPath();
      ctx.roundRect(-10, -7, 20, 15, 3);
      ctx.fill();

      // Para-choques cromados
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(-11, -24.5, 22, 2);
      ctx.fillRect(-11, 22.5, 22, 2);

      // Faróis & Lanternas
      if (opts.isPlayer) {
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(-12, -24, 5, 2.5);
        ctx.fillRect(7, -24, 5, 2.5);
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(-12, 22, 6, 3);
        ctx.fillRect(6, 22, 6, 3);
      } else {
        ctx.fillStyle = '#FEF9C3';
        ctx.fillRect(-12, 22, 5, 2.5);
        ctx.fillRect(7, 22, 5, 2.5);
      }

      // Giroflex policial volumétrico
      if (opts.isPolice) {
        const redHot = !!opts.sirenRed;
        ctx.fillStyle = redHot ? '#EF4444' : '#3B82F6';
        ctx.fillRect(-9.5, -2.5, 9.5, 4.5);
        ctx.fillStyle = redHot ? '#3B82F6' : '#EF4444';
        ctx.fillRect(0, -2.5, 9.5, 4.5);

        const sg = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
        sg.addColorStop(0, redHot ? 'rgba(239,68,68,0.5)' : 'rgba(59,130,246,0.5)');
        sg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    const frame = (now: number) => {
      if (finishedRef.current) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      timeLeft = Math.max(0, timeLeft - dt);
      sirenPhase += dt * 11;
      if (shake > 0) shake = Math.max(0, shake - dt * 18);
      if (invuln > 0) invuln = Math.max(0, invuln - dt);
      if (nitroLeft > 0) nitroLeft = Math.max(0, nitroLeft - dt);

      const elapsed = TOTAL_TIME - timeLeft;
      const speedMult = nitroLeft > 0 ? 1.55 : 1 + elapsed * 0.025;
      const scrollSpeed = 250 * speedMult;
      roadOffset = (roadOffset + scrollSpeed * dt) % 40;
      buildingOffset = (buildingOffset + scrollSpeed * 0.55 * dt) % 260;

      const prevX = playerX;
      const targetX = LANE_X[laneRef.current];
      const dx = targetX - playerX;
      playerX += dx * Math.min(1, dt * 16);

      const playerY = 192;
      if (Math.abs(dx) > 9) {
        skids.push({ x1: prevX - 10, y1: playerY + 18, x2: playerX - 10, y2: playerY + 26, life: 0.35 });
        skids.push({ x1: prevX + 10, y1: playerY + 18, x2: playerX + 10, y2: playerY + 26, life: 0.35 });
      }
      for (let i = skids.length - 1; i >= 0; i--) {
        skids[i].y1 += scrollSpeed * dt;
        skids[i].y2 += scrollSpeed * dt;
        skids[i].life -= dt;
        if (skids[i].life <= 0) skids.splice(i, 1);
      }

      // Geração inteligente de ondas (sempre deixando pelo menos 1 faixa livre!)
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        waveCount += 1;
        spawnTimer = Math.max(0.38, (0.76 - elapsed * 0.018) / (nitroLeft > 0 ? 1.2 : 1));
        const lanes = [0, 1, 2];
        const hazardLane = lanes[Math.floor(Math.random() * 3)];
        const roll = Math.random();
        const hazardKind: EntityKind =
          roll < 0.52 ? 'police' : roll < 0.78 ? 'barricade' : 'civilian';
        const baseSpd =
          hazardKind === 'barricade'
            ? scrollSpeed * 0.78
            : hazardKind === 'civilian'
            ? 122 + elapsed * 4
            : 158 + elapsed * 6 + Math.random() * 26;

        entities.push({
          lane: hazardLane,
          y: -38,
          speed: baseSpd * (nitroLeft > 0 ? 1.28 : 1),
          kind: hazardKind,
          tint: CIVILIAN_TINTS[waveCount % CIVILIAN_TINTS.length],
        });

        // Ocasionalmente adiciona 2º obstáculo garantindo 1 faixa aberta
        const remainingLanes = lanes.filter((l) => l !== hazardLane);
        if (elapsed > 4 && Math.random() < 0.32) {
          const secondIdx = Math.floor(Math.random() * remainingLanes.length);
          const secondLane = remainingLanes.splice(secondIdx, 1)[0];
          entities.push({
            lane: secondLane,
            y: -62,
            speed: (146 + elapsed * 4) * (nitroLeft > 0 ? 1.25 : 1),
            kind: Math.random() < 0.5 ? 'police' : 'civilian',
            tint: CIVILIAN_TINTS[(waveCount + 1) % CIVILIAN_TINTS.length],
          });
        }

        // Coletável (Malote $ ou Cilindro de Nitro ⚡) na faixa segura
        const safeLane = remainingLanes[Math.floor(Math.random() * remainingLanes.length)];
        if (waveCount % 5 === 0 && nitroLeft <= 0) {
          entities.push({
            lane: safeLane,
            y: -30,
            speed: 148 + elapsed * 4,
            kind: 'nitro',
          });
        } else if (Math.random() < 0.78) {
          entities.push({
            lane: safeLane,
            y: -26,
            speed: 142 + elapsed * 4,
            kind: 'cash',
          });
        }
      }

      // Física de colisões, bônus de Nitro e "Raspão!" (Near-Miss)
      for (let i = entities.length - 1; i >= 0; i--) {
        const ent = entities[i];
        ent.y += ent.speed * dt;
        const ex = LANE_X[ent.lane];
        const distX = Math.abs(ex - playerX);
        const distY = Math.abs(ent.y - playerY);

        const isHazard = ent.kind === 'police' || ent.kind === 'barricade' || ent.kind === 'civilian';

        if (!ent.taken && distX < 28 && distY < (ent.kind === 'barricade' ? 24 : 34)) {
          ent.taken = true;
          if (ent.kind === 'cash') {
            combo += 1;
            const mult = nitroLeft > 0 ? 2 : 1;
            const pts = (20 + Math.min(18, combo * 3)) * mult;
            score += pts;
            playCashGain();
            spawnBurst(particles, ex, ent.y, '#F3D878', 16, 130);
            texts.push({ x: ex, y: ent.y - 12, vy: -38, text: `+$${pts}`, color: '#F3D878', life: 0.75 });
          } else if (ent.kind === 'nitro') {
            nitroLeft = 3.2;
            score += 25;
            playSuccess();
            spawnBurst(particles, ex, ent.y, '#38BDF8', 22, 160);
            texts.push({ x: ex, y: ent.y - 14, vy: -42, text: 'TURBO NITRO!', color: '#7DD3FC', life: 0.95 });
          } else if (nitroLeft > 0) {
            // No modo Turbo, o carro esmaga barreiras e afasta viaturas com bônus!
            score += 28;
            shake = 5;
            playCrimeAction();
            spawnBurst(particles, ex, ent.y, '#FACC15', 20, 175);
            texts.push({ x: ex, y: ent.y - 14, vy: -40, text: 'ATROPELOU! +28', color: '#FDE047', life: 0.85 });
          } else if (invuln <= 0) {
            hits += 1;
            combo = 0;
            shake = 8.5;
            invuln = 0.85;
            playError();
            spawnBurst(particles, playerX, playerY, '#EF4444', 20, 155);
            texts.push({
              x: playerX,
              y: playerY - 22,
              vy: -34,
              text: ent.kind === 'barricade' ? 'BLOQUEIO!' : 'COLISÃO!',
              color: '#FCA5A5',
              life: 0.85,
            });
          }
          entities.splice(i, 1);
          continue;
        }

        // Bônus de raspão ao passar colado em um perigo na faixa vizinha
        if (isHazard && !ent.nearMissed && ent.y > playerY + 12 && ent.y < playerY + 38 && distX >= 28 && distX < 106) {
          ent.nearMissed = true;
          score += 12;
          spawnBurst(particles, (playerX + ex) * 0.5, playerY, '#FDE68A', 7, 90);
          texts.push({ x: playerX, y: playerY - 28, vy: -32, text: 'RASPÃO! +12', color: '#FDE68A', life: 0.65 });
        }

        if (ent.y > LOG_H + 46) {
          if (isHazard) score += 6;
          entities.splice(i, 1);
        }
      }

      // --- RENDER HIGH-DPI NOIR FUGA NOTURNA ---
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const targetW = Math.round(LOG_W * dpr);
      const targetH = Math.round(LOG_H * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      if (shake > 0) {
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      }

      // 1) Calçadas & Fachadas Noir dos prédios dos dois lados
      ctx.fillStyle = '#080A10';
      ctx.fillRect(0, 0, LOG_W, LOG_H);

      for (let side = 0; side < 2; side++) {
        const bx = side === 0 ? 0 : ROAD_LEFT + ROAD_W + 6;
        const bw = side === 0 ? ROAD_LEFT - 6 : LOG_W - (ROAD_LEFT + ROAD_W + 6);
        for (let idx = -1; idx < 6; idx++) {
          const b = buildings[((idx % buildings.length) + buildings.length) % buildings.length];
          const by = idx * 65 + (buildingOffset % 65) - 65;
          ctx.fillStyle = b.color;
          ctx.fillRect(bx + 2, by + 2, bw - 4, 60);
          ctx.strokeStyle = 'rgba(255,255,255,0.06)';
          ctx.strokeRect(bx + 2, by + 2, bw - 4, 60);

          // Janelas iluminadas
          ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
          for (let wy = by + 10; wy < by + 48; wy += 14) {
            ctx.fillRect(bx + 10, wy, 10, 7);
            ctx.fillRect(bx + bw - 22, wy, 10, 7);
          }

          // Toldo neon piscando na calçada
          const awningX = side === 0 ? ROAD_LEFT - 12 : ROAD_LEFT + ROAD_W + 6;
          ctx.fillStyle = b.neon;
          ctx.fillRect(awningX, by + 18, 6, 22);
          const ng = ctx.createRadialGradient(awningX + 3, by + 29, 2, awningX + 3, by + 29, 34);
          ng.addColorStop(0, `${b.neon}44`);
          ng.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = ng;
          ctx.fillRect(awningX - 30, by - 5, 66, 68);
        }
      }

      // 2) Asfalto escuro molhado com brilho especular longitudinal
      const asphaltGrad = ctx.createLinearGradient(ROAD_LEFT, 0, ROAD_LEFT + ROAD_W, 0);
      asphaltGrad.addColorStop(0, '#11141E');
      asphaltGrad.addColorStop(0.25, '#191D2A');
      asphaltGrad.addColorStop(0.5, '#1D2231');
      asphaltGrad.addColorStop(0.75, '#191D2A');
      asphaltGrad.addColorStop(1, '#11141E');
      ctx.fillStyle = asphaltGrad;
      ctx.fillRect(ROAD_LEFT, 0, ROAD_W, LOG_H);

      // Guias / meios-fios
      ctx.fillStyle = '#2B3040';
      ctx.fillRect(ROAD_LEFT - 5, 0, 5, LOG_H);
      ctx.fillRect(ROAD_LEFT + ROAD_W, 0, 5, LOG_H);
      ctx.fillStyle = 'rgba(212, 175, 55, 0.45)';
      ctx.fillRect(ROAD_LEFT, 0, 2, LOG_H);
      ctx.fillRect(ROAD_LEFT + ROAD_W - 2, 0, 2, LOG_H);

      // Poças reflexivas no asfalto + postes de iluminação
      for (let y = (roadOffset * 2) % 80 - 40; y < LOG_H + 40; y += 80) {
        const gL = ctx.createRadialGradient(ROAD_LEFT + 6, y, 2, ROAD_LEFT + 6, y, 42);
        gL.addColorStop(0, 'rgba(212,175,55,0.22)');
        gL.addColorStop(1, 'rgba(212,175,55,0)');
        ctx.fillStyle = gL;
        ctx.fillRect(ROAD_LEFT, y - 42, 60, 84);

        const gR = ctx.createRadialGradient(ROAD_LEFT + ROAD_W - 6, y, 2, ROAD_LEFT + ROAD_W - 6, y, 42);
        gR.addColorStop(0, 'rgba(212,175,55,0.22)');
        gR.addColorStop(1, 'rgba(212,175,55,0)');
        ctx.fillStyle = gR;
        ctx.fillRect(ROAD_LEFT + ROAD_W - 60, y - 42, 60, 84);
      }

      // Faixas tracejadas douradas das 3 pistas
      ctx.strokeStyle = 'rgba(212,175,55,0.42)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([20, 20]);
      ctx.lineDashOffset = -roadOffset;
      [ROAD_LEFT + ROAD_W / 3, ROAD_LEFT + (ROAD_W * 2) / 3].forEach((lx) => {
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, LOG_H);
        ctx.stroke();
      });
      ctx.setLineDash([]);

      // Marcas de derrapagem dos pneus
      ctx.lineWidth = 2.5;
      for (const sk of skids) {
        ctx.strokeStyle = `rgba(5, 5, 8, ${sk.life * 1.4})`;
        ctx.beginPath();
        ctx.moveTo(sk.x1, sk.y1);
        ctx.lineTo(sk.x2, sk.y2);
        ctx.stroke();
      }

      // 3) Entidades da pista (Polícia, Bloqueios, Tráfego Civil, Malotes $, Nitro ⚡)
      const sirenRed = Math.sin(sirenPhase) > 0;
      for (const ent of entities) {
        const ex = LANE_X[ent.lane];
        if (ent.kind === 'cash') {
          const bob = Math.sin(now / 140 + ent.y) * 2.5;
          const aura = ctx.createRadialGradient(ex, ent.y + bob, 2, ex, ent.y + bob, 22);
          aura.addColorStop(0, 'rgba(250, 204, 21, 0.35)');
          aura.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(ex, ent.y + bob, 22, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#A16207';
          ctx.beginPath();
          ctx.roundRect(ex - 13, ent.y - 9 + bob, 26, 18, 3);
          ctx.fill();
          ctx.strokeStyle = '#FEF08A';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.fillStyle = '#09090B';
          ctx.font = '900 12px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillText('$', ex, ent.y + 4 + bob);
        } else if (ent.kind === 'nitro') {
          const bob = Math.sin(now / 110 + ent.y) * 3;
          const aura = ctx.createRadialGradient(ex, ent.y + bob, 2, ex, ent.y + bob, 24);
          aura.addColorStop(0, 'rgba(56, 189, 248, 0.48)');
          aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(ex, ent.y + bob, 24, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#0284C7';
          ctx.beginPath();
          ctx.roundRect(ex - 8, ent.y - 12 + bob, 16, 24, 5);
          ctx.fill();
          ctx.strokeStyle = '#BAE6FD';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.fillStyle = '#FEF08A';
          ctx.font = '900 12px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillText('⚡', ex, ent.y + 4 + bob);
        } else if (ent.kind === 'barricade') {
          // Bloqueio policial listrado com sinalizadores piscantes
          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.fillRect(ex - 30, ent.y - 5, 60, 14);
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.roundRect(ex - 28, ent.y - 8, 56, 12, 3);
          ctx.fill();
          ctx.fillStyle = '#18181B';
          for (let sx = -24; sx < 24; sx += 12) {
            ctx.fillRect(ex + sx, ent.y - 8, 6, 12);
          }
          // Luzes de alerta nas pontas
          const blink = Math.sin(sirenPhase * 1.4) > 0;
          ctx.fillStyle = blink ? '#EF4444' : '#FDE047';
          ctx.beginPath();
          ctx.arc(ex - 24, ent.y - 9, 3.5, 0, Math.PI * 2);
          ctx.arc(ex + 24, ent.y - 9, 3.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (ent.kind === 'civilian') {
          drawSedan(ex, ent.y, ent.tint || '#334155', '#475569', {});
        } else {
          drawSedan(ex, ent.y, '#0F172A', '#1E293B', { isPolice: true, sirenRed });
        }
      }

      // 4) Carro clássico da Máfia (Jogador)
      ctx.save();
      if (invuln > 0 && Math.floor(now / 70) % 2 === 0) {
        ctx.globalAlpha = 0.55;
      }
      drawSedan(playerX, playerY, '#7F1D1D', '#B91C1C', {
        isPlayer: true,
        tilt: Math.max(-0.24, Math.min(0.24, dx * 0.0045)),
        nitroActive: nitroLeft > 0,
      });
      ctx.restore();

      // 5) Chuva diagonal + Linhas de velocidade no Nitro
      ctx.strokeStyle = nitroLeft > 0 ? 'rgba(186, 230, 253, 0.32)' : 'rgba(200, 220, 255, 0.16)';
      ctx.lineWidth = nitroLeft > 0 ? 1.5 : 1;
      for (const r of rain) {
        r.y += (nitroLeft > 0 ? 520 : 340) * dt;
        if (r.y > LOG_H) {
          r.y = -12;
          r.x = Math.random() * LOG_W;
        }
        ctx.beginPath();
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x - 2.5, r.y + r.len * (nitroLeft > 0 ? 1.6 : 1));
        ctx.stroke();
      }

      updateAndDrawFx(ctx, dt, particles, texts);
      ctx.restore();

      hudTimer += dt;
      if (hudTimer >= 0.1 || timeLeft <= 0) {
        hudTimer = 0;
        const nextCeil = Math.ceil(timeLeft);
        setHud({
          score,
          timeLeft: nextCeil,
          hits,
          combo,
          speedKmh: Math.round(108 * speedMult),
          nitroPct: Math.round((nitroLeft / 3.2) * 100),
        });
        onTimeChangeRef.current?.(timeLeft);
      }

      if (timeLeft <= 0) {
        finishedRef.current = true;
        onFinishRef.current(summarizeArcadeOperation(score, 230, hits, 'street_patrol'));
        return;
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handleCanvasPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
    if (relX < 0.34) setLane(0);
    else if (relX < 0.67) setLane(1);
    else setLane(2);
  };

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-3 gap-2 text-[11px]">
        <div className="rounded-lg border border-white/10 bg-[#181820] px-2.5 py-1.5 flex items-center justify-between gap-1">
          <span className="text-[#9C978E]">Pontos</span>
          <span className="font-mono-num font-bold text-[#D4AF37]">{hud.score}</span>
        </div>
        <div className="rounded-lg border border-white/10 bg-[#181820] px-2.5 py-1.5 flex items-center justify-between gap-1">
          <span className="inline-flex items-center gap-1 text-[#9C978E]">
            <Clock className={`w-3 h-3 ${hud.timeLeft <= 3 ? 'text-red-400' : 'text-[#D4AF37]'}`} />
            <span>Tempo</span>
          </span>
          <span className={`font-mono-num font-bold ${hud.timeLeft <= 3 ? 'text-red-400' : 'text-[#F4F1EA]'}`}>
            {hud.timeLeft} segundos
          </span>
        </div>
        <div className="rounded-lg border border-white/10 bg-[#181820] px-2.5 py-1.5 flex items-center justify-between gap-1">
          <span className="text-[#9C978E]">Batidas</span>
          <span className={`font-mono-num font-bold ${hud.hits > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
            {hud.hits}
          </span>
        </div>
      </div>

      {hud.nitroPct > 0 && (
        <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-sky-400 via-amber-300 to-yellow-200 transition-all duration-75"
            style={{ width: `${hud.nitroPct}%` }}
          />
        </div>
      )}

      <canvas
        ref={canvasRef}
        data-testid="arcade-canvas-street_patrol"
        onPointerDown={handleCanvasPointer}
        onPointerMove={(e) => {
          if (e.buttons === 1) handleCanvasPointer(e);
        }}
        className="w-full h-[212px] sm:h-[234px] rounded-xl border border-[#D4AF37]/30 bg-[#080A10] touch-none cursor-pointer block"
      />

      <div className="grid grid-cols-3 gap-1.5">
        {[
          { lane: 0, label: '← Esquerda' },
          { lane: 1, label: 'Centro' },
          { lane: 2, label: 'Direita →' },
        ].map((btn) => (
          <button
            key={btn.lane}
            type="button"
            data-testid={`street-lane-btn-${btn.lane}`}
            onPointerDown={() => setLane(btn.lane)}
            className="btn-tactile py-2 rounded-xl border border-[#D4AF37]/35 bg-[#1B1812] hover:bg-[#292316] text-[11px] font-bold text-[#F4F1EA] cursor-pointer"
          >
            {btn.label}
          </button>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
 * MODAL WRAPPER (Portal z-[80], Zero-Scroll Compact Mobile Fit)
 * ============================================================================ */
export const RankOperationModal: React.FC<RankOperationModalProps> = ({
  kind,
  rankLabel,
  title,
  subtitle,
  onComplete,
  onClose,
}) => {
  const [outcome, setOutcome] = useState<OperationMinigameOutcome | null>(null);
  const [started, setStarted] = useState(true);
  const [timeLeftSec, setTimeLeftSec] = useState(16);
  const meta = HEADER_META[kind];
  const fleeLocked = !outcome && started && timeLeftSec <= 2;

  const handleFinish = useCallback((res: OperationMinigameOutcome) => {
    setOutcome(res);
  }, []);

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rank-op-title"
      data-testid="rank-operation-modal"
      data-minigame-kind={kind}
      className="animate-backdrop-in fixed inset-0 z-[80] bg-black/85 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
    >
      <div className="animate-modal-pop w-full max-w-[min(96vw,430px)] rounded-2xl border border-[#D4AF37]/35 bg-[#121217] overflow-hidden shadow-2xl">
        <div className="px-4 py-3 border-b border-white/10 bg-[#17161D] flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">
              {meta.icon}
              <span>
                {rankLabel} · {meta.tag}
              </span>
            </div>
            <h3
              id="rank-op-title"
              className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] leading-tight mt-0.5 break-words"
            >
              {title}
            </h3>
            <p className="text-[11px] text-[#A6A199] leading-snug break-words mt-0.5">
              {meta.subtitle}
            </p>
          </div>
        </div>

        <div className="p-3.5 sm:p-4 space-y-3">
          {outcome ? (
            <div className="space-y-3 py-1">
              <div className="rounded-xl border border-[#D4AF37]/40 bg-[#1B1810] p-3.5 text-center space-y-1.5">
                <CheckCircle2 className="w-7 h-7 text-[#D4AF37] mx-auto" />
                <div className="font-display text-base font-bold text-[#F4F1EA]">
                  {outcome.gradeLabel}
                </div>
                <p className="text-xs text-[#C9C4BC] leading-snug">{outcome.summaryText}</p>
                <div className="flex items-center justify-center gap-4 pt-1 font-mono-num text-xs">
                  <span className="text-emerald-400 font-bold">
                    Lucro {Math.round(outcome.payoutMultiplier * 100)}%
                  </span>
                  <span className="text-amber-300 font-bold">
                    Risco {Math.round(outcome.suspicionMultiplier * 100)}%
                  </span>
                </div>
              </div>

              <button
                type="button"
                data-testid="rank-op-confirm-btn"
                onClick={() => onComplete(outcome)}
                className="btn-tactile w-full py-2.5 rounded-xl bg-gradient-to-r from-[#991B1B] to-[#B91C1C] hover:brightness-110 text-[#F4F1EA] text-xs font-bold cursor-pointer"
              >
                Receber Resultado da Operação
              </button>
            </div>
          ) : !started ? (
            <div className="py-4 text-center space-y-3">
              <p className="text-xs text-[#C9C4BC]">{meta.subtitle}</p>
              <button
                type="button"
                onClick={() => setStarted(true)}
                className="btn-tactile inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#D4AF37] text-[#09090B] text-xs font-bold cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Iniciar Operação</span>
              </button>
            </div>
          ) : (
            <>
              <StreetPatrolArcade onFinish={handleFinish} onTimeChange={setTimeLeftSec} />
              <button
                type="button"
                data-testid="rank-op-flee-btn"
                disabled={fleeLocked}
                onClick={onClose}
                className="btn-tactile w-full py-2 rounded-xl border border-white/15 bg-[#16161D] hover:bg-[#22222C] disabled:opacity-40 disabled:cursor-not-allowed text-[11px] font-semibold text-[#D6D2CA] cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5 text-amber-400" />
                <span>Fugir da Entrega</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalContent, document.body);
};
