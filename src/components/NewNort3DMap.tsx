import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Crown,
  Lock,
  MapPin,
  Navigation,
  RotateCcw,
  Shield,
  Swords,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  NEW_NORT_BRIDGES,
  NEW_NORT_DISTRICTS,
  NewNortDistrictDef,
  NewNortDistrictId,
  getNewNortDistrictById,
} from '../game/newNortMapData';

interface NewNort3DMapProps {
  /** Distrito atualmente selecionado (destaca no mapa 3D) */
  selectedDistrictId: string;
  /** Distrito onde o jogador está localizado no momento */
  playerDistrictId?: string;
  /** Nome do distrito inicial/permitido (usado no badge compacto quando bloqueado) */
  homeDistrictName?: string;
  /** Se o jogador já desbloqueou viagem para os demais distritos (Soldado+) */
  travelUnlocked?: boolean;
  /** IDs de distritos bloqueados (ex.: antes de alcançar o cargo de Soldado) */
  lockedDistrictIds?: string[];
  /** Mensagem curta exibida quando o distrito está bloqueado */
  lockMessage?: string;
  /** Chamado ao clicar/tocar em um distrito no mapa 3D */
  onSelectDistrict?: (districtId: NewNortDistrictId) => void;
  /** Chamado ao confirmar viagem para o distrito selecionado */
  onTravel?: (district: NewNortDistrictDef) => void;
  /** Exibe o balão interativo de ações dentro do mapa 3D */
  showActionBalloon?: boolean;
  /** Ocupa todo o layout disponível entre a barra superior e a barra inferior */
  fullBleed?: boolean;
  /** ID da família atual do jogador (usado para exibir Declarar Guerra em distritos rivais) */
  playerOrgId?: string;
  /** Se o jogador está preso (desabilita ações presenciais) */
  imprisoned?: boolean;
  /** Ações rápidas disparadas pelo balão interativo dentro do mapa */
  onDistrictAction?: (action: 'invest' | 'fortify' | 'war', district: NewNortDistrictDef) => void;
  /** Modo compacto usado no criador de personagem */
  compact?: boolean;
  /** Altura CSS do canvas 3D */
  heightClassName?: string;
}

const FIXED_TARGET_Y = 0.25;
const FIXED_TARGET_Z = 0.1;
const COMPASS_OUTER_RADIUS = 8.62;

function computeRestingCamera(
  width: number,
  height: number,
  fovDeg: number,
  polarDeg: number,
  fullBleed: boolean
): { camY: number; camZOffset: number; dist: number } {
  const aspect = Math.max(0.42, width / Math.max(1, height));
  const fovRad = (fovDeg * Math.PI) / 180;
  const hTan = Math.tan(fovRad / 2) * aspect;
  // Slightly tighter framing in full-bleed so district names stay big and readable
  // while keeping the compass ring and all 5 boroughs well covered.
  const fitHalfWidth = fullBleed ? 8.3 : 9.0;
  const distByWidth = fitHalfWidth / hTan;
  const minDist = fullBleed ? 18.0 : 20.5;
  const maxDist = fullBleed ? 27.5 : 28.5;
  const dist = Math.max(minDist, Math.min(maxDist, distByWidth));
  const polarRad = (polarDeg * Math.PI) / 180;
  return {
    camY: FIXED_TARGET_Y + Math.cos(polarRad) * dist,
    camZOffset: Math.sin(polarRad) * dist,
    dist,
  };
}

function createBoroughTopTexture(baseHex: string, gridAlpha = 0.18, muted = false): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  if (muted) {
    // Desaturate and subtly dim locked districts so they stay clearly visible but inactive
    ctx.fillStyle = 'rgba(20, 24, 34, 0.56)';
    ctx.fillRect(0, 0, size, size);
    // Subtle diagonal hatch texture signaling restricted territory
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 4;
    for (let i = -size; i < size * 2; i += 28) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i - size, size);
      ctx.stroke();
    }
  }

  // Subtle urban grid & tonal blocks
  ctx.fillStyle = `rgba(255,255,255,${((muted ? 0.08 : gridAlpha) * 0.25).toFixed(3)})`;
  for (let i = 0; i < 42; i++) {
    const x = (i * 67) % (size - 24);
    const y = (i * 97) % (size - 24);
    const w = 10 + (i % 4) * 6;
    const h = 10 + ((i + 1) % 3) * 8;
    ctx.fillRect(x, y, w, h);
  }
  ctx.strokeStyle = `rgba(18,22,28,${muted ? 0.28 : gridAlpha})`;
  ctx.lineWidth = 2;
  for (let p = 0; p < size; p += 32) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }
  ctx.strokeStyle = `rgba(255,255,255,${(gridAlpha * (muted ? 0.14 : 0.35)).toFixed(3)})`;
  ctx.lineWidth = 1;
  for (let p = 16; p < size; p += 64) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(0.28, 0.28);
  return tex;
}

function createWaterTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size * 0.72);
  grad.addColorStop(0, '#142638');
  grad.addColorStop(1, '#09111b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(130,175,215,0.06)';
  ctx.lineWidth = 1.5;
  for (let y = 8; y < size; y += 16) {
    ctx.beginPath();
    for (let x = 0; x <= size; x += 16) {
      const wave = Math.sin((x / size) * Math.PI * 4 + y * 0.15) * 2.5;
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function drawPadlock(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) {
  const bodyW = size * 0.78;
  const bodyH = size * 0.56;
  const bodyX = cx - bodyW / 2;
  const bodyY = cy - bodyH * 0.2;
  const r = size * 0.1;

  // Shackle arc
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(4, size * 0.14);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, bodyY + 2, bodyW * 0.3, Math.PI, 0, false);
  ctx.stroke();

  // Body
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(bodyX + r, bodyY);
  ctx.lineTo(bodyX + bodyW - r, bodyY);
  ctx.quadraticCurveTo(bodyX + bodyW, bodyY, bodyX + bodyW, bodyY + r);
  ctx.lineTo(bodyX + bodyW, bodyY + bodyH - r);
  ctx.quadraticCurveTo(bodyX + bodyW, bodyY + bodyH, bodyX + bodyW - r, bodyY + bodyH);
  ctx.lineTo(bodyX + r, bodyY + bodyH);
  ctx.quadraticCurveTo(bodyX, bodyY + bodyH, bodyX, bodyY + bodyH - r);
  ctx.lineTo(bodyX, bodyY + r);
  ctx.quadraticCurveTo(bodyX, bodyY, bodyX + r, bodyY);
  ctx.closePath();
  ctx.fill();

  // Keyhole
  ctx.fillStyle = '#121319';
  ctx.beginPath();
  ctx.arc(cx, bodyY + bodyH * 0.44, size * 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cx - size * 0.04, bodyY + bodyH * 0.46, size * 0.08, bodyH * 0.3);
}

function createLabelSprite(
  text: string,
  colorHex: string,
  isSelected: boolean,
  isLocked: boolean
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 148;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.font = '700 62px "Cinzel", Georgia, serif';
  const metrics = ctx.measureText(text);
  const iconSlot = isLocked ? 60 : 38;
  const padRight = 28;
  const boxW = Math.min(492, Math.max(220, metrics.width + iconSlot + padRight + 22));
  const boxH = 104;
  const bx = (canvas.width - boxW) / 2;
  const by = (canvas.height - boxH) / 2;
  const r = 22;

  ctx.fillStyle = isLocked
    ? 'rgba(15, 16, 22, 0.88)'
    : isSelected
    ? 'rgba(18, 16, 12, 0.96)'
    : 'rgba(9, 11, 16, 0.9)';
  ctx.beginPath();
  ctx.moveTo(bx + r, by);
  ctx.lineTo(bx + boxW - r, by);
  ctx.quadraticCurveTo(bx + boxW, by, bx + boxW, by + r);
  ctx.lineTo(bx + boxW, by + boxH - r);
  ctx.quadraticCurveTo(bx + boxW, by + boxH, bx + boxW - r, bodyBottom(by, boxH));
  ctx.lineTo(bx + r, by + boxH);
  ctx.quadraticCurveTo(bx, by + boxH, bx, by + boxH - r);
  ctx.lineTo(bx, by + r);
  ctx.quadraticCurveTo(bx, by, bx + r, by);
  ctx.closePath();
  ctx.fill();

  ctx.lineWidth = isSelected ? 6 : 4;
  ctx.strokeStyle = isLocked ? 'rgba(245, 158, 11, 0.65)' : isSelected ? '#F2CE62' : colorHex;
  ctx.stroke();

  if (isLocked) {
    drawPadlock(ctx, bx + 38, by + boxH / 2 + 2, 42, '#FBBF24');
  } else {
    ctx.fillStyle = colorHex;
    ctx.beginPath();
    ctx.arc(bx + 28, by + boxH / 2, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = isLocked ? '#D6D3CD' : isSelected ? '#FCE79A' : '#F4F1EA';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const textCenterX = bx + iconSlot + (boxW - iconSlot - padRight) / 2 + 6;
  ctx.fillText(text, textCenterX, by + boxH / 2 + 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    opacity: isLocked ? 0.92 : 1,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.95, 0.85, 1);
  sprite.renderOrder = 30;
  return sprite;
}

function bodyBottom(by: number, boxH: number): number {
  return by + boxH;
}

function createLockPinSprite(): THREE.Sprite {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  ctx.fillStyle = 'rgba(14, 15, 21, 0.9)';
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
  ctx.stroke();

  drawPadlock(ctx, size / 2, size / 2 + 4, 52, '#FBBF24');

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.05, 1.05, 1);
  sprite.renderOrder = 25;
  return sprite;
}

function pointInPolygon(px: number, pz: number, poly: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const zi = poly[i][1];
    const xj = poly[j][0];
    const zj = poly[j][1];
    const intersect = zi > pz !== zj > pz && px < ((xj - xi) * (pz - zi)) / (zj - zi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Pre-allocated math helpers (zero GC inside animation loop)
const _tempVec = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _dummy = new THREE.Object3D();

export const NewNort3DMap: React.FC<NewNort3DMapProps> = ({
  selectedDistrictId,
  playerDistrictId,
  homeDistrictName,
  travelUnlocked = true,
  lockedDistrictIds = [],
  lockMessage = 'Requer Soldado',
  onSelectDistrict,
  onTravel,
  showActionBalloon = false,
  fullBleed = false,
  playerOrgId,
  imprisoned = false,
  onDistrictAction,
  compact = false,
  heightClassName,
}) => {
  const lockedKey = [...lockedDistrictIds].sort().join(',');
  const lockedSet = new Set(lockedDistrictIds);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [dockOpen, setDockOpen] = useState(true);
  const [balloonOpen, setBalloonOpen] = useState(fullBleed && showActionBalloon);
  const [hoveredDistrict, setHoveredDistrict] = useState<string | null>(null);
  const [localSelected, setLocalSelected] = useState<NewNortDistrictId>(
    () => getNewNortDistrictById(selectedDistrictId).id
  );

  const activeDistrictId = onSelectDistrict
    ? getNewNortDistrictById(selectedDistrictId).id
    : localSelected;
  const activeDistrict = getNewNortDistrictById(activeDistrictId);
  const effectivePlayerDistrict = getNewNortDistrictById(playerDistrictId || activeDistrictId).id;

  const selectedRef = useRef<NewNortDistrictId>(activeDistrictId);
  const playerRef = useRef<NewNortDistrictId>(effectivePlayerDistrict);
  const hoveredRef = useRef<string | null>(null);
  const onSelectRef = useRef(onSelectDistrict);
  const restingRef = useRef({ camY: 16.0, camZOffset: 16.5, dist: 23.0 });
  const cameraGoalRef = useRef<{ active: boolean; pos: THREE.Vector3; target: THREE.Vector3 }>({
    active: false,
    pos: new THREE.Vector3(0, 16.0, FIXED_TARGET_Z + 16.5),
    target: new THREE.Vector3(0, FIXED_TARGET_Y, FIXED_TARGET_Z),
  });
  const requestRenderRef = useRef<() => void>(() => {});

  const didMountFocusRef = useRef(false);
  useEffect(() => {
    selectedRef.current = activeDistrictId;
    if (!didMountFocusRef.current) {
      didMountFocusRef.current = true;
      return;
    }
    const d = getNewNortDistrictById(activeDistrictId);
    const currentOffset = cameraGoalRef.current.pos.clone().sub(cameraGoalRef.current.target);
    const tx = d.center[0] * 0.36;
    const tz = d.center[1] * 0.36;
    cameraGoalRef.current.target.set(tx, FIXED_TARGET_Y, tz);
    cameraGoalRef.current.pos.set(
      tx + currentOffset.x,
      Math.max(restingRef.current.camY, currentOffset.y),
      tz + currentOffset.z
    );
    cameraGoalRef.current.active = true;
    requestRenderRef.current();
  }, [activeDistrictId]);

  useEffect(() => {
    playerRef.current = effectivePlayerDistrict;
    requestRenderRef.current();
  }, [effectivePlayerDistrict]);

  useEffect(() => {
    onSelectRef.current = onSelectDistrict;
  }, [onSelectDistrict]);

  const handleResetCamera = () => {
    cameraGoalRef.current.target.set(0, FIXED_TARGET_Y, FIXED_TARGET_Z);
    cameraGoalRef.current.pos.set(
      0,
      restingRef.current.camY,
      FIXED_TARGET_Z + restingRef.current.camZOffset
    );
    cameraGoalRef.current.active = true;
    requestRenderRef.current();
  };

  const handlePickDistrict = (id: NewNortDistrictId) => {
    setLocalSelected(id);
    onSelectRef.current?.(id);
    if (showActionBalloon) setBalloonOpen(true);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const lockedLookup = new Set(lockedKey ? lockedKey.split(',') : []);
    const width = Math.max(240, container.clientWidth);
    const height = Math.max(260, container.clientHeight);
    const fovDeg = fullBleed ? 50 : 46;
    // Lower resting elevation (polar ~50° full-bleed, ~44° compact) so names read clearly
    const polarDeg = fullBleed ? 49 : compact ? 43 : 45;
    const resting = computeRestingCamera(width, height, fovDeg, polarDeg, fullBleed);
    restingRef.current = resting;
    cameraGoalRef.current.pos.set(0, resting.camY, FIXED_TARGET_Z + resting.camZOffset);
    cameraGoalRef.current.target.set(0, FIXED_TARGET_Y, FIXED_TARGET_Z);

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#09111b');
    scene.fog = new THREE.FogExp2('#09111b', 0.018);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(fovDeg, width / height, 0.2, 120);
    camera.position.set(0, resting.camY, FIXED_TARGET_Z + resting.camZOffset);
    camera.lookAt(0, FIXED_TARGET_Y, FIXED_TARGET_Z);

    const fixedPolar = Math.atan2(resting.camZOffset, resting.camY - FIXED_TARGET_Y);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enableRotate = true;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.rotateSpeed = 0.72;
    controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.ROTATE,
      RIGHT: THREE.MOUSE.ROTATE,
    };
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.ROTATE,
    };
    controls.minDistance = resting.dist;
    controls.maxDistance = resting.dist;
    // Allow 360° horizontal orbit and top-down tilt, never dipping below the resting height
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = fixedPolar;
    controls.minAzimuthAngle = -Infinity;
    controls.maxAzimuthAngle = Infinity;
    controls.target.set(0, FIXED_TARGET_Y, FIXED_TARGET_Z);

    const clampOrbitBounds = () => {
      controls.target.y = FIXED_TARGET_Y;
      const minY = FIXED_TARGET_Y + Math.cos(fixedPolar) * resting.dist;
      if (camera.position.y < minY) {
        camera.position.y = minY;
      }
    };

    controls.addEventListener('start', () => {
      cameraGoalRef.current.active = false;
    });

    const hemi = new THREE.HemisphereLight('#a8c8f0', '#2b241d', 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#ffe4b8', 2.15);
    keyLight.position.set(8, 16, 10);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 38;
    const dShadow = 8.8;
    keyLight.shadow.camera.left = -dShadow;
    keyLight.shadow.camera.right = dShadow;
    keyLight.shadow.camera.top = dShadow;
    keyLight.shadow.camera.bottom = -dShadow;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#7bb3e8', 0.78);
    rimLight.position.set(-10, 8, -9);
    scene.add(rimLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const waterTex = createWaterTexture();
    waterTex.anisotropy = maxAniso;
    const waterGeo = new THREE.PlaneGeometry(88, 88);
    const waterMat = new THREE.MeshStandardMaterial({
      map: waterTex,
      roughness: 0.62,
      metalness: 0.14,
    });
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = -0.02;
    water.receiveShadow = true;
    scene.add(water);

    // Brass compass ring encircling all 5 New Nort boroughs with generous margin
    const compassGeo = new THREE.RingGeometry(8.5, COMPASS_OUTER_RADIUS, 96);
    const compassMat = new THREE.MeshStandardMaterial({
      color: '#d4af37',
      roughness: 0.32,
      metalness: 0.85,
      transparent: true,
      opacity: 0.44,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const compass = new THREE.Mesh(compassGeo, compassMat);
    compass.rotation.x = -Math.PI / 2;
    compass.position.y = 0.01;
    scene.add(compass);

    const disposables: Array<{ dispose: () => void }> = [
      waterTex,
      waterGeo,
      waterMat,
      compassGeo,
      compassMat,
      envTex,
    ];
    const clickableMeshes: THREE.Object3D[] = [];
    const boroughGroups = new Map<
      NewNortDistrictId,
      {
        group: THREE.Group;
        topMats: THREE.MeshStandardMaterial[];
        rimMats: THREE.LineBasicMaterial[];
        label: THREE.Sprite;
        def: NewNortDistrictDef;
        currentY: number;
        isLocked: boolean;
      }
    >();

    const bldgGeo = new THREE.BoxGeometry(1, 1, 1);
    disposables.push(bldgGeo);

    NEW_NORT_DISTRICTS.forEach((def, idx) => {
      const isLocked = lockedLookup.has(def.id);
      const group = new THREE.Group();
      group.name = `district_${def.id}`;

      const topTex = createBoroughTopTexture(def.color, 0.22, isLocked);
      topTex.anisotropy = maxAniso;
      disposables.push(topTex);

      const topMat = new THREE.MeshStandardMaterial({
        map: topTex,
        color: isLocked ? '#8d949e' : '#ffffff',
        emissive: new THREE.Color(isLocked ? '#14171f' : def.emissive),
        emissiveIntensity: isLocked ? 0.08 : 0.28,
        roughness: isLocked ? 0.92 : 0.72,
        metalness: isLocked ? 0.02 : 0.08,
      });
      const sideMat = new THREE.MeshStandardMaterial({
        color: isLocked
          ? new THREE.Color('#2d333d')
          : new THREE.Color(def.color).multiplyScalar(0.52),
        roughness: 0.88,
        metalness: 0.06,
      });
      const rimMat = new THREE.LineBasicMaterial({
        color: isLocked ? '#7a7f8a' : def.color,
        transparent: true,
        opacity: isLocked ? 0.42 : 0.86,
      });
      disposables.push(topMat, sideMat, rimMat);

      const topMats = [topMat];
      const rimMats = [rimMat];

      def.polygons.forEach((poly, pIdx) => {
        if (poly.length < 3) return;
        const shape = new THREE.Shape();
        shape.moveTo(poly[0][0], -poly[0][1]);
        for (let i = 1; i < poly.length; i++) {
          shape.lineTo(poly[i][0], -poly[i][1]);
        }
        shape.closePath();

        const depth = pIdx === 0 ? def.elevation : def.elevation * 0.62;
        const geo = new THREE.ExtrudeGeometry(shape, {
          depth,
          bevelEnabled: true,
          bevelThickness: 0.04,
          bevelSize: 0.035,
          bevelSegments: 2,
        });
        geo.rotateX(-Math.PI / 2);
        disposables.push(geo);

        const mesh = new THREE.Mesh(geo, [topMat, sideMat]);
        mesh.castShadow = !isSoftwareGl;
        mesh.receiveShadow = true;
        mesh.userData = { districtId: def.id };
        group.add(mesh);
        clickableMeshes.push(mesh);

        const edgesGeo = new THREE.EdgesGeometry(geo, 32);
        const rim = new THREE.LineSegments(edgesGeo, rimMat);
        disposables.push(edgesGeo);
        group.add(rim);
      });

      const mainPoly = def.polygons[0];
      const rng = seededRandom((idx + 1) * 7919);
      let minX = Infinity,
        maxX = -Infinity,
        minZ = Infinity,
        maxZ = -Infinity;
      for (const [px, pz] of mainPoly) {
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (pz < minZ) minZ = pz;
        if (pz > maxZ) maxZ = pz;
      }

      const positions: Array<{ x: number; z: number; sx: number; sy: number; sz: number }> = [];
      const targetCount =
        def.id === 'corino' ? 54 : def.id === 'bronx' ? 42 : def.id === 'orkle' ? 38 : 28;
      let tries = 0;
      while (positions.length < targetCount && tries < 600) {
        tries++;
        const bx = minX + rng() * (maxX - minX);
        const bz = minZ + rng() * (maxZ - minZ);
        if (!pointInPolygon(bx, bz, mainPoly)) continue;
        const distCenter = Math.hypot(
          bx - (def.center[0] + def.labelOffset[0]),
          bz - (def.center[1] + def.labelOffset[1])
        );
        if (distCenter < 0.35) continue;
        const sx = 0.1 + rng() * (def.id === 'corino' ? 0.13 : 0.16);
        const sz = 0.1 + rng() * (def.id === 'corino' ? 0.13 : 0.16);
        const hBase =
          0.14 + Math.pow(rng(), def.id === 'corino' ? 0.9 : 1.45) * def.skylineHeight;
        positions.push({ x: bx, z: bz, sx, sy: hBase, sz });
      }

      if (positions.length > 0) {
        const bMat = new THREE.MeshStandardMaterial({
          color: isLocked ? '#6b7280' : '#dcd8cf',
          roughness: isLocked ? 0.85 : 0.45,
          metalness: isLocked ? 0.06 : def.id === 'corino' ? 0.48 : 0.22,
        });
        disposables.push(bMat);
        const inst = new THREE.InstancedMesh(bldgGeo, bMat, positions.length);
        inst.castShadow = !isSoftwareGl;
        inst.receiveShadow = true;
        const baseColor = new THREE.Color(isLocked ? '#4e5563' : def.color);
        const shade = new THREE.Color();
        positions.forEach((b, bi) => {
          _dummy.position.set(b.x, def.elevation + 0.04 + b.sy / 2, b.z);
          _dummy.rotation.set(0, rng() * Math.PI * 0.25, 0);
          _dummy.scale.set(b.sx, b.sy, b.sz);
          _dummy.updateMatrix();
          inst.setMatrixAt(bi, _dummy.matrix);
          const lum = (isLocked ? 0.46 : 0.55) + rng() * 0.28;
          shade
            .copy(baseColor)
            .lerp(new THREE.Color(isLocked ? '#808794' : '#f4f1ea'), isLocked ? 0.2 : 0.28 + rng() * 0.24)
            .multiplyScalar(lum);
          inst.setColorAt(bi, shade);
        });
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        inst.computeBoundingSphere();
        group.add(inst);
      }

      // Big, legible borough label sprite (includes padlock inside pill if locked)
      const label = createLabelSprite(def.name, def.color, def.id === selectedRef.current, isLocked);
      label.position.set(
        def.center[0] + def.labelOffset[0],
        def.elevation + def.skylineHeight + 0.82,
        def.center[1] + def.labelOffset[1]
      );
      label.userData = { districtId: def.id };
      group.add(label);
      clickableMeshes.push(label);

      // Subtle translucent padlock emblem resting directly above locked territory surface
      if (isLocked) {
        const lockPin = createLockPinSprite();
        lockPin.position.set(def.center[0], def.elevation + 0.48, def.center[1] + 0.52);
        lockPin.userData = { districtId: def.id };
        group.add(lockPin);
        clickableMeshes.push(lockPin);
      }

      scene.add(group);
      boroughGroups.set(def.id, { group, topMats, rimMats, label, def, currentY: 0, isLocked });
    });

    const bridgeDeckMat = new THREE.MeshStandardMaterial({
      color: '#d4af37',
      roughness: 0.38,
      metalness: 0.72,
    });
    const bridgePylonMat = new THREE.MeshStandardMaterial({
      color: '#2c313c',
      roughness: 0.55,
      metalness: 0.65,
    });
    disposables.push(bridgeDeckMat, bridgePylonMat);

    NEW_NORT_BRIDGES.forEach((br) => {
      const p0 = new THREE.Vector3(br.from[0], 0.42, br.from[1]);
      const p2 = new THREE.Vector3(br.to[0], 0.42, br.to[1]);
      const mid = new THREE.Vector3(
        (br.from[0] + br.to[0]) / 2,
        br.archHeight + 0.25,
        (br.from[1] + br.to[1]) / 2
      );
      const curve = new THREE.QuadraticBezierCurve3(p0, mid, p2);
      const tubeGeo = new THREE.TubeGeometry(curve, 14, 0.042, 6, false);
      const mesh = new THREE.Mesh(tubeGeo, bridgeDeckMat);
      scene.add(mesh);
      disposables.push(tubeGeo);

      [p0, p2].forEach((pt) => {
        const pylonGeo = new THREE.CylinderGeometry(0.032, 0.048, 0.65, 6);
        const pylon = new THREE.Mesh(pylonGeo, bridgePylonMat);
        pylon.position.set(pt.x, 0.32, pt.z);
        scene.add(pylon);
        disposables.push(pylonGeo);
      });
    });

    // Player Marker Pin
    const pinGroup = new THREE.Group();
    const pinStemGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.68, 8);
    const pinHeadGeo = new THREE.OctahedronGeometry(0.22, 0);
    const pinRingGeo = new THREE.TorusGeometry(0.28, 0.028, 8, 24);
    const pinGoldMat = new THREE.MeshStandardMaterial({
      color: '#f7d86b',
      emissive: '#d4af37',
      emissiveIntensity: 0.5,
      roughness: 0.2,
      metalness: 0.9,
    });
    const pinRingMat = new THREE.MeshStandardMaterial({
      color: '#dc2626',
      emissive: '#991b1b',
      emissiveIntensity: 0.5,
      roughness: 0.35,
      metalness: 0.4,
    });
    const stem = new THREE.Mesh(pinStemGeo, pinGoldMat);
    stem.position.y = 0.34;
    const head = new THREE.Mesh(pinHeadGeo, pinGoldMat);
    head.position.y = 0.85;
    const ring = new THREE.Mesh(pinRingGeo, pinRingMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.04;
    pinGroup.add(stem, head, ring);
    scene.add(pinGroup);
    disposables.push(pinStemGeo, pinHeadGeo, pinRingGeo, pinGoldMat, pinRingMat);

    // Raycasting
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let lastMoveCheck = 0;
    let pointerDownPos = { x: 0, y: 0 };

    const updateNdc = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const pickDistrictAt = (ev: PointerEvent): NewNortDistrictId | null => {
      updateNdc(ev);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const id = hits[0].object.userData?.districtId as NewNortDistrictId | undefined;
        return id || null;
      }
      return null;
    };

    const onPointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const onPointerUp = (ev: PointerEvent) => {
      const moveDist = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
      if (moveDist > 8) return;
      const hitId = pickDistrictAt(ev);
      if (hitId) {
        handlePickDistrict(hitId);
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      const now = performance.now();
      if (now - lastMoveCheck < 55) return;
      lastMoveCheck = now;
      const hitId = pickDistrictAt(ev);
      if (hitId !== hoveredRef.current) {
        hoveredRef.current = hitId;
        setHoveredDistrict(hitId);
        renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
        requestRender();
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastTs = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush?.();
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        if (disposed) {
          gl.deleteSync?.(sync);
          return;
        }
        const st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function applyVisualStates(dt: number): boolean {
      let animating = false;
      const selId = selectedRef.current;
      const hovId = hoveredRef.current;
      const pId = playerRef.current;

      boroughGroups.forEach((entry, id) => {
        const isSel = id === selId;
        const isHov = id === hovId;
        const targetY = entry.isLocked
          ? isSel
            ? 0.08
            : 0
          : isSel
          ? 0.24
          : isHov
          ? 0.12
          : 0;
        const nextY = THREE.MathUtils.damp(entry.currentY, targetY, 7.5, dt);
        if (Math.abs(nextY - targetY) > 0.004) animating = true;
        entry.currentY = nextY;
        entry.group.position.y = nextY;

        const targetEmissive = entry.isLocked
          ? isSel
            ? 0.14
            : 0.06
          : isSel
          ? 0.62
          : isHov
          ? 0.44
          : 0.2;
        entry.topMats[0].emissiveIntensity = THREE.MathUtils.damp(
          entry.topMats[0].emissiveIntensity,
          targetEmissive,
          8,
          dt
        );
        entry.rimMats[0].color.set(
          entry.isLocked ? (isSel ? '#f59e0b' : '#7a7f8a') : isSel ? '#f4d36c' : entry.def.color
        );
        entry.rimMats[0].opacity = entry.isLocked
          ? isSel
            ? 0.72
            : 0.42
          : isSel
          ? 1
          : isHov
          ? 0.95
          : 0.78;

        const targetScale = isSel ? 2.95 : isHov ? 2.82 : 2.65;
        const nextSX = THREE.MathUtils.damp(entry.label.scale.x, targetScale, 8, dt);
        entry.label.scale.set(nextSX, nextSX * 0.289, 1);

        if (id === pId) {
          pinGroup.position.set(
            entry.def.center[0] - 0.18,
            entry.def.elevation + entry.currentY + 0.04,
            entry.def.center[1] + 0.26
          );
        }
      });

      if (cameraGoalRef.current.active) {
        _targetCamPos.copy(cameraGoalRef.current.pos);
        _targetLookAt.copy(cameraGoalRef.current.target);
        camera.position.lerp(_targetCamPos, 1 - Math.exp(-5.2 * dt));
        controls.target.lerp(_targetLookAt, 1 - Math.exp(-5.2 * dt));
        if (
          camera.position.distanceTo(_targetCamPos) < 0.05 &&
          controls.target.distanceTo(_targetLookAt) < 0.04
        ) {
          cameraGoalRef.current.active = false;
        } else {
          animating = true;
        }
      }

      controls.update();
      clampOrbitBounds();
      return animating;
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        const now = performance.now();
        const dt = Math.min(0.08, Math.max(0.008, (now - lastTs) / 1000));
        lastTs = now;
        renderDirty = false;
        const stillAnimating = applyVisualStates(dt);
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (!disposed && (renderDirty || stillAnimating)) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    requestRenderRef.current = requestRender;
    controls.addEventListener('change', requestRender);

    const ro = new ResizeObserver(() => {
      if (disposed) return;
      const w = Math.max(200, container.clientWidth);
      const h = Math.max(220, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    ro.observe(container);

    _tempVec.set(0, 0, 0);
    requestRender();

    return () => {
      disposed = true;
      ro.disconnect();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, [compact, fullBleed, lockedKey]);

  const isPlayerHere = activeDistrict.id === effectivePlayerDistrict;
  const isSelectedLocked = lockedSet.has(activeDistrict.id);

  // Full-bleed edge-to-edge map mode (for the Mapa tab)
  if (fullBleed) {
    return (
      <div
        data-testid="new-nort-3d-map"
        className="relative flex-1 w-full h-full min-h-[420px] bg-[#09111b] overflow-hidden"
      >
        <div
          ref={mountRef}
          className="absolute inset-0 w-full h-full touch-none select-none"
          aria-label="Mapa interativo de New Nort com os distritos Orkle, Nort Dange, Corino, Bronx e Atlantic"
        />

        {/* Top-Left Compact City & Access Badge */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 z-10 flex flex-col gap-1.5 max-w-[78%]">
          <div className="inline-flex items-center gap-2 rounded-xl border border-[#D4AF37]/35 bg-[#090d14]/88 px-2.5 py-1.5 shadow-lg">
            <Compass className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
            <div className="leading-tight">
              <div className="font-display text-xs font-bold text-[#F4F1EA] tracking-wide">
                New Nort
              </div>
              <div className="text-[10px] text-[#A6A199]">
                {hoveredDistrict
                  ? `Distrito: ${getNewNortDistrictById(hoveredDistrict).name}`
                  : travelUnlocked
                  ? '5 distritos · Gire 360°'
                  : `Apenas ${homeDistrictName || activeDistrict.name}`}
              </div>
            </div>
          </div>

          {!travelUnlocked && (
            <div
              data-testid="map-soldado-lock-banner"
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/45 bg-[#1B160E]/92 px-2.5 py-1 text-[10px] font-medium text-[#F3D878] shadow-lg"
            >
              <Lock className="w-3 h-3 text-[#D4AF37] shrink-0" />
              <span>Outros distritos bloqueados até Soldado</span>
            </div>
          )}

          {imprisoned && (
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/45 bg-amber-950/88 px-2.5 py-1 text-[10px] font-medium text-amber-100 shadow-lg">
              <Lock className="w-3 h-3 text-amber-400 shrink-0" />
              <span>Viagens bloqueadas na prisão</span>
            </div>
          )}
        </div>

        {/* Top-Right Reset Camera Button */}
        <button
          type="button"
          data-testid="map-reset-cam-btn"
          onClick={handleResetCamera}
          title="Centralizar mapa"
          aria-label="Centralizar câmera do mapa"
          className="btn-tactile absolute top-2.5 right-2.5 z-10 inline-flex items-center justify-center p-2 rounded-xl border border-white/15 bg-[#090d14]/88 hover:border-[#D4AF37]/60 text-[#D4AF37] cursor-pointer shadow-lg"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        {/* Bottom Floating Stack inside the Map (Legend + Interactive Actions Balloon) */}
        <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-20 flex flex-col gap-2">
          {/* Family Color Legend */}
          <div
            data-testid="map-family-legend"
            className="pointer-events-auto self-center inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] text-[#E4E0D8] py-1 px-3 rounded-full border border-white/12 bg-[#0b0e15]/88 shadow-md"
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#c83232] shrink-0" />
              <span>Cosa Nostra</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2f6fd6] shrink-0" />
              <span>&apos;Ndrangheta</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#e5b626] shrink-0" />
              <span>Camorra</span>
            </span>
          </div>

          {showActionBalloon && balloonOpen ? (
            <div
              data-testid="map-action-balloon"
              className="pointer-events-auto animate-modal-pop rounded-2xl border border-[#D4AF37]/60 bg-[#0d1017]/94 p-3 shadow-[0_12px_32px_rgba(0,0,0,0.85)]"
            >
              <div className="flex items-start justify-between gap-2 pb-2 border-b border-white/10">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: isSelectedLocked ? '#7a7f8a' : activeDistrict.color }}
                    />
                    <span className="font-display text-sm font-bold text-[#F4F1EA]">
                      {activeDistrict.name}
                    </span>
                    {isPlayerHere && (
                      <span className="text-[10px] font-semibold text-emerald-400">· Local Atual</span>
                    )}
                    {isSelectedLocked && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-400">
                        <Lock className="w-2.5 h-2.5" />
                        {lockMessage}
                      </span>
                    )}
                  </div>
                  <div
                    data-testid="map-selected-district-family"
                    className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] text-[#B8B3AB] mt-0.5"
                  >
                    <span className="inline-flex items-center gap-1">
                      <Crown className="w-2.5 h-2.5 shrink-0" style={{ color: activeDistrict.color }} />
                      <span className="font-semibold" style={{ color: activeDistrict.color }}>
                        {activeDistrict.ownerOrgName}
                      </span>
                    </span>
                    <span>Economia: <strong className="text-[#F4F1EA]">{activeDistrict.economy}</strong></span>
                    <span>Segurança: <strong className="text-[#F4F1EA]">{activeDistrict.security}</strong></span>
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="map-balloon-close"
                  onClick={() => setBalloonOpen(false)}
                  aria-label="Minimizar balão de ações"
                  className="p-1 rounded-lg text-[#9C978E] hover:text-[#F4F1EA] hover:bg-white/10 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5 pt-2">
                <button
                  type="button"
                  data-testid="map-travel-btn"
                  onClick={() => onTravel?.(activeDistrict)}
                  disabled={!onTravel || imprisoned || isPlayerHere || isSelectedLocked}
                  className={`btn-tactile inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-bold border whitespace-nowrap ${
                    isPlayerHere
                      ? 'border-emerald-500/40 bg-emerald-950/35 text-emerald-300 cursor-default'
                      : !onTravel || imprisoned || isSelectedLocked
                      ? 'border-white/10 bg-[#15161c] text-[#7E7A72] cursor-not-allowed'
                      : 'border-[#D4AF37]/60 bg-[#991B1B] hover:bg-[#B42121] text-[#F4F1EA] cursor-pointer'
                  }`}
                >
                  {isPlayerHere ? (
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                  ) : isSelectedLocked || imprisoned ? (
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Navigation className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{isPlayerHere ? 'Local Atual' : 'Fazer Viagem'}</span>
                </button>

                <button
                  type="button"
                  data-testid="map-invest-btn"
                  onClick={() => onDistrictAction?.('invest', activeDistrict)}
                  disabled={!onDistrictAction || isSelectedLocked}
                  className={`btn-tactile inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-bold border whitespace-nowrap ${
                    !onDistrictAction || isSelectedLocked
                      ? 'border-white/10 bg-[#15161c] text-[#7E7A72] cursor-not-allowed'
                      : 'border-emerald-500/45 bg-emerald-950/35 hover:bg-emerald-900/45 text-emerald-200 cursor-pointer'
                  }`}
                >
                  <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                  <span>Investir</span>
                </button>

                <button
                  type="button"
                  data-testid="map-fortify-btn"
                  onClick={() => onDistrictAction?.('fortify', activeDistrict)}
                  disabled={!onDistrictAction || isSelectedLocked}
                  className={`btn-tactile inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-bold border whitespace-nowrap ${
                    !onDistrictAction || isSelectedLocked
                      ? 'border-white/10 bg-[#15161c] text-[#7E7A72] cursor-not-allowed'
                      : 'border-sky-500/45 bg-sky-950/35 hover:bg-sky-900/45 text-sky-200 cursor-pointer'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5 shrink-0" />
                  <span>Fortificar</span>
                </button>

                <button
                  type="button"
                  data-testid="map-war-btn"
                  onClick={() => onDistrictAction?.('war', activeDistrict)}
                  disabled={
                    !onDistrictAction ||
                    imprisoned ||
                    (Boolean(playerOrgId) && playerOrgId === activeDistrict.ownerOrgId)
                  }
                  className={`btn-tactile inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-bold border whitespace-nowrap ${
                    !onDistrictAction ||
                    imprisoned ||
                    (Boolean(playerOrgId) && playerOrgId === activeDistrict.ownerOrgId)
                      ? 'border-white/10 bg-[#15161c] text-[#7E7A72] cursor-not-allowed'
                      : 'border-red-500/55 bg-red-950/45 hover:bg-red-900/55 text-red-200 cursor-pointer'
                  }`}
                >
                  <Swords className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {playerOrgId && playerOrgId === activeDistrict.ownerOrgId
                      ? 'Sua Família'
                      : 'Declarar Guerra'}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              data-testid="map-open-balloon-btn"
              onClick={() => setBalloonOpen(true)}
              className="pointer-events-auto self-center inline-flex items-center gap-2 rounded-xl border border-[#D4AF37]/60 bg-[#0d1017]/92 px-3.5 py-2 text-xs font-bold text-[#F3D878] shadow-lg cursor-pointer"
            >
              <span
                className="w-2.5 h-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: isSelectedLocked ? '#7a7f8a' : activeDistrict.color }}
              />
              <span>Ações em {activeDistrict.name}</span>
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  }

  // Embedded card mode (Character Creator)
  return (
    <div
      data-testid="new-nort-3d-map"
      className="w-full overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-[#09111b] shadow-2xl flex flex-col"
    >
      <div
        className={`relative w-full overflow-hidden ${
          heightClassName || (compact ? 'h-[280px]' : 'h-[360px]')
        }`}
      >
        <div
          ref={mountRef}
          className="w-full h-full touch-none select-none"
          aria-label="Mapa interativo de New Nort com os distritos Orkle, Nort Dange, Corino, Bronx e Atlantic"
        />

        <div className="pointer-events-none absolute top-2.5 left-2.5 z-10 flex items-center gap-2 rounded-xl border border-[#D4AF37]/35 bg-[#090d14]/90 px-2.5 py-1 shadow-lg">
          <Compass className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
          <div className="leading-tight">
            <div className="font-display text-[11px] font-bold text-[#F4F1EA] tracking-wide">
              New Nort
            </div>
            <div className="text-[9px] text-[#A6A199]">
              {hoveredDistrict
                ? `Distrito: ${getNewNortDistrictById(hoveredDistrict).name}`
                : 'Arraste para girar 360°'}
            </div>
          </div>
        </div>

        <button
          type="button"
          data-testid="map-reset-cam-btn"
          onClick={handleResetCamera}
          title="Centralizar mapa"
          aria-label="Centralizar câmera do mapa"
          className="btn-tactile absolute top-2.5 right-2.5 z-10 inline-flex items-center justify-center p-2 rounded-xl border border-white/15 bg-[#090d14]/90 hover:border-[#D4AF37]/60 text-[#D4AF37] cursor-pointer shadow-lg"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="w-full border-t border-white/10 bg-[#0d1017] flex flex-col">
        <button
          type="button"
          data-testid="map-dock-toggle"
          onClick={() => setDockOpen((v) => !v)}
          className="w-full flex items-center justify-center gap-1 py-1.5 text-[10px] font-semibold text-[#D4AF37] hover:bg-white/5 cursor-pointer"
        >
          {dockOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          <span>{dockOpen ? 'Recolher Detalhes' : `Mostrar ${activeDistrict.name}`}</span>
        </button>

        {dockOpen && (
          <div className="w-full px-3 pb-3 pt-1 space-y-2.5">
            <div
              data-testid="map-family-legend"
              className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] text-[#C8C3BA] py-1.5 px-2 rounded-lg border border-white/8 bg-[#12151E]"
            >
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#c83232] shrink-0" />
                <span>Cosa Nostra</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#2f6fd6] shrink-0" />
                <span>&apos;Ndrangheta</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#e5b626] shrink-0" />
                <span>Camorra</span>
              </span>
            </div>

            <div className="flex items-start justify-between gap-2.5 pt-2 border-t border-white/10">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span
                    className="w-3 h-3 rounded-sm shrink-0"
                    style={{ backgroundColor: activeDistrict.color }}
                  />
                  <h3 className="font-display text-sm font-bold text-[#F4F1EA]">
                    {activeDistrict.name}
                  </h3>
                  <span className="text-[10px] text-[#8E8A82]">· New Nort</span>
                  {isSelectedLocked && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-400">
                      <Lock className="w-2.5 h-2.5" />
                      {lockMessage}
                    </span>
                  )}
                </div>
                <div
                  data-testid="map-selected-district-family"
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#F4F1EA]"
                >
                  <Crown className="w-3 h-3 shrink-0" style={{ color: activeDistrict.color }} />
                  <span className="text-[#A6A199] font-normal">Família:</span>
                  <span style={{ color: activeDistrict.color }}>{activeDistrict.ownerOrgName}</span>
                </div>
                <p className="text-[11px] text-[#B8B3AB] leading-snug">
                  {activeDistrict.tagline}
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-[#C8C3BA] pt-0.5">
                  <span className="inline-flex items-center gap-1">
                    <TrendingUp className="w-3 h-3 text-emerald-400" />
                    Economia: <strong className="text-[#F4F1EA]">{activeDistrict.economy}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Shield className="w-3 h-3 text-sky-400" />
                    Segurança: <strong className="text-[#F4F1EA]">{activeDistrict.security}</strong>
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
