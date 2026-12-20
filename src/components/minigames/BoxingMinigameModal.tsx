import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Award, Flame, Shield, Swords, Trophy, X, Zap } from 'lucide-react';
import {
  BOXING_OPPONENTS,
  BoxingMatchOutcome,
  BoxingOpponent,
  summarizeBoxingMatch,
} from '../../game/minigames';
import { playError, playSuccess, playUiClick } from '../../game/sound';
import { AvatarConfig } from '../../game/types';
import { AvatarPortrait, Stylized3DHeadContent } from '../AvatarPortrait';

interface BoxingMinigameModalProps {
  playerName: string;
  playerAvatar: AvatarConfig;
  playerAge: number;
  playerStrengthLevel: number;
  isAdult: boolean;
  onComplete: (outcome: BoxingMatchOutcome) => void;
  onClose: () => void;
}

type FighterAnim = 'idle' | 'jab' | 'cross' | 'hook' | 'guard' | 'hit' | 'ko' | 'win';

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
  }
) {
  const { x, y, scale, rotation, color, side, glowColor, showForearm, skinTone } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(side * scale, scale);

  if (glowColor) {
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 18;
  }

  // Antebraço muscular em perspectiva (somente para as luvas em 1ª pessoa do jogador)
  if (showForearm) {
    const armSkin = skinTone || '#C9976B';
    const armGrad = ctx.createLinearGradient(-22, 34, 24, 108);
    armGrad.addColorStop(0, shadeHex(armSkin, 14));
    armGrad.addColorStop(0.55, armSkin);
    armGrad.addColorStop(1, shadeHex(armSkin, -44));
    ctx.fillStyle = armGrad;
    ctx.beginPath();
    ctx.moveTo(-21, 36);
    ctx.lineTo(19, 36);
    ctx.lineTo(30, 118);
    ctx.lineTo(-30, 118);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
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

  if (pose.anim === 'hit') {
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
    headOffsetY = 74 * koProg;
    headOffsetX = 24 * koProg;
    headRotate = 0.56 * koProg;
    bustScale = 1 - 0.12 * koProg;
  } else if (pose.anim === 'win') {
    headOffsetY = -Math.abs(Math.sin(t * 6)) * 7;
  }

  const cx = LOGICAL_W / 2 + weaveX + headOffsetX * 0.52;
  const cy = 114 + bobY + headOffsetY;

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

/**
 * Desenha o corpo atlético realista do adversário (pescoço anatômico, trapézios, deltoides,
 * peitoral/top esportivo, bíceps e cintura) atrás do rosto SVG exato do perfil.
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
  const skinLight = shadeHex(skin, 26);
  const skinMid = shadeHex(skin, -10);
  const skinShadow = shadeHex(skin, -36);
  const skinDeep = shadeHex(skin, -60);
  const trunkCol = opponent.shortsColor || opponent.glovesColor || '#991B1B';
  const trunkLight = shadeHex(trunkCol, 28);
  const trunkDark = shadeHex(trunkCol, -36);
  const breath = kin.isKnockedOut ? 0 : Math.sin(t * 4.4) * 1.6;

  // Dimensões anatômicas proporcionais (ombros/cintura realistas)
  const shoulderW = isFemale ? 64 : 78;
  const chestW = isFemale ? 46 : 56;
  const waistW = isFemale ? 36 : 43;
  const neckW = isFemale ? 14 : 18;

  ctx.save();
  ctx.translate(kin.cx, kin.cy);
  ctx.scale(kin.bustScale, kin.bustScale);
  ctx.rotate(kin.headRotate * 0.28);

  // Sombra projetada no ringue atrás do torso
  const auraGrad = ctx.createRadialGradient(0, 74, 18, 0, 78, 108);
  auraGrad.addColorStop(0, 'rgba(0, 0, 0, 0.42)');
  auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = auraGrad;
  ctx.beginPath();
  ctx.ellipse(0, 86, 102, 74, 0, 0, Math.PI * 2);
  ctx.fill();

  // Braços superiores (deltoides + bíceps/tríceps)
  const drawUpperArm = (dir: -1 | 1) => {
    const sx = dir * (shoulderW - 6);
    const armGrad = ctx.createLinearGradient(sx - dir * 18, 42, sx + dir * 24, 146);
    armGrad.addColorStop(0, skinLight);
    armGrad.addColorStop(0.55, skin);
    armGrad.addColorStop(1, skinShadow);

    ctx.fillStyle = armGrad;
    ctx.beginPath();
    ctx.moveTo(dir * (shoulderW - 22), 38);
    ctx.bezierCurveTo(
      dir * (shoulderW + 8),
      40,
      dir * (shoulderW + 18),
      64,
      dir * (shoulderW + 14),
      98
    );
    ctx.bezierCurveTo(
      dir * (shoulderW + 12),
      128,
      dir * (shoulderW + 6),
      152,
      dir * (shoulderW - 10),
      166
    );
    ctx.lineTo(dir * (chestW - 4), 156);
    ctx.bezierCurveTo(
      dir * (chestW + 2),
      126,
      dir * (chestW + 6),
      96,
      dir * (chestW - 2),
      72
    );
    ctx.closePath();
    ctx.fill();

    // Contorno do deltoide (cabeça lateral do ombro)
    ctx.strokeStyle = skinDeep;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.42;
    ctx.beginPath();
    ctx.moveTo(dir * (shoulderW - 20), 42);
    ctx.quadraticCurveTo(dir * (shoulderW + 4), 56, dir * (shoulderW - 10), 86);
    ctx.stroke();

    // Brilho muscular no ombro
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = skinLight;
    ctx.beginPath();
    ctx.ellipse(dir * (shoulderW - 6), 58, 10, 18, dir * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  };
  drawUpperArm(-1);
  drawUpperArm(1);

  // Tronco (trapézio -> ombros -> dorsais -> cintura)
  const torsoGrad = ctx.createLinearGradient(0, 18, 0, 174);
  torsoGrad.addColorStop(0, skinLight);
  torsoGrad.addColorStop(0.28, skin);
  torsoGrad.addColorStop(0.75, skinMid);
  torsoGrad.addColorStop(1, skinShadow);

  ctx.fillStyle = torsoGrad;
  ctx.beginPath();
  ctx.moveTo(-neckW - 3, 20);
  ctx.bezierCurveTo(-neckW - 18, 28, -shoulderW + 14, 32, -shoulderW, 46);
  ctx.bezierCurveTo(-shoulderW - 4, 62, -chestW - 8, 86, -chestW, 108);
  ctx.bezierCurveTo(-chestW + 5, 128, -waistW - 4, 146, -waistW, 174);
  ctx.lineTo(waistW, 174);
  ctx.bezierCurveTo(waistW + 4, 146, chestW - 5, 128, chestW, 108);
  ctx.bezierCurveTo(chestW + 8, 86, shoulderW + 4, 62, shoulderW, 46);
  ctx.bezierCurveTo(shoulderW - 14, 32, neckW + 18, 28, neckW + 3, 20);
  ctx.closePath();
  ctx.fill();

  // Sombreamento lateral do torso (volume cilíndrico realista)
  const sideShadeL = ctx.createLinearGradient(-shoulderW, 80, -waistW + 14, 80);
  sideShadeL.addColorStop(0, 'rgba(0,0,0,0.28)');
  sideShadeL.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sideShadeL;
  ctx.fill();

  const sideShadeR = ctx.createLinearGradient(shoulderW, 80, waistW - 14, 80);
  sideShadeR.addColorStop(0, 'rgba(0,0,0,0.28)');
  sideShadeR.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sideShadeR;
  ctx.fill();

  // Clavículas e fossa supraesternal
  ctx.strokeStyle = skinShadow;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.62;
  ctx.beginPath();
  ctx.moveTo(-6, 36 + breath * 0.4);
  ctx.quadraticCurveTo(-28, 34 + breath * 0.4, -shoulderW + 16, 44);
  ctx.moveTo(6, 36 + breath * 0.4);
  ctx.quadraticCurveTo(28, 34 + breath * 0.4, shoulderW - 16, 44);
  ctx.stroke();

  ctx.fillStyle = skinShadow;
  ctx.globalAlpha = 0.32;
  ctx.beginPath();
  ctx.ellipse(0, 38 + breath * 0.4, 6, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  if (isFemale) {
    // Top esportivo atlético feminino no ringue
    const topGrad = ctx.createLinearGradient(0, 44, 0, 108);
    topGrad.addColorStop(0, trunkLight);
    topGrad.addColorStop(0.55, trunkCol);
    topGrad.addColorStop(1, trunkDark);
    ctx.fillStyle = topGrad;
    ctx.beginPath();
    ctx.moveTo(-36, 36);
    ctx.lineTo(-24, 34);
    ctx.quadraticCurveTo(0, 62, 24, 34);
    ctx.lineTo(36, 36);
    ctx.quadraticCurveTo(chestW + 2, 72, chestW - 4, 104);
    ctx.quadraticCurveTo(0, 112, -chestW + 4, 104);
    ctx.quadraticCurveTo(-chestW - 2, 72, -36, 36);
    ctx.closePath();
    ctx.fill();

    // Faixa elástica inferior do top
    ctx.fillStyle = 'rgba(212, 175, 55, 0.78)';
    ctx.fillRect(-chestW + 6, 101, (chestW - 6) * 2, 4.5);

    // Linhas sutis do abdômen
    ctx.strokeStyle = skinShadow;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.36;
    ctx.beginPath();
    ctx.moveTo(0, 114);
    ctx.lineTo(0, 146);
    ctx.stroke();
    ctx.globalAlpha = 1;
  } else {
    // Anatomia peitoral masculina realista + linha alba + abdômen definido
    const pecY = 84 + breath * 0.6;
    ctx.strokeStyle = skinDeep;
    ctx.lineWidth = 2.1;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.moveTo(-2, 54);
    ctx.lineTo(-2, pecY - 2);
    ctx.quadraticCurveTo(-24, pecY + 7, -chestW + 6, pecY - 12);
    ctx.moveTo(2, 54);
    ctx.lineTo(2, pecY - 2);
    ctx.quadraticCurveTo(24, pecY + 7, chestW - 6, pecY - 12);
    ctx.stroke();

    // Brilho superior do peitoral
    ctx.fillStyle = skinLight;
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.ellipse(-22, 66 + breath * 0.4, 16, 8, -0.15, 0, Math.PI * 2);
    ctx.ellipse(22, 66 + breath * 0.4, 16, 8, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Sombras sutis do abdômen (3 pares de gomos)
    ctx.strokeStyle = skinShadow;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.moveTo(0, pecY + 4);
    ctx.lineTo(0, 152);
    for (const ay of [106, 124, 142]) {
      ctx.moveTo(-20, ay);
      ctx.quadraticCurveTo(-10, ay + 4, -2, ay);
      ctx.moveTo(2, ay);
      ctx.quadraticCurveTo(10, ay + 4, 20, ay);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Cós do calção de boxe com faixa dourada na parte inferior do quadro
  const waistGrad = ctx.createLinearGradient(0, 148, 0, 178);
  waistGrad.addColorStop(0, trunkLight);
  waistGrad.addColorStop(0.5, trunkCol);
  waistGrad.addColorStop(1, trunkDark);
  ctx.fillStyle = waistGrad;
  ctx.beginPath();
  ctx.roundRect(-waistW - 2, 150, (waistW + 2) * 2, 28, 6);
  ctx.fill();

  ctx.fillStyle = '#D4AF37';
  ctx.fillRect(-waistW - 2, 150, (waistW + 2) * 2, 5);
  ctx.fillStyle = '#0B0B10';
  ctx.beginPath();
  ctx.roundRect(-18, 155, 36, 12, 3);
  ctx.fill();
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Pescoço anatômico (estendendo-se até y = -2 para conectar sem nenhum espaço atrás do queixo do SVG)
  const neckGrad = ctx.createLinearGradient(-neckW, 0, neckW, 0);
  neckGrad.addColorStop(0, skinShadow);
  neckGrad.addColorStop(0.32, skin);
  neckGrad.addColorStop(0.58, skinLight);
  neckGrad.addColorStop(1, skinShadow);

  ctx.fillStyle = neckGrad;
  ctx.beginPath();
  ctx.moveTo(-neckW, -2);
  ctx.lineTo(neckW, -2);
  ctx.quadraticCurveTo(neckW + 3, 18, neckW + 6, 32);
  ctx.quadraticCurveTo(0, 39, -neckW - 6, 32);
  ctx.quadraticCurveTo(-neckW - 3, 18, -neckW, -2);
  ctx.closePath();
  ctx.fill();

  // Músculos esternocleidomastoideos (tendões em V no pescoço)
  ctx.strokeStyle = skinShadow;
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.moveTo(-neckW + 3, 8);
  ctx.lineTo(-4, 34);
  ctx.moveTo(neckW - 3, 8);
  ctx.lineTo(4, 34);
  ctx.stroke();

  // Sombra projetada pelo queixo sobre o pescoço
  ctx.globalAlpha = 0.44;
  ctx.fillStyle = skinDeep;
  ctx.beginPath();
  ctx.ellipse(0, 16, neckW + 1, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Flash de impacto no torso quando atingido
  if (pose.hitFlash > 0.04) {
    ctx.fillStyle = `rgba(255, 240, 200, ${Math.min(0.28, pose.hitFlash * 0.34)})`;
    ctx.beginPath();
    ctx.ellipse(0, 86, shoulderW * 0.85, 62, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Desenha as luvas de boxe do adversário na camada frontal (sobre o rosto SVG e o torso)
 * para manter a guarda alta e os socos vindo em direção à câmera com profundidade real.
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
  if (kin.isKnockedOut) return;

  const { punchCurve } = kin;

  ctx.save();
  ctx.translate(kin.cx, kin.cy);
  ctx.scale(kin.bustScale, kin.bustScale);

  const idleFloatL = Math.sin(t * 5.2) * 3.5;
  const idleFloatR = Math.cos(t * 5.2) * 3.5;

  let leftX = -62;
  let leftY = 26 + idleFloatL;
  let leftScale = 0.82;
  let leftRot = 0.22;
  let leftGlow: string | undefined;

  let rightX = 62;
  let rightY = 26 + idleFloatR;
  let rightScale = 0.82;
  let rightRot = -0.22;
  let rightGlow: string | undefined;

  if (telegraphing) {
    if (telegraphSide === -1) {
      leftX = -86 - telegraphProgress * 18;
      leftY = 22 - telegraphProgress * 14;
      leftScale = 0.88 + telegraphProgress * 0.14;
      leftRot = -0.28;
      leftGlow = '#EF4444';
    } else {
      rightX = 86 + telegraphProgress * 18;
      rightY = 22 - telegraphProgress * 14;
      rightScale = 0.88 + telegraphProgress * 0.14;
      rightRot = 0.28;
      rightGlow = '#EF4444';
    }
  } else if (pose.anim === 'jab' || pose.anim === 'cross' || pose.anim === 'hook') {
    if (pose.side === -1) {
      leftX = -56 + 68 * punchCurve;
      leftY = 26 + 28 * punchCurve;
      leftScale = 0.82 + 1.42 * punchCurve;
      leftRot = 0.22 - 0.35 * punchCurve;
      leftGlow = '#F87171';
    } else {
      rightX = 56 - 68 * punchCurve;
      rightY = 26 + 28 * punchCurve;
      rightScale = 0.82 + 1.42 * punchCurve;
      rightRot = -0.22 + 0.35 * punchCurve;
      rightGlow = '#F87171';
    }
  } else if (pose.anim === 'hit') {
    leftX = -78;
    leftY = 44;
    rightX = 78;
    rightY = 44;
  } else if (pose.anim === 'win') {
    leftX = -70;
    leftY = -36 - Math.sin(t * 7) * 6;
    rightX = 70;
    rightY = -36 - Math.cos(t * 7) * 6;
  }

  drawBoxingGlove3D(ctx, {
    x: leftX,
    y: leftY,
    scale: leftScale,
    rotation: leftRot,
    color: opponent.glovesColor,
    side: 1,
    glowColor: leftGlow,
  });

  drawBoxingGlove3D(ctx, {
    x: rightX,
    y: rightY,
    scale: rightScale,
    rotation: rightRot,
    color: opponent.glovesColor,
    side: -1,
    glowColor: rightGlow,
  });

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
    t: number;
  }
) {
  const { pose, skinTone, isGuarding, t } = opts;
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
  isAdult,
  onComplete,
  onClose,
}) => {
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
  const [telegraphing, setTelegraphing] = useState(false);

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
      playUiClick();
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
      if (now < e.playerCooldownUntil) return;

      const cost = kind === 'jab' ? 12 : kind === 'cross' ? 24 : 28;
      if (kind === 'hook' && e.specialCharge < 100) {
        playError();
        return;
      }
      if (e.stamina < cost) {
        playError();
        return;
      }

      e.stamina = Math.max(0, e.stamina - cost);
      setStamina(Math.round(e.stamina));
      e.playerCooldownUntil = now + (kind === 'jab' ? 260 : kind === 'cross' ? 450 : 540);
      const hitSide: -1 | 1 = kind === 'jab' ? 1 : -1;
      e.playerPose = {
        anim: kind,
        animTime: 0,
        animDur: kind === 'jab' ? 0.24 : kind === 'cross' ? 0.35 : 0.44,
        hitFlash: 0,
        side: hitSide,
      };

      const isCounter = e.oppPendingStrike && now < e.oppTelegraphUntil;
      const baseDmg =
        (kind === 'jab' ? 8 : kind === 'cross' ? 16 : 28) +
        Math.max(0, playerStrengthLevel - 1) * 2.5;
      const comboMult = 1 + Math.min(0.35, e.combo * 0.06);
      const finalDmg = Math.round(baseDmg * comboMult * (isCounter ? 1.45 : 1));

      if (kind === 'hook') {
        e.specialCharge = 0;
        setSpecialCharge(0);
      } else {
        e.specialCharge = Math.min(100, e.specialCharge + (isCounter ? 32 : kind === 'cross' ? 24 : 15));
        setSpecialCharge(Math.round(e.specialCharge));
      }

      e.punchesLanded += 1;
      e.combo += 1;
      setCombo(e.combo);

      if (isCounter) {
        e.oppPendingStrike = false;
        e.oppNextAttackAt = now + e.opponent.speedMs + 420;
        setTelegraphing(false);
      }

      e.opponentHp = Math.max(0, e.opponentHp - finalDmg);
      setOpponentHp(Math.round(e.opponentHp));
      e.oppPose = {
        anim: 'hit',
        animTime: 0,
        animDur: 0.32,
        hitFlash: 1,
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

      const impactX = LOGICAL_W / 2 + hitSide * 10;
      const impactY = 112;
      spawnBurst(impactX, impactY, kind === 'hook' ? 18 : 10, kind === 'hook' ? '#FACC15' : '#FDE68A', 'spark');
      spawnBurst(impactX, impactY - 8, kind === 'jab' ? 5 : 9, '#E0F2FE', 'sweat');

      pushCallout(
        isCounter
          ? `CONTRA-ATAQUE! -${finalDmg}`
          : kind === 'hook'
          ? `GANCHO BRUTAL! -${finalDmg}`
          : `-${finalDmg}`,
        impactX,
        impactY - 34,
        isCounter || kind === 'hook' ? '#FACC15' : '#F8FAFC'
      );

      playUiClick();

      if (e.opponentHp <= 0) {
        pushCallout('NOCAUTE!', LOGICAL_W / 2, 74, '#FACC15');
        finishFight(e.playerHp, 0);
      }
    },
    [finishFight, playerStrengthLevel, pushCallout, spawnBurst]
  );

  const handlePlayerGuard = useCallback(() => {
    const e = engineRef.current;
    if (!e.running) return;
    const now = performance.now();
    e.guardUntil = now + 780;
    e.playerPose = { anim: 'guard', animTime: 0, animDur: 0.78, hitFlash: 0, side: 1 };
    playUiClick();
  }, []);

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
        const staminaRate = now < e.guardUntil ? 12 : 25;
        e.stamina = Math.min(100, e.stamina + staminaRate * dt);
        setStamina((prev) =>
          Math.abs(prev - e.stamina) >= 4 || (e.stamina >= 100 && prev < 100)
            ? Math.round(e.stamina)
            : prev
        );

        e.timeLeft = Math.max(0, e.timeLeft - dt);
        const ceilSec = Math.ceil(e.timeLeft);
        if (ceilSec !== lastSecSent) {
          lastSecSent = ceilSec;
          setTimeLeft(ceilSec);
        }
        if (e.timeLeft <= 0) {
          finishFight(e.playerHp, e.opponentHp);
        }

        if (!e.oppPendingStrike && now >= e.oppNextAttackAt) {
          e.oppPendingStrike = true;
          e.oppTelegraphStartAt = now;
          e.oppTelegraphUntil = now + 560;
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
            e.dodgesCount += 1;
            const chip = Math.max(2, Math.round(e.opponent.attackPower * 0.18));
            e.playerHp = Math.max(1, e.playerHp - chip);
            e.specialCharge = Math.min(100, e.specialCharge + 22);
            setPlayerHp(Math.round(e.playerHp));
            setSpecialCharge(Math.round(e.specialCharge));
            e.shakePower = 3.2;
            spawnBurst(LOGICAL_W / 2, 168, 12, '#60A5FA', 'spark');
            pushCallout('BLOQUEADO!', LOGICAL_W / 2, 146, '#60A5FA');
            playUiClick();
          } else {
            const dmg = e.opponent.attackPower;
            e.playerHp = Math.max(0, e.playerHp - dmg);
            e.combo = 0;
            setPlayerHp(Math.round(e.playerHp));
            setCombo(0);
            e.playerPose = { anim: 'hit', animTime: 0, animDur: 0.34, hitFlash: 1, side: e.oppStrikeSide };
            e.hitstopUntil = now + 55;
            e.shakePower = 8.5;
            e.damageVignette = 0.72;
            spawnBurst(LOGICAL_W / 2, 174, 14, '#F87171', 'spark');
            pushCallout(`-${dmg}`, LOGICAL_W / 2, 160, '#FCA5A5');
            playError();

            if (e.playerHp <= 0) {
              pushCallout('NOCAUTEADO!', LOGICAL_W / 2, 84, '#EF4444');
              finishFight(0, e.opponentHp);
            }
          }

          e.oppNextAttackAt = now + e.opponent.speedMs + Math.random() * 460;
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
            ctx.arc(LOGICAL_W / 2, 102, 62 + pulse * 8, 0, Math.PI * 2);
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
  }, [selectedOpponent, playerAvatar, finishFight, pushCallout, spawnBurst]);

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
              <span>Clube de Boxe · Visão em 1ª Pessoa</span>
            </div>
            <h3
              id="boxing-minigame-title"
              className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] leading-tight mt-0.5 break-words"
            >
              {selectedOpponent ? `Combate contra ${selectedOpponent.name}` : 'Escolha seu Adversário no Ringue'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar luta de boxe"
            className="btn-tactile p-1.5 rounded-lg text-[#9C978E] hover:text-[#F4F1EA] hover:bg-white/5 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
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
                    <span className="font-mono-num font-bold text-emerald-400 shrink-0">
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
                <g
                  ref={oppHeadGroupRef}
                  data-testid="boxing-opponent-profile-head"
                  transform={`translate(${LOGICAL_W / 2}, 108)`}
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
                  {oppHpPct < 65 && (
                    <ellipse
                      cx="14"
                      cy="0"
                      rx="7.5"
                      ry="3.8"
                      fill="#5B21B6"
                      opacity={Math.min(0.45, ((65 - oppHpPct) / 65) * 0.55)}
                    />
                  )}
                  {oppHpPct < 35 && (
                    <g>
                      <ellipse cx="-12" cy="-14" rx="5.5" ry="2.4" fill="#991B1B" opacity="0.52" />
                      <line x1="-16" y1="-15" x2="-8" y2="-12" stroke="#DC2626" strokeWidth="1.5" strokeLinecap="round" />
                    </g>
                  )}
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
                <button
                  type="button"
                  data-testid="boxing-jab-btn"
                  onPointerDown={() => handlePlayerPunch('jab')}
                  className="btn-tactile py-2.5 px-1 rounded-xl border border-[#D4AF37]/40 bg-[#1C1A13] hover:bg-[#2A2519] text-[#F4F1EA] text-[11px] font-bold cursor-pointer flex flex-col items-center justify-center leading-tight"
                >
                  <span>Jab</span>
                  <span className="text-[9px] text-[#B5B0A8] font-mono-num mt-0.5">Rápido</span>
                </button>

                <button
                  type="button"
                  data-testid="boxing-cross-btn"
                  onPointerDown={() => handlePlayerPunch('cross')}
                  className="btn-tactile py-2.5 px-1 rounded-xl bg-gradient-to-b from-[#B91C1C] to-[#991B1B] hover:brightness-110 text-[#F4F1EA] text-[11px] font-bold cursor-pointer flex flex-col items-center justify-center leading-tight"
                >
                  <span>Direto</span>
                  <span className="text-[9px] text-red-100/80 font-mono-num mt-0.5">Forte</span>
                </button>

                <button
                  type="button"
                  data-testid="boxing-hook-btn"
                  disabled={specialCharge < 100}
                  onPointerDown={() => handlePlayerPunch('hook')}
                  className={`btn-tactile py-2.5 px-1 rounded-xl text-[11px] font-bold flex flex-col items-center justify-center leading-tight ${
                    specialCharge >= 100
                      ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-[#09090B] cursor-pointer shadow-lg shadow-amber-500/20'
                      : 'border border-white/10 bg-[#16161C] text-[#6F6B64] cursor-not-allowed'
                  }`}
                >
                  <span>Gancho</span>
                  <span className="text-[9px] font-mono-num mt-0.5">
                    {specialCharge >= 100 ? 'PRONTO!' : `${specialCharge}%`}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="boxing-guard-btn"
                  onPointerDown={handlePlayerGuard}
                  className="btn-tactile py-2.5 px-1 rounded-xl border border-blue-500/45 bg-[#121B2A] hover:bg-[#19263D] text-blue-200 text-[11px] font-bold cursor-pointer flex flex-col items-center justify-center leading-tight"
                >
                  <span className="inline-flex items-center gap-0.5">
                    <Shield className="w-3 h-3" /> Guarda
                  </span>
                  <span className="text-[9px] text-blue-300/80 font-mono-num mt-0.5">Bloquear</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
