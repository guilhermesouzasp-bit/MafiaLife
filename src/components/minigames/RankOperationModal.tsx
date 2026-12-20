import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Anchor,
  Car,
  CheckCircle2,
  Crosshair,
  Crown,
  Landmark,
  Play,
  X,
} from 'lucide-react';
import { OperationMinigameOutcome, summarizeArcadeOperation } from '../../game/minigames';
import { playCashGain, playCrimeAction, playError, playSuccess, playUiClick } from '../../game/sound';
import { MafiaMissionMinigameType } from '../../game/types';

export type RankOperationModalKind = Exclude<
  MafiaMissionMinigameType,
  'safe_crack' | 'cargo_negotiation'
>;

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
    tag: 'Fuga Noturna 2D',
    subtitle: 'Desvie das viaturas e colete malotes $ na avenida.',
    icon: <Car className="w-3.5 h-3.5 text-[#D4AF37]" />,
  },
  tactical_strike: {
    tag: 'Invasão do Galpão 2D',
    subtitle: 'Toque nos rivais armados. Não atinja civis!',
    icon: <Crosshair className="w-3.5 h-3.5 text-red-400" />,
  },
  crew_dispatch: {
    tag: 'Guindaste do Cais 2D',
    subtitle: 'Solte as caixas de contrabando sobre o caminhão em movimento.',
    icon: <Anchor className="w-3.5 h-3.5 text-[#D4AF37]" />,
  },
  consigliere_ledger: {
    tag: 'Fluxo Offshore 2D',
    subtitle: 'Envie remessas quando o sinal estiver na faixa verde e evite picos vermelhos.',
    icon: <Landmark className="w-3.5 h-3.5 text-[#D4AF37]" />,
  },
  boss_command: {
    tag: 'Mapa Tático da Cidade 2D',
    subtitle: 'Toque nos distritos sob alerta antes que o anel se feche!',
    icon: <Crown className="w-3.5 h-3.5 text-[#D4AF37]" />,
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
}> = ({ onFinish }) => {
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
        setHud({
          score,
          timeLeft: Math.ceil(timeLeft),
          hits,
          combo,
          speedKmh: Math.round(108 * speedMult),
          nitroPct: Math.round((nitroLeft / 3.2) * 100),
        });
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
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-[11px] font-mono-num px-0.5">
        <span className="text-[#D4AF37] font-bold">Pontos: {hud.score}</span>
        <span className="text-sky-300 font-semibold">{hud.speedKmh} quilômetros por hora</span>
        <span className="text-[#F4F1EA]">Tempo: {hud.timeLeft} segundos</span>
        <span className={hud.hits > 0 ? 'text-red-400 font-semibold' : 'text-emerald-400 font-semibold'}>
          Batidas: {hud.hits}
        </span>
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
          { lane: 0, label: '← Faixa Esq.' },
          { lane: 1, label: 'Centro' },
          { lane: 2, label: 'Faixa Dir. →' },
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
 * 2) TACTICAL STRIKE 2D — INVASÃO DO GALPÃO (60fps Gallery Shooter)
 * ============================================================================ */
const TacticalStrikeArcade: React.FC<{
  onFinish: (outcome: OperationMinigameOutcome) => void;
}> = ({ onFinish }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({ score: 0, timeLeft: 14, mistakes: 0, combo: 0 });
  const finishedRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const stateRef = useRef<{
    targets: Array<{
      id: number;
      slot: number;
      x: number;
      y: number;
      kind: 'rival' | 'civilian';
      life: number;
      maxLife: number;
      pop: number;
    }>;
    particles: Particle[];
    texts: FloatingText[];
    muzzle: { x: number; y: number; life: number } | null;
    score: number;
    mistakes: number;
    combo: number;
    shake: number;
  }>({
    targets: [],
    particles: [],
    texts: [],
    muzzle: null,
    score: 0,
    mistakes: 0,
    combo: 0,
    shake: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const SLOTS = [
      { x: 68, y: 76 },
      { x: 180, y: 68 },
      { x: 292, y: 76 },
      { x: 88, y: 158 },
      { x: 180, y: 152 },
      { x: 272, y: 158 },
    ];

    const TOTAL_TIME = 14;
    let timeLeft = TOTAL_TIME;
    let spawnTimer = 0.25;
    let nextId = 1;
    let hudTimer = 0;

    let rafId = 0;
    let last = performance.now();

    const frame = (now: number) => {
      if (finishedRef.current) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      timeLeft = Math.max(0, timeLeft - dt);

      const st = stateRef.current;
      if (st.shake > 0) st.shake = Math.max(0, st.shake - dt * 18);
      if (st.muzzle) {
        st.muzzle.life -= dt;
        if (st.muzzle.life <= 0) st.muzzle = null;
      }

      spawnTimer -= dt;
      if (spawnTimer <= 0 && st.targets.length < 3) {
        const occupied = new Set(st.targets.map((t) => t.slot));
        const freeSlots = SLOTS.map((_, idx) => idx).filter((idx) => !occupied.has(idx));
        if (freeSlots.length > 0) {
          const slot = freeSlots[Math.floor(Math.random() * freeSlots.length)];
          const pos = SLOTS[slot];
          const isCiv = Math.random() < 0.24;
          const maxLife = isCiv ? 1.55 : Math.max(1.25, 1.85 - (TOTAL_TIME - timeLeft) * 0.03);
          st.targets.push({
            id: nextId++,
            slot,
            x: pos.x,
            y: pos.y,
            kind: isCiv ? 'civilian' : 'rival',
            life: maxLife,
            maxLife,
            pop: 0,
          });
        }
        spawnTimer = 0.56;
      }

      for (let i = st.targets.length - 1; i >= 0; i--) {
        const t = st.targets[i];
        t.pop = Math.min(1, t.pop + dt * 7);
        t.life -= dt;
        if (t.life <= 0) {
          if (t.kind === 'rival') {
            st.mistakes += 1;
            st.combo = 0;
            st.shake = 5;
            st.texts.push({ x: t.x, y: t.y - 14, vy: -26, text: 'ESCAPOU!', color: '#F87171', life: 0.7 });
          }
          st.targets.splice(i, 1);
        }
      }

      ctx.save();
      if (st.shake > 0) {
        ctx.translate((Math.random() - 0.5) * st.shake, (Math.random() - 0.5) * st.shake);
      }

      // Warehouse interior background
      const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
      bg.addColorStop(0, '#12131A');
      bg.addColorStop(1, '#0A0A0E');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Overhead noir spotlight cones
      [90, 270].forEach((sx) => {
        const sp = ctx.createRadialGradient(sx, 10, 6, sx, 90, 120);
        sp.addColorStop(0, 'rgba(212,175,55,0.14)');
        sp.addColorStop(1, 'rgba(212,175,55,0)');
        ctx.fillStyle = sp;
        ctx.fillRect(sx - 120, 0, 240, 210);
      });

      // Draw targets & crates
      for (const slotPos of SLOTS) {
        const active = st.targets.find((t) => t.x === slotPos.x && t.y === slotPos.y);
        if (active) {
          const offsetY = (1 - active.pop) * 28;
          const cy = active.y - 8 + offsetY;
          const ratio = Math.max(0, active.life / active.maxLife);

          // Countdown ring
          ctx.strokeStyle = active.kind === 'rival' ? 'rgba(239,68,68,0.85)' : 'rgba(56,189,248,0.75)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(active.x, cy, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
          ctx.stroke();

          // Silhouette body
          ctx.fillStyle = active.kind === 'rival' ? '#7F1D1D' : '#1E3A5F';
          ctx.beginPath();
          ctx.arc(active.x, cy - 8, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.roundRect(active.x - 14, cy + 2, 28, 22, 6);
          ctx.fill();

          // Hat or civilian cap
          if (active.kind === 'rival') {
            ctx.fillStyle = '#09090B';
            ctx.fillRect(active.x - 12, cy - 16, 24, 4);
            ctx.fillRect(active.x - 8, cy - 22, 16, 7);
            // Red target emblem
            ctx.strokeStyle = '#FDE047';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(active.x, cy + 10, 6, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = '#EF4444';
            ctx.beginPath();
            ctx.arc(active.x, cy + 10, 2.5, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = '#E0F2FE';
            ctx.font = 'bold 8px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('CIVIL', active.x, cy + 14);
          }
        }

        // Foreground wooden cover crate
        ctx.fillStyle = '#2B2219';
        ctx.fillRect(slotPos.x - 28, slotPos.y + 10, 56, 22);
        ctx.strokeStyle = '#52402F';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(slotPos.x - 28, slotPos.y + 10, 56, 22);
        ctx.beginPath();
        ctx.moveTo(slotPos.x - 28, slotPos.y + 10);
        ctx.lineTo(slotPos.x + 28, slotPos.y + 32);
        ctx.stroke();
      }

      // Muzzle impact flash
      if (st.muzzle) {
        const mg = ctx.createRadialGradient(st.muzzle.x, st.muzzle.y, 1, st.muzzle.x, st.muzzle.y, 20);
        mg.addColorStop(0, 'rgba(255,250,205,0.95)');
        mg.addColorStop(1, 'rgba(212,175,55,0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(st.muzzle.x, st.muzzle.y, 20, 0, Math.PI * 2);
        ctx.fill();
      }

      updateAndDrawFx(ctx, dt, st.particles, st.texts);
      ctx.restore();

      hudTimer += dt;
      if (hudTimer >= 0.1 || timeLeft <= 0) {
        hudTimer = 0;
        setHud({ score: st.score, timeLeft: Math.ceil(timeLeft), mistakes: st.mistakes, combo: st.combo });
      }

      if (timeLeft <= 0) {
        finishedRef.current = true;
        onFinishRef.current(summarizeArcadeOperation(st.score, 220, st.mistakes, 'tactical_strike'));
        return;
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handleShoot = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || finishedRef.current) return;
    const pt = getCanvasPoint(canvas, e.clientX, e.clientY);
    const st = stateRef.current;
    st.muzzle = { x: pt.x, y: pt.y, life: 0.12 };

    const hitIdx = st.targets.findIndex((t) => Math.hypot(pt.x - t.x, pt.y - (t.y - 6)) <= 30);
    if (hitIdx >= 0) {
      const target = st.targets[hitIdx];
      st.targets.splice(hitIdx, 1);
      if (target.kind === 'rival') {
        st.combo += 1;
        const pts = 25 + Math.min(20, (st.combo - 1) * 5);
        st.score += pts;
        playCrimeAction();
        spawnBurst(st.particles, target.x, target.y - 6, '#F5D77A', 16, 130);
        st.texts.push({
          x: target.x,
          y: target.y - 18,
          vy: -38,
          text: st.combo >= 3 ? `+${pts} (${st.combo}x!)` : `+${pts}`,
          color: '#F5D77A',
          life: 0.75,
        });
      } else {
        st.mistakes += 1;
        st.combo = 0;
        st.shake = 8;
        playError();
        spawnBurst(st.particles, target.x, target.y - 6, '#38BDF8', 16, 120);
        st.texts.push({ x: target.x, y: target.y - 18, vy: -32, text: 'CIVIL!', color: '#7DD3FC', life: 0.85 });
      }
    } else {
      playUiClick();
      spawnBurst(st.particles, pt.x, pt.y, '#94A3B8', 6, 70);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px] font-mono-num px-0.5">
        <span className="text-[#D4AF37] font-bold">Pontos: {hud.score}</span>
        <span className="text-[#F4F1EA]">Tempo: {hud.timeLeft}s</span>
        <span className={hud.mistakes > 0 ? 'text-red-400 font-semibold' : 'text-emerald-400 font-semibold'}>
          Erros: {hud.mistakes}
        </span>
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        data-testid="arcade-canvas-tactical_strike"
        onPointerDown={handleShoot}
        className="w-full h-[206px] sm:h-[220px] rounded-xl border border-white/12 bg-[#090B10] touch-none cursor-crosshair block"
      />
    </div>
  );
};

/* ============================================================================
 * 3) CREW DISPATCH 2D — GUINDASTE DO CAIS (60fps Physics Crane Drop)
 * ============================================================================ */
const CrewDispatchArcade: React.FC<{
  onFinish: (outcome: OperationMinigameOutcome) => void;
}> = ({ onFinish }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({ score: 0, cratesLeft: 6, landed: 0, misses: 0 });
  const finishedRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const gameRef = useRef({
    t: 0,
    craneX: 180,
    dropping: false,
    crateX: 180,
    crateY: 56,
    crateVy: 0,
    truckX: 180,
    truckDir: 1,
    cratesLeft: 6,
    landed: 0,
    misses: 0,
    score: 0,
    shake: 0,
    particles: [] as Particle[],
    texts: [] as FloatingText[],
  });

  const dropCrate = useCallback(() => {
    const g = gameRef.current;
    if (g.dropping || g.cratesLeft <= 0 || finishedRef.current) return;
    g.dropping = true;
    g.crateX = g.craneX;
    g.crateY = 58;
    g.crateVy = 45;
    playUiClick();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        dropCrate();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dropCrate]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();

    const frame = (now: number) => {
      if (finishedRef.current) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const g = gameRef.current;
      g.t += dt;
      if (g.shake > 0) g.shake = Math.max(0, g.shake - dt * 16);

      // Crane trolley oscillation
      const craneSpeed = 1.65 + (6 - g.cratesLeft) * 0.14;
      g.craneX = 180 + Math.sin(g.t * craneSpeed) * 126;

      // Smuggling truck moving across pier
      const truckSpeed = 84 + (6 - g.cratesLeft) * 10;
      g.truckX += g.truckDir * truckSpeed * dt;
      if (g.truckX > 292) {
        g.truckX = 292;
        g.truckDir = -1;
      } else if (g.truckX < 68) {
        g.truckX = 68;
        g.truckDir = 1;
      }

      if (g.dropping) {
        g.crateVy += 640 * dt;
        g.crateY += g.crateVy * dt;
        const deckY = 166;
        if (g.crateY >= deckY) {
          g.dropping = false;
          g.cratesLeft -= 1;
          const dist = Math.abs(g.crateX - g.truckX);
          if (dist <= 38) {
            g.landed += 1;
            const perfect = dist <= 16;
            const pts = perfect ? 35 : 22;
            g.score += pts;
            playSuccess();
            spawnBurst(g.particles, g.crateX, deckY, perfect ? '#F5D77A' : '#34D399', 16, 125);
            g.texts.push({
              x: g.crateX,
              y: deckY - 16,
              vy: -36,
              text: perfect ? `PERFEITO +${pts}!` : `EMBARCADA +${pts}`,
              color: perfect ? '#F5D77A' : '#6EE7B7',
              life: 0.85,
            });
          } else {
            g.misses += 1;
            g.shake = 6;
            playError();
            spawnBurst(g.particles, g.crateX, 196, '#38BDF8', 18, 130);
            g.texts.push({ x: g.crateX, y: 175, vy: -30, text: 'NA ÁGUA!', color: '#7DD3FC', life: 0.85 });
          }
          setHud({ score: g.score, cratesLeft: g.cratesLeft, landed: g.landed, misses: g.misses });
          if (g.cratesLeft <= 0) {
            window.setTimeout(() => {
              if (!finishedRef.current) {
                finishedRef.current = true;
                onFinishRef.current(summarizeArcadeOperation(g.score, 150, g.misses, 'crew_dispatch'));
              }
            }, 350);
          }
        }
      }

      // Draw Harbor Scene
      ctx.save();
      if (g.shake > 0) ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);

      const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
      sky.addColorStop(0, '#0B1020');
      sky.addColorStop(0.75, '#121826');
      sky.addColorStop(1, '#082032');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Harbor water waves at bottom
      ctx.fillStyle = '#0B2B40';
      ctx.fillRect(0, 194, CANVAS_W, 26);
      ctx.strokeStyle = 'rgba(125,211,252,0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = 0; x <= CANVAS_W; x += 12) {
        const y = 198 + Math.sin(x * 0.06 + g.t * 4) * 2.5;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Pier deck
      ctx.fillStyle = '#23232D';
      ctx.fillRect(16, 184, CANVAS_W - 32, 12);

      // Crane beam & trolley
      ctx.fillStyle = '#3F3F46';
      ctx.fillRect(0, 14, CANVAS_W, 8);
      ctx.fillStyle = '#D4AF37';
      ctx.fillRect(g.craneX - 16, 12, 32, 14);
      // Steel cable
      ctx.strokeStyle = '#E4E0D8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(g.craneX, 26);
      ctx.lineTo(g.craneX, g.dropping ? 38 : 48);
      ctx.stroke();

      // Active crate (hanging or falling)
      if (g.cratesLeft > 0 || g.dropping) {
        const cx = g.dropping ? g.crateX : g.craneX;
        const cy = g.dropping ? g.crateY : 58;
        ctx.fillStyle = '#925E2A';
        ctx.fillRect(cx - 13, cy - 11, 26, 22);
        ctx.strokeStyle = '#F3D878';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(cx - 13, cy - 11, 26, 22);
        ctx.beginPath();
        ctx.moveTo(cx - 13, cy - 11);
        ctx.lineTo(cx + 13, cy + 11);
        ctx.moveTo(cx + 13, cy - 11);
        ctx.lineTo(cx - 13, cy + 11);
        ctx.stroke();
      }

      // Smuggling flatbed truck
      const tx = g.truckX;
      // Flatbed target zone
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(tx - 38, 168, 76, 12);
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(tx - 38, 168, 76, 12);
      // Center sweetspot marker
      ctx.fillStyle = 'rgba(212,175,55,0.45)';
      ctx.fillRect(tx - 14, 168, 28, 4);
      // Cab
      const cabX = g.truckDir > 0 ? tx + 26 : tx - 44;
      ctx.fillStyle = '#991B1B';
      ctx.fillRect(cabX, 152, 18, 28);
      ctx.fillStyle = '#93C5FD';
      ctx.fillRect(cabX + 3, 156, 12, 8);
      // Wheels
      ctx.fillStyle = '#09090B';
      [tx - 24, tx + 24].forEach((wx) => {
        ctx.beginPath();
        ctx.arc(wx, 182, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#9CA3AF';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });

      // Stacked crates visual on truck
      for (let i = 0; i < Math.min(3, g.landed); i++) {
        ctx.fillStyle = '#78481D';
        ctx.fillRect(tx - 24 + i * 16, 158, 14, 10);
      }

      updateAndDrawFx(ctx, dt, g.particles, g.texts);
      ctx.restore();

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px] font-mono-num px-0.5">
        <span className="text-[#D4AF37] font-bold">Pontos: {hud.score}</span>
        <span className="text-[#F4F1EA]">Caixas: {hud.cratesLeft}/6</span>
        <span className="text-emerald-400 font-semibold">Embarcadas: {hud.landed}</span>
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        data-testid="arcade-canvas-crew_dispatch"
        onPointerDown={dropCrate}
        className="w-full h-[194px] sm:h-[210px] rounded-xl border border-white/12 bg-[#090B10] touch-none cursor-pointer block"
      />

      <button
        type="button"
        data-testid="crane-drop-btn"
        onClick={dropCrate}
        className="btn-tactile w-full py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#E6C453] hover:brightness-105 text-[#09090B] text-xs font-bold cursor-pointer"
      >
        Soltar Carga Agora (Espaço ou Toque)
      </button>
    </div>
  );
};

/* ============================================================================
 * 4) CONSIGLIERE LEDGER 2D — OSCILOSCÓPIO OFFSHORE (60fps Waveform Timing)
 * ============================================================================ */
const ConsigliereLedgerArcade: React.FC<{
  onFinish: (outcome: OperationMinigameOutcome) => void;
}> = ({ onFinish }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({ score: 0, transfersLeft: 6, alerts: 0 });
  const finishedRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const gameRef = useRef({
    t: 0,
    signalY: 110,
    transfersLeft: 6,
    score: 0,
    alerts: 0,
    shake: 0,
    cooldown: 0,
    history: [] as number[],
    particles: [] as Particle[],
    texts: [] as FloatingText[],
  });

  const executeTransfer = useCallback(() => {
    const g = gameRef.current;
    if (g.transfersLeft <= 0 || g.cooldown > 0 || finishedRef.current) return;
    g.cooldown = 0.25;
    g.transfersLeft -= 1;

    // Green profit band: y in [48..104]; Danger audit spikes: y < 44 or y > 162
    if (g.signalY >= 46 && g.signalY <= 106) {
      const sweet = Math.abs(g.signalY - 76) <= 16;
      const pts = sweet ? 35 : 24;
      g.score += pts;
      playCashGain();
      spawnBurst(g.particles, 286, g.signalY, '#34D399', 16, 120);
      g.texts.push({
        x: 270,
        y: g.signalY - 14,
        vy: -36,
        text: sweet ? `OFFSHORE +${pts}!` : `LIMPO +${pts}`,
        color: '#6EE7B7',
        life: 0.8,
      });
    } else if (g.signalY > 106 && g.signalY <= 156) {
      g.score += 10;
      playUiClick();
      spawnBurst(g.particles, 286, g.signalY, '#F5D77A', 10, 80);
      g.texts.push({ x: 270, y: g.signalY - 14, vy: -28, text: 'NEUTRO +10', color: '#F5D77A', life: 0.75 });
    } else {
      g.alerts += 1;
      g.shake = 7;
      playError();
      spawnBurst(g.particles, 286, g.signalY, '#EF4444', 18, 135);
      g.texts.push({ x: 270, y: g.signalY - 14, vy: -30, text: 'AUDITORIA!', color: '#FCA5A5', life: 0.85 });
    }

    setHud({ score: g.score, transfersLeft: g.transfersLeft, alerts: g.alerts });
    if (g.transfersLeft <= 0) {
      window.setTimeout(() => {
        if (!finishedRef.current) {
          finishedRef.current = true;
          onFinishRef.current(summarizeArcadeOperation(g.score, 155, g.alerts, 'consigliere_ledger'));
        }
      }, 320);
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        executeTransfer();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [executeTransfer]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();

    const frame = (now: number) => {
      if (finishedRef.current) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const g = gameRef.current;
      g.t += dt;
      if (g.shake > 0) g.shake = Math.max(0, g.shake - dt * 16);
      if (g.cooldown > 0) g.cooldown = Math.max(0, g.cooldown - dt);

      // Composite smooth + slightly tricky financial wave
      const raw =
        112 +
        Math.sin(g.t * 3.1) * 58 +
        Math.cos(g.t * 5.7) * 26 +
        Math.sin(g.t * 1.4) * 16;
      g.signalY = Math.max(18, Math.min(200, raw));
      g.history.push(g.signalY);
      if (g.history.length > 140) g.history.shift();

      ctx.save();
      if (g.shake > 0) ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);

      ctx.fillStyle = '#090C11';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Danger bands (top & bottom)
      ctx.fillStyle = 'rgba(220,38,38,0.16)';
      ctx.fillRect(0, 0, CANVAS_W, 46);
      ctx.fillRect(0, 156, CANVAS_W, 64);

      // Profit Green Band
      ctx.fillStyle = 'rgba(16,185,129,0.18)';
      ctx.fillRect(0, 46, CANVAS_W, 60);
      ctx.strokeStyle = 'rgba(52,211,153,0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(0, 46, CANVAS_W, 60);

      // Zone labels
      ctx.font = 'bold 9px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#FCA5A5';
      ctx.fillText('ALERTA RECEITA', 8, 16);
      ctx.fillStyle = '#6EE7B7';
      ctx.fillText('JANELA OFFSHORE (TOQUE AQUI)', 8, 60);
      ctx.fillStyle = '#FCA5A5';
      ctx.fillText('RISCO FISCAL', 8, 174);

      // Oscilloscope grid
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      for (let x = 0; x < CANVAS_W; x += 36) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, CANVAS_H);
        ctx.stroke();
      }

      // Signal trace
      if (g.history.length > 1) {
        ctx.lineWidth = 2.6;
        ctx.strokeStyle =
          g.signalY >= 46 && g.signalY <= 106
            ? '#34D399'
            : g.signalY <= 156
            ? '#F3D878'
            : '#EF4444';
        ctx.beginPath();
        for (let i = 0; i < g.history.length; i++) {
          const x = 16 + (i / 140) * 270;
          const y = g.history[i];
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Live head glowing node
      const inGreen = g.signalY >= 46 && g.signalY <= 106;
      const headColor = inGreen ? '#34D399' : g.signalY <= 156 ? '#F3D878' : '#EF4444';
      ctx.fillStyle = headColor;
      ctx.beginPath();
      ctx.arc(286, g.signalY, 6, 0, Math.PI * 2);
      ctx.fill();

      // Swiss vault icon box on right
      ctx.fillStyle = '#181822';
      ctx.fillRect(306, 46, 46, 60);
      ctx.strokeStyle = inGreen ? '#34D399' : '#D4AF37';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(306, 46, 46, 60);
      ctx.fillStyle = '#F3D878';
      ctx.font = 'bold 10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('SUÍÇA', 329, 72);
      ctx.fillText('$$$', 329, 88);

      updateAndDrawFx(ctx, dt, g.particles, g.texts);
      ctx.restore();

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px] font-mono-num px-0.5">
        <span className="text-[#D4AF37] font-bold">Pontos: {hud.score}</span>
        <span className="text-[#F4F1EA]">Remessas: {hud.transfersLeft}/6</span>
        <span className={hud.alerts > 0 ? 'text-red-400 font-semibold' : 'text-emerald-400 font-semibold'}>
          Alertas: {hud.alerts}
        </span>
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        data-testid="arcade-canvas-consigliere_ledger"
        onPointerDown={executeTransfer}
        className="w-full h-[194px] sm:h-[210px] rounded-xl border border-white/12 bg-[#090C11] touch-none cursor-pointer block"
      />

      <button
        type="button"
        data-testid="ledger-transfer-btn"
        onClick={executeTransfer}
        className="btn-tactile w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:brightness-105 text-white text-xs font-bold cursor-pointer"
      >
        Transferir Remessa Agora (Espaço ou Toque)
      </button>
    </div>
  );
};

/* ============================================================================
 * 5) BOSS COMMAND 2D — MAPA TÁTICO DE DOMÍNIO (60fps City Turf Defense)
 * ============================================================================ */
const BossCommandArcade: React.FC<{
  onFinish: (outcome: OperationMinigameOutcome) => void;
}> = ({ onFinish }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({ score: 0, timeLeft: 14, breaches: 0 });
  const finishedRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const DISTRICTS = useRef([
    { id: 0, name: 'Porto', x: 74, y: 66 },
    { id: 1, name: 'Centro', x: 180, y: 112 },
    { id: 2, name: 'Cassinos', x: 286, y: 66 },
    { id: 3, name: 'Ferrovia', x: 82, y: 168 },
    { id: 4, name: 'Jardins', x: 278, y: 168 },
  ]).current;

  const gameRef = useRef({
    threats: [] as Array<{ districtId: number; kind: 'rival' | 'police'; life: number; maxLife: number }>,
    waves: [] as Array<{ x: number; y: number; r: number; color: string; alpha: number }>,
    particles: [] as Particle[],
    texts: [] as FloatingText[],
    score: 0,
    breaches: 0,
    combo: 0,
    shake: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const TOTAL_TIME = 14;
    let timeLeft = TOTAL_TIME;
    let spawnTimer = 0.35;
    let hudTimer = 0;

    let rafId = 0;
    let last = performance.now();

    const frame = (now: number) => {
      if (finishedRef.current) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      timeLeft = Math.max(0, timeLeft - dt);
      const g = gameRef.current;
      if (g.shake > 0) g.shake = Math.max(0, g.shake - dt * 16);

      spawnTimer -= dt;
      if (spawnTimer <= 0 && g.threats.length < 3) {
        const busy = new Set(g.threats.map((t) => t.districtId));
        const free = DISTRICTS.filter((d) => !busy.has(d.id));
        if (free.length > 0) {
          const picked = free[Math.floor(Math.random() * free.length)];
          const maxLife = Math.max(1.5, 2.25 - (TOTAL_TIME - timeLeft) * 0.04);
          g.threats.push({
            districtId: picked.id,
            kind: Math.random() < 0.6 ? 'rival' : 'police',
            life: maxLife,
            maxLife,
          });
        }
        spawnTimer = 0.65;
      }

      for (let i = g.threats.length - 1; i >= 0; i--) {
        const th = g.threats[i];
        th.life -= dt;
        if (th.life <= 0) {
          const d = DISTRICTS[th.districtId];
          g.breaches += 1;
          g.combo = 0;
          g.shake = 6;
          playError();
          spawnBurst(g.particles, d.x, d.y, '#EF4444', 14, 110);
          g.texts.push({ x: d.x, y: d.y - 14, vy: -28, text: 'INVADIDO!', color: '#FCA5A5', life: 0.8 });
          g.threats.splice(i, 1);
        }
      }

      for (let i = g.waves.length - 1; i >= 0; i--) {
        const w = g.waves[i];
        w.r += 90 * dt;
        w.alpha -= 1.8 * dt;
        if (w.alpha <= 0) g.waves.splice(i, 1);
      }

      // Draw Tactical City Map
      ctx.save();
      if (g.shake > 0) ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);

      ctx.fillStyle = '#0A0C12';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Subtle map grid
      ctx.strokeStyle = 'rgba(212,175,55,0.08)';
      ctx.lineWidth = 1;
      for (let x = 0; x < CANVAS_W; x += 30) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, CANVAS_H);
        ctx.stroke();
      }
      for (let y = 0; y < CANVAS_H; y += 30) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(CANVAS_W, y);
        ctx.stroke();
      }

      // Supply routes connecting districts
      ctx.strokeStyle = 'rgba(212,175,55,0.28)';
      ctx.lineWidth = 2;
      const links = [
        [0, 1],
        [2, 1],
        [3, 1],
        [4, 1],
        [0, 3],
        [2, 4],
      ];
      for (const [a, b] of links) {
        ctx.beginPath();
        ctx.moveTo(DISTRICTS[a].x, DISTRICTS[a].y);
        ctx.lineTo(DISTRICTS[b].x, DISTRICTS[b].y);
        ctx.stroke();
      }

      // Shockwaves
      for (const w of g.waves) {
        ctx.strokeStyle = w.color;
        ctx.globalAlpha = Math.max(0, w.alpha);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // District nodes
      for (const d of DISTRICTS) {
        const threat = g.threats.find((t) => t.districtId === d.id);
        if (threat) {
          const ratio = Math.max(0, threat.life / threat.maxLife);
          const color = threat.kind === 'rival' ? '#EF4444' : '#3B82F6';
          ctx.fillStyle = threat.kind === 'rival' ? 'rgba(239,68,68,0.22)' : 'rgba(59,130,246,0.22)';
          ctx.beginPath();
          ctx.arc(d.x, d.y, 32, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = color;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(d.x, d.y, 28, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
          ctx.stroke();
        }

        ctx.fillStyle = threat ? '#271216' : '#181822';
        ctx.beginPath();
        ctx.arc(d.x, d.y, 21, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = threat ? '#F5D77A' : 'rgba(212,175,55,0.5)';
        ctx.lineWidth = threat ? 2.2 : 1.4;
        ctx.stroke();

        ctx.fillStyle = '#F4F1EA';
        ctx.font = 'bold 9.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(d.name, d.x, d.y + 3);
      }

      updateAndDrawFx(ctx, dt, g.particles, g.texts);
      ctx.restore();

      hudTimer += dt;
      if (hudTimer >= 0.1 || timeLeft <= 0) {
        hudTimer = 0;
        setHud({ score: g.score, timeLeft: Math.ceil(timeLeft), breaches: g.breaches });
      }

      if (timeLeft <= 0) {
        finishedRef.current = true;
        onFinishRef.current(summarizeArcadeOperation(g.score, 210, g.breaches, 'boss_command'));
        return;
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [DISTRICTS]);

  const handleTapDistrict = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || finishedRef.current) return;
    const pt = getCanvasPoint(canvas, e.clientX, e.clientY);
    const g = gameRef.current;

    const tapped = DISTRICTS.find((d) => Math.hypot(pt.x - d.x, pt.y - d.y) <= 34);
    if (!tapped) return;

    const idx = g.threats.findIndex((t) => t.districtId === tapped.id);
    if (idx >= 0) {
      g.threats.splice(idx, 1);
      g.combo += 1;
      const pts = 25 + Math.min(20, (g.combo - 1) * 5);
      g.score += pts;
      playSuccess();
      g.waves.push({ x: tapped.x, y: tapped.y, r: 16, color: '#F5D77A', alpha: 0.9 });
      spawnBurst(g.particles, tapped.x, tapped.y, '#F5D77A', 16, 125);
      g.texts.push({ x: tapped.x, y: tapped.y - 18, vy: -36, text: `DEFENDIDO +${pts}`, color: '#F5D77A', life: 0.8 });
    } else {
      playUiClick();
      g.waves.push({ x: tapped.x, y: tapped.y, r: 12, color: '#94A3B8', alpha: 0.5 });
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px] font-mono-num px-0.5">
        <span className="text-[#D4AF37] font-bold">Pontos: {hud.score}</span>
        <span className="text-[#F4F1EA]">Tempo: {hud.timeLeft}s</span>
        <span className={hud.breaches > 0 ? 'text-red-400 font-semibold' : 'text-emerald-400 font-semibold'}>
          Falhas: {hud.breaches}
        </span>
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        data-testid="arcade-canvas-boss_command"
        onPointerDown={handleTapDistrict}
        className="w-full h-[206px] sm:h-[220px] rounded-xl border border-white/12 bg-[#0A0C12] touch-none cursor-pointer block"
      />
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
  const meta = HEADER_META[kind];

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
      className="animate-backdrop-in fixed inset-0 z-[80] bg-black/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
    >
      <div className="animate-modal-pop w-full max-w-[min(96vw,430px)] rounded-2xl border border-[#D4AF37]/45 noir-surface p-3 sm:p-4 shadow-2xl space-y-2.5">
        <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-2">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#D4AF37]">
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
            <p className="text-[11px] text-[#E6CFA0] leading-snug break-words">
              {meta.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar operação"
            className="p-1.5 rounded-lg text-[#9C978E] hover:text-[#F4F1EA] hover:bg-white/5 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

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
            {kind === 'street_patrol' && <StreetPatrolArcade onFinish={handleFinish} />}
            {kind === 'tactical_strike' && <TacticalStrikeArcade onFinish={handleFinish} />}
            {kind === 'crew_dispatch' && <CrewDispatchArcade onFinish={handleFinish} />}
            {kind === 'consigliere_ledger' && <ConsigliereLedgerArcade onFinish={handleFinish} />}
            {kind === 'boss_command' && <BossCommandArcade onFinish={handleFinish} />}
          </>
        )}
      </div>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalContent, document.body);
};
