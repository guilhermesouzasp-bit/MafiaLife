import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CircleDot, RotateCw, ShieldAlert, Trophy, Wallet } from 'lucide-react';
import { formatCurrency } from '../../game/engine';
import {
  CASINO_MINIMUM_STAKE,
  CASINO_PRESET_STAKES,
  ROULETTE_POCKET_ANGLE_RADIANS,
  ROULETTE_WHEEL_ORDER,
  RouletteBet,
  RouletteBetResult,
  RouletteSpinPlan,
  describeRouletteBet,
  describeRouletteDrawnNumber,
  getRouletteColor,
  getRouletteNumberAtAngle,
  getRoulettePayoutMultiplier,
  planRouletteSpin,
  resolveRouletteBet,
} from '../../game/casinoGames';
import {
  playCashGain,
  playDiceBounce,
  playDiceRollShake,
  playError,
  playSafeDialTick,
  playUiClick,
} from '../../game/sound';

interface RouletteBetModalProps {
  cash: number;
  initialStake?: number;
  onResolveBet: (stake: number, result: RouletteBetResult) => void;
  onClose: () => void;
}

const SPIN_DURATION_MS = 5200;

function initialStakeForCash(cash: number, initialStake?: number): number {
  const maxAllowed = Math.max(0, Math.floor(cash));
  if (initialStake && initialStake >= CASINO_MINIMUM_STAKE && initialStake <= maxAllowed) {
    return Math.floor(initialStake);
  }
  const affordable = CASINO_PRESET_STAKES.filter((preset) => preset <= maxAllowed);
  return affordable.length > 0 ? affordable[0] : maxAllowed;
}

/* ============================================================================
 * Palco tridimensional da roleta europeia (Three.js)
 *
 * A cena segue a mesma convenção angular de `casinoGames.ts`: a casa de
 * índice i tem centro no ângulo local i * (2π / 37), com posição horizontal
 * (raio * seno do ângulo, raio * cosseno do ângulo), e girar o rotor soma o
 * ângulo do rotor ao ângulo de todas as casas. Cada giro é planejado por
 * `planRouletteSpin`, que constrói o ângulo final da bolinha a partir do
 * ângulo final do rotor somado ao centro da casa sorteada. A animação apenas
 * interpola até esses ângulos e, ao terminar, fixa rotor e bolinha
 * exatamente neles: a casa onde a bolinha para visualmente é, por construção,
 * o número e a cor indicados pelo jogo.
 * ========================================================================== */

const POCKET_BALL_RADIUS = 1.64;
const POCKET_LABEL_RADIUS = 2.13;
const POCKET_INNER_RADIUS = 1.32;
const POCKET_OUTER_RADIUS = 2.42;
const POCKET_FLOOR_TOP_Y = 0.34;
const TRACK_RADIUS = 2.82;
const TRACK_BALL_Y = 0.8;
const BALL_RADIUS = 0.145;
const POCKET_BALL_Y = POCKET_FLOOR_TOP_Y + BALL_RADIUS - 0.035;

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

function smoothStep(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * (3 - 2 * clamped);
}

function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

/** Textura procedural de mogno envernizado com veios orgânicos. */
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
  // Brilho de verniz em faixas largas e suaves
  for (let band = 0; band < 5; band += 1) {
    const gradient = ctx.createLinearGradient(0, band * 56, 0, band * 56 + 34);
    gradient.addColorStop(0, 'rgba(255, 190, 120, 0)');
    gradient.addColorStop(0.5, 'rgba(255, 190, 120, 0.07)');
    gradient.addColorStop(1, 'rgba(255, 190, 120, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, band * 56, width, 34);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

/** Número da casa pintado em branco sobre fundo transparente. */
function createPocketNumberTexture(
  pocketNumber: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const width = 256;
  const height = 384;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${pocketNumber >= 10 ? 178 : 216}px Georgia, "Times New Roman", serif`;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#F7F2E4';
  ctx.fillText(String(pocketNumber), width / 2, height / 2 + 4);
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeText(String(pocketNumber), width / 2, height / 2 + 4);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

interface RouletteStageProps {
  /** Número sorteado que a bolinha deve alcançar neste giro. */
  targetNumber: number | null;
  /** Incrementa a cada novo giro. */
  spinTrigger: number;
  /** Casa a destacar depois que a bolinha assenta. */
  highlightNumber: number | null;
  onSpinSettled: () => void;
}

interface RouletteAnimationState {
  rotorAngle: number;
  ballAngle: number;
  ballPocketIndex: number;
  spinning: boolean;
  elapsedSeconds: number;
  spinStartedAtMs: number | null;
  plan: RouletteSpinPlan | null;
  pointerX: number;
  pointerY: number;
}

const RouletteStage: React.FC<RouletteStageProps> = ({
  targetNumber,
  spinTrigger,
  highlightNumber,
  onSpinSettled,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const callbacksRef = useRef({ onSpinSettled });
  callbacksRef.current = { onSpinSettled };
  const highlightRef = useRef<number | null>(highlightNumber);
  highlightRef.current = highlightNumber;

  const animationRef = useRef<RouletteAnimationState>({
    rotorAngle: 0.35,
    ballAngle: 0.35,
    ballPocketIndex: 0,
    spinning: false,
    elapsedSeconds: 0,
    spinStartedAtMs: null,
    plan: null,
    pointerX: 0,
    pointerY: 0,
  });

  // Planeja o giro a partir dos ângulos atuais assim que um novo giro começa.
  useEffect(() => {
    if (spinTrigger <= 0 || targetNumber === null) return;
    const animation = animationRef.current;
    animation.plan = planRouletteSpin({
      drawnNumber: targetNumber,
      currentRotorAngleRadians: animation.rotorAngle,
      currentBallAngleRadians: animation.ballAngle,
      rotorTurns: 2,
      ballTurns: 5,
      rotorExtraAngleRadians: Math.random() * Math.PI * 2,
    });
    animation.ballPocketIndex = animation.plan.pocketIndex;
    animation.elapsedSeconds = 0;
    animation.spinStartedAtMs = null;
    animation.spinning = true;
  }, [spinTrigger, targetNumber]);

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
    // Fundo escuro neutro, sem cor: só a roleta no meio do quadro.
    scene.background = new THREE.Color(0x0a0a0b);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnvironment = new RoomEnvironment();
    const environmentTarget = pmrem.fromScene(roomEnvironment, 0.04);
    scene.environment = environmentTarget.texture;
    scene.environmentIntensity = 0.34;
    roomEnvironment.dispose();
    pmrem.dispose();
    disposables.push(environmentTarget);

    // Câmera sobre a roleta, olhando de cima para baixo: a roda inteira
    // aparece como um círculo, como quem se debruça sobre a mesa.
    const camera = new THREE.PerspectiveCamera(30, initialWidth / initialHeight, 0.1, 60);
    camera.up.set(0, 0, -1);
    let cameraDistance = 12.8;
    const fitCamera = (aspect: number) => {
      const visibleHeight = Math.max(7.18, 7.18 / Math.max(0.4, aspect));
      cameraDistance =
        visibleHeight / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    };
    fitCamera(initialWidth / initialHeight);
    camera.position.set(0, cameraDistance, 0);
    camera.lookAt(0, 0, 0);

    const hemisphereLight = new THREE.HemisphereLight(0xe8ecf4, 0x17171c, 0.5);
    scene.add(hemisphereLight);

    const keyLight = new THREE.DirectionalLight(0xfff0d4, 2.25);
    keyLight.position.set(4.2, 8.5, 2.4);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1536, 1536);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 20;
      keyLight.shadow.camera.left = -4.6;
      keyLight.shadow.camera.right = 4.6;
      keyLight.shadow.camera.top = 4.6;
      keyLight.shadow.camera.bottom = -4.6;
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xf3c96b, 13, 18, 1.8);
    rimLight.position.set(-4.4, 3.6, -3.4);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0xbfd8ff, 6, 16, 1.9);
    fillLight.position.set(4.4, 2.2, 4.6);
    scene.add(fillLight);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const woodTexture = track(createMahoganyTexture(maxAnisotropy));

    const woodMaterial = track(
      new THREE.MeshPhysicalMaterial({
        map: woodTexture,
        roughness: 0.44,
        metalness: 0.03,
        clearcoat: 0.45,
        clearcoatRoughness: 0.32,
        side: THREE.DoubleSide,
      })
    );
    const darkWoodMaterial = track(
      new THREE.MeshPhysicalMaterial({
        map: woodTexture,
        color: 0x9a7a5f,
        roughness: 0.42,
        metalness: 0.03,
        clearcoat: 0.6,
        clearcoatRoughness: 0.3,
        side: THREE.DoubleSide,
      })
    );
    const brassMaterial = track(
      new THREE.MeshStandardMaterial({
        color: 0xd9b44a,
        roughness: 0.22,
        metalness: 0.92,
      })
    );
    const polishedBrassMaterial = track(
      new THREE.MeshStandardMaterial({
        color: 0xf0cd6e,
        roughness: 0.13,
        metalness: 0.95,
      })
    );

    // Sem mesa e sem cor de fundo: só uma sombra suave sob a roleta para
    // dar profundidade sobre o fundo escuro neutro.
    const shadowCatcherGeometry = track(new THREE.PlaneGeometry(24, 24));
    const shadowCatcherMaterial = track(
      new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.42 })
    );
    const shadowCatcher = new THREE.Mesh(shadowCatcherGeometry, shadowCatcherMaterial);
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.position.y = -0.02;
    shadowCatcher.receiveShadow = true;
    scene.add(shadowCatcher);

    const charcoalMaterial = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x1b1b21,
        roughness: 0.48,
        metalness: 0.06,
        clearcoat: 0.35,
        clearcoatRoughness: 0.3,
        side: THREE.DoubleSide,
      })
    );

    const wheelGroup = new THREE.Group();
    scene.add(wheelGroup);

    // Tigela externa fixa: pista inclinada da bolinha, aro e saia de mogno.
    // O perfil é torneado ao redor do eixo vertical (geometria de torno).
    const bowlProfile: Array<[number, number]> = [
      [2.42, 0.12],
      [2.52, 0.34],
      [2.72, 0.55],
      [2.92, 0.74],
      [3.06, 0.88],
      [3.16, 0.9],
      [3.2, 0.6],
      [3.14, 0.24],
      [2.98, 0.02],
      [2.6, 0.0],
    ];
    const bowlGeometry = track(
      new THREE.LatheGeometry(
        bowlProfile.map(([radius, y]) => new THREE.Vector2(radius, y)),
        96
      )
    );
    const bowl = new THREE.Mesh(bowlGeometry, woodMaterial);
    bowl.castShadow = true;
    bowl.receiveShadow = true;
    wheelGroup.add(bowl);

    // Pista inclinada onde a bolinha orbita: laca escura polida, para as
    // casas vermelhas e pretas se destacarem sem cor de fundo competindo.
    const trackProfile: Array<[number, number]> = [
      [2.6, 0.48],
      [2.76, 0.64],
      [2.92, 0.79],
      [3.04, 0.88],
    ];
    const trackGeometry = track(
      new THREE.LatheGeometry(
        trackProfile.map(([radius, y]) => new THREE.Vector2(radius, y)),
        128
      )
    );
    const trackBand = new THREE.Mesh(trackGeometry, charcoalMaterial);
    trackBand.receiveShadow = true;
    wheelGroup.add(trackBand);

    // Filetes dourados do aro e da base
    const rimRingGeometry = track(new THREE.TorusGeometry(3.11, 0.04, 18, 128));
    const rimRing = new THREE.Mesh(rimRingGeometry, polishedBrassMaterial);
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = 0.91;
    wheelGroup.add(rimRing);

    const baseRingGeometry = track(new THREE.TorusGeometry(3.06, 0.045, 16, 128));
    const baseRing = new THREE.Mesh(baseRingGeometry, brassMaterial);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.07;
    wheelGroup.add(baseRing);

    const trackRingGeometry = track(new THREE.TorusGeometry(2.5, 0.026, 14, 128));
    const trackRing = new THREE.Mesh(trackRingGeometry, brassMaterial);
    trackRing.rotation.x = Math.PI / 2;
    trackRing.position.y = 0.42;
    wheelGroup.add(trackRing);

    // Defletores de latão em losango sobre a pista inclinada
    const deflectorGeometry = track(new THREE.OctahedronGeometry(0.11));
    for (let index = 0; index < 8; index += 1) {
      const angle = (index / 8) * Math.PI * 2 + Math.PI / 8;
      const deflector = new THREE.Mesh(deflectorGeometry, polishedBrassMaterial);
      deflector.position.set(Math.sin(angle) * 2.84, 0.76, Math.cos(angle) * 2.84);
      deflector.scale.set(0.72, 0.5, 1.35);
      deflector.rotation.y = angle;
      deflector.castShadow = true;
      wheelGroup.add(deflector);
    }

    // Rotor giratório: base, casas, separadores, cone interno e cruzeta
    const rotorGroup = new THREE.Group();
    wheelGroup.add(rotorGroup);

    const rotorBaseGeometry = track(
      new THREE.CylinderGeometry(POCKET_OUTER_RADIUS + 0.06, POCKET_OUTER_RADIUS + 0.1, 0.24, 96)
    );
    const rotorBase = new THREE.Mesh(rotorBaseGeometry, darkWoodMaterial);
    rotorBase.position.y = 0.16;
    rotorBase.castShadow = true;
    rotorBase.receiveShadow = true;
    rotorGroup.add(rotorBase);

    const rotorRimGeometry = track(
      new THREE.TorusGeometry(POCKET_OUTER_RADIUS + 0.04, 0.032, 14, 96)
    );
    const rotorRim = new THREE.Mesh(rotorRimGeometry, brassMaterial);
    rotorRim.rotation.x = Math.PI / 2;
    rotorRim.position.y = 0.3;
    rotorGroup.add(rotorRim);

    // Casas numeradas na ordem europeia, com cores oficiais e número legível
    const pocketMaterials: THREE.MeshPhysicalMaterial[] = [];
    const pocketGapRadians = 0.006;
    const pocketProfile = [
      new THREE.Vector2(POCKET_INNER_RADIUS, POCKET_FLOOR_TOP_Y - 0.12),
      new THREE.Vector2(POCKET_OUTER_RADIUS, POCKET_FLOOR_TOP_Y - 0.12),
      new THREE.Vector2(POCKET_OUTER_RADIUS, POCKET_FLOOR_TOP_Y),
      new THREE.Vector2(POCKET_INNER_RADIUS, POCKET_FLOOR_TOP_Y),
    ];
    const numberPlaneGeometry = track(new THREE.PlaneGeometry(0.36, 0.54));

    ROULETTE_WHEEL_ORDER.forEach((pocketNumber, pocketIndex) => {
      const centerAngle = pocketIndex * ROULETTE_POCKET_ANGLE_RADIANS;
      const color = getRouletteColor(pocketNumber);
      const pocketColor =
        color === 'verde' ? 0x0d6e35 : color === 'vermelho' ? 0x8f101c : 0x141419;
      const pocketMaterial = track(
        new THREE.MeshPhysicalMaterial({
          color: pocketColor,
          roughness: 0.42,
          metalness: 0.04,
          clearcoat: 0.4,
          clearcoatRoughness: 0.28,
          emissive: pocketColor,
          emissiveIntensity: 0,
          side: THREE.DoubleSide,
        })
      );
      pocketMaterials.push(pocketMaterial);

      const pocketGeometry = track(
        new THREE.LatheGeometry(
          pocketProfile,
          5,
          centerAngle - ROULETTE_POCKET_ANGLE_RADIANS / 2 + pocketGapRadians,
          ROULETTE_POCKET_ANGLE_RADIANS - pocketGapRadians * 2
        )
      );
      const pocket = new THREE.Mesh(pocketGeometry, pocketMaterial);
      pocket.receiveShadow = true;
      rotorGroup.add(pocket);

      const numberTexture = track(createPocketNumberTexture(pocketNumber, maxAnisotropy));
      const numberMaterial = track(
        new THREE.MeshBasicMaterial({
          map: numberTexture,
          transparent: true,
          depthWrite: false,
        })
      );
      const numberLabel = new THREE.Mesh(numberPlaneGeometry, numberMaterial);
      // O topo do número aponta para o centro da roda, como nas roletas reais:
      // quem olha da borda para dentro lê o número de pé.
      numberLabel.rotation.x = -Math.PI / 2;
      const labelHolder = new THREE.Group();
      labelHolder.rotation.y = centerAngle;
      numberLabel.position.set(0, POCKET_FLOOR_TOP_Y + 0.006, POCKET_LABEL_RADIUS);
      labelHolder.add(numberLabel);
      rotorGroup.add(labelHolder);
    });

    // Separadores de latão entre as casas (as "paredinhas" que seguram a bolinha)
    const fretGeometry = track(
      new THREE.BoxGeometry(0.04, 0.15, POCKET_OUTER_RADIUS - POCKET_INNER_RADIUS)
    );
    for (let pocketIndex = 0; pocketIndex < ROULETTE_WHEEL_ORDER.length; pocketIndex += 1) {
      const boundaryAngle = (pocketIndex + 0.5) * ROULETTE_POCKET_ANGLE_RADIANS;
      const fret = new THREE.Mesh(fretGeometry, polishedBrassMaterial);
      const fretRadius = (POCKET_INNER_RADIUS + POCKET_OUTER_RADIUS) / 2;
      fret.position.set(
        Math.sin(boundaryAngle) * fretRadius,
        POCKET_FLOOR_TOP_Y + 0.04,
        Math.cos(boundaryAngle) * fretRadius
      );
      fret.rotation.y = boundaryAngle;
      fret.castShadow = true;
      rotorGroup.add(fret);
    }

    // Cone interno de mogno que sobe até a cruzeta central
    const innerConeProfile: Array<[number, number]> = [
      [0.02, 0.5],
      [0.45, 0.48],
      [0.9, 0.42],
      [1.2, 0.37],
      [POCKET_INNER_RADIUS + 0.04, 0.34],
      [POCKET_INNER_RADIUS + 0.04, 0.22],
    ];
    const innerConeGeometry = track(
      new THREE.LatheGeometry(
        innerConeProfile.map(([radius, y]) => new THREE.Vector2(radius, y)),
        96
      )
    );
    const innerCone = new THREE.Mesh(innerConeGeometry, woodMaterial);
    innerCone.castShadow = true;
    innerCone.receiveShadow = true;
    rotorGroup.add(innerCone);

    const innerRingGeometry = track(
      new THREE.TorusGeometry(POCKET_INNER_RADIUS + 0.02, 0.03, 14, 96)
    );
    const innerRing = new THREE.Mesh(innerRingGeometry, brassMaterial);
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.y = 0.35;
    rotorGroup.add(innerRing);

    // Filetes dourados concêntricos sobre o cone interno
    for (const [ringRadius, ringY] of [
      [0.62, 0.478],
      [0.98, 0.428],
    ] as Array<[number, number]>) {
      const inlayGeometry = track(new THREE.TorusGeometry(ringRadius, 0.014, 10, 96));
      const inlay = new THREE.Mesh(inlayGeometry, brassMaterial);
      inlay.rotation.x = Math.PI / 2;
      inlay.position.y = ringY;
      rotorGroup.add(inlay);
    }
    const medallionGeometry = track(new THREE.CylinderGeometry(0.24, 0.27, 0.045, 36));
    const medallion = new THREE.Mesh(medallionGeometry, brassMaterial);
    medallion.position.y = 0.5;
    rotorGroup.add(medallion);

    // Cruzeta dourada central com eixo, braços e esferas nas pontas
    const spindleGeometry = track(new THREE.CylinderGeometry(0.07, 0.115, 0.55, 24));
    const spindle = new THREE.Mesh(spindleGeometry, polishedBrassMaterial);
    spindle.position.y = 0.74;
    spindle.castShadow = true;
    rotorGroup.add(spindle);

    const armGeometry = track(new THREE.CylinderGeometry(0.042, 0.042, 1.38, 16));
    const armBallGeometry = track(new THREE.SphereGeometry(0.085, 24, 18));
    for (let armIndex = 0; armIndex < 2; armIndex += 1) {
      const armHolder = new THREE.Group();
      armHolder.rotation.y = armIndex * (Math.PI / 2) + Math.PI / 4;
      const arm = new THREE.Mesh(armGeometry, polishedBrassMaterial);
      arm.rotation.z = Math.PI / 2;
      arm.position.y = 0.8;
      arm.castShadow = true;
      armHolder.add(arm);
      for (const side of [-1, 1]) {
        const armBall = new THREE.Mesh(armBallGeometry, polishedBrassMaterial);
        armBall.position.set(side * 0.69, 0.8, 0);
        armBall.castShadow = true;
        armHolder.add(armBall);
      }
      rotorGroup.add(armHolder);
    }

    const finialGeometry = track(new THREE.SphereGeometry(0.15, 28, 22));
    const finial = new THREE.Mesh(finialGeometry, polishedBrassMaterial);
    finial.position.y = 1.08;
    finial.castShadow = true;
    rotorGroup.add(finial);

    const finialTipGeometry = track(new THREE.ConeGeometry(0.06, 0.18, 20));
    const finialTip = new THREE.Mesh(finialTipGeometry, polishedBrassMaterial);
    finialTip.position.y = 1.3;
    rotorGroup.add(finialTip);

    // Bolinha de marfim polido
    const ballGeometry = track(new THREE.SphereGeometry(BALL_RADIUS, 32, 24));
    const ballMaterial = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xf7f1e2,
        roughness: 0.16,
        metalness: 0.02,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
      })
    );
    const ball = new THREE.Mesh(ballGeometry, ballMaterial);
    ball.castShadow = true;
    wheelGroup.add(ball);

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

    const lookTarget = new THREE.Vector3(0, 0, 0);
    const ballTangentAxis = new THREE.Vector3();
    let stopped = false;
    let rafId = 0;
    let timerId = 0;
    let lastTimestamp = performance.now();
    let previousBallAngle = animationRef.current.ballAngle;
    let previousBallRadius = POCKET_BALL_RADIUS;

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

      let ballRadius = POCKET_BALL_RADIUS;
      let ballY = POCKET_BALL_Y;

      if (animation.spinning && animation.plan) {
        // Relógio de parede: mesmo num aparelho lento, a bolinha assenta
        // no tempo previsto, junto com o resultado indicado.
        if (animation.spinStartedAtMs === null) animation.spinStartedAtMs = now;
        animation.elapsedSeconds = (now - animation.spinStartedAtMs) / 1000;
        const progress = Math.min(1, animation.elapsedSeconds / (SPIN_DURATION_MS / 1000));
        const plan = animation.plan;

        animation.rotorAngle = lerp(
          plan.rotorStartAngleRadians,
          plan.rotorEndAngleRadians,
          easeOutCubic(progress)
        );
        animation.ballAngle = lerp(
          plan.ballStartAngleRadians,
          plan.ballEndAngleRadians,
          easeOutQuart(progress)
        );

        if (progress < 0.52) {
          // Órbita alta na pista inclinada, descendo bem devagar
          const descent = smoothStep(progress / 0.52);
          ballRadius = lerp(TRACK_RADIUS, TRACK_RADIUS - 0.14, descent);
          ballY = lerp(TRACK_BALL_Y, TRACK_BALL_Y - 0.1, descent);
        } else if (progress < 0.8) {
          // Espiral para dentro com quiques sobre os separadores
          const drop = (progress - 0.52) / 0.28;
          const easedDrop = smoothStep(drop);
          ballRadius = lerp(TRACK_RADIUS - 0.14, POCKET_BALL_RADIUS, easedDrop);
          ballY =
            lerp(TRACK_BALL_Y - 0.1, POCKET_BALL_Y, easedDrop) +
            Math.abs(Math.sin(drop * Math.PI * 3)) * (1 - drop) * 0.15;
        } else {
          // Assentamento na casa: trepidação curta e cada vez menor, até parar
          const settle = (progress - 0.8) / 0.2;
          const damping = 1 - settle;
          ballRadius =
            POCKET_BALL_RADIUS + Math.sin(settle * Math.PI * 4) * damping * 0.022;
          ballY = POCKET_BALL_Y + Math.abs(Math.sin(settle * Math.PI * 2)) * damping * 0.035;
        }

        if (progress >= 1) {
          // Fixa exatamente os ângulos planejados: a casa visual é a sorteada.
          animation.rotorAngle = plan.rotorEndAngleRadians;
          animation.ballAngle = plan.ballEndAngleRadians;
          ballRadius = POCKET_BALL_RADIUS;
          ballY = POCKET_BALL_Y;
          animation.spinning = false;
          animation.plan = null;
          // Conferência da fonte única da verdade: o ângulo final da bolinha
          // em relação ao rotor tem de indicar a casa sorteada.
          console.assert(
            getRouletteNumberAtAngle(animation.ballAngle, animation.rotorAngle) ===
              plan.drawnNumber,
            'A bolinha assentou fora da casa sorteada.'
          );
          callbacksRef.current.onSpinSettled();
        }
      } else {
        // Repouso: o rotor gira bem devagar com a bolinha assentada na casa.
        animation.rotorAngle += deltaSeconds * 0.14;
        animation.ballAngle =
          animation.rotorAngle + animation.ballPocketIndex * ROULETTE_POCKET_ANGLE_RADIANS;
      }

      rotorGroup.rotation.y = animation.rotorAngle;
      ball.position.set(
        Math.sin(animation.ballAngle) * ballRadius,
        ballY,
        Math.cos(animation.ballAngle) * ballRadius
      );

      // Rolamento da bolinha ao redor do próprio eixo, conforme o deslocamento
      const ballAngleDelta = animation.ballAngle - previousBallAngle;
      const travelled = ballAngleDelta * ((ballRadius + previousBallRadius) / 2);
      if (Math.abs(travelled) > 0.00001) {
        ballTangentAxis.set(
          Math.cos(animation.ballAngle),
          0,
          -Math.sin(animation.ballAngle)
        );
        ball.rotateOnWorldAxis(ballTangentAxis, travelled / BALL_RADIUS);
      }
      previousBallAngle = animation.ballAngle;
      previousBallRadius = ballRadius;

      // Destaque dourado pulsante na casa vencedora depois do assentamento
      const highlight = highlightRef.current;
      pocketMaterials.forEach((material, pocketIndex) => {
        const isHighlighted =
          highlight !== null && ROULETTE_WHEEL_ORDER[pocketIndex] === highlight;
        material.emissiveIntensity = isHighlighted
          ? 0.5 + Math.sin(now * 0.006) * 0.22
          : 0;
      });

      // Paralaxe mínima: a câmera continua sobre a roleta, só inclina um
      // pouco com o toque para revelar a profundidade da tigela e da cruzeta.
      const targetCameraX = animation.pointerX * 0.55;
      const targetCameraZ = animation.pointerY * 0.55;
      const cameraBlend = Math.min(1, deltaSeconds * 3.2);
      camera.position.x += (targetCameraX - camera.position.x) * cameraBlend;
      camera.position.y += (cameraDistance - camera.position.y) * cameraBlend;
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
    const shownNumber = highlightNumber ?? targetNumber;
    const shownColor = shownNumber !== null ? getRouletteColor(shownNumber) : null;
    return (
      <div
        data-testid="roulette-visual"
        className="relative h-[302px] sm:h-[322px] rounded-xl border border-[#D4AF37]/25 overflow-hidden flex flex-col items-center justify-center gap-2"
        style={{
          background:
            'radial-gradient(ellipse 90% 80% at 50% 42%, #1C1C21 0%, #101014 55%, #0A0A0B 100%)',
        }}
      >
        <div
          className={`w-20 h-20 rounded-full border-4 border-[#D4AF37] flex items-center justify-center font-display text-3xl font-black text-[#F4F1EA] shadow-2xl ${
            shownColor === 'verde'
              ? 'bg-[#14532D]'
              : shownColor === 'vermelho'
              ? 'bg-[#991B1B]'
              : 'bg-[#17171E]'
          }`}
        >
          {shownNumber !== null ? shownNumber : '◆'}
        </div>
        <span className="text-[11px] text-[#E4E0D8]">
          {shownNumber !== null
            ? `Parou no ${describeRouletteDrawnNumber(shownNumber)}`
            : 'Roleta Europeia'}
        </span>
      </div>
    );
  }

  return (
    <div
      data-testid="roulette-visual"
      className="relative h-[302px] sm:h-[322px] rounded-xl border border-[#D4AF37]/25 overflow-hidden bg-[#0A0A0B]"
      style={{ boxShadow: 'inset 0 0 42px rgba(0,0,0,0.55)' }}
    >
      <div ref={mountRef} className="w-full h-full" />
    </div>
  );
};

export const RouletteBetModal: React.FC<RouletteBetModalProps> = ({
  cash,
  initialStake,
  onResolveBet,
  onClose,
}) => {
  const [bet, setBet] = useState<RouletteBet>({ kind: 'cor', color: 'vermelho' });
  const [stake, setStake] = useState<number>(() => initialStakeForCash(cash, initialStake));
  const [spinning, setSpinning] = useState(false);
  const [spinTrigger, setSpinTrigger] = useState(0);
  const [targetNumber, setTargetNumber] = useState<number | null>(null);
  const [lastOutcome, setLastOutcome] = useState<RouletteBetResult | null>(null);

  const pendingOutcomeRef = useRef<RouletteBetResult | null>(null);
  const timersRef = useRef<number[]>([]);

  const maxStake = Math.max(0, Math.floor(cash));
  const effectiveStake = Math.min(stake, maxStake);
  const canSpin = !spinning && effectiveStake >= CASINO_MINIMUM_STAKE && effectiveStake <= maxStake;
  const payoutMultiplier = getRoulettePayoutMultiplier(bet);
  const potentialReturn = effectiveStake * payoutMultiplier;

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
    playDiceBounce(0.35);
    if (result.won) {
      playCashGain();
    } else {
      playError();
    }
    onResolveBet(result.stake, result);
  }, [clearTimers, onResolveBet]);

  const handleSpin = () => {
    if (!canSpin) return;
    playDiceRollShake();
    setLastOutcome(null);

    const outcome = resolveRouletteBet(effectiveStake, bet);
    pendingOutcomeRef.current = outcome;
    setTargetNumber(outcome.drawnNumber);
    setSpinTrigger((count) => count + 1);
    setSpinning(true);

    // Cliques da bolinha sobre os separadores, cada vez mais espaçados.
    let elapsed = 0;
    let interval = 70;
    while (elapsed < SPIN_DURATION_MS - 350) {
      const scheduledAt = elapsed;
      timersRef.current.push(window.setTimeout(() => playSafeDialTick(0.12), scheduledAt));
      elapsed += interval;
      interval = Math.min(380, interval * 1.13);
    }

    // Rede de segurança: se o palco tridimensional não confirmar o
    // assentamento (por exemplo, sem WebGL), o resultado é entregue mesmo
    // assim, um pouco depois do fim previsto da animação.
    timersRef.current.push(window.setTimeout(commitSettledOutcome, SPIN_DURATION_MS + 900));
  };

  const chooseBet = (nextBet: RouletteBet) => {
    if (spinning) return;
    playUiClick();
    setBet(nextBet);
  };

  const evenMoneyOptions: Array<{
    bet: RouletteBet;
    label: string;
    testId: string;
    className: string;
  }> = [
    {
      bet: { kind: 'cor', color: 'vermelho' },
      label: 'Vermelho',
      testId: 'roulette-pick-vermelho',
      className: 'bg-gradient-to-b from-[#B91C1C] to-[#7F1D1D] text-[#F4F1EA]',
    },
    {
      bet: { kind: 'cor', color: 'preto' },
      label: 'Preto',
      testId: 'roulette-pick-preto',
      className: 'bg-gradient-to-b from-[#27272A] to-[#101014] text-[#F4F1EA]',
    },
    {
      bet: { kind: 'paridade', parity: 'par' },
      label: 'Par',
      testId: 'roulette-pick-par',
      className: 'bg-gradient-to-b from-[#26262E] to-[#141419] text-[#F4F1EA]',
    },
    {
      bet: { kind: 'paridade', parity: 'impar' },
      label: 'Ímpar',
      testId: 'roulette-pick-impar',
      className: 'bg-gradient-to-b from-[#26262E] to-[#141419] text-[#F4F1EA]',
    },
  ];

  const isEvenMoneyActive = (optionBet: RouletteBet): boolean =>
    JSON.stringify(optionBet) === JSON.stringify(bet);

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="roulette-bet-title"
      data-testid="roulette-bet-modal"
      className="fixed inset-0 z-[80] bg-black/90 flex items-center justify-center p-2 sm:p-3 overflow-y-auto"
    >
      <div className="animate-modal-pop w-full max-w-[min(96vw,450px)] rounded-2xl border border-[#D4AF37]/45 noir-surface p-3 sm:p-3.5 shadow-2xl space-y-2.5 overflow-hidden my-auto">
        {/* Cabeçalho compacto com saldo em dinheiro vivo */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#D4AF37] uppercase tracking-wider leading-none">
              <CircleDot className="w-3.5 h-3.5 shrink-0" />
              <span>Cassino</span>
            </div>
            <h3
              id="roulette-bet-title"
              className="font-display text-sm font-bold text-[#F4F1EA] leading-tight mt-0.5"
            >
              Roleta Europeia
            </h3>
          </div>

          <div className="rounded-lg border border-[#D4AF37]/30 bg-[#14141B] px-2.5 py-1 flex items-center gap-1.5 text-[11px] shrink-0">
            <Wallet className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
            <span
              data-testid="roulette-cash-display"
              className="font-mono-num font-bold text-[#D4AF37]"
            >
              {formatCurrency(cash)}
            </span>
          </div>
        </div>

        {/* Palco tridimensional da roleta com barra de estado sobreposta */}
        <div className="relative">
          <RouletteStage
            targetNumber={targetNumber}
            spinTrigger={spinTrigger}
            highlightNumber={!spinning && lastOutcome ? lastOutcome.drawnNumber : null}
            onSpinSettled={commitSettledOutcome}
          />

          <div className="pointer-events-none absolute top-2 left-2 right-2 flex items-center justify-between gap-2 text-[10px]">
            <span className="px-2 py-0.5 rounded-md bg-black/65 border border-white/10 text-[#D4D0C8]">
              {spinning
                ? 'A bolinha está girando.'
                : lastOutcome
                ? `Parou no ${describeRouletteDrawnNumber(lastOutcome.drawnNumber)}`
                : 'Escolha onde apostar e gire a roleta'}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-black/65 border border-[#D4AF37]/35 text-[#D4AF37] font-bold whitespace-nowrap">
              {describeRouletteBet(bet)} · {payoutMultiplier} vezes
            </span>
          </div>

          {lastOutcome && !spinning && (
            <div
              data-testid="roulette-outcome-banner"
              className={`absolute bottom-2 left-2 right-2 rounded-lg border px-2.5 py-1.5 text-[11px] flex items-center gap-1.5 shadow-lg ${
                lastOutcome.won
                  ? 'border-emerald-400/60 bg-emerald-950/90 text-emerald-100'
                  : 'border-red-500/60 bg-red-950/90 text-red-100'
              }`}
            >
              {lastOutcome.won ? (
                <Trophy className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
              ) : (
                <ShieldAlert className="w-3.5 h-3.5 text-red-300 shrink-0" />
              )}
              <span className="leading-tight font-medium">
                {lastOutcome.won
                  ? `Parou no ${describeRouletteDrawnNumber(
                      lastOutcome.drawnNumber
                    )}! +${formatCurrency(lastOutcome.netDelta)} (retorno de ${formatCurrency(
                      lastOutcome.totalReturn
                    )})`
                  : `Parou no ${describeRouletteDrawnNumber(
                      lastOutcome.drawnNumber
                    )}. Perdeu ${formatCurrency(lastOutcome.stake)}.`}
              </span>
            </div>
          )}
        </div>

        {/* Escolha da aposta: cor, paridade ou número exato */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#E4E0D8]">Onde apostar</span>
            <span className="font-mono-num text-[#D4AF37] font-semibold">
              Retorno possível: {formatCurrency(potentialReturn)}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {evenMoneyOptions.map((option) => {
              const active = isEvenMoneyActive(option.bet);
              return (
                <button
                  key={option.testId}
                  type="button"
                  data-testid={option.testId}
                  disabled={spinning}
                  aria-pressed={active}
                  onClick={() => chooseBet(option.bet)}
                  className={`btn-tactile py-1.5 rounded-lg border text-[11px] font-bold transition-all cursor-pointer disabled:opacity-50 ${option.className} ${
                    active
                      ? 'border-[#D4AF37] shadow-md shadow-[#D4AF37]/30 ring-1 ring-[#D4AF37]'
                      : 'border-white/15 hover:border-[#D4AF37]/50'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <div
            className="grid gap-1"
            style={{ gridTemplateColumns: 'repeat(13, minmax(0, 1fr))' }}
            data-testid="roulette-number-picker"
          >
            {Array.from({ length: 37 }, (_, pocketNumber) => {
              const active = bet.kind === 'numero' && bet.number === pocketNumber;
              const color = getRouletteColor(pocketNumber);
              return (
                <button
                  key={pocketNumber}
                  type="button"
                  data-testid={`roulette-number-${pocketNumber}`}
                  disabled={spinning}
                  aria-pressed={active}
                  aria-label={`Apostar no número exato ${pocketNumber}`}
                  onClick={() => chooseBet({ kind: 'numero', number: pocketNumber })}
                  className={`btn-tactile h-7 rounded-md border font-mono-num text-[10px] font-black transition-all cursor-pointer disabled:opacity-50 ${
                    active
                      ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B] shadow-md shadow-[#D4AF37]/30'
                      : color === 'verde'
                      ? 'border-emerald-500/50 bg-[#14532D] text-emerald-100 hover:border-[#D4AF37]/60'
                      : color === 'vermelho'
                      ? 'border-red-800/70 bg-[#7F1D1D] text-red-50 hover:border-[#D4AF37]/60'
                      : 'border-white/12 bg-[#17171E] text-[#E4E0D8] hover:border-[#D4AF37]/60'
                  }`}
                >
                  {pocketNumber}
                </button>
              );
            })}
          </div>

          <p className="text-[10px] leading-snug text-[#B5B0A8]">
            Vermelho, Preto, Par e Ímpar retornam duas vezes a aposta. Número exato retorna
            trinta e seis vezes. O zero verde faz cor e paridade perderem.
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
                  data-testid={`roulette-stake-${preset}`}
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
              data-testid="roulette-stake-tudo"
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
            data-testid="roulette-spin-btn"
            disabled={!canSpin}
            onClick={handleSpin}
            className="btn-tactile flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#991B1B] to-[#7D1515] hover:from-[#B91C1C] hover:to-[#991B1B] disabled:opacity-45 disabled:cursor-not-allowed text-[#F4F1EA] text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5 shadow-lg shadow-[#991B1B]/30"
          >
            <RotateCw className={`w-4 h-4 shrink-0 ${spinning ? 'animate-spin' : ''}`} />
            <span className="leading-tight">
              {spinning
                ? 'Girando a Roleta'
                : maxStake < CASINO_MINIMUM_STAKE
                ? `Sem Saldo Mínimo (${formatCurrency(CASINO_MINIMUM_STAKE)})`
                : `Girar (${formatCurrency(effectiveStake)} em ${describeRouletteBet(bet)})`}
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
