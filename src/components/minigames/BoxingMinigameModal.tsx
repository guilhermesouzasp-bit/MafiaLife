import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Award, Flame, Shield, Swords, Trophy, Zap } from 'lucide-react';
import {
  BOXING_GUARD_COOLDOWN_MS,
  BOXING_GUARD_DRAIN_PER_SEC,
  BOXING_GUARD_DURATION_MS,
  BOXING_GUARD_STAMINA_COST,
  BOXING_GUARD_BREAK_STUN_MS,
  BOXING_OPPONENTS,
  BOXING_PUNCH_COOLDOWN_MS,
  BOXING_STAMINA_COST,
  BOXING_STAMINA_REGEN_PER_SEC,
  BoxingMatchOutcome,
  BoxingOpponent,
  canActivateBoxingGuard,
  canThrowBoxingPunch,
  getArmMuscleFactor,
  getArmMuscleFactorForLevel,
  resolveBoxingGuardHit,
  resolveBoxingTelegraphDefense,
  summarizeBoxingMatch,
} from '../../game/minigames';
import { playBoxingBell, playError, playSuccess, playUiClick } from '../../game/sound';
import { AvatarConfig } from '../../game/types';
import { AvatarPortrait, Stylized3DHeadContent } from '../AvatarPortrait';

interface BoxingMinigameModalProps {
  playerName: string;
  playerAvatar: AvatarConfig;
  playerAge: number;
  playerStrengthLevel: number;
  playerStrengthScore?: number;
  isAdult: boolean;
  onComplete: (outcome: BoxingMatchOutcome) => void;
  onClose: () => void;
}

type FighterAnim = 'idle' | 'jab' | 'cross' | 'hook' | 'guard' | 'dodge' | 'hit' | 'ko' | 'win';

interface RingParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'spark' | 'sweat' | 'ring';
}

interface FloatingCallout {
  id: number;
  text: string;
  x: number;
  y: number;
  color: string;
  age: number;
  maxAge: number;
}

interface BoxerPoseState {
  anim: FighterAnim;
  animTime: number;
  animDur: number;
  hitFlash: number;
  side: -1 | 1;
}

const LOGICAL_W = 420;
const LOGICAL_H = 264;
const ROUND_DURATION_SEC = 32;
const PARTICLE_POOL_SIZE = 48;

function shadeHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return hex;
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (num & 255) + amount));
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Desenha uma luva de boxe volumétrica em 3D (usada tanto para as luvas em 1ª pessoa do jogador
 * quanto para as luvas frontais do adversário vindo em direção à câmera).
 */
function drawBoxingGlove3D(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    scale: number;
    rotation: number;
    color: string;
    side: -1 | 1; // -1 = mão esquerda, 1 = mão direita
    glowColor?: string;
    showForearm?: boolean;
    skinTone?: string;
    muscleFactor?: number;
  }
) {
  const { x, y, scale, rotation, color, side, glowColor, showForearm, skinTone, muscleFactor = 0 } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(side * scale, scale);

  if (glowColor) {
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 18;
  }

  // Antebraço anatômico arredondado em perspectiva — começa fino no nível 1 e ganha volume/definição muscular com força e academia
  if (showForearm) {
    const mf = Math.max(0, Math.min(1, muscleFactor));
    const wristHalfW = 10.5 + mf * 8.5; // 10.5px fino -> 19px forte
    const midHalfW = 12.0 + mf * 16.5; // 12px fino -> 28.5px musculoso
    const baseHalfW = 13.5 + mf * 14.0; // 13.5px fino -> 27.5px musculoso

    const armSkin = skinTone || '#C9976B';
    const armGrad = ctx.createLinearGradient(-baseHalfW, 52, baseHalfW, 52);
    armGrad.addColorStop(0, shadeHex(armSkin, -36 - mf * 10));
    armGrad.addColorStop(0.32, shadeHex(armSkin, 18 + mf * 10));
    armGrad.addColorStop(0.68, armSkin);
    armGrad.addColorStop(1, shadeHex(armSkin, -42 - mf * 10));
    ctx.fillStyle = armGrad;
    ctx.beginPath();
    ctx.moveTo(-wristHalfW, 30);
    ctx.bezierCurveTo(-midHalfW * 0.92, 50, -midHalfW, 82, -baseHalfW, 118);
    ctx.lineTo(baseHalfW, 118);
    ctx.bezierCurveTo(midHalfW, 82, midHalfW * 0.94, 50, wristHalfW, 30);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.42)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Brilho muscular no dorso do antebraço (aumenta com a definição física)
    ctx.fillStyle = shadeHex(armSkin, 32);
    ctx.globalAlpha = 0.12 + mf * 0.2;
    ctx.beginPath();
    ctx.ellipse(-3.5, 68, 3.6 + mf * 5.2, 22 + mf * 6, -0.05, 0, Math.PI * 2);
    ctx.fill();

    // Sulcos de definição muscular e veias sutis em níveis avançados
    if (mf > 0.35) {
      ctx.globalAlpha = (mf - 0.35) * 0.42;
      ctx.strokeStyle = shadeHex(armSkin, -55);
      ctx.lineWidth = 1.2 + mf * 0.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(2, 42);
      ctx.quadraticCurveTo(5 + mf * 3, 72, 3, 108);
      ctx.stroke();
      if (mf > 0.6) {
        ctx.globalAlpha = (mf - 0.6) * 0.45;
        ctx.strokeStyle = '#3B4252';
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(-6, 44);
        ctx.quadraticCurveTo(-9, 64, -5, 82);
        ctx.quadraticCurveTo(-8, 92, -6, 104);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  // Punho com bandagem branca + faixa dourada
  const cuffGrad = ctx.createLinearGradient(-20, 14, 20, 44);
  cuffGrad.addColorStop(0, '#F3F4F6');
  cuffGrad.addColorStop(0.6, '#D1D5DB');
  cuffGrad.addColorStop(1, '#9CA3AF');
  ctx.fillStyle = cuffGrad;
  ctx.beginPath();
  ctx.roundRect(-20, 18, 40, 22, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 15, 20, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Etiqueta dourada do punho
  ctx.fillStyle = '#D4AF37';
  ctx.beginPath();
  ctx.roundRect(-12, 24, 24, 8, 2.5);
  ctx.fill();
  ctx.fillStyle = '#18181B';
  ctx.fillRect(-7, 27, 14, 2);

  // Corpo principal acolchoado da luva de couro
  const gloveGrad = ctx.createRadialGradient(-8, -14, 5, 0, -2, 38);
  gloveGrad.addColorStop(0, shadeHex(color, 58));
  gloveGrad.addColorStop(0.45, color);
  gloveGrad.addColorStop(0.85, shadeHex(color, -34));
  gloveGrad.addColorStop(1, shadeHex(color, -58));
  ctx.fillStyle = gloveGrad;
  ctx.beginPath();
  ctx.moveTo(-24, 18);
  ctx.bezierCurveTo(-33, 6, -32, -26, -12, -34);
  ctx.bezierCurveTo(6, -40, 28, -28, 30, -4);
  ctx.bezierCurveTo(31, 12, 24, 20, 18, 20);
  ctx.lineTo(-24, 18);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(10, 10, 14, 0.62)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Costura frontal dos nós dos dedos
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-20, -10);
  ctx.quadraticCurveTo(2, -17, 22, -7);
  ctx.stroke();

  // Polegar lateral acolchoado (voltado para o centro)
  const thumbGrad = ctx.createRadialGradient(-24, 2, 2, -22, 4, 16);
  thumbGrad.addColorStop(0, shadeHex(color, 34));
  thumbGrad.addColorStop(0.65, shadeHex(color, -14));
  thumbGrad.addColorStop(1, shadeHex(color, -45));
  ctx.fillStyle = thumbGrad;
  ctx.beginPath();
  ctx.ellipse(-22, 4, 11.5, 14.5, -0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(10, 10, 14, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Brilho especular do couro
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.beginPath();
  ctx.ellipse(-4, -20, 13, 5.5, -0.22, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

interface OpponentKinematics {
  cx: number;
  cy: number;
  headX: number;
  headY: number;
  headRotate: number;
  bustScale: number;
  punchCurve: number;
  isKnockedOut: boolean;
}

function computeOpponentKinematics(opts: {
  pose: BoxerPoseState;
  telegraphing: boolean;
  telegraphProgress: number;
  telegraphSide: -1 | 1;
  t: number;
}): OpponentKinematics {
  const { pose, telegraphing, telegraphProgress, telegraphSide, t } = opts;
  const progress = pose.animDur > 0 ? Math.min(1, pose.animTime / pose.animDur) : 0;
  const punchCurve = progress < 0.32 ? progress / 0.32 : Math.max(0, 1 - (progress - 0.32) / 0.68);

  const isKnockedOut = pose.anim === 'ko';
  const bobY = isKnockedOut ? 0 : Math.sin(t * 4.4) * 3.8;
  const weaveX = isKnockedOut ? 0 : Math.cos(t * 2.3) * 8.0;

  let headOffsetX = 0;
  let headOffsetY = 0;
  let headRotate = 0;
  let bustScale = 1.0;

  if (pose.anim === 'dodge') {
    headOffsetX = pose.side * 44 * punchCurve;
    headOffsetY = 12 * punchCurve;
    headRotate = pose.side * 0.28 * punchCurve;
    bustScale = 1 - 0.04 * punchCurve;
  } else if (pose.anim === 'hit') {
    headOffsetX = pose.side * 16 * punchCurve;
    headOffsetY = -8 * punchCurve;
    headRotate = pose.side * 0.24 * punchCurve;
    bustScale = 1 - 0.05 * punchCurve;
  } else if (pose.anim === 'jab' || pose.anim === 'cross' || pose.anim === 'hook') {
    headOffsetX = -pose.side * 9 * punchCurve;
    headOffsetY = 4 * punchCurve;
    headRotate = -pose.side * 0.1 * punchCurve;
    bustScale = 1 + 0.09 * punchCurve;
  } else if (telegraphing) {
    headOffsetX = telegraphSide * 10 * telegraphProgress;
    headRotate = telegraphSide * 0.12 * telegraphProgress;
    bustScale = 1 + 0.04 * telegraphProgress;
  } else if (isKnockedOut) {
    const koProg = Math.min(1, progress * 1.45);
    headOffsetY = 58 * koProg;
    headOffsetX = 18 * koProg;
    headRotate = 0.48 * koProg;
    bustScale = 1 - 0.1 * koProg;
  } else if (pose.anim === 'win') {
    headOffsetY = -Math.abs(Math.sin(t * 6)) * 6;
  }

  const cx = LOGICAL_W / 2 + weaveX + headOffsetX * 0.52;
  const cy = 104 + bobY + headOffsetY;

  return {
    cx,
    cy,
    headX: cx + headOffsetX * 0.18,
    headY: cy - 6 * bustScale,
    headRotate,
    bustScale,
    punchCurve,
    isKnockedOut,
  };
}

function getOpponentBodyMetrics(isFemale: boolean, tier?: string) {
  const tierBoost =
    tier === 'Profissional' ? 1.07 : tier === 'Semiprofissional' ? 1.02 : 0.96;
  return {
    shoulderW: (isFemale ? 52 : 62) * tierBoost,
    chestW: (isFemale ? 39 : 47) * tierBoost,
    waistW: (isFemale ? 29.5 : 35.5) * tierBoost,
    hipW: (isFemale ? 35.5 : 40.5) * tierBoost,
    neckW: (isFemale ? 10.8 : 13.8) * tierBoost,
    shoulderSocketX: (isFemale ? 46 : 55) * tierBoost,
    shoulderSocketY: 49,
    upperArmR: (isFemale ? 10.2 : 12.6) * tierBoost,
    elbowR: (isFemale ? 7.8 : 9.4) * tierBoost,
    forearmPeakR: (isFemale ? 8.6 : 10.4) * tierBoost,
    wristR: (isFemale ? 6.6 : 7.8) * tierBoost,
  };
}

/**
 * Desenha um segmento muscular orgânico e contornado (sem bordas rígidas nem aspecto cilíndrico).
 */
function drawOrganicMuscleSegment(
  ctx: CanvasRenderingContext2D,
  opts: {
    x1: number;
    y1: number;
    r1: number;
    x2: number;
    y2: number;
    r2: number;
    bulge?: number;
    bulgeT?: number;
    side?: -1 | 1;
    skin: string;
  }
) {
  const { x1, y1, r1, x2, y2, r2, bulge = 0, bulgeT = 0.42, side = 1, skin } = opts;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  const skinLight = shadeHex(skin, 28);
  const skinMid = shadeHex(skin, -4);
  const skinShadow = shadeHex(skin, -40);

  const grad = ctx.createLinearGradient(
    (x1 + x2) * 0.5 - nx * Math.max(r1, r2) * 1.15,
    (y1 + y2) * 0.5 - ny * Math.max(r1, r2) * 1.15,
    (x1 + x2) * 0.5 + nx * Math.max(r1, r2) * 1.15,
    (y1 + y2) * 0.5 + ny * Math.max(r1, r2) * 1.15
  );
  grad.addColorStop(0, skinLight);
  grad.addColorStop(0.42, skin);
  grad.addColorStop(0.75, skinMid);
  grad.addColorStop(1, skinShadow);

  const p1Ax = x1 + nx * r1;
  const p1Ay = y1 + ny * r1;
  const p1Bx = x1 - nx * r1;
  const p1By = y1 - ny * r1;

  const p2Ax = x2 + nx * r2;
  const p2Ay = y2 + ny * r2;
  const p2Bx = x2 - nx * r2;
  const p2By = y2 - ny * r2;

  const midX = x1 + dx * bulgeT;
  const midY = y1 + dy * bulgeT;
  const midRA = r1 + (r2 - r1) * bulgeT + (side === 1 ? bulge : bulge * 0.55);
  const midRB = r1 + (r2 - r1) * bulgeT + (side === -1 ? bulge : bulge * 0.55);

  const cAx = midX + nx * midRA;
  const cAy = midY + ny * midRA;
  const cBx = midX - nx * midRB;
  const cBy = midY - ny * midRB;

  const baseAngle = Math.atan2(dy, dx);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(p1Ax, p1Ay);
  ctx.quadraticCurveTo(cAx, cAy, p2Ax, p2Ay);
  ctx.arc(x2, y2, r2, baseAngle + Math.PI * 0.5, baseAngle - Math.PI * 0.5, true);
  ctx.quadraticCurveTo(cBx, cBy, p1Bx, p1By);
  ctx.arc(x1, y1, r1, baseAngle - Math.PI * 0.5, baseAngle + Math.PI * 0.5, true);
  ctx.closePath();
  ctx.fill();

  // Reflexo sutil no ventre muscular (dá volume realista sem contorno artificial)
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 240, 220, 0.22)';
  ctx.lineWidth = Math.max(1.2, (r1 + r2) * 0.14);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1 + dx * 0.16 - nx * r1 * 0.28, y1 + dy * 0.16 - ny * r1 * 0.28);
  ctx.quadraticCurveTo(
    midX - nx * Math.max(r1, r2) * 0.36,
    midY - ny * Math.max(r1, r2) * 0.36,
    x2 - dx * 0.16 - nx * r2 * 0.22,
    y2 - dy * 0.16 - ny * r2 * 0.22
  );
  ctx.stroke();
  ctx.restore();
}

/**
 * Desenha um braço completo orgânico (deltoide -> bíceps/tríceps -> dobra suave do cotovelo
 * -> antebraço afilado -> punho -> luva 3D) sem costuras nem juntas tipo boneco articulado.
 */
function drawOpponentArticulatedArm(
  ctx: CanvasRenderingContext2D,
  opts: {
    dir: -1 | 1;
    shoulderX: number;
    shoulderY: number;
    elbowX: number;
    elbowY: number;
    gloveX: number;
    gloveY: number;
    gloveScale: number;
    gloveRot: number;
    gloveColor: string;
    glowColor?: string;
    skin: string;
    isFemale: boolean;
    tier?: string;
    upperArmFirst?: boolean;
  }
) {
  const {
    dir,
    shoulderX,
    shoulderY,
    elbowX,
    elbowY,
    gloveX,
    gloveY,
    gloveScale,
    gloveRot,
    gloveColor,
    glowColor,
    skin,
    isFemale,
    tier,
  } = opts;

  const m = getOpponentBodyMetrics(isFemale, tier);
  const deltoidR = m.upperArmR * 1.1;
  const elbowR = m.elbowR;
  const wristR = m.wristR * Math.min(1.4, Math.max(0.84, gloveScale));

  // Ponto do punho ancorado exatamente na base central do punho branco da luva
  const gdx = elbowX - gloveX;
  const gdy = elbowY - gloveY;
  const glen = Math.hypot(gdx, gdy) || 1;
  const cuffBottomX = gloveX - Math.sin(gloveRot) * (18 * gloveScale);
  const cuffBottomY = gloveY + Math.cos(gloveRot) * (18 * gloveScale);
  const wristDist = Math.min(4 * gloveScale, glen * 0.24);
  const wristX = cuffBottomX + (gdx / glen) * wristDist;
  const wristY = cuffBottomY + (gdy / glen) * wristDist;

  // 1) Sombra sutil do braço sobre a lateral do tronco
  ctx.save();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.lineWidth = deltoidR * 1.45;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(shoulderX - dir * 1.5, shoulderY + 3);
  ctx.lineTo(elbowX - dir * 1.2, elbowY + 2);
  ctx.stroke();
  ctx.restore();

  // 2) Segmento superior contínuo com volume natural de bíceps/tríceps
  drawOrganicMuscleSegment(ctx, {
    x1: shoulderX,
    y1: shoulderY,
    r1: m.upperArmR,
    x2: elbowX,
    y2: elbowY,
    r2: elbowR * 0.96,
    bulge: isFemale ? 1.8 : 3.2,
    bulgeT: 0.44,
    side: dir,
    skin,
  });

  // 3) Deltoide esculpido fundido organicamente ao ombro (formato gota, sem bola solta)
  ctx.save();
  const deltGrad = ctx.createRadialGradient(
    shoulderX + dir * 2.5,
    shoulderY - 4.5,
    2,
    shoulderX,
    shoulderY + 1,
    deltoidR + 3
  );
  deltGrad.addColorStop(0, shadeHex(skin, 28));
  deltGrad.addColorStop(0.58, skin);
  deltGrad.addColorStop(1, shadeHex(skin, -26));
  ctx.fillStyle = deltGrad;
  ctx.beginPath();
  ctx.ellipse(shoulderX + dir * 0.5, shoulderY + 1, deltoidR * 0.92, deltoidR * 1.12, dir * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 4) Antebraço anatômico (mais cheio próximo ao cotovelo, afinando suavemente até o punho)
  drawOrganicMuscleSegment(ctx, {
    x1: elbowX,
    y1: elbowY,
    r1: m.forearmPeakR * 0.92,
    x2: wristX,
    y2: wristY,
    r2: wristR * 0.94,
    bulge: isFemale ? 1.4 : 2.3,
    bulgeT: 0.28,
    side: dir,
    skin,
  });

  // 5) Dobra suave e realista no interior do cotovelo (substitui a bolinha escura tipo Lego)
  const ux = elbowX - shoulderX;
  const uy = elbowY - shoulderY;
  const ulen = Math.hypot(ux, uy) || 1;
  const fx = wristX - elbowX;
  const fy = wristY - elbowY;
  const flen = Math.hypot(fx, fy) || 1;
  const bisectX = -ux / ulen + fx / flen;
  const bisectY = -uy / ulen + fy / flen;
  const blen = Math.hypot(bisectX, bisectY) || 1;

  ctx.save();
  ctx.strokeStyle = shadeHex(skin, -42);
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(
    elbowX + (bisectX / blen) * (elbowR * 0.3),
    elbowY + (bisectY / blen) * (elbowR * 0.3),
    elbowR * 0.42,
    Math.atan2(uy, ux) - 0.65,
    Math.atan2(uy, ux) + 0.65
  );
  ctx.stroke();
  ctx.restore();

  // 6) Luva 3D profissional
  drawBoxingGlove3D(ctx, {
    x: gloveX,
    y: gloveY,
    scale: gloveScale,
    rotation: gloveRot,
    color: gloveColor,
    side: dir === -1 ? 1 : -1,
    glowColor,
  });
}

/**
 * Desenha o tronco atlético esculpido do adversário (pescoço, trapézio inclinado natural,
 * peitoral/top sombreado em volume, oblíquos suaves, calção de cetim curvado e coxas musculosas).
 */
function drawRealisticOpponentTorso(
  ctx: CanvasRenderingContext2D,
  opts: {
    opponent: BoxingOpponent;
    pose: BoxerPoseState;
    kin: OpponentKinematics;
    t: number;
  }
) {
  const { opponent, pose, kin, t } = opts;
  const avatar = opponent.avatar;
  const isFemale = avatar.gender === 'F';
  const skin = avatar.skinTone || '#D4A173';
  const skinLight = shadeHex(skin, 28);
  const skinMid = shadeHex(skin, -9);
  const skinShadow = shadeHex(skin, -36);
  const skinDeep = shadeHex(skin, -58);
  const trunkCol = opponent.shortsColor || opponent.glovesColor || '#991B1B';
  const trunkLight = shadeHex(trunkCol, 32);
  const trunkDark = shadeHex(trunkCol, -38);
  const breath = kin.isKnockedOut ? 0 : Math.sin(t * 4.4) * 1.4;

  const { shoulderW, chestW, waistW, hipW, neckW } = getOpponentBodyMetrics(isFemale, opponent.tierLabel);

  ctx.save();
  ctx.translate(kin.cx, kin.cy);
  ctx.scale(kin.bustScale, kin.bustScale);
  ctx.rotate(kin.headRotate * 0.28);

  // Sombra atmosférica suave atrás do lutador
  const auraGrad = ctx.createRadialGradient(0, 74, 14, 0, 76, 94);
  auraGrad.addColorStop(0, 'rgba(0, 0, 0, 0.44)');
  auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = auraGrad;
  ctx.beginPath();
  ctx.ellipse(0, 78, 86, 68, 0, 0, Math.PI * 2);
  ctx.fill();

  // Silhueta contínua atlética (pescoço -> trapézio inclinado -> ombros arredondados -> dorsais -> cintura)
  const torsoGrad = ctx.createLinearGradient(0, 20, 0, 118);
  torsoGrad.addColorStop(0, skinLight);
  torsoGrad.addColorStop(0.28, skin);
  torsoGrad.addColorStop(0.72, skinMid);
  torsoGrad.addColorStop(1, skinShadow);

  ctx.fillStyle = torsoGrad;
  ctx.beginPath();
  ctx.moveTo(-neckW - 1, 22);
  ctx.bezierCurveTo(-neckW - 8, 33, -shoulderW + 17, 34, -shoulderW + 5, 45);
  ctx.bezierCurveTo(-shoulderW - 2, 56, -chestW - 6, 69, -chestW + 1, 82);
  ctx.bezierCurveTo(-chestW + 5, 95, -waistW - 4, 105, -waistW, 116);
  // Transição curva natural da cintura/ilíaco para dentro do cós
  ctx.quadraticCurveTo(0, 121, waistW, 116);
  ctx.bezierCurveTo(waistW + 4, 105, chestW - 5, 95, chestW - 1, 82);
  ctx.bezierCurveTo(chestW + 6, 69, shoulderW + 2, 56, shoulderW - 5, 45);
  ctx.bezierCurveTo(shoulderW - 17, 34, neckW + 8, 33, neckW + 1, 22);
  ctx.closePath();
  ctx.fill();

  // Sombreamento cilíndrico lateral para volume tridimensional real
  ctx.save();
  ctx.clip();
  const cylGrad = ctx.createLinearGradient(-shoulderW, 64, shoulderW, 64);
  cylGrad.addColorStop(0, 'rgba(0,0,0,0.34)');
  cylGrad.addColorStop(0.2, 'rgba(0,0,0,0.06)');
  cylGrad.addColorStop(0.5, 'rgba(255,244,225,0.1)');
  cylGrad.addColorStop(0.8, 'rgba(0,0,0,0.06)');
  cylGrad.addColorStop(1, 'rgba(0,0,0,0.34)');
  ctx.fillStyle = cylGrad;
  ctx.fillRect(-shoulderW - 6, 20, (shoulderW + 6) * 2, 106);

  // Sombra suave sob a axila/peitoral e oblíquos
  for (const s of [-1, 1] as const) {
    const latShade = ctx.createRadialGradient(s * (chestW - 2), 86, 2, s * (chestW - 2), 86, 24);
    latShade.addColorStop(0, 'rgba(0,0,0,0.2)');
    latShade.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = latShade;
    ctx.beginPath();
    ctx.ellipse(s * (chestW - 2), 86, 18, 28, s * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Clavículas suaves e fossa supraesternal
  ctx.strokeStyle = skinShadow;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.48;
  ctx.beginPath();
  ctx.moveTo(-5, 36 + breath * 0.3);
  ctx.quadraticCurveTo(-21, 33.5 + breath * 0.3, -shoulderW + 14, 43);
  ctx.moveTo(5, 36 + breath * 0.3);
  ctx.quadraticCurveTo(21, 33.5 + breath * 0.3, shoulderW - 14, 43);
  ctx.stroke();

  ctx.fillStyle = skinShadow;
  ctx.globalAlpha = 0.26;
  ctx.beginPath();
  ctx.ellipse(0, 38 + breath * 0.3, 4.5, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  if (isFemale) {
    // Top esportivo atlético feminino com brilho suave de tecido
    const topGrad = ctx.createLinearGradient(-chestW, 44, chestW, 76);
    topGrad.addColorStop(0, trunkDark);
    topGrad.addColorStop(0.32, trunkLight);
    topGrad.addColorStop(0.68, trunkCol);
    topGrad.addColorStop(1, trunkDark);
    ctx.fillStyle = topGrad;
    ctx.beginPath();
    ctx.moveTo(-27, 35);
    ctx.lineTo(-18, 34);
    ctx.quadraticCurveTo(0, 52, 18, 34);
    ctx.lineTo(27, 35);
    ctx.quadraticCurveTo(chestW + 1, 58, chestW - 2, 78);
    ctx.quadraticCurveTo(0, 84, -chestW + 2, 78);
    ctx.quadraticCurveTo(-chestW - 1, 58, -27, 35);
    ctx.closePath();
    ctx.fill();

    // Faixa elástica dourada curvada acompanhando a anatomia
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.85)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-chestW + 3, 76);
    ctx.quadraticCurveTo(0, 81, chestW - 3, 76);
    ctx.stroke();

    // Linha alba suave
    ctx.strokeStyle = skinShadow;
    ctx.lineWidth = 1.2;
    ctx.globalAlpha = 0.26;
    ctx.beginPath();
    ctx.moveTo(0, 86);
    ctx.lineTo(0, 108);
    ctx.stroke();
    ctx.globalAlpha = 1;
  } else {
    // Peitoral masculino volumétrico com sombras suaves (sem traços retos artificiais)
    const pecY = 67 + breath * 0.45;
    for (const s of [-1, 1] as const) {
      const pecShade = ctx.createRadialGradient(s * 17, pecY - 12, 3, s * 17, pecY - 8, 22);
      pecShade.addColorStop(0, 'rgba(255,244,225,0.22)');
      pecShade.addColorStop(0.65, 'rgba(0,0,0,0)');
      pecShade.addColorStop(1, 'rgba(0,0,0,0.24)');
      ctx.fillStyle = pecShade;
      ctx.beginPath();
      ctx.ellipse(s * 18, pecY - 10, 19, 12, s * -0.1, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = skinDeep;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.34;
    ctx.beginPath();
    ctx.moveTo(-1, 47);
    ctx.quadraticCurveTo(-2, 57, -2.5, pecY - 2);
    ctx.quadraticCurveTo(-18, pecY + 4, -chestW + 5, pecY - 7);
    ctx.moveTo(1, 47);
    ctx.quadraticCurveTo(2, 57, 2.5, pecY - 2);
    ctx.quadraticCurveTo(18, pecY + 4, chestW - 5, pecY - 7);
    ctx.stroke();

    // Relevo abdominal natural em gradiente (suave e realista)
    ctx.globalAlpha = 0.24;
    ctx.strokeStyle = skinShadow;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, pecY + 4);
    ctx.lineTo(0, 108);
    // Linhas suaves dos oblíquos em V (cintura atlética)
    ctx.moveTo(-waistW + 4, 89);
    ctx.quadraticCurveTo(-waistW + 9, 101, -waistW + 13, 110);
    ctx.moveTo(waistW - 4, 89);
    ctx.quadraticCurveTo(waistW - 9, 101, waistW - 13, 110);
    ctx.stroke();

    for (const s of [-1, 1] as const) {
      for (const ay of [78, 91, 103]) {
        const abGrad = ctx.createRadialGradient(s * 9, ay, 1, s * 9, ay, 9);
        abGrad.addColorStop(0, 'rgba(255,244,225,0.14)');
        abGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = abGrad;
        ctx.beginPath();
        ctx.ellipse(s * 9, ay, 7.5, 4.8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // Coxas musculosas contornadas (substitui os cilindros retos tipo Lego)
  for (const s of [-1, 1] as const) {
    const legGrad = ctx.createLinearGradient(s * 6, 148, s * (hipW + 1), 148);
    legGrad.addColorStop(0, skinShadow);
    legGrad.addColorStop(0.45, skinLight);
    legGrad.addColorStop(1, skinShadow);
    ctx.fillStyle = legGrad;
    ctx.beginPath();
    ctx.moveTo(s * 6, 140);
    ctx.quadraticCurveTo(s * 5, 160, s * 9, 178);
    ctx.lineTo(s * (hipW - 4), 178);
    ctx.quadraticCurveTo(s * (hipW + 2), 158, s * (hipW - 2), 140);
    ctx.closePath();
    ctx.fill();
  }

  // Calção de boxe em cetim com dobras suaves e contorno anatômico do quadril
  const shortsGrad = ctx.createLinearGradient(-hipW, 112, hipW, 146);
  shortsGrad.addColorStop(0, trunkDark);
  shortsGrad.addColorStop(0.28, trunkLight);
  shortsGrad.addColorStop(0.55, trunkCol);
  shortsGrad.addColorStop(0.82, trunkLight);
  shortsGrad.addColorStop(1, trunkDark);
  ctx.fillStyle = shortsGrad;
  ctx.beginPath();
  ctx.moveTo(-waistW - 1, 111);
  ctx.quadraticCurveTo(0, 117, waistW + 1, 111);
  ctx.bezierCurveTo(hipW + 3, 124, hipW + 4, 136, hipW + 1, 148);
  ctx.quadraticCurveTo(hipW * 0.55, 152, 6, 147);
  ctx.quadraticCurveTo(0, 139, -6, 147);
  ctx.quadraticCurveTo(-hipW * 0.55, 152, -hipW - 1, 148);
  ctx.bezierCurveTo(-hipW - 4, 136, -hipW - 3, 124, -waistW - 1, 111);
  ctx.closePath();
  ctx.fill();

  // Faixas laterais douradas de cetim + dobras verticais discretas
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.65)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-waistW + 2, 119);
  ctx.quadraticCurveTo(-hipW + 1, 134, -hipW + 2, 147);
  ctx.moveTo(waistW - 2, 119);
  ctx.quadraticCurveTo(hipW - 1, 134, hipW - 2, 147);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-12, 124);
  ctx.quadraticCurveTo(-14, 136, -11, 146);
  ctx.moveTo(12, 124);
  ctx.quadraticCurveTo(14, 136, 11, 146);
  ctx.stroke();

  // Cós elástico curvado seguindo a linha natural da cintura (sem barra amarela reta!)
  const waistGrad = ctx.createLinearGradient(0, 108, 0, 121);
  waistGrad.addColorStop(0, '#F3E5AB');
  waistGrad.addColorStop(0.35, '#D4AF37');
  waistGrad.addColorStop(0.85, '#9A781C');
  waistGrad.addColorStop(1, '#6E5311');
  ctx.fillStyle = waistGrad;
  ctx.beginPath();
  ctx.moveTo(-waistW - 1, 109);
  ctx.quadraticCurveTo(0, 115, waistW + 1, 109);
  ctx.lineTo(waistW + 2, 118);
  ctx.quadraticCurveTo(0, 124, -waistW - 2, 118);
  ctx.closePath();
  ctx.fill();

  // Linhas finas de franzido do elástico
  ctx.strokeStyle = 'rgba(55, 38, 6, 0.32)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  for (let gx = -waistW + 6; gx <= waistW - 6; gx += 6) {
    const dip = (1 - (gx / waistW) ** 2) * 5;
    ctx.moveTo(gx, 110 + dip);
    ctx.lineTo(gx, 118 + dip);
  }
  ctx.stroke();

  // Etiqueta central chanfrada do calção (ouro + couro escuro)
  const patchGrad = ctx.createLinearGradient(-13, 112, 13, 123);
  patchGrad.addColorStop(0, '#232026');
  patchGrad.addColorStop(0.5, '#121015');
  patchGrad.addColorStop(1, '#2B2420');
  ctx.fillStyle = patchGrad;
  ctx.beginPath();
  ctx.roundRect(-13, 113, 26, 9, 2.5);
  ctx.fill();
  ctx.strokeStyle = '#E5C65D';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Pescoço anatômico esculpido (tendões suaves + sombra do queixo)
  const neckGrad = ctx.createLinearGradient(-neckW, 0, neckW, 0);
  neckGrad.addColorStop(0, skinShadow);
  neckGrad.addColorStop(0.32, skin);
  neckGrad.addColorStop(0.55, skinLight);
  neckGrad.addColorStop(1, skinShadow);

  ctx.fillStyle = neckGrad;
  ctx.beginPath();
  ctx.moveTo(-neckW, 6);
  ctx.lineTo(neckW, 6);
  ctx.quadraticCurveTo(neckW + 2, 22, neckW + 6.5, 33);
  ctx.quadraticCurveTo(0, 39, -neckW - 6.5, 33);
  ctx.quadraticCurveTo(-neckW - 2, 22, -neckW, 6);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = skinShadow;
  ctx.lineWidth = 1.3;
  ctx.globalAlpha = 0.34;
  ctx.beginPath();
  ctx.moveTo(-neckW + 2.5, 13);
  ctx.quadraticCurveTo(-neckW * 0.5, 24, -2.5, 33);
  ctx.moveTo(neckW - 2.5, 13);
  ctx.quadraticCurveTo(neckW * 0.5, 24, 2.5, 33);
  ctx.stroke();

  ctx.globalAlpha = 0.38;
  ctx.fillStyle = skinDeep;
  ctx.beginPath();
  ctx.ellipse(0, 19, neckW * 0.96, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  if (pose.hitFlash > 0.04) {
    ctx.fillStyle = `rgba(255, 240, 200, ${Math.min(0.28, pose.hitFlash * 0.34)})`;
    ctx.beginPath();
    ctx.ellipse(0, 72, shoulderW * 0.8, 44, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Desenha os ÚNICOS 2 braços completos do adversário (ombro -> antebraço -> luva)
 * na camada frontal, travados às articulações dos ombros do tronco.
 */
function drawOpponentGlovesOverlay(
  ctx: CanvasRenderingContext2D,
  opts: {
    opponent: BoxingOpponent;
    pose: BoxerPoseState;
    kin: OpponentKinematics;
    telegraphing: boolean;
    telegraphProgress: number;
    telegraphSide: -1 | 1;
    t: number;
  }
) {
  const { opponent, pose, kin, telegraphing, telegraphProgress, telegraphSide, t } = opts;
  const isFemale = opponent.avatar.gender === 'F';
  const skin = opponent.avatar.skinTone || '#D4A173';
  const { shoulderSocketX, shoulderSocketY } = getOpponentBodyMetrics(isFemale, opponent.tierLabel);
  const { punchCurve } = kin;

  ctx.save();
  ctx.translate(kin.cx, kin.cy);
  ctx.scale(kin.bustScale, kin.bustScale);
  ctx.rotate(kin.headRotate * 0.28);

  const idleFloatL = Math.sin(t * 5.2) * 3;
  const idleFloatR = Math.cos(t * 5.2) * 3;

  // Pose base: guarda alta de boxe aberta o suficiente para mostrar o rosto com clareza
  let leftElbowX = -(shoulderSocketX + 7);
  let leftElbowY = 82 + idleFloatL * 0.45;
  let leftX = -46;
  let leftY = 26 + idleFloatL;
  let leftScale = 0.72;
  let leftRot = 0.16;
  let leftGlow: string | undefined;

  let rightElbowX = shoulderSocketX + 7;
  let rightElbowY = 82 + idleFloatR * 0.45;
  let rightX = 46;
  let rightY = 26 + idleFloatR;
  let rightScale = 0.72;
  let rightRot = -0.16;
  let rightGlow: string | undefined;

  let drawLeftLast = false;

  if (kin.isKnockedOut) {
    // Braços caem relaxados ao lado do corpo durante o nocaute
    leftElbowX = -(shoulderSocketX + 10);
    leftElbowY = 84;
    leftX = -(shoulderSocketX + 16);
    leftY = 118;
    leftScale = 0.66;
    leftRot = -0.5;

    rightElbowX = shoulderSocketX + 10;
    rightElbowY = 84;
    rightX = shoulderSocketX + 16;
    rightY = 118;
    rightScale = 0.66;
    rightRot = 0.5;
  } else if (telegraphing) {
    if (telegraphSide === -1) {
      leftElbowX = -(shoulderSocketX + 16 + telegraphProgress * 8);
      leftElbowY = 74 - telegraphProgress * 8;
      leftX = -(62 + telegraphProgress * 18);
      leftY = 24 - telegraphProgress * 10;
      leftScale = 0.76 + telegraphProgress * 0.14;
      leftRot = -0.32;
      leftGlow = '#EF4444';
      drawLeftLast = true;
    } else {
      rightElbowX = shoulderSocketX + 16 + telegraphProgress * 8;
      rightElbowY = 74 - telegraphProgress * 8;
      rightX = 62 + telegraphProgress * 18;
      rightY = 24 - telegraphProgress * 10;
      rightScale = 0.76 + telegraphProgress * 0.14;
      rightRot = 0.32;
      rightGlow = '#EF4444';
    }
  } else if (pose.anim === 'jab' || pose.anim === 'cross' || pose.anim === 'hook') {
    if (pose.side === -1) {
      leftElbowX = -(shoulderSocketX + 4) + 34 * punchCurve;
      leftElbowY = 82 - 18 * punchCurve;
      leftX = -38 + 48 * punchCurve;
      leftY = 20 + 28 * punchCurve;
      leftScale = 0.72 + 1.18 * punchCurve;
      leftRot = 0.2 - 0.34 * punchCurve;
      leftGlow = '#F87171';
      drawLeftLast = true;
    } else {
      rightElbowX = shoulderSocketX + 4 - 34 * punchCurve;
      rightElbowY = 82 - 18 * punchCurve;
      rightX = 38 - 48 * punchCurve;
      rightY = 20 + 28 * punchCurve;
      rightScale = 0.72 + 1.18 * punchCurve;
      rightRot = -0.2 + 0.34 * punchCurve;
      rightGlow = '#F87171';
    }
  } else if (pose.anim === 'dodge') {
    leftElbowX = -(shoulderSocketX + 2) + pose.side * 16 * punchCurve;
    leftElbowY = 74 + 10 * punchCurve;
    leftX = -26 + pose.side * 22 * punchCurve;
    leftY = 18 + 14 * punchCurve;
    leftRot = 0.24;

    rightElbowX = shoulderSocketX + 2 + pose.side * 16 * punchCurve;
    rightElbowY = 74 + 10 * punchCurve;
    rightX = 26 + pose.side * 22 * punchCurve;
    rightY = 18 + 14 * punchCurve;
    rightRot = -0.24;
  } else if (pose.anim === 'hit') {
    leftElbowX = -(shoulderSocketX + 10);
    leftElbowY = 86;
    leftX = -60;
    leftY = 38;
    leftRot = -0.22;

    rightElbowX = shoulderSocketX + 10;
    rightElbowY = 86;
    rightX = 60;
    rightY = 38;
    rightRot = 0.22;
  } else if (pose.anim === 'win') {
    leftElbowX = -(shoulderSocketX + 14);
    leftElbowY = 16 - Math.sin(t * 7) * 3;
    leftX = -(shoulderSocketX + 6);
    leftY = -30 - Math.sin(t * 7) * 6;
    leftScale = 0.78;
    leftRot = -0.18;

    rightElbowX = shoulderSocketX + 14;
    rightElbowY = 16 - Math.cos(t * 7) * 3;
    rightX = shoulderSocketX + 6;
    rightY = -30 - Math.cos(t * 7) * 6;
    rightScale = 0.78;
    rightRot = 0.18;
  }

  const leftArmArgs = {
    dir: -1 as const,
    shoulderX: -shoulderSocketX,
    shoulderY: shoulderSocketY,
    elbowX: leftElbowX,
    elbowY: leftElbowY,
    gloveX: leftX,
    gloveY: leftY,
    gloveScale: leftScale,
    gloveRot: leftRot,
    gloveColor: opponent.glovesColor,
    glowColor: leftGlow,
    skin,
    isFemale,
    tier: opponent.tierLabel,
  };

  const rightArmArgs = {
    dir: 1 as const,
    shoulderX: shoulderSocketX,
    shoulderY: shoulderSocketY,
    elbowX: rightElbowX,
    elbowY: rightElbowY,
    gloveX: rightX,
    gloveY: rightY,
    gloveScale: rightScale,
    gloveRot: rightRot,
    gloveColor: opponent.glovesColor,
    glowColor: rightGlow,
    skin,
    isFemale,
    tier: opponent.tierLabel,
  };

  if (drawLeftLast) {
    drawOpponentArticulatedArm(ctx, rightArmArgs);
    drawOpponentArticulatedArm(ctx, leftArmArgs);
  } else {
    drawOpponentArticulatedArm(ctx, leftArmArgs);
    drawOpponentArticulatedArm(ctx, rightArmArgs);
  }

  ctx.restore();
}

/**
 * Desenha as duas luvas em PRIMEIRA PESSOA do jogador (canto inferior esquerdo e direito da câmera).
 */
function drawFirstPersonPlayerGloves(
  ctx: CanvasRenderingContext2D,
  opts: {
    pose: BoxerPoseState;
    skinTone: string;
    isGuarding: boolean;
    muscleFactor: number;
    t: number;
  }
) {
  const { pose, skinTone, isGuarding, muscleFactor, t } = opts;
  const progress = pose.animDur > 0 ? Math.min(1, pose.animTime / pose.animDur) : 0;
  const punchCurve = progress < 0.3 ? progress / 0.3 : Math.max(0, 1 - (progress - 0.3) / 0.7);

  const breathY = Math.sin(t * 3.8) * 3.5;
  const swayX = Math.cos(t * 2.1) * 3.0;

  let leftX = 86 + swayX;
  let leftY = 236 + breathY;
  let leftScale = 1.24;
  let leftRot = 0.24;
  let leftGlow: string | undefined;

  let rightX = LOGICAL_W - 86 + swayX;
  let rightY = 236 - breathY;
  let rightScale = 1.24;
  let rightRot = -0.24;
  let rightGlow: string | undefined;

  if (isGuarding || pose.anim === 'guard') {
    // Ambas as luvas sobem fechando a guarda bem na frente da câmera!
    leftX = 148;
    leftY = 178 + breathY * 0.4;
    leftScale = 1.42;
    leftRot = 0.08;
    leftGlow = 'rgba(96, 165, 250, 0.75)';

    rightX = LOGICAL_W - 148;
    rightY = 178 + breathY * 0.4;
    rightScale = 1.42;
    rightRot = -0.08;
    rightGlow = 'rgba(96, 165, 250, 0.75)';
  } else if (pose.anim === 'jab') {
    // Luva esquerda dispara reta para o centro da tela (rosto do oponente)
    leftX = 86 + 114 * punchCurve;
    leftY = 236 - 118 * punchCurve;
    leftScale = 1.24 - 0.38 * punchCurve;
    leftRot = 0.24 + 0.14 * punchCurve;
    leftGlow = punchCurve > 0.35 ? '#FDE047' : undefined;

    rightX = LOGICAL_W - 72;
    rightY = 248;
  } else if (pose.anim === 'cross') {
    // Direto pesado de direita indo direto no queixo do adversário
    rightX = LOGICAL_W - 86 - 122 * punchCurve;
    rightY = 236 - 122 * punchCurve;
    rightScale = 1.24 - 0.34 * punchCurve;
    rightRot = -0.24 - 0.18 * punchCurve;
    rightGlow = punchCurve > 0.3 ? '#F87171' : undefined;

    leftX = 64;
    leftY = 250;
  } else if (pose.anim === 'hook') {
    // Gancho Especial em arco largo cruzando a tela
    const arc = Math.sin(punchCurve * Math.PI);
    rightX = LOGICAL_W - 60 - 210 * punchCurve;
    rightY = 224 - 114 * punchCurve - arc * 26;
    rightScale = 1.32 - 0.28 * punchCurve;
    rightRot = -0.68 - 0.5 * punchCurve;
    rightGlow = '#FACC15';

    leftX = 56;
    leftY = 256;
  } else if (pose.anim === 'hit') {
    // Recuo das mãos ao tomar golpe
    leftX = 54;
    leftY = 262;
    rightX = LOGICAL_W - 54;
    rightY = 262;
  } else if (pose.anim === 'ko') {
    const drop = Math.min(1, progress * 1.4) * 95;
    leftY = 244 + drop;
    rightY = 244 + drop;
  } else if (pose.anim === 'win') {
    leftX = 96;
    leftY = 186 - Math.abs(Math.sin(t * 7)) * 18;
    rightX = LOGICAL_W - 96;
    rightY = 186 - Math.abs(Math.cos(t * 7)) * 18;
  }

  // Rastro de velocidade em 1ª pessoa
  if ((pose.anim === 'jab' || pose.anim === 'cross' || pose.anim === 'hook') && punchCurve > 0.35) {
    ctx.save();
    ctx.strokeStyle =
      pose.anim === 'hook'
        ? 'rgba(250, 204, 21, 0.55)'
        : pose.anim === 'cross'
        ? 'rgba(248, 113, 113, 0.45)'
        : 'rgba(253, 224, 71, 0.35)';
    ctx.lineWidth = pose.anim === 'hook' ? 14 : 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (pose.anim === 'jab') {
      ctx.moveTo(64, 250);
      ctx.lineTo(leftX, leftY);
    } else if (pose.anim === 'cross') {
      ctx.moveTo(LOGICAL_W - 64, 250);
      ctx.lineTo(rightX, rightY);
    } else {
      ctx.moveTo(LOGICAL_W - 24, 210);
      ctx.quadraticCurveTo(LOGICAL_W * 0.7, 130, rightX, rightY);
    }
    ctx.stroke();
    ctx.restore();
  }

  drawBoxingGlove3D(ctx, {
    x: leftX,
    y: leftY,
    scale: leftScale,
    rotation: leftRot,
    color: '#DC2626',
    side: -1,
    glowColor: leftGlow,
    showForearm: true,
    skinTone,
    muscleFactor,
  });

  drawBoxingGlove3D(ctx, {
    x: rightX,
    y: rightY,
    scale: rightScale,
    rotation: rightRot,
    color: '#DC2626',
    side: 1,
    glowColor: rightGlow,
    showForearm: true,
    skinTone,
    muscleFactor,
  });

  // Barreira azul translúcida quando em Guarda
  if (isGuarding || pose.anim === 'guard') {
    const shieldGrad = ctx.createRadialGradient(
      LOGICAL_W / 2,
      178,
      20,
      LOGICAL_W / 2,
      178,
      118
    );
    shieldGrad.addColorStop(0, 'rgba(96, 165, 250, 0.16)');
    shieldGrad.addColorStop(1, 'rgba(59, 130, 246, 0)');
    ctx.fillStyle = shieldGrad;
    ctx.fillRect(0, 80, LOGICAL_W, LOGICAL_H - 80);
  }
}

export const BoxingMinigameModal: React.FC<BoxingMinigameModalProps> = ({
  playerName,
  playerAvatar,
  playerAge,
  playerStrengthLevel,
  playerStrengthScore,
  isAdult,
  onComplete,
  onClose,
}) => {
  const muscleFactor =
    typeof playerStrengthScore === 'number'
      ? getArmMuscleFactor(playerStrengthScore)
      : getArmMuscleFactorForLevel(playerStrengthLevel);

  const [selectedOpponent, setSelectedOpponent] = useState<BoxingOpponent | null>(null);
  const [playerHp, setPlayerHp] = useState(100);
  const [playerGhostHp, setPlayerGhostHp] = useState(100);
  const [opponentHp, setOpponentHp] = useState(100);
  const [opponentGhostHp, setOpponentGhostHp] = useState(100);
  const [stamina, setStamina] = useState(100);
  const [combo, setCombo] = useState(0);
  const [specialCharge, setSpecialCharge] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_DURATION_SEC);
  const [outcome, setOutcome] = useState<BoxingMatchOutcome | null>(null);
  const bellPlayedRef = useRef(false);
  useEffect(() => {
    if (outcome && !bellPlayedRef.current) {
      bellPlayedRef.current = true;
      playBoxingBell();
    }
    if (!outcome) bellPlayedRef.current = false;
  }, [outcome]);
  const [telegraphing, setTelegraphing] = useState(false);
  const [guardActive, setGuardActive] = useState(false);
  const [guardCooldownPct, setGuardCooldownPct] = useState(0);
  const [punchBusy, setPunchBusy] = useState(false);
  const [guardBroken, setGuardBroken] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const oppHeadGroupRef = useRef<SVGGElement | null>(null);
  const oppHitFlashRef = useRef<SVGEllipseElement | null>(null);
  const oppKoStarsRef = useRef<SVGGElement | null>(null);

  const engineRef = useRef({
    running: false,
    playerHp: 100,
    playerMaxHp: 100,
    opponentHp: 100,
    opponentMaxHp: 100,
    stamina: 100,
    combo: 0,
    specialCharge: 0,
    punchesLanded: 0,
    dodgesCount: 0,
    timeLeft: ROUND_DURATION_SEC,
    guardUntil: 0,
    guardCooldownUntil: 0,
    guardBreakUntil: 0,
    wasGuardingPrev: false,
    playerCooldownUntil: 0,
    oppNextAttackAt: 0,
    oppTelegraphStartAt: 0,
    oppTelegraphUntil: 0,
    oppPendingStrike: false,
    oppStrikeSide: 1 as -1 | 1,
    hitstopUntil: 0,
    shakePower: 0,
    damageVignette: 0,
    cameraFlashPos: null as { x: number; y: number; life: number } | null,
    playerPose: { anim: 'idle', animTime: 0, animDur: 0.3, hitFlash: 0, side: 1 } as BoxerPoseState,
    oppPose: { anim: 'idle', animTime: 0, animDur: 0.3, hitFlash: 0, side: 1 } as BoxerPoseState,
    particles: Array.from({ length: PARTICLE_POOL_SIZE }, (): RingParticle => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.4,
      size: 3,
      color: '#FDE047',
      kind: 'spark',
    })),
    callouts: [] as FloatingCallout[],
    nextCalloutId: 1,
    opponent: BOXING_OPPONENTS[0],
  });

  const spawnBurst = useCallback(
    (x: number, y: number, count: number, color: string, kind: 'spark' | 'sweat' = 'spark') => {
      const pool = engineRef.current.particles;
      let spawned = 0;
      for (let i = 0; i < pool.length && spawned < count; i++) {
        const p = pool[i];
        if (!p.active) {
          const angle = Math.random() * Math.PI * 2;
          const speed = kind === 'sweat' ? 55 + Math.random() * 95 : 85 + Math.random() * 155;
          p.active = true;
          p.x = x;
          p.y = y;
          p.vx = Math.cos(angle) * speed;
          p.vy = Math.sin(angle) * speed - (kind === 'sweat' ? 55 : 22);
          p.life = 0;
          p.maxLife = kind === 'sweat' ? 0.55 + Math.random() * 0.25 : 0.28 + Math.random() * 0.22;
          p.size = kind === 'sweat' ? 2.4 + Math.random() * 2.2 : 2.6 + Math.random() * 3.2;
          p.color = color;
          p.kind = kind;
          spawned++;
        }
      }
    },
    []
  );

  const pushCallout = useCallback((text: string, x: number, y: number, color: string) => {
    const e = engineRef.current;
    e.callouts.push({
      id: e.nextCalloutId++,
      text,
      x,
      y,
      color,
      age: 0,
      maxAge: 0.85,
    });
    if (e.callouts.length > 6) e.callouts.shift();
  }, []);

  const finishFight = useCallback(
    (finalPlayerHp: number, finalOppHp: number) => {
      const e = engineRef.current;
      if (!e.running) return;
      e.running = false;
      const clampedP = Math.max(0, Math.round(finalPlayerHp));
      const clampedO = Math.max(0, Math.round(finalOppHp));
      e.playerHp = clampedP;
      e.opponentHp = clampedO;
      setPlayerHp(clampedP);
      setOpponentHp(clampedO);
      setTelegraphing(false);

      if (clampedO <= 0) {
        e.oppPose = { anim: 'ko', animTime: 0, animDur: 0.9, hitFlash: 1, side: 1 };
        e.playerPose = { anim: 'win', animTime: 0, animDur: 2, hitFlash: 0, side: 1 };
      } else if (clampedP <= 0) {
        e.playerPose = { anim: 'ko', animTime: 0, animDur: 0.9, hitFlash: 1, side: 1 };
        e.oppPose = { anim: 'win', animTime: 0, animDur: 2, hitFlash: 0, side: 1 };
      }

      const res = summarizeBoxingMatch({
        opponent: e.opponent,
        playerHpLeft: clampedP,
        opponentHpLeft: clampedO,
        punchesLanded: e.punchesLanded,
        dodgesCount: e.dodgesCount,
        isAdult,
      });
      if (res.won) playSuccess();
      else playError();
      setOutcome(res);
    },
    [isAdult]
  );

  const startFight = useCallback(
    (opp: BoxingOpponent) => {
      // Sino real no início da luta, e de novo no final ganhando ou perdendo.
      playBoxingBell();
      const maxPlayerHp = 100 + Math.max(0, playerStrengthLevel - 1) * 12;
      const now = performance.now();
      const e = engineRef.current;
      e.running = true;
      e.opponent = opp;
      e.playerHp = maxPlayerHp;
      e.playerMaxHp = maxPlayerHp;
      e.opponentHp = opp.maxHp;
      e.opponentMaxHp = opp.maxHp;
      e.stamina = 100;
      e.combo = 0;
      e.specialCharge = 0;
      e.punchesLanded = 0;
      e.dodgesCount = 0;
      e.timeLeft = ROUND_DURATION_SEC;
      e.guardUntil = 0;
      e.guardCooldownUntil = 0;
      e.guardBreakUntil = 0;
      e.wasGuardingPrev = false;
      e.playerCooldownUntil = 0;
      e.oppNextAttackAt = now + 1150;
      e.oppTelegraphStartAt = 0;
      e.oppTelegraphUntil = 0;
      e.oppPendingStrike = false;
      e.oppStrikeSide = 1;
      e.hitstopUntil = 0;
      e.shakePower = 0;
      e.damageVignette = 0;
      e.playerPose = { anim: 'idle', animTime: 0, animDur: 0.3, hitFlash: 0, side: 1 };
      e.oppPose = { anim: 'idle', animTime: 0, animDur: 0.3, hitFlash: 0, side: 1 };
      e.callouts = [];
      e.particles.forEach((p) => {
        p.active = false;
      });

      setSelectedOpponent(opp);
      setPlayerHp(maxPlayerHp);
      setPlayerGhostHp(maxPlayerHp);
      setOpponentHp(opp.maxHp);
      setOpponentGhostHp(opp.maxHp);
      setStamina(100);
      setCombo(0);
      setSpecialCharge(0);
      setTimeLeft(ROUND_DURATION_SEC);
      setTelegraphing(false);
      setGuardActive(false);
      setGuardCooldownPct(0);
      setPunchBusy(false);
      setGuardBroken(false);
      setOutcome(null);
    },
    [playerStrengthLevel]
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setPlayerGhostHp((g) => (g > playerHp ? Math.max(playerHp, g - 2.2) : playerHp));
      setOpponentGhostHp((g) => (g > opponentHp ? Math.max(opponentHp, g - 2.4) : opponentHp));
    }, 35);
    return () => window.clearInterval(id);
  }, [playerHp, opponentHp]);

  const handlePlayerPunch = useCallback(
    (kind: 'jab' | 'cross' | 'hook') => {
      const e = engineRef.current;
      if (!e.running) return;
      const now = performance.now();
      const check = canThrowBoxingPunch({
        kind,
        now,
        stamina: e.stamina,
        specialCharge: e.specialCharge,
        playerCooldownUntil: e.playerCooldownUntil,
        guardUntil: e.guardUntil,
        guardBreakUntil: e.guardBreakUntil,
        playerAnim: e.playerPose.anim,
      });
      if (!check.allowed) {
        if (check.reason === 'stamina') {
          playError();
          pushCallout('SEM FÔLEGO!', LOGICAL_W / 2, 194, '#F59E0B');
        } else if (check.reason === 'special') {
          playError();
        }
        return;
      }

      e.stamina = Math.max(0, e.stamina - check.cost);
      setStamina(Math.round(e.stamina));
      const cd = BOXING_PUNCH_COOLDOWN_MS[kind];
      e.playerCooldownUntil = now + cd;
      setPunchBusy(true);
      const hitSide: -1 | 1 = kind === 'jab' ? 1 : -1;
      e.playerPose = {
        anim: kind,
        animTime: 0,
        animDur: kind === 'jab' ? 0.28 : kind === 'cross' ? 0.4 : 0.48,
        hitFlash: 0,
        side: hitSide,
      };

      const isCounter = e.oppPendingStrike && now < e.oppTelegraphUntil;
      const baseDmg =
        (kind === 'jab' ? 8 : kind === 'cross' ? 16 : 28) +
        Math.max(0, playerStrengthLevel - 1) * 2.5;
      const comboMult = 1 + Math.min(0.35, e.combo * 0.06);
      const impactX = LOGICAL_W / 2 + hitSide * 10;
      const impactY = 112;

      // Balance wind-up counter defense fairly by opponent difficulty
      const isPro = e.opponent.tierLabel === 'Profissional';
      const telegraphProgress = isCounter
        ? Math.max(
            0,
            Math.min(
              1,
              (now - e.oppTelegraphStartAt) / Math.max(1, e.oppTelegraphUntil - e.oppTelegraphStartAt)
            )
          )
        : 0;
      const telegraphDef = isCounter
        ? resolveBoxingTelegraphDefense({
            tierLabel: e.opponent.tierLabel,
            baseDodge: e.opponent.dodgeChance ?? 0.1,
            baseBlock: e.opponent.blockChance ?? 0.1,
            punchKind: kind,
            telegraphProgress,
          })
        : null;
      const dodgeMult = kind === 'jab' ? 0.92 : kind === 'hook' ? 0.65 : 1.05;
      const effectiveDodge = telegraphDef
        ? telegraphDef.dodgeChance
        : isPro
        ? 0.5
        : Math.min(0.62, (e.opponent.dodgeChance ?? 0.1) * dodgeMult);
      const effectiveBlock = telegraphDef
        ? telegraphDef.blockChance
        : (e.opponent.blockChance ?? 0.1) * (kind === 'hook' ? 0.4 : 1);
      const roll = Math.random();

      if (e.oppPose.anim !== 'ko' && roll < effectiveDodge) {
        e.combo = 0;
        setCombo(0);
        if (kind === 'hook') {
          e.specialCharge = 25;
          setSpecialCharge(25);
        }

        if (isPro) {
          // Visible dodge followed by a clearly telegraphed counter-punch (gives player reaction time to guard!)
          const counterSide: -1 | 1 = hitSide === 1 ? -1 : 1;
          e.oppPose = {
            anim: 'dodge',
            animTime: 0,
            animDur: 0.28,
            hitFlash: 0,
            side: counterSide,
          };
          if (!e.oppPendingStrike) {
            e.oppPendingStrike = true;
            e.oppTelegraphStartAt = now;
            e.oppTelegraphUntil = now + Math.max(540, Math.round((e.opponent.telegraphMs ?? 680) * 0.85));
            e.oppStrikeSide = counterSide;
            e.oppNextAttackAt = Math.max(e.oppNextAttackAt, e.oppTelegraphUntil + 420);
            setTelegraphing(true);
            pushCallout('ESQUIVOU! CONTRA-ATAQUE!', impactX, impactY - 30, '#FBBF24');
          } else {
            pushCallout('ESQUIVOU!', impactX, impactY - 30, '#38BDF8');
          }
          playUiClick();
        } else {
          e.oppPose = {
            anim: 'dodge',
            animTime: 0,
            animDur: 0.34,
            hitFlash: 0,
            side: hitSide === 1 ? -1 : 1,
          };
          pushCallout('ESQUIVOU!', impactX, impactY - 30, '#38BDF8');
          playUiClick();
        }
        return;
      }

      const wasBlocked = e.oppPose.anim !== 'ko' && roll < effectiveDodge + effectiveBlock;
      const counterInterrupted = Boolean(
        isCounter && !wasBlocked && telegraphDef?.canCancelStrike
      );
      const finalDmg = Math.max(
        2,
        Math.round(
          baseDmg *
            comboMult *
            (counterInterrupted ? 1.4 : isCounter ? 1.15 : 1) *
            (wasBlocked ? 0.32 : 1)
        )
      );

      if (kind === 'hook') {
        e.specialCharge = 0;
        setSpecialCharge(0);
      } else {
        e.specialCharge = Math.min(
          100,
          e.specialCharge + (counterInterrupted ? 28 : kind === 'cross' ? 24 : 15)
        );
        setSpecialCharge(Math.round(e.specialCharge));
      }

      if (!wasBlocked) {
        e.punchesLanded += 1;
        e.combo += 1;
        setCombo(e.combo);
      }

      if (counterInterrupted) {
        e.oppPendingStrike = false;
        e.oppNextAttackAt = now + e.opponent.speedMs + 420;
        setTelegraphing(false);
      }

      e.opponentHp = Math.max(0, e.opponentHp - finalDmg);
      setOpponentHp(Math.round(e.opponentHp));
      e.oppPose = {
        anim: wasBlocked ? 'guard' : 'hit',
        animTime: 0,
        animDur: wasBlocked ? 0.24 : 0.32,
        hitFlash: wasBlocked ? 0.35 : 1,
        side: hitSide,
      };

      e.hitstopUntil = now + (kind === 'hook' || isCounter ? 75 : kind === 'cross' ? 45 : 22);
      e.shakePower = kind === 'hook' ? 9.5 : isCounter ? 7.5 : kind === 'cross' ? 5.5 : 3;
      if (kind === 'hook' || isCounter) {
        e.cameraFlashPos = {
          x: 50 + Math.random() * (LOGICAL_W - 100),
          y: 26 + Math.random() * 54,
          life: 0.25,
        };
      }

      spawnBurst(
        impactX,
        impactY,
        wasBlocked ? 7 : kind === 'hook' ? 18 : 10,
        wasBlocked ? '#94A3B8' : kind === 'hook' ? '#FACC15' : '#FDE68A',
        'spark'
      );
      if (!wasBlocked) {
        spawnBurst(impactX, impactY - 8, kind === 'jab' ? 5 : 9, '#E0F2FE', 'sweat');
        if (kind !== 'jab' || e.opponentHp / e.opponentMaxHp < 0.65) {
          spawnBurst(impactX, impactY - 4, kind === 'hook' ? 8 : 4, '#991B1B', 'sweat');
        }
      }

      if (e.opponentHp <= 0) {
        e.callouts = [];
        pushCallout('NOCAUTE!', LOGICAL_W / 2, 42, '#FACC15');
        pushCallout(
          isCounter ? `CONTRA-ATAQUE! -${finalDmg}` : `-${finalDmg}`,
          LOGICAL_W / 2,
          62,
          '#F8FAFC'
        );
        finishFight(e.playerHp, 0);
      } else {
        pushCallout(
          wasBlocked
            ? `BLOQUEADO -${finalDmg}`
            : counterInterrupted
            ? `CONTRA-ATAQUE! -${finalDmg}`
            : isCounter
            ? `TROCA! -${finalDmg}`
            : kind === 'hook'
            ? `GANCHO BRUTAL! -${finalDmg}`
            : `-${finalDmg}`,
          impactX,
          impactY - 34,
          wasBlocked ? '#CBD5E1' : counterInterrupted || kind === 'hook' ? '#FACC15' : '#F8FAFC'
        );
      }

      playUiClick();
    },
    [finishFight, playerStrengthLevel, pushCallout, spawnBurst]
  );

  const handlePlayerGuard = useCallback(() => {
    const e = engineRef.current;
    if (!e.running) return;
    const now = performance.now();
    const check = canActivateBoxingGuard({
      now,
      stamina: e.stamina,
      playerCooldownUntil: e.playerCooldownUntil,
      guardUntil: e.guardUntil,
      guardCooldownUntil: e.guardCooldownUntil,
      guardBreakUntil: e.guardBreakUntil,
      playerAnim: e.playerPose.anim,
    });
    if (!check.allowed) {
      if (check.reason === 'stamina') {
        playError();
        pushCallout('SEM FÔLEGO!', LOGICAL_W / 2, 194, '#F59E0B');
      }
      return;
    }

    e.stamina = Math.max(0, e.stamina - check.cost);
    setStamina(Math.round(e.stamina));
    e.guardUntil = now + BOXING_GUARD_DURATION_MS;
    e.wasGuardingPrev = true;
    e.playerPose = {
      anim: 'guard',
      animTime: 0,
      animDur: BOXING_GUARD_DURATION_MS / 1000,
      hitFlash: 0,
      side: 1,
    };
    setGuardActive(true);
    playUiClick();
  }, [pushCallout]);

  useEffect(() => {
    if (!selectedOpponent || outcome) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.repeat) return;
      const k = ev.key.toLowerCase();
      if (k === 'j' || k === 'a') handlePlayerPunch('jab');
      else if (k === 'k' || k === 's') handlePlayerPunch('cross');
      else if (k === 'l' || k === 'd') handlePlayerPunch('hook');
      else if (k === ' ' || k === 'shift') {
        ev.preventDefault();
        handlePlayerGuard();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedOpponent, outcome, handlePlayerPunch, handlePlayerGuard]);

  // 60 FPS First-Person Boxing Render + Fight Simulation Loop
  useEffect(() => {
    if (!selectedOpponent) return;
    let rafId = 0;
    let lastTs = performance.now();
    let lastSecSent = ROUND_DURATION_SEC;

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const e = engineRef.current;

      const inHitstop = now < e.hitstopUntil;
      const dt = inHitstop ? rawDt * 0.12 : rawDt;

      if (e.running) {
        const isGuardingNow = now < e.guardUntil;
        // Quando a guarda termina naturalmente, aplica cooldown para impedir spam infinito de defesa
        if (e.wasGuardingPrev && !isGuardingNow) {
          e.wasGuardingPrev = false;
          e.guardCooldownUntil = Math.max(e.guardCooldownUntil, now + BOXING_GUARD_COOLDOWN_MS);
          setGuardActive(false);
        }

        if (isGuardingNow) {
          // Segurar/manter guarda drena fôlego em vez de regenerar!
          e.stamina = Math.max(0, e.stamina - BOXING_GUARD_DRAIN_PER_SEC * dt);
          if (e.stamina <= 0) {
            e.guardUntil = 0;
            e.wasGuardingPrev = false;
            e.guardCooldownUntil = now + BOXING_GUARD_COOLDOWN_MS + 250;
            e.playerPose = { anim: 'idle', animTime: 0, animDur: 0.2, hitFlash: 0, side: 1 };
            setGuardActive(false);
            pushCallout('GUARDA CANSADA!', LOGICAL_W / 2, 188, '#F59E0B');
          }
        } else {
          e.stamina = Math.min(100, e.stamina + BOXING_STAMINA_REGEN_PER_SEC * dt);
        }

        setStamina((prev) =>
          Math.abs(prev - e.stamina) >= 2 || (e.stamina >= 100 && prev < 100) || (e.stamina <= 0 && prev > 0)
            ? Math.round(e.stamina)
            : prev
        );

        const nextCooldownRem = Math.max(0, e.guardCooldownUntil - now);
        const nextCooldownPct = Math.round((nextCooldownRem / BOXING_GUARD_COOLDOWN_MS) * 100);
        setGuardCooldownPct((prev) => (Math.abs(prev - nextCooldownPct) >= 5 || (nextCooldownPct === 0 && prev !== 0) ? nextCooldownPct : prev));

        const nextPunchBusy = now < e.playerCooldownUntil || e.playerPose.anim === 'jab' || e.playerPose.anim === 'cross' || e.playerPose.anim === 'hook' || e.playerPose.anim === 'hit' || now < e.guardBreakUntil;
        setPunchBusy((prev) => (prev !== nextPunchBusy ? nextPunchBusy : prev));

        const nextGuardBroken = now < e.guardBreakUntil;
        setGuardBroken((prev) => (prev !== nextGuardBroken ? nextGuardBroken : prev));

        e.timeLeft = Math.max(0, e.timeLeft - dt);
        const ceilSec = Math.ceil(e.timeLeft);
        if (ceilSec !== lastSecSent) {
          lastSecSent = ceilSec;
          setTimeLeft(ceilSec);
        }
        if (e.timeLeft <= 0) {
          finishFight(e.playerHp, e.opponentHp);
        } else if (!e.oppPendingStrike && now >= e.oppNextAttackAt) {
          e.oppPendingStrike = true;
          e.oppTelegraphStartAt = now;
          e.oppTelegraphUntil = now + (e.opponent.telegraphMs ?? 560);
          e.oppStrikeSide = Math.random() < 0.5 ? -1 : 1;
          setTelegraphing(true);
        } else if (e.oppPendingStrike && now >= e.oppTelegraphUntil) {
          e.oppPendingStrike = false;
          setTelegraphing(false);
          const oppAttackKind = Math.random() < 0.45 ? 'jab' : 'cross';
          e.oppPose = {
            anim: oppAttackKind,
            animTime: 0,
            animDur: 0.34,
            hitFlash: 0,
            side: e.oppStrikeSide,
          };

          const guarded = now < e.guardUntil;
          if (guarded) {
            const blockRes = resolveBoxingGuardHit({
              attackPower: e.opponent.attackPower,
              stamina: e.stamina,
            });
            e.stamina = blockRes.nextStamina;
            setStamina(Math.round(e.stamina));
            e.guardUntil = 0;
            e.wasGuardingPrev = false;
            e.guardCooldownUntil = now + BOXING_GUARD_COOLDOWN_MS + (blockRes.broken ? 400 : 0);
            setGuardActive(false);

            e.playerHp = Math.max(0, Math.round(e.playerHp) - blockRes.damage);
            setPlayerHp(e.playerHp);

            if (blockRes.broken) {
              e.combo = 0;
              setCombo(0);
              e.guardBreakUntil = now + BOXING_GUARD_BREAK_STUN_MS;
              e.playerPose = { anim: 'hit', animTime: 0, animDur: 0.48, hitFlash: 1, side: e.oppStrikeSide };
              e.hitstopUntil = now + 65;
              e.shakePower = 9.0;
              e.damageVignette = 0.85;
              spawnBurst(LOGICAL_W / 2, 174, 16, '#F59E0B', 'spark');
              pushCallout(e.playerHp <= 0 ? 'NOCAUTEADO!' : `QUEBRA DE GUARDA! -${blockRes.damage}`, LOGICAL_W / 2, 148, '#F59E0B');
              playError();
            } else {
              e.dodgesCount += 1;
              e.specialCharge = Math.min(100, e.specialCharge + blockRes.specialGain);
              setSpecialCharge(Math.round(e.specialCharge));
              e.shakePower = 3.8;
              spawnBurst(LOGICAL_W / 2, 168, 12, '#60A5FA', 'spark');
              pushCallout(e.playerHp <= 0 ? 'NOCAUTEADO!' : `BLOQUEADO -${blockRes.damage}`, LOGICAL_W / 2, 146, e.playerHp <= 0 ? '#EF4444' : '#60A5FA');
              playUiClick();
            }

            if (e.playerHp <= 0) {
              playError();
              finishFight(0, e.opponentHp);
            }
          } else {
            const dmg = Math.round(e.opponent.attackPower);
            // Guarantee exact integer HP so the player always loses at 0 HP on knockout
            e.playerHp = Math.max(0, Math.round(e.playerHp) - dmg);
            e.combo = 0;
            setPlayerHp(e.playerHp);
            setCombo(0);
            e.playerPose = { anim: 'hit', animTime: 0, animDur: 0.34, hitFlash: 1, side: e.oppStrikeSide };
            e.hitstopUntil = now + 55;
            e.shakePower = 8.5;
            e.damageVignette = 0.72;
            spawnBurst(LOGICAL_W / 2, 174, 14, '#F87171', 'spark');
            spawnBurst(LOGICAL_W / 2, 178, 5, '#991B1B', 'sweat');
            pushCallout(`-${dmg}`, LOGICAL_W / 2, 160, '#FCA5A5');
            playError();

            if (e.playerHp <= 0) {
              pushCallout('NOCAUTEADO!', LOGICAL_W / 2, 84, '#EF4444');
              finishFight(0, e.opponentHp);
            }
          }

          e.oppNextAttackAt = now + e.opponent.speedMs + 240 + Math.random() * 440;
        }
      }

      const stepPose = (pose: BoxerPoseState) => {
        pose.hitFlash = Math.max(0, pose.hitFlash - rawDt * 3.4);
        if (pose.anim !== 'idle' && pose.anim !== 'ko' && pose.anim !== 'win') {
          pose.animTime += dt;
          if (pose.animTime >= pose.animDur) {
            pose.anim = 'idle';
            pose.animTime = 0;
          }
        } else if (pose.anim === 'ko') {
          pose.animTime = Math.min(pose.animDur, pose.animTime + rawDt);
        }
      };
      stepPose(e.playerPose);
      stepPose(e.oppPose);

      for (let i = 0; i < e.particles.length; i++) {
        const p = e.particles[i];
        if (!p.active) continue;
        p.life += rawDt;
        if (p.life >= p.maxLife) {
          p.active = false;
          continue;
        }
        p.x += p.vx * rawDt;
        p.y += p.vy * rawDt;
        p.vy += (p.kind === 'sweat' ? 320 : 180) * rawDt;
      }

      for (let i = e.callouts.length - 1; i >= 0; i--) {
        const c = e.callouts[i];
        c.age += rawDt;
        c.y -= 28 * rawDt;
        if (c.age >= c.maxAge) e.callouts.splice(i, 1);
      }

      e.shakePower = Math.max(0, e.shakePower - rawDt * 24);
      e.damageVignette = Math.max(0, e.damageVignette - rawDt * 1.9);
      if (e.cameraFlashPos) {
        e.cameraFlashPos.life -= rawDt;
        if (e.cameraFlashPos.life <= 0) e.cameraFlashPos = null;
      }

      // --- DRAW FIRST-PERSON BOXING POV ARENA (3-LAYER: Back Torso + Profile Face SVG + Front Gloves) ---
      const canvas = canvasRef.current;
      const fgCanvas = fgCanvasRef.current;
      if (canvas) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const targetW = Math.round(LOGICAL_W * dpr);
        const targetH = Math.round(LOGICAL_H * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        if (fgCanvas && (fgCanvas.width !== targetW || fgCanvas.height !== targetH)) {
          fgCanvas.width = targetW;
          fgCanvas.height = targetH;
        }

        const shakeX = e.shakePower > 0.2 ? (Math.random() - 0.5) * e.shakePower * 2.0 : 0;
        const shakeY = e.shakePower > 0.2 ? (Math.random() - 0.5) * e.shakePower * 1.6 : 0;
        const tSec = now / 1000;

        const telegraphProgress =
          e.oppPendingStrike && e.oppTelegraphUntil > e.oppTelegraphStartAt
            ? Math.max(
                0,
                Math.min(
                  1,
                  (now - e.oppTelegraphStartAt) / (e.oppTelegraphUntil - e.oppTelegraphStartAt)
                )
              )
            : 0;

        const kin = computeOpponentKinematics({
          pose: e.oppPose,
          telegraphing: e.oppPendingStrike && e.running,
          telegraphProgress,
          telegraphSide: e.oppStrikeSide,
          t: tSec,
        });

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);
          if (shakeX !== 0 || shakeY !== 0) ctx.translate(shakeX, shakeY);

          const bgGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
          bgGrad.addColorStop(0, '#06070B');
          bgGrad.addColorStop(0.58, '#141521');
          bgGrad.addColorStop(1, '#090A0F');
          ctx.fillStyle = bgGrad;
          ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

          for (let i = 0; i < 12; i++) {
            const bx = 26 + i * 34;
            const by = 30 + ((i * 19) % 34);
            ctx.fillStyle = i % 3 === 0 ? 'rgba(212, 175, 55, 0.14)' : 'rgba(255, 255, 255, 0.08)';
            ctx.beginPath();
            ctx.arc(bx, by, 5 + (i % 3) * 2.5, 0, Math.PI * 2);
            ctx.fill();
          }

          const drawBeam = (topX: number, spread: number, color: string) => {
            const beamGrad = ctx.createLinearGradient(topX, 0, topX, LOGICAL_H * 0.9);
            beamGrad.addColorStop(0, color);
            beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = beamGrad;
            ctx.beginPath();
            ctx.moveTo(topX - 18, 0);
            ctx.lineTo(topX + 18, 0);
            ctx.lineTo(topX + spread, LOGICAL_H * 0.9);
            ctx.lineTo(topX - spread, LOGICAL_H * 0.9);
            ctx.closePath();
            ctx.fill();
          };
          drawBeam(LOGICAL_W / 2, 148, 'rgba(255, 248, 224, 0.14)');
          drawBeam(88, 92, 'rgba(212, 175, 55, 0.11)');
          drawBeam(LOGICAL_W - 88, 92, 'rgba(185, 28, 28, 0.11)');

          ctx.fillStyle = '#0D0E16';
          for (let gx = 8; gx < LOGICAL_W; gx += 20) {
            const bounce = Math.sin(tSec * 2.1 + gx * 0.22) * 1.4;
            ctx.beginPath();
            ctx.arc(gx, 118 + bounce, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(gx, 132 + bounce, 11, 8, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          if (e.cameraFlashPos) {
            const fl = e.cameraFlashPos;
            const alpha = Math.min(1, fl.life / 0.25);
            const rGrad = ctx.createRadialGradient(fl.x, fl.y, 1, fl.x, fl.y, 38);
            rGrad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
            rGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = rGrad;
            ctx.beginPath();
            ctx.arc(fl.x, fl.y, 38, 0, Math.PI * 2);
            ctx.fill();
          }

          const ropeYs = [126, 156, 186];
          ropeYs.forEach((ry, idx) => {
            ctx.strokeStyle = idx === 1 ? 'rgba(212, 175, 55, 0.72)' : 'rgba(200, 196, 188, 0.52)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(0, ry);
            ctx.lineTo(LOGICAL_W, ry);
            ctx.stroke();
          });
          ctx.fillStyle = '#991B1B';
          ctx.fillRect(4, 112, 14, 92);
          ctx.fillStyle = '#1D4ED8';
          ctx.fillRect(LOGICAL_W - 18, 112, 14, 92);

          const floorGrad = ctx.createLinearGradient(0, 198, 0, LOGICAL_H);
          floorGrad.addColorStop(0, '#1E202C');
          floorGrad.addColorStop(1, '#101118');
          ctx.fillStyle = floorGrad;
          ctx.fillRect(0, 198, LOGICAL_W, LOGICAL_H - 198);

          if (e.oppPendingStrike && e.running) {
            const pulse = 0.45 + Math.sin(tSec * 30) * 0.35;
            ctx.strokeStyle = `rgba(239, 68, 68, ${pulse})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(LOGICAL_W / 2, 94, 58 + pulse * 8, 0, Math.PI * 2);
            ctx.stroke();
          }

          drawRealisticOpponentTorso(ctx, {
            opponent: e.opponent,
            pose: e.oppPose,
            kin,
            t: tSec,
          });

          ctx.restore();
        }

        // CAMADA 2: Rosto exato do perfil (Stylized3DHeadContent SVG) sincronizado com o pescoço em 60fps
        const headG = oppHeadGroupRef.current;
        if (headG) {
          const deg = (kin.headRotate * 180) / Math.PI;
          headG.setAttribute(
            'transform',
            `translate(${(kin.headX + shakeX).toFixed(2)}, ${(kin.headY + shakeY).toFixed(2)}) rotate(${deg.toFixed(2)}) scale(${kin.bustScale.toFixed(3)})`
          );
        }
        if (oppHitFlashRef.current) {
          const flashOpacity = e.oppPose.hitFlash > 0.04 ? Math.min(0.45, e.oppPose.hitFlash * 0.52) : 0;
          oppHitFlashRef.current.setAttribute('opacity', flashOpacity.toFixed(3));
        }
        if (oppKoStarsRef.current) {
          if (e.oppPose.anim === 'ko') {
            oppKoStarsRef.current.setAttribute('opacity', '1');
            oppKoStarsRef.current.setAttribute(
              'transform',
              `translate(${(Math.cos(tSec * 5) * 6).toFixed(1)}, 0)`
            );
          } else {
            oppKoStarsRef.current.setAttribute('opacity', '0');
          }
        }

        // CAMADA 3: Canvas frontal com luvas do adversário, partículas, luvas do jogador e callouts
        const fgCtx = fgCanvas?.getContext('2d');
        if (fgCtx) {
          fgCtx.save();
          fgCtx.clearRect(0, 0, targetW, targetH);
          fgCtx.scale(dpr, dpr);
          if (shakeX !== 0 || shakeY !== 0) fgCtx.translate(shakeX, shakeY);

          drawOpponentGlovesOverlay(fgCtx, {
            opponent: e.opponent,
            pose: e.oppPose,
            kin,
            telegraphing: e.oppPendingStrike && e.running,
            telegraphProgress,
            telegraphSide: e.oppStrikeSide,
            t: tSec,
          });

          for (let i = 0; i < e.particles.length; i++) {
            const p = e.particles[i];
            if (!p.active) continue;
            const alpha = Math.max(0, 1 - p.life / p.maxLife);
            fgCtx.globalAlpha = alpha;
            fgCtx.fillStyle = p.color;
            fgCtx.beginPath();
            fgCtx.arc(p.x, p.y, p.size * (p.kind === 'spark' ? alpha : 1), 0, Math.PI * 2);
            fgCtx.fill();
          }
          fgCtx.globalAlpha = 1;

          drawFirstPersonPlayerGloves(fgCtx, {
            pose: e.playerPose,
            skinTone: playerAvatar.skinTone || '#C9976B',
            isGuarding: now < e.guardUntil && e.running,
            muscleFactor,
            t: tSec,
          });

          if (e.damageVignette > 0.02) {
            const vig = fgCtx.createRadialGradient(
              LOGICAL_W / 2,
              LOGICAL_H / 2,
              65,
              LOGICAL_W / 2,
              LOGICAL_H / 2,
              LOGICAL_W * 0.65
            );
            vig.addColorStop(0, 'rgba(220, 38, 38, 0)');
            vig.addColorStop(1, `rgba(220, 38, 38, ${e.damageVignette * 0.62})`);
            fgCtx.fillStyle = vig;
            fgCtx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
          }

          fgCtx.textAlign = 'center';
          fgCtx.font = '800 13px ui-monospace, SFMono-Regular, monospace';
          for (const c of e.callouts) {
            const alpha = Math.max(0, 1 - c.age / c.maxAge);
            fgCtx.globalAlpha = alpha;
            fgCtx.fillStyle = '#09090B';
            fgCtx.fillText(c.text, c.x + 1.5, c.y + 1.5);
            fgCtx.fillStyle = c.color;
            fgCtx.fillText(c.text, c.x, c.y);
          }
          fgCtx.globalAlpha = 1;

          fgCtx.restore();
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [selectedOpponent, playerAvatar, muscleFactor, finishFight, pushCallout, spawnBurst]);

  const playerMaxHp = engineRef.current.playerMaxHp || 100;
  const oppMaxHp = selectedOpponent?.maxHp || 100;
  const playerHpPct = Math.max(0, Math.min(100, (playerHp / playerMaxHp) * 100));
  const playerGhostPct = Math.max(0, Math.min(100, (playerGhostHp / playerMaxHp) * 100));
  const oppHpPct = Math.max(0, Math.min(100, (opponentHp / oppMaxHp) * 100));
  const oppGhostPct = Math.max(0, Math.min(100, (opponentGhostHp / oppMaxHp) * 100));

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="boxing-minigame-title"
      data-testid="boxing-minigame-modal"
      className="fixed inset-0 z-[80] bg-black/90 flex items-center justify-center p-2 sm:p-4"
    >
      <div className="animate-modal-pop w-full max-w-[min(96vw,468px)] rounded-2xl border border-[#D4AF37]/45 noir-surface p-3 sm:p-4 shadow-2xl space-y-2.5">
        {/* Cabeçalho */}
        <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-2">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#D4AF37] uppercase tracking-wider">
              <Swords className="w-3.5 h-3.5 shrink-0" />
              <span>Clube de Boxe · Visão em Primeira Pessoa</span>
            </div>
            <h3
              id="boxing-minigame-title"
              className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] leading-tight mt-0.5 break-words"
            >
              {selectedOpponent ? `Combate contra ${selectedOpponent.name}` : 'Escolha seu Adversário no Ringue'}
            </h3>
          </div>
        </div>

        {/* Tela 1: Seleção de Adversário */}
        {!selectedOpponent && (
          <div className="space-y-2">
            <p className="text-[11px] text-[#B5B0A8] leading-snug">
              Encare seu rival cara a cara em primeira pessoa. Defenda os golpes telegrafados em vermelho para carregar o Gancho Especial.
            </p>
            <div className="space-y-2">
              {BOXING_OPPONENTS.map((opp) => (
                <button
                  key={opp.id}
                  type="button"
                  data-testid={`boxing-select-${opp.id}`}
                  onClick={() => startFight(opp)}
                  className="btn-tactile w-full text-left p-2.5 sm:p-3 rounded-xl border border-white/10 bg-[#17171E] hover:border-[#D4AF37]/60 hover:bg-[#1E1C16] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <AvatarPortrait
                      avatar={opp.avatar}
                      age={28}
                      size={44}
                      className="shrink-0 ring-1 ring-[#D4AF37]/35"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-xs sm:text-sm font-bold text-[#F4F1EA] break-words">
                          {opp.name}
                        </span>
                        <span className="text-[10px] font-mono-num text-[#D4AF37] font-semibold shrink-0">
                          {opp.tierLabel}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#9C978E] mt-0.5">{opp.nickname}</div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1 text-[10px] font-mono-num text-[#B5B0A8]">
                        <span>Vida {opp.maxHp}</span>
                        <span>Ataque {opp.attackPower}</span>
                        <span className="text-emerald-400">
                          Bolsa ${isAdult ? opp.cashPrize : Math.round(opp.cashPrize * 0.25)}
                        </span>
                        <span className="text-[#D4AF37]">+{opp.strengthBonus} Força</span>
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
            <button
              type="button"
              data-testid="boxing-cancel-btn"
              onClick={onClose}
              className="btn-tactile w-full py-2 rounded-xl border border-white/12 bg-[#1A1A22] hover:bg-[#23232D] text-xs font-semibold text-[#C5C0B8] cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        )}

        {/* Tela 2: Combate em 1ª Pessoa */}
        {selectedOpponent && (
          <div className="space-y-2">
            {/* HUD de Combate */}
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <AvatarPortrait
                  avatar={playerAvatar}
                  age={playerAge}
                  size={34}
                  className="shrink-0 ring-1 ring-red-500/60"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-1 text-[10px]">
                    <span className="font-semibold text-[#F4F1EA] break-words">{playerName}</span>
                    <span
                      data-testid="boxing-player-hp"
                      className="font-mono-num font-bold text-emerald-400 shrink-0"
                    >
                      {Math.round(playerHp)}
                    </span>
                  </div>
                  <div className="relative h-2.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="absolute inset-y-0 left-0 bg-[#FDE047]/80 transition-all duration-150"
                      style={{ width: `${playerGhostPct}%` }}
                    />
                    <div
                      className="absolute inset-y-0 left-0 bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all duration-75"
                      style={{ width: `${playerHpPct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="px-2.5 py-1 rounded-lg border border-[#D4AF37]/40 bg-[#181611] text-center shrink-0">
                <div
                  data-testid="boxing-timer"
                  className="font-mono-num text-sm font-black text-[#D4AF37] leading-none"
                >
                  {timeLeft}s
                </div>
                {combo >= 2 && (
                  <div className="text-[9px] font-bold text-amber-300 mt-0.5">
                    {combo}× COMBO
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 min-w-0 flex-row-reverse">
                <AvatarPortrait
                  avatar={selectedOpponent.avatar}
                  age={28}
                  size={34}
                  className="shrink-0 ring-1 ring-blue-500/60"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-1 text-[10px] flex-row-reverse">
                    <span className="font-semibold text-[#F4F1EA] break-words">
                      {selectedOpponent.name.split(' ')[0]}
                    </span>
                    <span className="font-mono-num font-bold text-red-400 shrink-0">
                      {Math.round(opponentHp)}
                    </span>
                  </div>
                  <div className="relative h-2.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="absolute inset-y-0 right-0 bg-[#FDE047]/80 transition-all duration-150"
                      style={{ width: `${oppGhostPct}%` }}
                    />
                    <div
                      className="absolute inset-y-0 right-0 bg-gradient-to-l from-red-600 to-rose-400 transition-all duration-75"
                      style={{ width: `${oppHpPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Arena de Boxe em 1ª Pessoa (3 camadas: Corpo realista + Rosto exato do perfil + Luvas em 1º plano) */}
            <div className="relative rounded-xl overflow-hidden border border-[#D4AF37]/30 bg-[#0A0B10] shadow-inner aspect-[420/264] w-full">
              <canvas
                ref={canvasRef}
                data-testid="boxing-ring-canvas"
                className="absolute inset-0 w-full h-full block select-none"
              />
              {/* Rosto exato do perfil do adversário sincronizado com o pescoço/corpo realista */}
              <svg
                viewBox={`0 0 ${LOGICAL_W} ${LOGICAL_H}`}
                className="pointer-events-none absolute inset-0 w-full h-full select-none"
                aria-hidden="true"
              >
                <defs>
                  <radialGradient id="box-bruise-eye-r" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#1E0A2E" stopOpacity="0.82" />
                    <stop offset="44%" stopColor="#4C1D57" stopOpacity="0.6" />
                    <stop offset="76%" stopColor="#7F1D1D" stopOpacity="0.34" />
                    <stop offset="100%" stopColor="#9A3412" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="box-bruise-cheek-l" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#3B0764" stopOpacity="0.66" />
                    <stop offset="48%" stopColor="#6D2849" stopOpacity="0.44" />
                    <stop offset="82%" stopColor="#991B1B" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#7C2D12" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="box-swell-red" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#B91C1C" stopOpacity="0.44" />
                    <stop offset="65%" stopColor="#DC2626" stopOpacity="0.16" />
                    <stop offset="100%" stopColor="#DC2626" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <g
                  ref={oppHeadGroupRef}
                  data-testid="boxing-opponent-profile-head"
                  transform={`translate(${LOGICAL_W / 2}, 98)`}
                >
                  <g transform="translate(-51.2, -59) scale(0.64)">
                    <Stylized3DHeadContent
                      uid={`boxing-opp-${selectedOpponent.id}`}
                      avatar={selectedOpponent.avatar}
                      age={28}
                      gender={selectedOpponent.avatar.gender}
                      alive={opponentHp > 0}
                      health={Math.round(oppHpPct)}
                      happiness={outcome ? (outcome.won ? 24 : 88) : telegraphing ? 42 : 55}
                      isPressingEffort={telegraphing}
                    />
                  </g>

                  {/* Efeitos progressivos realistas de hematoma, inchaço, cortes e sangue no rosto */}
                  <g data-testid="boxing-opponent-injuries">
                    {/* Estágio 1 (< 85%): Rubor e escoriação leve na bochecha / maçã do rosto */}
                    {oppHpPct < 85 && (
                      <g opacity={Math.min(0.85, ((85 - oppHpPct) / 35) * 0.85)}>
                        <ellipse cx="14.5" cy="-2" rx="10.5" ry="6.2" fill="url(#box-swell-red)" />
                        <ellipse cx="-14.5" cy="-1.5" rx="9" ry="5.5" fill="url(#box-swell-red)" />
                        <ellipse cx="0" cy="-1.8" rx="4.5" ry="3.2" fill="#DC2626" opacity="0.22" />
                      </g>
                    )}

                    {/* Estágio 2 (< 65%): Hematoma roxo/azulado profundo abaixo do olho direito + inchaço */}
                    {oppHpPct < 65 && (
                      <g opacity={Math.min(1, ((65 - oppHpPct) / 30) * 1.0)}>
                        <ellipse cx="15.2" cy="-4.6" rx="10.2" ry="6.4" fill="url(#box-bruise-eye-r)" />
                        {/* Pálpebra inferior inchada */}
                        <path
                          d="M 8.2 -4.8 Q 15.2 -1.2, 22.0 -5.2"
                          fill="none"
                          stroke="#3B0764"
                          strokeWidth="1.5"
                          strokeOpacity="0.6"
                          strokeLinecap="round"
                        />
                        <path
                          d="M 9.6 -3.8 Q 15.2 -2.0, 20.6 -4.0"
                          fill="none"
                          stroke="#FDE68A"
                          strokeWidth="0.65"
                          strokeOpacity="0.32"
                          strokeLinecap="round"
                        />
                        {/* Escoriação na ponta/ponte do nariz */}
                        <path
                          d="M -1.8 -3.5 L 1.9 -1.4"
                          stroke="#7F1D1D"
                          strokeWidth="1.15"
                          strokeOpacity="0.72"
                          strokeLinecap="round"
                        />
                      </g>
                    )}

                    {/* Estágio 3 (< 45%): Olho esquerdo inchado + corte na sobrancelha com fio de sangue + hematoma malar */}
                    {oppHpPct < 45 && (
                      <g opacity={Math.min(1, ((45 - oppHpPct) / 25) * 1.0)}>
                        <ellipse cx="-14.5" cy="-1.8" rx="9.8" ry="6.6" fill="url(#box-bruise-cheek-l)" />
                        <ellipse cx="-15.2" cy="-12.4" rx="6.6" ry="2.8" fill="url(#box-swell-red)" />
                        {/* Corte profundo na sobrancelha esquerda */}
                        <path
                          d="M -19.8 -13.2 L -14.8 -12.0 L -10.8 -11.4"
                          fill="none"
                          stroke="#450A0A"
                          strokeWidth="1.55"
                          strokeLinecap="round"
                        />
                        <path
                          d="M -19.2 -13.0 L -11.4 -11.6"
                          fill="none"
                          stroke="#DC2626"
                          strokeWidth="0.75"
                          strokeLinecap="round"
                        />
                        {/* Fio de sangue escorrendo pela têmpora esquerda */}
                        <path
                          d="M -15.5 -11.8 C -16.8 -7.4, -19.0 -3.0, -18.2 3.4"
                          fill="none"
                          stroke="#991B1B"
                          strokeWidth="1.25"
                          strokeLinecap="round"
                        />
                        <path
                          d="M -15.3 -11.6 C -16.4 -8.6, -18.0 -4.6, -17.8 0.4"
                          fill="none"
                          stroke="#DC2626"
                          strokeWidth="0.55"
                          strokeOpacity="0.78"
                          strokeLinecap="round"
                        />
                        <circle cx="-18.2" cy="4.1" r="1.1" fill="#7F1D1D" />
                        {/* Sangramento nasal sutil */}
                        <path
                          d="M -1.5 2.0 C -1.8 4.8, -1.2 6.8, -0.6 8.8"
                          fill="none"
                          stroke="#991B1B"
                          strokeWidth="1.15"
                          strokeLinecap="round"
                        />
                      </g>
                    )}

                    {/* Estágio 4 (< 25%): Lábio partido, inchaço severo, hematoma no maxilar e sangue no queixo */}
                    {oppHpPct < 25 && (
                      <g opacity={Math.min(1, 0.72 + ((25 - oppHpPct) / 25) * 0.28)}>
                        <ellipse cx="14.2" cy="8.5" rx="9.5" ry="6.2" fill="url(#box-bruise-cheek-l)" />
                        {/* Olho direito quase fechado por edema */}
                        <path
                          d="M 8.0 -9.2 Q 15.2 -5.2, 22.4 -8.8"
                          fill="none"
                          stroke="#3B0764"
                          strokeWidth="3.2"
                          strokeOpacity="0.58"
                          strokeLinecap="round"
                        />
                        {/* Lábio inferior cortado */}
                        <ellipse cx="4.8" cy="13.2" rx="4.2" ry="2.2" fill="#7F1D1D" opacity="0.72" />
                        <path
                          d="M 3.2 12.6 L 6.2 13.8"
                          stroke="#450A0A"
                          strokeWidth="1.2"
                          strokeLinecap="round"
                        />
                        <path
                          d="M 4.6 13.8 C 5.0 17.5, 4.2 21.0, 3.6 24.0"
                          fill="none"
                          stroke="#991B1B"
                          strokeWidth="1.2"
                          strokeLinecap="round"
                        />
                        {/* Segundo corte na bochecha direita */}
                        <path
                          d="M 11.2 -0.2 L 19.6 2.8"
                          stroke="#450A0A"
                          strokeWidth="1.35"
                          strokeLinecap="round"
                        />
                        <circle cx="15.4" cy="2.6" r="1.0" fill="#B91C1C" />
                      </g>
                    )}
                  </g>
                  <ellipse
                    ref={oppHitFlashRef}
                    cx="0"
                    cy="-8"
                    rx="30"
                    ry="37"
                    fill="#EF4444"
                    opacity="0"
                  />
                  <g ref={oppKoStarsRef} opacity="0">
                    <circle cx="-24" cy="-46" r="3" fill="#FACC15" />
                    <circle cx="0" cy="-52" r="3.4" fill="#FDE047" />
                    <circle cx="24" cy="-46" r="3" fill="#FACC15" />
                  </g>
                </g>
              </svg>
              <canvas
                ref={fgCanvasRef}
                className="pointer-events-none absolute inset-0 w-full h-full block select-none"
              />
              {telegraphing && !outcome && (
                <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-md bg-red-950/90 border border-red-500/70 text-[10px] font-bold text-red-200 tracking-wide uppercase whitespace-nowrap">
                  Ataque Iminente — Defenda ou Contra-Ataque!
                </div>
              )}
            </div>

            {/* Medidores de Fôlego + Gancho Especial */}
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-0.5">
                <div className="flex items-center justify-between text-[10px] text-[#9C978E]">
                  <span className="inline-flex items-center gap-1">
                    <Zap className="w-3 h-3 text-[#D4AF37]" /> Fôlego
                  </span>
                  <span className="font-mono-num text-[#F4F1EA] font-semibold">{stamina}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#B89226] to-[#F3D878] transition-all duration-75"
                    style={{ width: `${stamina}%` }}
                  />
                </div>
              </div>

              <div className="space-y-0.5">
                <div className="flex items-center justify-between text-[10px] text-[#9C978E]">
                  <span className="inline-flex items-center gap-1">
                    <Flame className="w-3 h-3 text-amber-400" /> Especial
                  </span>
                  <span className="font-mono-num text-amber-300 font-semibold">{specialCharge}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-100 ${
                      specialCharge >= 100
                        ? 'bg-gradient-to-r from-amber-500 to-yellow-300'
                        : 'bg-amber-600/80'
                    }`}
                    style={{ width: `${specialCharge}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Controles ou Resultado */}
            {outcome ? (
              <div className="space-y-2.5 pt-1">
                <div
                  className={`rounded-xl border p-3 text-center space-y-1 ${
                    outcome.won
                      ? 'border-[#D4AF37]/50 bg-[#1B1810]'
                      : 'border-red-700/50 bg-[#201216]'
                  }`}
                >
                  {outcome.won ? (
                    <Trophy className="w-6 h-6 text-[#D4AF37] mx-auto" />
                  ) : (
                    <Award className="w-6 h-6 text-red-400 mx-auto" />
                  )}
                  <div className="font-display text-base font-bold text-[#F4F1EA]">
                    {outcome.won
                      ? outcome.byKo
                        ? 'Vitória por Nocaute!'
                        : 'Vitória por Pontos!'
                      : 'Derrota no Ringue'}
                  </div>
                  <p className="text-[11px] text-[#C9C4BC] leading-snug">{outcome.summaryText}</p>
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-1 font-mono-num text-[11px]">
                    <span className={outcome.healthDelta >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                      Saúde {outcome.healthDelta >= 0 ? `+${outcome.healthDelta}` : outcome.healthDelta}
                    </span>
                    <span className="text-[#D4AF37]">+{outcome.strengthGain} Força</span>
                    {outcome.cashReward > 0 && (
                      <span className="text-emerald-300">+${outcome.cashReward}</span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="boxing-confirm-btn"
                  onClick={() => onComplete(outcome)}
                  className="btn-tactile w-full py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#E5C14B] text-[#09090B] text-xs font-bold cursor-pointer"
                >
                  Concluir Luta
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-1.5 pt-0.5">
                {(() => {
                  const jabDisabled =
                    punchBusy || guardActive || guardBroken || stamina < BOXING_STAMINA_COST.jab;
                  const crossDisabled =
                    punchBusy || guardActive || guardBroken || stamina < BOXING_STAMINA_COST.cross;
                  const hookDisabled =
                    punchBusy ||
                    guardActive ||
                    guardBroken ||
                    specialCharge < 100 ||
                    stamina < BOXING_STAMINA_COST.hook;
                  const guardDisabled =
                    punchBusy ||
                    guardActive ||
                    guardBroken ||
                    guardCooldownPct > 0 ||
                    stamina < BOXING_GUARD_STAMINA_COST;

                  return (
                    <>
                      <button
                        type="button"
                        data-testid="boxing-jab-btn"
                        disabled={jabDisabled}
                        onPointerDown={() => handlePlayerPunch('jab')}
                        className={`btn-tactile py-2.5 px-1 rounded-xl border text-[11px] font-bold flex flex-col items-center justify-center leading-tight transition-opacity ${
                          jabDisabled
                            ? 'border-white/10 bg-[#16161C] text-[#6F6B64] opacity-60 cursor-not-allowed'
                            : 'border-[#D4AF37]/40 bg-[#1C1A13] hover:bg-[#2A2519] text-[#F4F1EA] cursor-pointer'
                        }`}
                      >
                        <span>Jab</span>
                        <span className="text-[9px] text-[#B5B0A8] font-mono-num mt-0.5">
                          -{BOXING_STAMINA_COST.jab} fôlego
                        </span>
                      </button>

                      <button
                        type="button"
                        data-testid="boxing-cross-btn"
                        disabled={crossDisabled}
                        onPointerDown={() => handlePlayerPunch('cross')}
                        className={`btn-tactile py-2.5 px-1 rounded-xl text-[11px] font-bold flex flex-col items-center justify-center leading-tight transition-opacity ${
                          crossDisabled
                            ? 'border border-white/10 bg-[#16161C] text-[#6F6B64] opacity-60 cursor-not-allowed'
                            : 'bg-gradient-to-b from-[#B91C1C] to-[#991B1B] hover:brightness-110 text-[#F4F1EA] cursor-pointer'
                        }`}
                      >
                        <span>Direto</span>
                        <span className="text-[9px] text-red-100/80 font-mono-num mt-0.5">
                          -{BOXING_STAMINA_COST.cross} fôlego
                        </span>
                      </button>

                      <button
                        type="button"
                        data-testid="boxing-hook-btn"
                        disabled={hookDisabled}
                        onPointerDown={() => handlePlayerPunch('hook')}
                        className={`btn-tactile py-2.5 px-1 rounded-xl text-[11px] font-bold flex flex-col items-center justify-center leading-tight transition-opacity ${
                          !hookDisabled
                            ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-[#09090B] cursor-pointer shadow-lg shadow-amber-500/20'
                            : 'border border-white/10 bg-[#16161C] text-[#6F6B64] opacity-60 cursor-not-allowed'
                        }`}
                      >
                        <span>Gancho</span>
                        <span className="text-[9px] font-mono-num mt-0.5">
                          {specialCharge >= 100
                            ? `-${BOXING_STAMINA_COST.hook} fôlego`
                            : `${specialCharge}%`}
                        </span>
                      </button>

                      <button
                        type="button"
                        data-testid="boxing-guard-btn"
                        disabled={guardDisabled}
                        onPointerDown={handlePlayerGuard}
                        className={`relative overflow-hidden btn-tactile py-2.5 px-1 rounded-xl border text-[11px] font-bold flex flex-col items-center justify-center leading-tight transition-opacity ${
                          guardActive
                            ? 'border-blue-400 bg-blue-900/50 text-blue-100 cursor-not-allowed'
                            : guardDisabled
                            ? 'border-white/10 bg-[#16161C] text-[#6F6B64] opacity-65 cursor-not-allowed'
                            : 'border-blue-500/45 bg-[#121B2A] hover:bg-[#19263D] text-blue-200 cursor-pointer'
                        }`}
                      >
                        {guardCooldownPct > 0 && !guardActive && (
                          <div
                            className="pointer-events-none absolute inset-y-0 left-0 bg-blue-500/20 transition-all duration-75"
                            style={{ width: `${guardCooldownPct}%` }}
                          />
                        )}
                        <span className="relative z-10 inline-flex items-center gap-0.5">
                          <Shield className="w-3 h-3" /> Guarda
                        </span>
                        <span className="relative z-10 text-[9px] text-blue-300/80 font-mono-num mt-0.5">
                          {guardActive
                            ? 'Ativa'
                            : guardCooldownPct > 0
                            ? 'Recarregando'
                            : `-${BOXING_GUARD_STAMINA_COST} fôlego`}
                        </span>
                      </button>
                    </>
                  );
                })()}
              </div>
            )}
            {!outcome && (
              <button
                type="button"
                data-testid="boxing-exit-btn"
                onClick={onClose}
                className="btn-tactile w-full py-2 rounded-xl border border-white/12 bg-[#17171F] hover:bg-[#23232E] text-xs font-semibold text-[#C5C0B8] cursor-pointer"
              >
                Sair da Luta
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
