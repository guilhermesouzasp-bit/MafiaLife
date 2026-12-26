import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Clock,
  Eye,
  Hand,
  LogOut,
  ShieldAlert,
  Wallet,
  X,
} from 'lucide-react';
import { formatCurrency } from '../../game/engine';
import {
  PETTY_CRIME_CONFIGS,
  PICKPOCKET_DURATION_SEC,
  PickpocketNpcPhase,
  PickpocketOutcome,
  computeCrimePayout,
  evaluatePickpocketStep,
  summarizePickpocketAttempt,
} from '../../game/minigames';
import {
  playCashGain,
  playError,
  playUiClick,
} from '../../game/sound';
import { AvatarConfig } from '../../game/types';

interface PickpocketMinigameModalProps {
  playerAvatar: AvatarConfig;
  targetOrgName?: string;
  baseReward?: number;
  tributeRate?: number;
  onComplete: (outcome: PickpocketOutcome) => void;
  onClose: () => void;
}

const LOGICAL_W = 420;
const LOGICAL_H = 276;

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

export const PickpocketMinigameModal: React.FC<PickpocketMinigameModalProps> = ({
  playerAvatar,
  targetOrgName,
  baseReward = PETTY_CRIME_CONFIGS.furto.reward,
  tributeRate = 0,
  onComplete,
  onClose,
}) => {
  const [timeLeftMs, setTimeLeftMs] = useState(PICKPOCKET_DURATION_SEC * 1000);
  const [progressPct, setProgressPct] = useState(0);
  const [awarenessPct, setAwarenessPct] = useState(0);
  const [npcPhase, setNpcPhase] = useState<PickpocketNpcPhase>('calm');
  const [isHoldingPull, setIsHoldingPull] = useState(false);
  const [outcome, setOutcome] = useState<PickpocketOutcome | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const simRef = useRef({
    running: true,
    progress: 0,
    awareness: 0,
    timeLeft: PICKPOCKET_DURATION_SEC,
    npcPhase: 'calm' as PickpocketNpcPhase,
    phaseTimer: 1.9 + Math.random() * 0.9,
    dragging: false,
    lastPointerY: 0,
    dragVelocity: 0,
    buttonHold: false,
    handPinch: 0, // 0 = relaxada embaixo, 1 = pinçando a carteira
    pocketShake: 0,
    spikedFlash: 0,
    outcome: null as PickpocketOutcome | null,
  });

  const finishAttempt = useCallback((res: PickpocketOutcome) => {
    const s = simRef.current;
    if (!s.running) return;
    s.running = false;
    s.buttonHold = false;
    s.dragging = false;
    s.outcome = res;
    setIsHoldingPull(false);
    setProgressPct(res.progressPct);
    setAwarenessPct(res.awarenessPct);
    setOutcome(res);

    if (res.success) {
      playCashGain();
    } else {
      playError();
    }
  }, []);

  // Controles de arraste direto no canvas (primeira pessoa: deslizar para cima puxa a carteira)
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = simRef.current;
    if (!s.running) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic pointer events
    }
    s.dragging = true;
    s.lastPointerY = e.clientY;
    s.dragVelocity = 0.42;
    setIsHoldingPull(true);
    playUiClick();
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = simRef.current;
    if (!s.running || !s.dragging) return;
    const dy = s.lastPointerY - e.clientY; // positivo = puxando para cima
    s.lastPointerY = e.clientY;
    if (dy > 0) {
      s.dragVelocity = Math.min(1.25, Math.max(0.45, dy * 0.14));
    } else {
      s.dragVelocity = 0.22;
    }
  };

  const handleCanvasPointerUp = () => {
    const s = simRef.current;
    s.dragging = false;
    s.dragVelocity = 0;
    if (!s.buttonHold) setIsHoldingPull(false);
  };

  // Atalho de teclado (Espaço / Seta Cima)
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.repeat || !simRef.current.running) return;
      if (e.key === ' ' || e.key === 'ArrowUp') {
        e.preventDefault();
        simRef.current.buttonHold = true;
        setIsHoldingPull(true);
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'ArrowUp') {
        simRef.current.buttonHold = false;
        if (!simRef.current.dragging) setIsHoldingPull(false);
      }
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  // Loop 60fps: simulação + cena em primeira pessoa (calça do NPC + bolso traseiro + carteira + mão do jogador)
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.005, (now - lastTs) / 1000));
      lastTs = now;
      const s = simRef.current;
      const tSec = now / 1000;

      if (s.running) {
        // Tempo restante
        s.timeLeft = Math.max(0, s.timeLeft - dt);
        setTimeLeftMs(Math.round(s.timeLeft * 1000));
      }
      if (s.running) {

        // Ciclo de atenção do NPC: calm -> telegraph -> looking -> calm
        s.phaseTimer -= dt;
        if (s.phaseTimer <= 0) {
          if (s.npcPhase === 'calm') {
            s.npcPhase = 'telegraph';
            s.phaseTimer = 0.72;
          } else if (s.npcPhase === 'telegraph') {
            s.npcPhase = 'looking';
            s.phaseTimer = 1.15 + Math.random() * 0.45;
          } else {
            s.npcPhase = 'calm';
            s.phaseTimer = 1.7 + Math.random() * 1.1;
          }
          setNpcPhase(s.npcPhase);
        }

        // Velocidade atual de puxada (botão segurado = ritmo seguro 0.64; arraste = dinâmico)
        const activePullVelocity = s.buttonHold
          ? 0.64
          : s.dragging
          ? s.dragVelocity
          : 0;

        // Decai o dragVelocity suavemente se o dedo ficar parado segurando o canvas
        if (s.dragging) {
          s.dragVelocity = Math.max(0.42, s.dragVelocity - dt * 1.1);
        }

        const step = evaluatePickpocketStep({
          progress: s.progress,
          awareness: s.awareness,
          pullVelocity: activePullVelocity,
          npcPhase: s.npcPhase,
          dtSec: dt,
        });

        s.progress = step.nextProgress;
        s.awareness = step.nextAwareness;
        setProgressPct(Math.round(s.progress));
        setAwarenessPct(Math.round(s.awareness));

        const targetPinch = activePullVelocity > 0.04 ? 1 : 0;
        s.handPinch += (targetPinch - s.handPinch) * Math.min(1, dt * 12);

        if (step.spiked) {
          s.pocketShake = 5.5;
          s.spikedFlash = 0.35;
        }

        if (s.awareness >= 100) {
          finishAttempt(
            summarizePickpocketAttempt({
              progressPct: s.progress,
              awarenessPct: 100,
              timedOut: false,
              spotted: true,
            })
          );
        } else if (s.progress >= 100) {
          finishAttempt(
            summarizePickpocketAttempt({
              progressPct: 100,
              awarenessPct: s.awareness,
              timedOut: false,
              spotted: false,
            })
          );
        } else if (s.timeLeft <= 0) {
          finishAttempt(
            summarizePickpocketAttempt({
              progressPct: s.progress,
              awarenessPct: s.awareness,
              timedOut: true,
              spotted: false,
            })
          );
        }
      }

      s.pocketShake = Math.max(0, s.pocketShake - dt * 18);
      s.spikedFlash = Math.max(0, s.spikedFlash - dt * 1.6);

      // --- RENDERIZAÇÃO 1ª PESSOA (CALÇA DO NPC + BOLSO + CARTEIRA + MÃO DO JOGADOR) ---
      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const tw = Math.round(LOGICAL_W * dpr);
        const th = Math.round(LOGICAL_H * dpr);
        if (canvas.width !== tw || canvas.height !== th) {
          canvas.width = tw;
          canvas.height = th;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);

          // Balanço natural do andar do NPC + rotação sutil quando olha para trás
          const walkSwayX = Math.sin(tSec * 3.8) * 3.8;
          const walkBobY = Math.abs(Math.sin(tSec * 3.8)) * 3.2;
          const lookShiftX =
            s.npcPhase === 'looking' ? -14 : s.npcPhase === 'telegraph' ? -6 : 0;
          const shakeX = s.pocketShake > 0.2 ? (Math.random() - 0.5) * s.pocketShake : 0;

          // 1) Fundo desfocado de rua noturna (calçada + luzes de poste)
          const streetGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
          streetGrad.addColorStop(0, '#0B0D14');
          streetGrad.addColorStop(0.55, '#151822');
          streetGrad.addColorStop(1, '#0A0B0F');
          ctx.fillStyle = streetGrad;
          ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

          // Luzes bokeh laterais da rua
          const drawBokeh = (bx: number, by: number, r: number, color: string) => {
            const g = ctx.createRadialGradient(bx, by, 1, bx, by, r);
            g.addColorStop(0, color);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(bx, by, r, 0, Math.PI * 2);
            ctx.fill();
          };
          drawBokeh(34, 48, 36, 'rgba(212, 175, 55, 0.22)');
          drawBokeh(LOGICAL_W - 36, 62, 42, 'rgba(245, 158, 11, 0.16)');
          drawBokeh(44, 198, 28, 'rgba(148, 163, 184, 0.10)');

          // 2) CORPO / CALÇA DO NPC VISTA DE COSTAS EM PRIMEIRA PESSOA
          ctx.save();
          ctx.translate(walkSwayX + lookShiftX + shakeX, walkBobY);

          const pantsLeft = 72;
          const pantsRight = LOGICAL_W - 72;
          const pantsW = pantsRight - pantsLeft;
          const waistY = 48;

          // Silhueta da parte de trás das pernas/calça de sarja/jeans azul-escuro
          const pantsGrad = ctx.createLinearGradient(pantsLeft, waistY, pantsRight, LOGICAL_H);
          pantsGrad.addColorStop(0, '#1D2534');
          pantsGrad.addColorStop(0.28, '#283347');
          pantsGrad.addColorStop(0.52, '#1E2738');
          pantsGrad.addColorStop(0.78, '#2C384E');
          pantsGrad.addColorStop(1, '#161D2A');

          ctx.fillStyle = pantsGrad;
          ctx.beginPath();
          ctx.moveTo(pantsLeft + 8, waistY);
          ctx.lineTo(pantsRight - 8, waistY);
          ctx.quadraticCurveTo(pantsRight + 10, 145, pantsRight + 2, LOGICAL_H + 14);
          ctx.lineTo(LOGICAL_W / 2 + 12, LOGICAL_H + 14);
          ctx.lineTo(LOGICAL_W / 2, 206);
          ctx.lineTo(LOGICAL_W / 2 - 12, LOGICAL_H + 14);
          ctx.lineTo(pantsLeft - 2, LOGICAL_H + 14);
          ctx.quadraticCurveTo(pantsLeft - 10, 145, pantsLeft + 8, waistY);
          ctx.closePath();
          ctx.fill();

          // Textura diagonal sutil de sarja/tecido da calça
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
          ctx.lineWidth = 1;
          for (let tx = pantsLeft; tx < pantsRight; tx += 12) {
            ctx.beginPath();
            ctx.moveTo(tx, waistY);
            ctx.lineTo(tx - 18, LOGICAL_H);
            ctx.stroke();
          }

          // Costura central traseira da calça
          ctx.strokeStyle = 'rgba(10, 13, 20, 0.72)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(LOGICAL_W / 2, waistY + 14);
          ctx.lineTo(LOGICAL_W / 2, 206);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
          ctx.setLineDash([4, 3]);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(LOGICAL_W / 2 + 3, waistY + 14);
          ctx.lineTo(LOGICAL_W / 2 + 3, 204);
          ctx.stroke();
          ctx.setLineDash([]);

          // Cinto de couro escuro + passantes da calça no topo
          ctx.fillStyle = '#181412';
          ctx.fillRect(pantsLeft + 4, waistY - 8, pantsW - 8, 22);
          ctx.strokeStyle = '#3B2D24';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(pantsLeft + 4, waistY - 8, pantsW - 8, 22);

          // Passantes do cinto
          [pantsLeft + 34, LOGICAL_W / 2 - 6, pantsRight - 46].forEach((bx) => {
            ctx.fillStyle = '#242F42';
            ctx.beginPath();
            ctx.roundRect(bx, waistY - 11, 13, 28, 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(212, 175, 55, 0.32)';
            ctx.lineWidth = 0.9;
            ctx.stroke();
          });

          // Barra superior do paletó / jaqueta do NPC acima da cintura
          const coatGrad = ctx.createLinearGradient(0, 0, 0, waistY - 6);
          coatGrad.addColorStop(0, '#141317');
          coatGrad.addColorStop(1, '#232127');
          ctx.fillStyle = coatGrad;
          ctx.beginPath();
          ctx.moveTo(pantsLeft - 14, -10);
          ctx.lineTo(pantsRight + 14, -10);
          ctx.lineTo(pantsRight + 6, waistY - 6);
          ctx.quadraticCurveTo(LOGICAL_W / 2, waistY + 3, pantsLeft - 6, waistY - 6);
          ctx.closePath();
          ctx.fill();

          // Bolso traseiro ESQUERDO (vazio, dá realismo anatômico à parte de trás da calça)
          const leftPocketX = pantsLeft + 26;
          const pocketY = 98;
          const pocketW = 84;
          const pocketH = 88;
          ctx.fillStyle = '#212B3D';
          ctx.beginPath();
          ctx.moveTo(leftPocketX, pocketY);
          ctx.lineTo(leftPocketX + pocketW, pocketY);
          ctx.lineTo(leftPocketX + pocketW - 4, pocketY + pocketH - 18);
          ctx.lineTo(leftPocketX + pocketW / 2, pocketY + pocketH);
          ctx.lineTo(leftPocketX + 4, pocketY + pocketH - 18);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(212, 175, 55, 0.25)';
          ctx.setLineDash([4, 3]);
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.setLineDash([]);

          // --- BOLSO TRASEIRO DIREITO (COM A CARTEIRA DO NPC) ---
          const rightPocketX = LOGICAL_W / 2 + 24;
          const walletLiftPx = (s.progress / 100) * 66; // sobe 66px conforme puxa

          // Abertura sombreada interna do bolso direito
          ctx.fillStyle = '#0B0F17';
          ctx.beginPath();
          ctx.roundRect(rightPocketX + 3, pocketY - 4, pocketW - 6, 14, 4);
          ctx.fill();

          // --- CARTEIRA DE COURO SAINDO DO BOLSO ---
          const walletW = 66;
          const walletH = 74;
          const walletX = rightPocketX + (pocketW - walletW) / 2;
          const walletY = pocketY - 12 - walletLiftPx;

          ctx.save();
          // Notas de dinheiro dobradas aparecendo no topo da carteira
          ctx.fillStyle = '#166534';
          ctx.beginPath();
          ctx.roundRect(walletX + 8, walletY - 9, walletW - 16, 18, 2);
          ctx.fill();
          ctx.fillStyle = '#22C55E';
          ctx.fillRect(walletX + 12, walletY - 6, walletW - 24, 5);
          ctx.fillStyle = '#DCFCE7';
          ctx.fillRect(walletX + 24, walletY - 5, 16, 3);

          // Corpo de couro marrom da carteira
          const wGrad = ctx.createLinearGradient(walletX, walletY, walletX + walletW, walletY + walletH);
          wGrad.addColorStop(0, '#7C4222');
          wGrad.addColorStop(0.5, '#5C2F16');
          wGrad.addColorStop(1, '#3E1E0D');
          ctx.fillStyle = wGrad;
          ctx.beginPath();
          ctx.roundRect(walletX, walletY, walletW, walletH, 6);
          ctx.fill();
          ctx.strokeStyle = '#9A5B32';
          ctx.lineWidth = 1.4;
          ctx.stroke();

          // Pesposto dourado da carteira
          ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
          ctx.setLineDash([3, 3]);
          ctx.lineWidth = 1;
          ctx.strokeRect(walletX + 4, walletY + 4, walletW - 8, walletH - 8);
          ctx.setLineDash([]);

          // Dobra central e detalhe metálico da carteira
          ctx.fillStyle = 'rgba(212, 175, 55, 0.75)';
          ctx.fillRect(walletX + walletW - 14, walletY + 10, 6, 4);
          ctx.restore();

          // Camada FRONTAL do bolso direito (cobre a parte inferior da carteira ainda dentro do bolso!)
          const pocketGrad = ctx.createLinearGradient(
            rightPocketX,
            pocketY,
            rightPocketX + pocketW,
            pocketY + pocketH
          );
          pocketGrad.addColorStop(0, '#29354B');
          pocketGrad.addColorStop(1, '#1C2536');
          ctx.fillStyle = pocketGrad;
          ctx.beginPath();
          ctx.moveTo(rightPocketX, pocketY + 3);
          ctx.lineTo(rightPocketX + pocketW, pocketY + 3);
          ctx.lineTo(rightPocketX + pocketW - 4, pocketY + pocketH - 18);
          ctx.lineTo(rightPocketX + pocketW / 2, pocketY + pocketH);
          ctx.lineTo(rightPocketX + 4, pocketY + pocketH - 18);
          ctx.closePath();
          ctx.fill();

          // Sombra de relevo do bolso e costura dupla amarela/dourada
          ctx.strokeStyle = 'rgba(10, 12, 18, 0.65)';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
          ctx.setLineDash([4, 3]);
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(rightPocketX + 4, pocketY + 7);
          ctx.lineTo(rightPocketX + pocketW - 4, pocketY + 7);
          ctx.lineTo(rightPocketX + pocketW - 8, pocketY + pocketH - 20);
          ctx.lineTo(rightPocketX + pocketW / 2, pocketY + pocketH - 4);
          ctx.lineTo(rightPocketX + 8, pocketY + pocketH - 20);
          ctx.closePath();
          ctx.stroke();
          ctx.setLineDash([]);

          // Rebites de latão nos cantos superiores do bolso
          ctx.fillStyle = '#D4AF37';
          ctx.beginPath();
          ctx.arc(rightPocketX + 5, pocketY + 7, 2.3, 0, Math.PI * 2);
          ctx.arc(rightPocketX + pocketW - 5, pocketY + 7, 2.3, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore(); // Fim do transform da calça do NPC

          // 3) BRAÇO VESTIDO EM 2D COM ANATOMIA REFINADA (manga de alfaiataria, punho, abotoadura, relógio e mão articulada)
          const skin = playerAvatar.skinTone || '#D4A173';
          const skinHighlight = shadeHex(skin, 30);
          const skinLight = shadeHex(skin, 16);
          const skinShadow = shadeHex(skin, -30);
          const skinDeep = shadeHex(skin, -54);
          const nailBase = shadeHex(skin, 42);

          const outfit = playerAvatar.outfit || 'terno';
          const isPrisonOutfit = outfit === 'prisao';
          const sleeveColorMap: Partial<Record<string, { base: string; cuff: string; formal: boolean; pinstripe: boolean }>> = {
            terno: { base: '#1E212B', cuff: '#F3F1EA', formal: true, pinstripe: true },
            gala: { base: '#15171E', cuff: '#FAF8F2', formal: true, pinstripe: false },
            sobretudo: { base: '#252321', cuff: '#EFECE2', formal: true, pinstripe: false },
            terno_seda: { base: '#262033', cuff: '#F5EEDB', formal: true, pinstripe: true },
            blazer: { base: '#1E2D47', cuff: '#F4F5F7', formal: true, pinstripe: false },
            blazer_offwhite: { base: '#D8D0C0', cuff: '#FAF9F5', formal: true, pinstripe: false },
            colete_social: { base: '#2B2B34', cuff: '#F2F0E8', formal: true, pinstripe: false },
            jaqueta_jeans: { base: '#2D4769', cuff: '#3E5B80', formal: false, pinstripe: false },
            jaqueta_couro_bordo: { base: '#4C1B24', cuff: '#F0EAE0', formal: false, pinstripe: false },
            tailleur_vinho: { base: '#541D2A', cuff: '#F5EFE6', formal: true, pinstripe: false },
            casaco_trench_caramelo: { base: '#8B6946', cuff: '#F3EDE0', formal: true, pinstripe: false },
            colete_alfaiataria_areia: { base: '#9B896F', cuff: '#F5F1E6', formal: true, pinstripe: false },
            camisa_linho_oliva: { base: '#4A5741', cuff: '#5A6950', formal: false, pinstripe: false },
            sueter_marinho_lenco: { base: '#1B2840', cuff: '#263652', formal: false, pinstripe: false },
            vestido_esmeralda: { base: '#164637', cuff: '#1F5C48', formal: false, pinstripe: false },
            vestido_azul_noite: { base: '#19253B', cuff: '#253554', formal: false, pinstripe: false },
            vestido_dourado: { base: '#7E632B', cuff: '#9A7A37', formal: false, pinstripe: false },
            vestido_preto_veludo: { base: '#1A1820', cuff: '#27242E', formal: false, pinstripe: false },
            vestido_ameixa: { base: '#482141', cuff: '#5C2C53', formal: false, pinstripe: false },
            prisao: { base: '#C45B24', cuff: '#B34D1A', formal: false, pinstripe: false },
          };
          const sleeveStyle = sleeveColorMap[outfit] ?? {
            base: '#20232D',
            cuff: '#F3F0E8',
            formal: true,
            pinstripe: true,
          };
          const sleeveLight = shadeHex(sleeveStyle.base, 22);
          const sleeveDark = shadeHex(sleeveStyle.base, -24);
          const sleeveDeep = shadeHex(sleeveStyle.base, -40);

          const walletTargetX = LOGICAL_W / 2 + 24 + 42 + walkSwayX * 0.7 + lookShiftX * 0.6;
          const walletTargetY = 98 - 10 - (s.progress / 100) * 66 + walkBobY * 0.7;

          const idleHandX = LOGICAL_W / 2 + 76;
          const idleHandY = LOGICAL_H - 30;
          const handX = idleHandX + (walletTargetX + 6 - idleHandX) * s.handPinch;
          const handY = idleHandY + (walletTargetY + 28 - idleHandY) * s.handPinch;

          ctx.save();
          ctx.translate(handX, handY);
          ctx.rotate(-0.2 - s.handPinch * 0.08);

          // Sombra suave projetada pelo braço e mão sobre o jeans
          ctx.save();
          ctx.translate(-7, 8);
          ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
          ctx.beginPath();
          ctx.ellipse(3, 12, 26, 30, 0.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(-16, 28);
          ctx.bezierCurveTo(-24, 72, -16, 122, -4, 168);
          ctx.lineTo(44, 168);
          ctx.bezierCurveTo(36, 114, 28, 68, 22, 28);
          ctx.closePath();
          ctx.fill();
          ctx.restore();

          // 3A) Pulso anatômico estreitado (transição natural rádio/ulna entre a mão e o punho da camisa)
          const wristGrad = ctx.createLinearGradient(-15, 22, 18, 44);
          wristGrad.addColorStop(0, skinShadow);
          wristGrad.addColorStop(0.32, skinLight);
          wristGrad.addColorStop(0.68, skin);
          wristGrad.addColorStop(1, skinDeep);
          ctx.fillStyle = wristGrad;
          ctx.beginPath();
          ctx.moveTo(-14, 22);
          ctx.bezierCurveTo(-15.5, 31, -15, 42, -14, 52);
          ctx.lineTo(19, 52);
          ctx.bezierCurveTo(18.5, 42, 18, 31, 16, 22);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(26, 14, 10, 0.45)';
          ctx.lineWidth = 1.25;
          ctx.stroke();

          // Destaque sutil do osso do pulso (processo estiloide da ulna) e vinco do pulso
          ctx.fillStyle = 'rgba(255, 240, 225, 0.24)';
          ctx.beginPath();
          ctx.ellipse(11.5, 29, 3.2, 4.4, 0.15, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(30, 14, 8, 0.22)';
          ctx.lineWidth = 1.05;
          ctx.beginPath();
          ctx.moveTo(-10, 27);
          ctx.quadraticCurveTo(2, 30.5, 13.5, 26.5);
          ctx.stroke();

          // 3B) Relógio clássico de pulso em couro e caixa dourada (omitido no uniforme de prisão)
          if (!isPrisonOutfit) {
            // Pulseira de couro curvando ao redor do pulso
            const strapGrad = ctx.createLinearGradient(-15.5, 34, 18.5, 34);
            strapGrad.addColorStop(0, '#1A110C');
            strapGrad.addColorStop(0.3, '#4B2E1E');
            strapGrad.addColorStop(0.7, '#3A2215');
            strapGrad.addColorStop(1, '#140C08');
            ctx.fillStyle = strapGrad;
            ctx.beginPath();
            ctx.moveTo(-15.4, 31.5);
            ctx.quadraticCurveTo(1.5, 35.5, 18.4, 31.5);
            ctx.lineTo(18.8, 40.5);
            ctx.quadraticCurveTo(1.5, 44.5, -15.6, 40.5);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
            ctx.lineWidth = 0.9;
            ctx.stroke();

            // Caixa do relógio (dourada escovada) + mostrador escuro com ponteiros
            const watchCx = 2.5;
            const watchCy = 37.5;
            const bezelGrad = ctx.createLinearGradient(watchCx - 9, watchCy - 6, watchCx + 9, watchCy + 6);
            bezelGrad.addColorStop(0, '#F7E199');
            bezelGrad.addColorStop(0.45, '#D4AF37');
            bezelGrad.addColorStop(1, '#7A5915');
            ctx.fillStyle = bezelGrad;
            ctx.beginPath();
            ctx.ellipse(watchCx, watchCy, 9.2, 6.8, -0.05, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#4B350A';
            ctx.lineWidth = 0.9;
            ctx.stroke();

            // Coroa lateral dourada
            ctx.fillStyle = '#E5C158';
            ctx.fillRect(watchCx + 8.6, watchCy - 1.5, 2.2, 3);

            // Mostrador interno
            ctx.fillStyle = '#111319';
            ctx.beginPath();
            ctx.ellipse(watchCx, watchCy, 6.9, 4.9, -0.05, 0, Math.PI * 2);
            ctx.fill();

            // Ponteiros e brilho de safira
            ctx.strokeStyle = '#F3D878';
            ctx.lineWidth = 1.05;
            ctx.beginPath();
            ctx.moveTo(watchCx, watchCy);
            ctx.lineTo(watchCx - 3.2, watchCy - 2.1);
            ctx.moveTo(watchCx, watchCy);
            ctx.lineTo(watchCx + 3.8, watchCy - 0.8);
            ctx.stroke();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
            ctx.beginPath();
            ctx.ellipse(watchCx - 2, watchCy - 1.6, 3.2, 1.3, -0.3, 0, Math.PI * 2);
            ctx.fill();
          }

          // 3C) Punho de camisa branca engomada (quando o traje for social/formal)
          if (sleeveStyle.formal) {
            const cuffGrad = ctx.createLinearGradient(-18, 43, 24, 56);
            cuffGrad.addColorStop(0, shadeHex(sleeveStyle.cuff, -30));
            cuffGrad.addColorStop(0.32, sleeveStyle.cuff);
            cuffGrad.addColorStop(0.7, shadeHex(sleeveStyle.cuff, -12));
            cuffGrad.addColorStop(1, shadeHex(sleeveStyle.cuff, -42));
            ctx.fillStyle = cuffGrad;
            ctx.beginPath();
            ctx.moveTo(-17.5, 43);
            ctx.quadraticCurveTo(2.5, 47.5, 21.5, 42.5);
            ctx.lineTo(24.5, 62);
            ctx.quadraticCurveTo(3.5, 67, -18.5, 62);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = 'rgba(20, 20, 26, 0.42)';
            ctx.lineWidth = 1.1;
            ctx.stroke();

            // Dobra sutil do punho e abotoadura dourada na lateral externa
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(-16, 46.5);
            ctx.quadraticCurveTo(2.5, 50.5, 20, 46);
            ctx.stroke();

            ctx.fillStyle = '#D4AF37';
            ctx.beginPath();
            ctx.ellipse(19.2, 52.5, 2.7, 2.2, 0.12, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#6B4D10';
            ctx.lineWidth = 0.7;
            ctx.stroke();
            ctx.fillStyle = 'rgba(255, 250, 224, 0.75)';
            ctx.beginPath();
            ctx.arc(18.5, 51.8, 0.9, 0, Math.PI * 2);
            ctx.fill();
          }

          // 3D) Manga anatômica do antebraço (curvatura realista do músculo braquiorradial, caindo para a borda inferior)
          const sleeveTopY = sleeveStyle.formal ? 56 : 44;
          const sleeveGrad = ctx.createLinearGradient(-24, sleeveTopY, 38, 162);
          sleeveGrad.addColorStop(0, sleeveDark);
          sleeveGrad.addColorStop(0.28, sleeveLight);
          sleeveGrad.addColorStop(0.58, sleeveStyle.base);
          sleeveGrad.addColorStop(0.86, sleeveDark);
          sleeveGrad.addColorStop(1, sleeveDeep);

          ctx.save();
          ctx.fillStyle = sleeveGrad;
          ctx.beginPath();
          ctx.moveTo(-21, sleeveTopY);
          // Borda superior curvada da boca da manga
          ctx.quadraticCurveTo(3, sleeveTopY + 6.5, 25, sleeveTopY - 1);
          // Contorno externo (lado ulnar) alargando organicamente pelo antebraço
          ctx.bezierCurveTo(31, sleeveTopY + 32, 41, sleeveTopY + 74, 52, 174);
          ctx.lineTo(-14, 174);
          // Contorno interno (lado radial / braquiorradial) com curva anatômica fluida
          ctx.bezierCurveTo(-24, sleeveTopY + 76, -27, sleeveTopY + 36, -21, sleeveTopY);
          ctx.closePath();
          ctx.fill();

          // Recorte interno para risca de giz e dobras sutis do tecido
          ctx.clip();

          if (sleeveStyle.pinstripe) {
            ctx.strokeStyle = 'rgba(244, 241, 234, 0.08)';
            ctx.lineWidth = 1;
            for (const offset of [-14, -5, 4, 13, 22]) {
              ctx.beginPath();
              ctx.moveTo(offset, sleeveTopY - 2);
              ctx.bezierCurveTo(offset - 1, sleeveTopY + 42, offset + 7, sleeveTopY + 86, offset + 15, 174);
              ctx.stroke();
            }
          }

          // Dobras suaves de tensão do tecido no antebraço
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(-16, sleeveTopY + 26);
          ctx.quadraticCurveTo(4, sleeveTopY + 34, 24, sleeveTopY + 22);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(-7, sleeveTopY + 6);
          ctx.bezierCurveTo(-9, sleeveTopY + 44, -2, sleeveTopY + 86, 6, 166);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(-18, sleeveTopY + 60);
          ctx.quadraticCurveTo(9, sleeveTopY + 70, 34, sleeveTopY + 56);
          ctx.stroke();

          ctx.restore();

          // Contorno externo nítido da manga + pesponto de alfaiataria na barra
          ctx.strokeStyle = 'rgba(8, 8, 12, 0.72)';
          ctx.lineWidth = 1.45;
          ctx.beginPath();
          ctx.moveTo(-21, sleeveTopY);
          ctx.quadraticCurveTo(3, sleeveTopY + 6.5, 25, sleeveTopY - 1);
          ctx.bezierCurveTo(31, sleeveTopY + 32, 41, sleeveTopY + 74, 52, 174);
          ctx.moveTo(-14, 174);
          ctx.bezierCurveTo(-24, sleeveTopY + 76, -27, sleeveTopY + 36, -21, sleeveTopY);
          ctx.stroke();

          // Dois botões discretos na barra externa do paletó
          if (sleeveStyle.formal) {
            for (const [bx, by] of [
              [22.5, sleeveTopY + 11],
              [24.2, sleeveTopY + 20],
            ]) {
              ctx.fillStyle = '#121318';
              ctx.beginPath();
              ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = 'rgba(212, 175, 55, 0.42)';
              ctx.lineWidth = 0.7;
              ctx.stroke();
            }
          }

          // 3E) Dedos articulados com falanges, dobras articulares, sombreamento e unhas
          const pinchCurl = s.handPinch * 6.5;
          const drawArticulatedFinger = (
            fx: number,
            fy: number,
            len: number,
            baseW: number,
            tipW: number,
            angle: number,
            isThumb = false
          ) => {
            ctx.save();
            ctx.translate(fx, fy);
            ctx.rotate(angle);

            const fGrad = ctx.createLinearGradient(-baseW / 2, -len * 0.2, baseW / 2, -len * 0.8);
            fGrad.addColorStop(0, skinShadow);
            fGrad.addColorStop(0.32, skin);
            fGrad.addColorStop(0.65, skinLight);
            fGrad.addColorStop(1, skinShadow);
            ctx.fillStyle = fGrad;

            ctx.beginPath();
            ctx.moveTo(-baseW / 2, 4);
            ctx.quadraticCurveTo(-baseW * 0.48, -len * 0.5, -tipW / 2, -len + tipW * 0.45);
            ctx.quadraticCurveTo(0, -len - tipW * 0.25, tipW / 2, -len + tipW * 0.45);
            ctx.quadraticCurveTo(baseW * 0.48, -len * 0.5, baseW / 2, 4);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = 'rgba(26, 12, 8, 0.52)';
            ctx.lineWidth = 1.2;
            ctx.stroke();

            // Vincos das articulações (falanges)
            ctx.strokeStyle = 'rgba(42, 20, 12, 0.28)';
            ctx.lineWidth = 1;
            const joint1Y = -len * (isThumb ? 0.48 : 0.38);
            ctx.beginPath();
            ctx.moveTo(-baseW * 0.3, joint1Y);
            ctx.quadraticCurveTo(0, joint1Y - 1.5, baseW * 0.3, joint1Y);
            ctx.stroke();

            if (!isThumb) {
              const joint2Y = -len * 0.68;
              ctx.beginPath();
              ctx.moveTo(-tipW * 0.34, joint2Y);
              ctx.quadraticCurveTo(0, joint2Y - 1.2, tipW * 0.34, joint2Y);
              ctx.stroke();
            }

            // Unha com cutícula e brilho especular
            const nailW = tipW * 0.68;
            const nailH = Math.min(7.5, len * 0.22);
            const nailY = -len + tipW * 0.12;
            ctx.fillStyle = nailBase;
            ctx.beginPath();
            ctx.roundRect(-nailW / 2, nailY, nailW, nailH, [nailW * 0.45, nailW * 0.45, 2, 2]);
            ctx.fill();
            ctx.strokeStyle = 'rgba(70, 38, 28, 0.28)';
            ctx.lineWidth = 0.8;
            ctx.stroke();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
            ctx.beginPath();
            ctx.ellipse(-nailW * 0.14, nailY + nailH * 0.35, nailW * 0.16, nailH * 0.22, -0.2, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
          };

          // Dedos desenhados integrados ao dorso da mão
          drawArticulatedFinger(-17, 10, 27 - pinchCurl * 0.35, 11.5, 9.2, -0.62 + s.handPinch * 0.24, true);
          drawArticulatedFinger(-10, -8, 36 - pinchCurl, 9.8, 7.8, -0.14 + s.handPinch * 0.06);
          drawArticulatedFinger(1, -11, 40 - pinchCurl, 10.2, 8.2, 0.01);
          drawArticulatedFinger(12, -8, 33 - pinchCurl * 0.7, 9.4, 7.6, 0.15);
          drawArticulatedFinger(21, -1, 24 - pinchCurl * 0.3, 8.2, 6.6, 0.32);

          // 3F) Dorso esculpido da mão (metacarpo anatômico + base do polegar + nós dos dedos)
          const backGrad = ctx.createRadialGradient(-4, 2, 3, 2, 12, 32);
          backGrad.addColorStop(0, skinHighlight);
          backGrad.addColorStop(0.5, skin);
          backGrad.addColorStop(0.88, skinShadow);
          backGrad.addColorStop(1, skinDeep);
          ctx.fillStyle = backGrad;
          ctx.beginPath();
          ctx.moveTo(-14, 25);
          ctx.bezierCurveTo(-21, 17, -22, 4, -15, -7);
          ctx.bezierCurveTo(-6, -13, 12, -12, 22, -3);
          ctx.bezierCurveTo(27, 6, 23, 18, 16, 25);
          ctx.quadraticCurveTo(1, 29, -14, 25);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(26, 12, 8, 0.48)';
          ctx.lineWidth = 1.35;
          ctx.stroke();

          // Tendões do dorso da mão indo aos nós dos dedos
          ctx.strokeStyle = 'rgba(255, 242, 228, 0.22)';
          ctx.lineWidth = 1.4;
          for (const [kx, ky] of [
            [-9, -6],
            [1, -8],
            [11, -5],
            [19, 1],
          ]) {
            ctx.beginPath();
            ctx.moveTo(kx * 0.45, 19);
            ctx.lineTo(kx, ky + 3);
            ctx.stroke();
            ctx.fillStyle = 'rgba(255, 244, 232, 0.22)';
            ctx.beginPath();
            ctx.ellipse(kx, ky + 1, 3.6, 2.2, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();

          // 4) Guia sutil de arraste para cima quando ainda está no início
          if (s.running && s.progress < 15 && s.npcPhase === 'calm') {
            const arrowBob = Math.sin(tSec * 6) * 4;
            ctx.save();
            ctx.globalAlpha = 0.78;
            ctx.strokeStyle = '#F3D878';
            ctx.lineWidth = 2.2;
            const ax = LOGICAL_W / 2 + 66;
            const ay = 62 + arrowBob;
            ctx.beginPath();
            ctx.moveTo(ax, ay + 14);
            ctx.lineTo(ax, ay);
            ctx.moveTo(ax - 6, ay + 6);
            ctx.lineTo(ax, ay);
            ctx.lineTo(ax + 6, ay + 6);
            ctx.stroke();
            ctx.restore();
          }

          // 5) Flash de alerta se o NPC sentir o puxão ou olhar para trás
          if (s.npcPhase === 'looking' || s.spikedFlash > 0.01) {
            const alpha =
              s.npcPhase === 'looking'
                ? Math.max(s.spikedFlash, 0.14 + Math.sin(tSec * 16) * 0.06)
                : s.spikedFlash;
            ctx.fillStyle = `rgba(220, 38, 38, ${alpha})`;
            ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
          }

          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [playerAvatar.skinTone, playerAvatar.outfit, finishAttempt]);

  const timeSecText = (timeLeftMs / 1000).toFixed(1);
  const isLowTime = timeLeftMs <= 3000;
  const fleeLocked = !outcome && timeLeftMs <= 2000;

  const handleTopClose = () => {
    if (outcome?.caughtByPolice) {
      onComplete(outcome);
      return;
    }
    if (fleeLocked) return;
    onClose();
  };

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pickpocket-title"
      data-testid="pickpocket-minigame-modal"
      className="fixed inset-0 z-[80] bg-black/90 flex items-center justify-center p-2.5 sm:p-4"
    >
      <div className="animate-modal-pop w-full max-w-[min(96vw,448px)] rounded-2xl border border-[#D4AF37]/45 noir-surface p-3 sm:p-4 shadow-2xl space-y-2.5">
        {/* Cabeçalho */}
        <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-2">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#D4AF37] uppercase tracking-wider">
              <Hand className="w-3.5 h-3.5 shrink-0" />
              <span>Batedor de Carteiras · Primeira Pessoa</span>
            </div>
            <h3
              id="pickpocket-title"
              className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] leading-tight mt-0.5 break-words"
            >
              Saque no Bolso Traseiro{targetOrgName ? ` · ${targetOrgName}` : ''}
            </h3>
          </div>
        </div>

        {/* Barra superior: Tempo + Alerta de Olhar do NPC */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-white/10 bg-[#14141B] px-2.5 py-1.5 flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-[11px] text-[#B5B0A8]">
              <Clock className={`w-3.5 h-3.5 ${isLowTime ? 'text-red-400 animate-pulse' : 'text-[#D4AF37]'}`} />
              <span>Tempo</span>
            </span>
            <span
              data-testid="pickpocket-timer"
              className={`font-mono-num text-sm font-black ${
                isLowTime ? 'text-red-400' : 'text-[#D4AF37]'
              }`}
            >
              {timeSecText} segundos
            </span>
          </div>

          <div
            data-testid="pickpocket-npc-status"
            className={`rounded-xl border px-2.5 py-1.5 flex items-center justify-between text-[11px] font-bold ${
              npcPhase === 'looking'
                ? 'border-red-500/70 bg-red-950/60 text-red-200 animate-pulse'
                : npcPhase === 'telegraph'
                ? 'border-amber-500/60 bg-amber-950/50 text-amber-200'
                : 'border-emerald-700/40 bg-[#111D17] text-emerald-300'
            }`}
          >
            <span className="inline-flex items-center gap-1">
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>
                {npcPhase === 'looking'
                  ? 'OLHANDO! PARE!'
                  : npcPhase === 'telegraph'
                  ? 'Virando...'
                  : 'Distraído'}
              </span>
            </span>
          </div>
        </div>

        {/* Cena 1ª Pessoa (Bolso da Calça + Carteira + Mão do Jogador) */}
        <div className="relative rounded-xl overflow-hidden border border-[#D4AF37]/30 bg-[#0A0B10]">
          <canvas
            ref={canvasRef}
            data-testid="pickpocket-canvas"
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerCancel={handleCanvasPointerUp}
            className="w-full h-[228px] sm:h-[252px] block touch-none select-none cursor-grab active:cursor-grabbing"
          />
          {!outcome && (
            <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex items-center justify-between text-[10px] font-semibold px-2 py-1 rounded-lg bg-black/65 text-[#E5E2DC]">
              <span>Arraste para cima ou segure o botão</span>
              <span className="font-mono-num text-[#D4AF37]">{progressPct}%</span>
            </div>
          )}
        </div>

        {/* Medidores: Retirada da Carteira & Suspeita do Alvo */}
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px]">
              <span className="inline-flex items-center gap-1 text-[#C5C0B8] font-medium">
                <Wallet className="w-3 h-3 text-[#D4AF37]" /> Carteira
              </span>
              <span
                data-testid="pickpocket-progress"
                className="font-mono-num font-bold text-[#D4AF37]"
              >
                {progressPct}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#B89226] to-[#F3D878] transition-all duration-75"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px]">
              <span className="inline-flex items-center gap-1 text-[#C5C0B8] font-medium">
                <ShieldAlert className="w-3 h-3 text-red-400" /> Alerta do Alvo
              </span>
              <span
                data-testid="pickpocket-awareness"
                className={`font-mono-num font-bold ${
                  awarenessPct >= 70
                    ? 'text-red-400'
                    : awarenessPct >= 35
                    ? 'text-amber-400'
                    : 'text-emerald-400'
                }`}
              >
                {awarenessPct}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className={`h-full transition-all duration-75 ${
                  awarenessPct >= 70
                    ? 'bg-red-500'
                    : awarenessPct >= 35
                    ? 'bg-amber-400'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${awarenessPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Controles ou Resultado */}
        {outcome ? (
          <div className="space-y-2.5">
            <div
              className={`rounded-xl border p-3 text-center space-y-1 ${
                outcome.success
                  ? 'border-[#D4AF37]/45 bg-[#1B1810]'
                  : 'border-red-600/60 bg-[#241115]'
              }`}
            >
              {outcome.success ? (
                <CheckCircle2 className="w-6 h-6 text-[#D4AF37] mx-auto" />
              ) : (
                <ShieldAlert className="w-6 h-6 text-red-400 mx-auto" />
              )}
              <div className="font-display text-sm sm:text-base font-bold text-[#F4F1EA]">
                {outcome.success
                  ? 'Carteira Furtada com Sucesso!'
                  : outcome.caughtByPolice
                  ? 'Flagrado pelo Alvo!'
                  : 'Tempo Esgotado'}
              </div>
              {outcome.success ? (
                (() => {
                  const payout = computeCrimePayout(baseReward, outcome.payoutMultiplier, tributeRate);
                  return (
                    <div
                      data-testid="pickpocket-payout-breakdown"
                      className="mt-2 rounded-lg border border-white/10 bg-[#141210] px-2.5 py-2 text-[11px] font-mono-num space-y-0.5 text-left"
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
                <p className="text-[11px] text-[#C5C0B8] leading-snug">{outcome.summaryText}</p>
              )}
            </div>
            <button
              type="button"
              data-testid="pickpocket-confirm-btn"
              onClick={() => onComplete(outcome)}
              className={`btn-tactile w-full py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer ${
                outcome.success
                  ? 'bg-[#D4AF37] hover:bg-[#E2BE48] text-[#09090B]'
                  : 'bg-[#991B1B] hover:bg-[#B91C1C] text-[#F4F1EA]'
              }`}
            >
              {outcome.success
                ? 'Guardar Dinheiro e Seguir'
                : outcome.caughtByPolice
                ? 'Enfrentar a Polícia'
                : 'Sair de Fininho'}
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <button
              type="button"
              data-testid="pickpocket-pull-btn"
              onPointerDown={(e) => {
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // ignore synthetic pointer events
                }
                simRef.current.buttonHold = true;
                setIsHoldingPull(true);
              }}
              onPointerUp={() => {
                simRef.current.buttonHold = false;
                if (!simRef.current.dragging) setIsHoldingPull(false);
              }}
              onPointerCancel={() => {
                simRef.current.buttonHold = false;
                if (!simRef.current.dragging) setIsHoldingPull(false);
              }}
              className={`btn-tactile w-full py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer select-none inline-flex items-center justify-center gap-2 transition-colors ${
                isHoldingPull
                  ? 'bg-[#D4AF37] text-[#09090B]'
                  : 'bg-[#991B1B] hover:bg-[#B91C1C] text-[#F4F1EA]'
              }`}
            >
              <Hand className="w-4 h-4" />
              <span>{isHoldingPull ? 'Puxando Carteira... (Solte se olhar!)' : 'Segurar para Puxar Carteira'}</span>
            </button>

            <button
              type="button"
              data-testid="pickpocket-flee-btn"
              disabled={fleeLocked}
              onClick={onClose}
              className="btn-tactile w-full py-2 rounded-xl border border-white/15 bg-[#16161D] hover:bg-[#22222C] disabled:opacity-40 disabled:cursor-not-allowed text-[11px] font-semibold text-[#D6D2CA] cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5 text-amber-400" />
              <span>Afastar-se e Desistir</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
