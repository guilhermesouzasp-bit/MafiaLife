import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type DieFaceNumber = 1 | 2 | 3 | 4 | 5 | 6;

interface CasinoDice3DStageProps {
  /** Face alvo que deve ficar virada para cima ao final da rolagem */
  targetFace: DieFaceNumber;
  /** Incrementa a cada novo arremesso do dado */
  rollTrigger: number;
  /** Chamado quando o dado termina de quicar e estabiliza sobre o feltro */
  onRollSettled?: () => void;
  /** Chamado nos impactos do dado no feltro para feedback sonoro opcional */
  onDieBounce?: (intensity: number) => void;
  /** Classe opcional de altura do palco 3D */
  heightClassName?: string;
}

const DIE_SIZE = 0.96;
const DIE_HALF = DIE_SIZE * 0.5;

/**
 * Quatérnio base para colocar cada face (1..6) voltada para +Y (topo).
 * Layout padrão de dado de cassino (faces opostas somam 7):
 *   +Y = 1 (vermelho)
 *   -Y = 6
 *   +Z = 2
 *   -Z = 5
 *   +X = 3
 *   -X = 4
 */
function getBaseFaceUpQuaternion(face: DieFaceNumber, out: THREE.Quaternion): THREE.Quaternion {
  const euler = new THREE.Euler(0, 0, 0, 'XYZ');
  switch (face) {
    case 1:
      euler.set(0, 0, 0);
      break;
    case 6:
      euler.set(Math.PI, 0, 0);
      break;
    case 2:
      euler.set(-Math.PI / 2, 0, 0);
      break;
    case 5:
      euler.set(Math.PI / 2, 0, 0);
      break;
    case 3:
      euler.set(0, 0, Math.PI / 2);
      break;
    case 4:
      euler.set(0, 0, -Math.PI / 2);
      break;
  }
  return out.setFromEuler(euler);
}

const FACE_LOCAL_NORMALS: Array<{ face: DieFaceNumber; normal: THREE.Vector3 }> = [
  { face: 1, normal: new THREE.Vector3(0, 1, 0) },
  { face: 6, normal: new THREE.Vector3(0, -1, 0) },
  { face: 2, normal: new THREE.Vector3(0, 0, 1) },
  { face: 5, normal: new THREE.Vector3(0, 0, -1) },
  { face: 3, normal: new THREE.Vector3(1, 0, 0) },
  { face: 4, normal: new THREE.Vector3(-1, 0, 0) },
];

interface SimulatedFrame {
  t: number;
  pos: THREE.Vector3;
  quat: THREE.Quaternion;
}

interface SimulatedBounce {
  t: number;
  intensity: number;
  fired: boolean;
}

interface DiceRollTrajectory {
  frames: SimulatedFrame[];
  bounces: SimulatedBounce[];
  duration: number;
  remapQuat: THREE.Quaternion;
}

const SIM_TABLE_W = 5.9;
const SIM_TABLE_D = 4.2;
const SIM_BOUND_X = SIM_TABLE_W / 2 - DIE_HALF - 0.28;
const SIM_BOUND_Z = SIM_TABLE_D / 2 - DIE_HALF - 0.28;

/**
 * Simula o arremesso físico completo de um dado rígido sobre feltro (gravidade, suporte exato
 * pelos vértices do cubo, rebotes elásticos na mesa e nas bordas de mogno, atrito e tombamento
 * natural por torque gravitacional). Em seguida calcula a rotação ortogonal de simetria do cubo
 * aplicada uma única vez no instante do lançamento, garantindo 100% de física real sem nenhum
 * "puxão" perceptível durante a rolagem.
 */
function simulateRealisticDieRoll(
  targetFace: DieFaceNumber,
  sideSign: number
): DiceRollTrajectory {
  const stepDt = 1 / 120;
  const maxSteps = 340; // rolagem mais curta e parada mais rápida com física natural

  const pos = new THREE.Vector3(
    (-1.05 - Math.random() * 0.25) * sideSign,
    1.62 + Math.random() * 0.22,
    0.78 + (Math.random() - 0.5) * 0.18
  );
  const vel = new THREE.Vector3(
    (1.55 + Math.random() * 0.5) * sideSign,
    1.05 + Math.random() * 0.35,
    -1.05 - Math.random() * 0.4
  );
  const angVel = new THREE.Vector3(
    (8.5 + Math.random() * 4.5) * (Math.random() > 0.5 ? 1 : -1),
    (5.5 + Math.random() * 4.0) * sideSign,
    (9.0 + Math.random() * 4.5) * -sideSign
  );

  // Orientação inicial totalmente aleatória ao sair da mão
  const quat = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(
      Math.random() * Math.PI * 2,
      Math.random() * Math.PI * 2,
      Math.random() * Math.PI * 2
    )
  );

  const worldUp = new THREE.Vector3(0, 1, 0);
  const xAxis = new THREE.Vector3();
  const yAxis = new THREE.Vector3();
  const zAxis = new THREE.Vector3();
  const rotMat = new THREE.Matrix4();
  const worldNormal = new THREE.Vector3();
  const bestNormal = new THREE.Vector3();
  const torqueAxis = new THREE.Vector3();
  const stepAxis = new THREE.Vector3();
  const stepQ = new THREE.Quaternion();

  const frames: SimulatedFrame[] = [{ t: 0, pos: pos.clone(), quat: quat.clone() }];
  const bounces: SimulatedBounce[] = [];
  let lastBounceTime = -1;
  let calmSteps = 0;
  let simTime = 0;

  for (let i = 1; i <= maxSteps; i++) {
    simTime = i * stepDt;

    // Gravidade firme para queda realista de dado pesado
    vel.y -= 31.0 * stepDt;
    pos.addScaledVector(vel, stepDt);

    // Integração angular genuína pelo vetor de velocidade angular
    const angSpeed = angVel.length();
    if (angSpeed > 1e-5) {
      stepAxis.copy(angVel).divideScalar(angSpeed);
      stepQ.setFromAxisAngle(stepAxis, angSpeed * stepDt);
      quat.premultiply(stepQ).normalize();
    }

    // Altura exata de suporte do cubo rotacionado (vértice mais baixo encostando no feltro)
    rotMat.makeRotationFromQuaternion(quat);
    rotMat.extractBasis(xAxis, yAxis, zAxis);
    const supportY = DIE_HALF * (Math.abs(xAxis.y) + Math.abs(yAxis.y) + Math.abs(zAxis.y));

    let onFelt = false;
    if (pos.y <= supportY) {
      pos.y = supportY;
      onFelt = true;

      if (vel.y < -0.58) {
        const impact = Math.min(1, Math.abs(vel.y) / 9.2);
        if (simTime - lastBounceTime > 0.055) {
          bounces.push({ t: simTime, intensity: impact, fired: false });
          lastBounceTime = simTime;
        }
        // Quique contido + atrito do feltro para rolar menos e parar com firmeza
        vel.y = -vel.y * (0.36 + Math.random() * 0.05);
        vel.x *= 0.72;
        vel.z *= 0.72;
        angVel.x += vel.z * 0.65;
        angVel.z -= vel.x * 0.65;
        angVel.multiplyScalar(0.78);
      } else {
        vel.y = 0;
        // Atrito contínuo do feltro de lã enquanto desliza/rola
        const linDrag = Math.exp(-5.0 * stepDt);
        vel.x *= linDrag;
        vel.z *= linDrag;
        // Acoplamento de rolagem: rotação horizontal acompanha deslocamento real
        pos.x += angVel.z * DIE_HALF * 0.12 * stepDt;
        pos.z -= angVel.x * DIE_HALF * 0.12 * stepDt;
      }
    }

    // Rebote nas bordas de mogno da mesa
    if (pos.x > SIM_BOUND_X) {
      pos.x = SIM_BOUND_X;
      vel.x = -Math.abs(vel.x) * 0.52;
      angVel.z *= -0.68;
      if (simTime - lastBounceTime > 0.055) {
        bounces.push({ t: simTime, intensity: 0.45, fired: false });
        lastBounceTime = simTime;
      }
    } else if (pos.x < -SIM_BOUND_X) {
      pos.x = -SIM_BOUND_X;
      vel.x = Math.abs(vel.x) * 0.52;
      angVel.z *= -0.68;
      if (simTime - lastBounceTime > 0.055) {
        bounces.push({ t: simTime, intensity: 0.45, fired: false });
        lastBounceTime = simTime;
      }
    }

    if (pos.z > SIM_BOUND_Z) {
      pos.z = SIM_BOUND_Z;
      vel.z = -Math.abs(vel.z) * 0.52;
      angVel.x *= -0.68;
      if (simTime - lastBounceTime > 0.055) {
        bounces.push({ t: simTime, intensity: 0.45, fired: false });
        lastBounceTime = simTime;
      }
    } else if (pos.z < -SIM_BOUND_Z) {
      pos.z = -SIM_BOUND_Z;
      vel.z = Math.abs(vel.z) * 0.52;
      angVel.x *= -0.68;
      if (simTime - lastBounceTime > 0.055) {
        bounces.push({ t: simTime, intensity: 0.45, fired: false });
        lastBounceTime = simTime;
      }
    }

    // Contato rígido realista com o feltro:
    // Em vez de amortecer em câmera lenta enquanto inclina, a gravidade acelera a queda
    // da face sobre o feltro até ela "bater" seca (com pequeno quique real de impacto).
    if (onFelt && Math.abs(vel.y) < 0.45) {
      let bestDot = -2;
      for (const item of FACE_LOCAL_NORMALS) {
        worldNormal.copy(item.normal).applyQuaternion(quat);
        if (worldNormal.y > bestDot) {
          bestDot = worldNormal.y;
          bestNormal.copy(worldNormal);
        }
      }
      torqueAxis.crossVectors(bestNormal, worldUp);
      const tiltSin = torqueAxis.length();
      const tiltAngle = Math.acos(Math.max(-1, Math.min(1, bestDot)));

      if (tiltSin > 1e-4) {
        const axisDir = torqueAxis.divideScalar(tiltSin);

        // Torque gravitacional real do cubo tombando sobre a aresta (não desacelera perto do chão!)
        // A velocidade angular cresce durante a queda até o choque seco no feltro.
        const gravityAlpha = 52.0 * Math.sin(Math.min(Math.PI * 0.48, tiltAngle + 0.14));
        angVel.addScaledVector(axisDir, gravityAlpha * stepDt);

        // Pequeno atrito de ar/feltro apenas enquanto gira livremente no plano vertical
        const spinDrag = Math.exp(-0.95 * stepDt);
        angVel.multiplyScalar(spinDrag);

        // Detecção do choque seco da face plana ao bater no feltro (atravessando a posição reta)
        const alignedRate = angVel.dot(axisDir);
        if (tiltAngle < 0.085 && alignedRate > 0.25) {
          // O dado bateu com a face plana na mesa!
          const impactStrength = Math.min(1, alignedRate / 9.5);
          if (impactStrength > 0.14 && simTime - lastBounceTime > 0.045) {
            bounces.push({ t: simTime, intensity: Math.min(0.65, impactStrength * 0.72), fired: false });
            lastBounceTime = simTime;
          }

          if (alignedRate > 2.6) {
            // Rebatida curta e seca típica de dado de cassino sobre feltro fino
            angVel.addScaledVector(axisDir, -alignedRate * 1.24);
            vel.y = Math.min(1.15, alignedRate * 0.14);
            vel.x *= 0.65;
            vel.z *= 0.65;
          } else {
            // Energia baixa: face assenta firme e plana instantaneamente no contato
            const alignQ = new THREE.Quaternion().setFromUnitVectors(bestNormal, worldUp);
            quat.premultiply(alignQ).normalize();
            angVel.set(0, angVel.y * 0.25, 0);
            rotMat.makeRotationFromQuaternion(quat);
            rotMat.extractBasis(xAxis, yAxis, zAxis);
            pos.y = DIE_HALF * (Math.abs(xAxis.y) + Math.abs(yAxis.y) + Math.abs(zAxis.y));
            vel.y = 0;
            vel.x *= 0.45;
            vel.z *= 0.45;
          }
        }
      } else {
        // Totalmente plano no feltro: só desacelera o giro residual horizontal (yaw)
        angVel.x = 0;
        angVel.z = 0;
        angVel.y *= Math.exp(-8.5 * stepDt);
      }

      const speedNow = Math.hypot(vel.x, vel.z);
      const angNow = angVel.length();
      if (speedNow < 0.04 && angNow < 0.12 && bestDot > 0.9994) {
        calmSteps += 1;
      } else {
        calmSteps = 0;
      }
    } else {
      calmSteps = 0;
    }

    frames.push({ t: simTime, pos: pos.clone(), quat: quat.clone() });

    if (calmSteps >= 6 && simTime >= 0.65) {
      break;
    }
  }

  // Descobre qual face caiu naturalmente para cima no fim da simulação física
  let naturalFace: DieFaceNumber = 1;
  let maxDot = -2;
  for (const item of FACE_LOCAL_NORMALS) {
    worldNormal.copy(item.normal).applyQuaternion(quat);
    if (worldNormal.y > maxDot) {
      maxDot = worldNormal.y;
      naturalFace = item.face;
    }
  }

  // Se o limite de passos terminou ainda com um ângulo residual (raro), conclui a queda
  // gravitacional real acelerada (sem flutuação/easing lento artificial).
  const naturalLocalNormal = FACE_LOCAL_NORMALS.find((f) => f.face === naturalFace)!.normal;
  worldNormal.copy(naturalLocalNormal).applyQuaternion(quat);
  if (worldNormal.y < 0.9995) {
    let tipSpeed = Math.max(2.2, angVel.length());
    let guard = 0;
    while (guard < 24) {
      worldNormal.copy(naturalLocalNormal).applyQuaternion(quat);
      const angleLeft = Math.acos(Math.max(-1, Math.min(1, worldNormal.y)));
      if (angleLeft < 0.015) {
        const alignQ = new THREE.Quaternion().setFromUnitVectors(worldNormal, worldUp);
        quat.premultiply(alignQ).normalize();
        break;
      }
      guard += 1;
      simTime += stepDt;
      tipSpeed += 52.0 * Math.sin(Math.min(Math.PI * 0.48, angleLeft + 0.16)) * stepDt;
      const stepRad = Math.min(angleLeft, tipSpeed * stepDt);
      const axis = torqueAxis.crossVectors(worldNormal, worldUp).normalize();
      stepQ.setFromAxisAngle(axis, stepRad);
      quat.premultiply(stepQ).normalize();
      rotMat.makeRotationFromQuaternion(quat);
      rotMat.extractBasis(xAxis, yAxis, zAxis);
      pos.y = DIE_HALF * (Math.abs(xAxis.y) + Math.abs(yAxis.y) + Math.abs(zAxis.y));
      frames.push({ t: simTime, pos: pos.clone(), quat: quat.clone() });
    }
    bounces.push({ t: simTime, intensity: 0.24, fired: false });
    rotMat.makeRotationFromQuaternion(quat);
    rotMat.extractBasis(xAxis, yAxis, zAxis);
    pos.y = DIE_HALF * (Math.abs(xAxis.y) + Math.abs(yAxis.y) + Math.abs(zAxis.y));
    frames.push({ t: simTime + stepDt, pos: pos.clone(), quat: quat.clone() });
  }

  // Calcula rotação ortogonal exata de simetria do cubo (90°/180°):
  // Q_remap * n_target === n_natural => no fim do movimento físico puro, targetFace fica no topo!
  const qTarget = getBaseFaceUpQuaternion(targetFace, new THREE.Quaternion());
  const qNaturalInv = getBaseFaceUpQuaternion(naturalFace, new THREE.Quaternion()).invert();
  const remapQuat = qNaturalInv.multiply(qTarget).normalize();

  return {
    frames,
    bounces,
    duration: frames[frames.length - 1]?.t || 0.9,
    remapQuat,
  };
}

/** Cria textura procedural de feltro verde de cassino clássico com moldura dourada */
function createFeltTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Base verde esmeralda de mesa de craps/cassino
  const grad = ctx.createRadialGradient(size * 0.5, size * 0.48, 30, size * 0.5, size * 0.5, size * 0.72);
  grad.addColorStop(0, '#135E3A');
  grad.addColorStop(0.55, '#0D492C');
  grad.addColorStop(1, '#072E1B');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Grão sutil de lã/feltro
  for (let i = 0; i < 6500; i++) {
    const x = (i * 7919) % size;
    const y = (i * 104729) % size;
    const bright = i % 2 === 0;
    ctx.fillStyle = bright ? 'rgba(255, 255, 255, 0.032)' : 'rgba(0, 0, 0, 0.05)';
    ctx.fillRect(x, y, 2, 1);
  }

  // Moldura Art Déco dourada gravada no feltro
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.42)';
  ctx.lineWidth = 3;
  ctx.strokeRect(30, 30, size - 60, size - 60);
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(42, 42, size - 84, size - 84);

  // Arco central discreto de mesa de apostas
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 118, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.28)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 108, 0, Math.PI * 2);
  ctx.setLineDash([7, 7]);
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.22)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.setLineDash([]);

  // Losango ornamental central
  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.2)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-42, -42, 84, 84);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Cria textura procedural de mogno envernizado para as bordas da mesa */
function createMahoganyTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const base = ctx.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, '#4A2116');
  base.addColorStop(0.5, '#3A170E');
  base.addColorStop(1, '#290E08');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  // Veios orgânicos de madeira
  for (let y = 0; y < h; y += 3) {
    const alpha = 0.08 + ((y * 17) % 10) * 0.012;
    ctx.strokeStyle = y % 6 === 0 ? `rgba(110, 52, 28, ${alpha})` : `rgba(18, 6, 3, ${alpha})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(w * 0.33, y + Math.sin(y * 0.15) * 3, w * 0.66, y - Math.cos(y * 0.12) * 3, w, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Cria textura de sombra de contato suave sob o dado */
function createSoftShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.68)');
  grad.addColorStop(0.45, 'rgba(0, 0, 0, 0.32)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Monta um dado 3D composto realista com bordas chanfradas e pontos escavados em todas as 6 faces */
function buildRealisticDieGroup(disposables: Array<{ dispose: () => void }>): THREE.Group {
  const group = new THREE.Group();

  // Corpo de marfim/acrílico chanfrado de alta precisão
  const bodyGeo = new RoundedBoxGeometry(DIE_SIZE, DIE_SIZE, DIE_SIZE, 5, 0.13);
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xfbf4e4,
    roughness: 0.15,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.07,
    reflectivity: 0.9,
  });
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);
  disposables.push(bodyGeo, bodyMat);

  // Materiais dos pontos (1 em carmesim de cassino + anel dourado; 2..6 em ônix brilhante)
  const pipRedMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.24,
    metalness: 0.1,
  });
  const pipDarkMat = new THREE.MeshStandardMaterial({
    color: 0x141318,
    roughness: 0.22,
    metalness: 0.15,
  });
  const pipRimMat = new THREE.MeshStandardMaterial({
    color: 0xd4c3a3,
    roughness: 0.45,
    metalness: 0.05,
  });
  const pipGoldRingMat = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    roughness: 0.28,
    metalness: 0.85,
  });

  // Geometrias compartilhadas para cavidade (anel) e miolo do ponto
  const pipStdGeo = new THREE.CylinderGeometry(0.082, 0.072, 0.016, 20);
  const pipOneGeo = new THREE.CylinderGeometry(0.118, 0.104, 0.018, 24);
  const pipRimGeo = new THREE.RingGeometry(0.078, 0.098, 20);
  const pipOneRingGeo = new THREE.RingGeometry(0.114, 0.136, 24);
  disposables.push(
    pipRedMat,
    pipDarkMat,
    pipRimMat,
    pipGoldRingMat,
    pipStdGeo,
    pipOneGeo,
    pipRimGeo,
    pipOneRingGeo
  );

  const s = 0.235;
  const PIP_COORDS: Record<DieFaceNumber, Array<[number, number]>> = {
    1: [[0, 0]],
    2: [
      [-s, -s],
      [s, s],
    ],
    3: [
      [-s, -s],
      [0, 0],
      [s, s],
    ],
    4: [
      [-s, -s],
      [s, -s],
      [-s, s],
      [s, s],
    ],
    5: [
      [-s, -s],
      [s, -s],
      [0, 0],
      [-s, s],
      [s, s],
    ],
    6: [
      [-s, -s],
      [s, -s],
      [-s, 0],
      [s, 0],
      [-s, s],
      [s, s],
    ],
  };

  type FacePlacement = {
    face: DieFaceNumber;
    pos: [number, number, number];
    rot: [number, number, number];
  };

  const placements: FacePlacement[] = [
    { face: 1, pos: [0, DIE_HALF, 0], rot: [0, 0, 0] },
    { face: 6, pos: [0, -DIE_HALF, 0], rot: [Math.PI, 0, 0] },
    { face: 2, pos: [0, 0, DIE_HALF], rot: [Math.PI / 2, 0, 0] },
    { face: 5, pos: [0, 0, -DIE_HALF], rot: [-Math.PI / 2, 0, 0] },
    { face: 3, pos: [DIE_HALF, 0, 0], rot: [0, 0, -Math.PI / 2] },
    { face: 4, pos: [-DIE_HALF, 0, 0], rot: [0, 0, Math.PI / 2] },
  ];

  for (const p of placements) {
    const faceGroup = new THREE.Group();
    faceGroup.position.set(p.pos[0], p.pos[1], p.pos[2]);
    faceGroup.rotation.set(p.rot[0], p.rot[1], p.rot[2]);
    const isOne = p.face === 1;

    for (const [u, v] of PIP_COORDS[p.face]) {
      const pip = new THREE.Mesh(isOne ? pipOneGeo : pipStdGeo, isOne ? pipRedMat : pipDarkMat);
      pip.position.set(u, 0.002, v);
      faceGroup.add(pip);

      const rim = new THREE.Mesh(isOne ? pipOneRingGeo : pipRimGeo, isOne ? pipGoldRingMat : pipRimMat);
      rim.rotation.x = -Math.PI / 2;
      rim.position.set(u, 0.004, v);
      faceGroup.add(rim);
    }
    group.add(faceGroup);
  }

  return group;
}

/** Cria pilhas decorativas de fichas de cassino nos cantos da mesa */
function buildChipStack(
  x: number,
  z: number,
  count: number,
  colorHex: number,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const stack = new THREE.Group();
  const chipGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.055, 22);
  const chipMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.32,
    metalness: 0.14,
  });
  const inlayGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.058, 18);
  const inlayMat = new THREE.MeshStandardMaterial({
    color: 0xf4ecd8,
    roughness: 0.4,
    metalness: 0.08,
  });
  disposables.push(chipGeo, chipMat, inlayGeo, inlayMat);

  for (let i = 0; i < count; i++) {
    const chip = new THREE.Mesh(chipGeo, chipMat);
    const jitterX = Math.sin(i * 2.1) * 0.012;
    const jitterZ = Math.cos(i * 1.7) * 0.012;
    chip.position.set(jitterX, 0.028 + i * 0.057, jitterZ);
    chip.castShadow = true;
    chip.receiveShadow = true;
    stack.add(chip);

    if (i === count - 1) {
      const inlay = new THREE.Mesh(inlayGeo, inlayMat);
      inlay.position.set(jitterX, 0.028 + i * 0.057, jitterZ);
      stack.add(inlay);
    }
  }

  stack.position.set(x, 0, z);
  return stack;
}

export const CasinoDice3DStage: React.FC<CasinoDice3DStageProps> = ({
  targetFace,
  rollTrigger,
  onRollSettled,
  onDieBounce,
  heightClassName = 'h-[155px] sm:h-[172px]',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const callbacksRef = useRef({ onRollSettled, onDieBounce });
  callbacksRef.current = { onRollSettled, onDieBounce };

  const physRef = useRef<{
    rolling: boolean;
    elapsed: number;
    pos: THREE.Vector3;
    quat: THREE.Quaternion;
    remapQuat: THREE.Quaternion;
    trajectory: DiceRollTrajectory | null;
    pointerX: number;
    pointerY: number;
  }>({
    rolling: false,
    elapsed: 0,
    pos: new THREE.Vector3(0, DIE_HALF, 0),
    quat: new THREE.Quaternion(),
    remapQuat: new THREE.Quaternion(),
    trajectory: null,
    pointerX: 0,
    pointerY: 0,
  });

  // Inicializa face padrão ao montar
  useEffect(() => {
    const p = physRef.current;
    if (rollTrigger === 0) {
      p.remapQuat.identity();
      getBaseFaceUpQuaternion(targetFace, p.quat);
      const yawQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.28);
      p.quat.premultiply(yawQ);
    }
  }, [targetFace, rollTrigger]);

  // Dispara física de arremesso realista pré-simulada sempre que rollTrigger muda (> 0)
  useEffect(() => {
    if (rollTrigger <= 0) return;
    const p = physRef.current;

    const sideSign = rollTrigger % 2 === 0 ? 1 : -1;
    const trajectory = simulateRealisticDieRoll(targetFace, sideSign);

    p.trajectory = trajectory;
    p.remapQuat.copy(trajectory.remapQuat);
    p.rolling = true;
    p.elapsed = 0;
    if (trajectory.frames.length > 0) {
      p.pos.copy(trajectory.frames[0].pos);
      p.quat.copy(trajectory.frames[0].quat);
    }
  }, [rollTrigger, targetFace]);

  // Monta cena Three.js e loop de física/renderização
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Sonda de GPU para adaptar qualidade/pacing em WebGL por software
    const probeCanvas = document.createElement('canvas');
    const probeGl =
      probeCanvas.getContext('webgl2') ||
      probeCanvas.getContext('webgl') ||
      probeCanvas.getContext('experimental-webgl');
    if (!probeGl) {
      setWebglError(true);
      return;
    }

    const dbgInfo = (probeGl as WebGLRenderingContext).getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbgInfo
      ? String((probeGl as WebGLRenderingContext).getParameter(dbgInfo.UNMASKED_RENDERER_WEBGL) || '')
      : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|Software|Mesa/i.test(rendererStr);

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

    const dpr = Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2);
    renderer.setPixelRatio(dpr);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initW = Math.max(240, container.clientWidth || 380);
    const initH = Math.max(130, container.clientHeight || 168);
    renderer.setSize(initW, initH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Cena + RoomEnvironment para reflexos realistas no dado e detalhes de latão
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0a0e);
    scene.fog = new THREE.FogExp2(0x0b0a0e, 0.048);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();
    disposables.push(envRT);

    // Câmera com ângulo clássico de jogador olhando sobre a mesa de cassino
    const camera = new THREE.PerspectiveCamera(35, initW / initH, 0.1, 40);
    camera.position.set(0, 4.45, 4.55);
    camera.lookAt(0, 0.18, 0.05);

    // Iluminação de luminária de cassino: key quente + fill frio + rim dourado
    const hemiLight = new THREE.HemisphereLight(0xd2e4ff, 0x0c2c1b, 0.62);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.25);
    keyLight.position.set(2.8, 6.8, 3.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 16;
      keyLight.shadow.camera.left = -4.2;
      keyLight.shadow.camera.right = 4.2;
      keyLight.shadow.camera.top = 4.2;
      keyLight.shadow.camera.bottom = -4.2;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xf3c96b, 1.35, 14, 1.5);
    rimLight.position.set(-3.4, 2.8, -2.5);
    scene.add(rimLight);

    // --- MESA DE CASSINO (FELTRO + BORDAS DE MOGNO + CANTONEIRAS DE LATÃO) ---
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const feltTex = createFeltTexture(maxAniso);
    const woodTex = createMahoganyTexture(maxAniso);
    const shadowTex = createSoftShadowTexture();
    disposables.push(feltTex, woodTex, shadowTex);

    const tableW = 6.2;
    const tableD = 4.3;

    const feltGeo = new THREE.PlaneGeometry(tableW, tableD);
    const feltMat = new THREE.MeshStandardMaterial({
      map: feltTex,
      roughness: 0.92,
      metalness: 0.02,
    });
    const feltMesh = new THREE.Mesh(feltGeo, feltMat);
    feltMesh.rotation.x = -Math.PI / 2;
    feltMesh.receiveShadow = true;
    scene.add(feltMesh);
    disposables.push(feltGeo, feltMat);

    // Bordas de mogno + bumper de couro interno
    const railMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.34,
      metalness: 0.06,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd9b44a,
      roughness: 0.24,
      metalness: 0.9,
    });
    const bumperMat = new THREE.MeshStandardMaterial({
      color: 0x1c1412,
      roughness: 0.72,
      metalness: 0.05,
    });
    disposables.push(railMat, brassMat, bumperMat);

    const railH = 0.42;
    const railT = 0.36;
    const topBottomGeo = new RoundedBoxGeometry(tableW + railT * 2, railH, railT, 2, 0.05);
    const leftRightGeo = new RoundedBoxGeometry(railT, railH, tableD, 2, 0.05);
    const cornerGeo = new RoundedBoxGeometry(0.42, railH + 0.02, 0.42, 2, 0.04);
    const bumperHGeo = new THREE.BoxGeometry(tableW, 0.22, 0.08);
    const bumperVGeo = new THREE.BoxGeometry(0.08, 0.22, tableD);
    disposables.push(topBottomGeo, leftRightGeo, cornerGeo, bumperHGeo, bumperVGeo);

    const railNorth = new THREE.Mesh(topBottomGeo, railMat);
    railNorth.position.set(0, railH / 2 - 0.04, -(tableD / 2 + railT / 2));
    railNorth.receiveShadow = true;
    scene.add(railNorth);

    const railSouth = new THREE.Mesh(topBottomGeo, railMat);
    railSouth.position.set(0, railH / 2 - 0.04, tableD / 2 + railT / 2);
    scene.add(railSouth);

    const railWest = new THREE.Mesh(leftRightGeo, railMat);
    railWest.position.set(-(tableW / 2 + railT / 2), railH / 2 - 0.04, 0);
    railWest.receiveShadow = true;
    scene.add(railWest);

    const railEast = new THREE.Mesh(leftRightGeo, railMat);
    railEast.position.set(tableW / 2 + railT / 2, railH / 2 - 0.04, 0);
    railEast.receiveShadow = true;
    scene.add(railEast);

    // Bumpers internos escuros
    const bNorth = new THREE.Mesh(bumperHGeo, bumperMat);
    bNorth.position.set(0, 0.11, -tableD / 2 + 0.04);
    scene.add(bNorth);
    const bWest = new THREE.Mesh(bumperVGeo, bumperMat);
    bWest.position.set(-tableW / 2 + 0.04, 0.11, 0);
    scene.add(bWest);
    const bEast = new THREE.Mesh(bumperVGeo, bumperMat);
    bEast.position.set(tableW / 2 - 0.04, 0.11, 0);
    scene.add(bEast);

    // Cantoneiras de latão polido
    const cornerPositions: Array<[number, number]> = [
      [-(tableW / 2 + railT / 2), -(tableD / 2 + railT / 2)],
      [tableW / 2 + railT / 2, -(tableD / 2 + railT / 2)],
      [-(tableW / 2 + railT / 2), tableD / 2 + railT / 2],
      [tableW / 2 + railT / 2, tableD / 2 + railT / 2],
    ];
    for (const [cx, cz] of cornerPositions) {
      const cap = new THREE.Mesh(cornerGeo, brassMat);
      cap.position.set(cx, railH / 2 - 0.03, cz);
      scene.add(cap);
    }

    // Pilhas de fichas de cassino nos cantos traseiros
    scene.add(buildChipStack(-2.35, -1.45, 5, 0x991b1b, disposables));
    scene.add(buildChipStack(-1.82, -1.58, 3, 0xd4af37, disposables));
    scene.add(buildChipStack(2.28, -1.48, 4, 0x1e1e26, disposables));
    scene.add(buildChipStack(1.78, -1.55, 2, 0x991b1b, disposables));

    // Sombra de contato dinâmica diretamente sob o dado
    const shadowGeo = new THREE.PlaneGeometry(1.55, 1.55);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    });
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.004;
    scene.add(contactShadow);
    disposables.push(shadowGeo, shadowMat);

    // Dado 3D realista composto (pivô físico externo + malha interna com simetria ortogonal)
    const diePivotGroup = new THREE.Group();
    const dieMeshGroup = buildRealisticDieGroup(disposables);
    dieMeshGroup.quaternion.copy(physRef.current.remapQuat);
    diePivotGroup.add(dieMeshGroup);
    diePivotGroup.position.copy(physRef.current.pos);
    diePivotGroup.quaternion.copy(physRef.current.quat);
    scene.add(diePivotGroup);

    // Eventos de perda de contexto WebGL e resize
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      physRef.current.pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      physRef.current.pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    const onPointerLeave = () => {
      physRef.current.pointerX = 0;
      physRef.current.pointerY = 0;
    };
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerleave', onPointerLeave);

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(200, Math.floor(entry.contentRect.width));
      const h = Math.max(120, Math.floor(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    // Vetor pré-alocado para alvo da câmera (zero GC no loop)
    const lookTarget = new THREE.Vector3(0, 0.16, 0.05);

    let stopped = false;
    let rafId = 0;
    let timerId = 0;
    let lastTs = performance.now();

    const scheduleNext = (fn: (ts: number) => void) => {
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
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;

      const p = physRef.current;

      if (p.rolling && p.trajectory) {
        p.elapsed += dt;
        const traj = p.trajectory;

        // Dispara sons de impacto exatamente nos timestamps físicos simulados
        for (const b of traj.bounces) {
          if (!b.fired && p.elapsed >= b.t) {
            b.fired = true;
            callbacksRef.current.onDieBounce?.(b.intensity);
          }
        }

        const frames = traj.frames;
        if (p.elapsed >= traj.duration) {
          const last = frames[frames.length - 1];
          p.pos.copy(last.pos);
          p.quat.copy(last.quat);
          p.rolling = false;
          callbacksRef.current.onRollSettled?.();
        } else {
          // Interpolação fluida de alta precisão entre quadros de 120 Hz da simulação física
          const exactIdx = p.elapsed * 120;
          const idx0 = Math.min(frames.length - 1, Math.floor(exactIdx));
          const idx1 = Math.min(frames.length - 1, idx0 + 1);
          const alpha = exactIdx - idx0;
          p.pos.lerpVectors(frames[idx0].pos, frames[idx1].pos, alpha);
          p.quat.copy(frames[idx0].quat).slerp(frames[idx1].quat, alpha);
        }
      }

      // Aplica transform físico puro ao pivô e simetria fixa do cubo à malha interna
      dieMeshGroup.quaternion.copy(p.remapQuat);
      diePivotGroup.position.copy(p.pos);
      diePivotGroup.quaternion.copy(p.quat);

      // Atualiza sombra de contato sob o dado
      const heightAboveFelt = Math.max(0, p.pos.y - DIE_HALF);
      contactShadow.position.x = p.pos.x + heightAboveFelt * 0.14;
      contactShadow.position.z = p.pos.z + heightAboveFelt * 0.12;
      const shadowScale = 1 + heightAboveFelt * 0.36;
      contactShadow.scale.set(shadowScale, shadowScale, 1);
      shadowMat.opacity = Math.max(0.18, 0.72 - heightAboveFelt * 0.2);

      // Paralaxe discreta da câmera seguindo suavemente o dado parado ou em movimento
      const targetCamX = p.pos.x * 0.28 + p.pointerX * 0.32 + Math.sin(now * 0.0007) * 0.06;
      const targetCamY = 4.65 - p.pointerY * 0.18;
      const targetCamZ = 4.85 + p.pos.z * 0.22 + Math.cos(now * 0.0005) * 0.05;
      camera.position.x += (targetCamX - camera.position.x) * Math.min(1, dt * 4);
      camera.position.y += (targetCamY - camera.position.y) * Math.min(1, dt * 4);
      camera.position.z += (targetCamZ - camera.position.z) * Math.min(1, dt * 4);
      lookTarget.set(p.pos.x * 0.45, 0.16, p.pos.z * 0.45);
      camera.lookAt(lookTarget);

      renderer.render(scene, camera);
      scheduleNext(tick);
    };

    scheduleNext(tick);

    return () => {
      stopped = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      ro.disconnect();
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
    return (
      <div
        data-testid="dice-visual"
        className={`w-full ${heightClassName} rounded-xl border border-[#D4AF37]/30 bg-gradient-to-b from-[#0E3F27] to-[#082416] flex flex-col items-center justify-center gap-2 text-center p-3`}
      >
        <div className="w-16 h-16 rounded-2xl bg-[#FAF4E4] border-2 border-[#D4AF37] shadow-xl flex items-center justify-center font-mono-num text-3xl font-black text-[#151419]">
          {targetFace}
        </div>
        <span className="text-[11px] text-[#C5C0B8]">Mesa de Dados · Face {targetFace}</span>
      </div>
    );
  }

  return (
    <div
      data-testid="dice-visual"
      className={`relative w-full ${heightClassName} rounded-xl overflow-hidden border border-[#D4AF37]/35 bg-[#0B0A0E] shadow-[inset_0_0_24px_rgba(0,0,0,0.65)]`}
    >
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
    </div>
  );
};
