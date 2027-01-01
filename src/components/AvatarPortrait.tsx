import React, { useId } from 'react';
import {
  AvatarAgingLevel,
  AvatarConfig,
  AvatarEyebrowStyle,
  AvatarEyeShape,
  AvatarFaceShape,
  AvatarFacialMark,
  AvatarMouthShape,
  AvatarNoseShape,
} from '../game/types';
import {
  AVATAR_OUTFITS_FEMALE,
  DEFAULT_AVATAR,
  normalizeAvatarSkinTone,
  normalizeHairStyleForGender,
} from '../game/constants';
import { buildFemaleEyeLashes } from '../game/avatarLashes';
import { FemaleOutfitSvg } from './FemaleOutfitSvg';

export interface AvatarPortraitProps {
  avatar?: AvatarConfig;
  age: number;
  gender?: 'M' | 'F';
  imprisoned?: boolean;
  alive?: boolean;
  happiness?: number;
  health?: number;
  isSick?: boolean;
  size?: number;
  className?: string;
  transparentBg?: boolean;
}

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function hexToRgb(hex: string): Rgb {
  const clean = (hex || '#E2B493').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 226, g: 180, b: 147 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHex({ r, g, b }: Rgb): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function shiftColor(hex: string, dr: number, dg: number, db: number): string {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHex({ r: r + dr, g: g + dg, b: b + db });
}

function mixColors(hexA: string, hexB: string, t: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const k = Math.max(0, Math.min(1, t));
  return rgbToHex({
    r: a.r + (b.r - a.r) * k,
    g: a.g + (b.g - a.g) * k,
    b: a.b + (b.b - a.b) * k,
  });
}

export type AgeTier =
  | 'baby'
  | 'child'
  | 'preteen'
  | 'teen'
  | 'young'
  | 'adult'
  | 'mature'
  | 'veteran';

export function getEffectiveAgeTier(
  age: number,
  agingLevel: AvatarAgingLevel = 'auto'
): AgeTier {
  if (agingLevel === 'auto') {
    if (age <= 3) return 'baby';
    if (age <= 8) return 'child';
    if (age <= 13) return 'preteen';
    if (age <= 17) return 'teen';
  }
  if (agingLevel === 'jovem') return 'young';
  if (agingLevel === 'adulto') return 'adult';
  if (agingLevel === 'maduro') return 'mature';
  if (agingLevel === 'veterano') return 'veteran';
  if (age < 26) return 'young';
  if (age < 42) return 'adult';
  if (age < 58) return 'mature';
  return 'veteran';
}

export interface FaceMetrics {
  d: string;
  templeW: number;
  cheekW: number;
  jawW: number;
  chinY: number;
}

/**
 * Mathematically symmetric 3D face contours centered at x = 80.
 * Returns exact temple, cheek, jaw half-widths and chin Y so ears, shading,
 * cheekbones, beards, and tapered hair sideburns align across every combination.
 */
function getFaceMetrics(
  shape: AvatarFaceShape,
  isFemale: boolean,
  ageTier: AgeTier
): FaceMetrics {
  if (ageTier === 'baby') {
    return {
      d: 'M 33 70 C 32 34, 52 22, 80 22 C 108 22, 128 34, 127 70 C 129 100, 119 121, 97 129 C 86 132, 74 132, 63 129 C 41 121, 31 100, 33 70 Z',
      templeW: 47,
      cheekW: 48.5,
      jawW: 40,
      chinY: 131,
    };
  }

  if (ageTier === 'child') {
    return {
      d: 'M 36 68 C 35 34, 54 23, 80 23 C 106 23, 125 34, 124 68 C 124 100, 112 124, 93 134 C 84 137, 76 137, 67 134 C 48 124, 36 100, 36 68 Z',
      templeW: 44,
      cheekW: 44,
      jawW: 35,
      chinY: 136,
    };
  }

  if (ageTier === 'preteen') {
    return {
      d: 'M 35 66 C 34 32, 53 21, 80 21 C 107 21, 126 32, 125 66 C 124 99, 112 124, 93 136 C 85 139, 75 139, 67 136 C 48 124, 36 99, 35 66 Z',
      templeW: 45,
      cheekW: 44.5,
      jawW: 35,
      chinY: 138,
    };
  }

  if (ageTier === 'teen') {
    return {
      d: 'M 35 65 C 34 31, 53 20, 80 20 C 107 20, 126 31, 125 65 C 124 98, 113 124, 94 137 C 85 140, 75 140, 66 137 C 47 124, 36 98, 35 65 Z',
      templeW: 45,
      cheekW: 45,
      jawW: 35.5,
      chinY: 139,
    };
  }

  if (isFemale) {
    switch (shape) {
      case 'arredondado':
        return {
          d: 'M 32 67 C 31 30, 51 20, 80 20 C 109 20, 129 30, 128 67 C 130 103, 118 128, 95 135 C 86 138, 74 138, 65 135 C 42 128, 30 103, 32 67 Z',
          templeW: 48,
          cheekW: 49.5,
          jawW: 41.5,
          chinY: 136,
        };
      case 'diamante':
        return {
          d: 'M 39 62 C 39 31, 55 21, 80 21 C 105 21, 121 31, 121 62 C 128 83, 112 114, 87 138 C 82 142, 78 142, 73 138 C 48 114, 32 83, 39 62 Z',
          templeW: 41,
          cheekW: 47.5,
          jawW: 26,
          chinY: 141,
        };
      case 'alongado':
        return {
          d: 'M 39 62 C 38 27, 55 18, 80 18 C 105 18, 122 27, 121 62 C 120 101, 108 130, 88 142 C 83 146, 77 146, 72 142 C 52 130, 40 101, 39 62 Z',
          templeW: 41,
          cheekW: 40.5,
          jawW: 29,
          chinY: 145,
        };
      case 'angular':
        return {
          d: 'M 35 63 C 34 30, 53 20, 80 20 C 107 20, 126 30, 125 63 C 128 83, 118 109, 104 126 C 95 136, 87 141, 80 141 C 73 141, 65 136, 56 126 C 42 109, 32 83, 35 63 Z',
          templeW: 45,
          cheekW: 47,
          jawW: 31.5,
          chinY: 141,
        };
      case 'quadrado':
        return {
          d: 'M 34 65 C 33 30, 52 20, 80 20 C 108 20, 127 30, 126 65 C 126 95, 122 117, 110 129 C 101 137, 91 139, 80 139 C 69 139, 59 137, 50 129 C 38 117, 34 95, 34 65 Z',
          templeW: 46,
          cheekW: 46.5,
          jawW: 40,
          chinY: 139,
        };
      case 'oval':
      default:
        return {
          d: 'M 35.5 66 C 34.5 31, 53 20, 80 20 C 107 20, 125.5 31, 124.5 66 C 123.5 98, 111.5 125, 90.5 137 C 84 140, 76 140, 69.5 137 C 48.5 125, 36.5 98, 35.5 66 Z',
          templeW: 44.5,
          cheekW: 44.5,
          jawW: 33.5,
          chinY: 139,
        };
    }
  }

  switch (shape) {
    case 'quadrado':
      return {
        d: 'M 33 64 C 32 29, 51 20, 80 20 C 109 20, 128 29, 127 64 C 127 94, 124 116, 114 129 C 104 138, 93 141, 80 141 C 67 141, 56 138, 46 129 C 36 116, 33 94, 33 64 Z',
        templeW: 47,
        cheekW: 47,
        jawW: 42,
        chinY: 141,
      };
    case 'angular':
      return {
        d: 'M 34 64 C 33 30, 52 20, 80 20 C 108 20, 127 30, 126 64 C 128 84, 120 110, 108 125 C 98 136, 89 142, 80 142 C 71 142, 62 136, 52 125 C 40 110, 32 84, 34 64 Z',
        templeW: 46,
        cheekW: 46.5,
        jawW: 38,
        chinY: 142,
      };
    case 'arredondado':
      return {
        d: 'M 32 68 C 31 31, 51 20, 80 20 C 109 20, 129 31, 128 68 C 129 103, 116 129, 94 139 C 85 142, 75 142, 66 139 C 44 129, 31 103, 32 68 Z',
        templeW: 48,
        cheekW: 48.5,
        jawW: 41,
        chinY: 142,
      };
    case 'diamante':
      return {
        d: 'M 36 62 C 36 30, 54 20, 80 20 C 106 20, 124 30, 124 62 C 128 83, 118 111, 93 136 C 85 142, 75 142, 67 136 C 42 111, 32 83, 36 62 Z',
        templeW: 44,
        cheekW: 46,
        jawW: 33,
        chinY: 142,
      };
    case 'alongado':
      return {
        d: 'M 36 62 C 35 28, 53 18, 80 18 C 107 18, 125 28, 124 62 C 123 97, 115 123, 95 140 C 86 144, 74 144, 65 140 C 45 123, 37 97, 36 62 Z',
        templeW: 44,
        cheekW: 43.5,
        jawW: 34,
        chinY: 144,
      };
    case 'oval':
    default:
      return {
        d: 'M 34 65 C 33 30, 52 20, 80 20 C 108 20, 127 30, 126 65 C 125 97, 115 123, 95 137 C 86 142, 74 142, 65 137 C 45 123, 35 97, 34 65 Z',
        templeW: 46,
        cheekW: 45.5,
        jawW: 36,
        chinY: 141,
      };
  }
}

export interface Stylized3DHeadContentProps {
  uid: string;
  avatar: AvatarConfig;
  age: number;
  gender?: 'M' | 'F';
  alive?: boolean;
  happiness?: number;
  health?: number;
  isSick?: boolean;
  isPressingEffort?: boolean;
}

export type PortraitExpression = 'sick' | 'sad' | 'happy' | 'neutral';

export function resolvePortraitExpression(
  happiness?: number,
  health?: number,
  isSick?: boolean
): PortraitExpression {
  if (isSick || (typeof health === 'number' && health < 35)) return 'sick';
  if (typeof happiness === 'number' && happiness <= 35) return 'sad';
  if (typeof happiness === 'number' && happiness >= 72) return 'happy';
  return 'neutral';
}

export const Stylized3DHeadContent: React.FC<Stylized3DHeadContentProps> = ({
  uid,
  avatar: rawAvatar,
  age,
  gender,
  alive = true,
  happiness,
  health,
  isSick = false,
  isPressingEffort = false,
}) => {
  const avatar: AvatarConfig = { ...DEFAULT_AVATAR, ...(rawAvatar || {}) };
  const expression = resolvePortraitExpression(happiness, health, isSick);
  const isVeryHappy = expression === 'happy' && typeof happiness === 'number' && happiness >= 85;
  const effectiveGender = gender || avatar.gender || 'M';
  const isFemale = effectiveGender === 'F';
  // Personagem feminina só com cabelo feminino, nunca masculino nem careca,
  // inclusive quando o save antigo traz um corte masculino.
  avatar.hairStyle = normalizeHairStyleForGender(effectiveGender, avatar.hairStyle);
  if (isFemale) avatar.facialHair = 'nenhum';

  const ageTier = getEffectiveAgeTier(age, avatar.agingLevel || 'auto');
  const isBaby = ageTier === 'baby';
  const isChild = ageTier === 'child';
  const isPreTeen = ageTier === 'preteen';
  const isTeen = ageTier === 'teen';
  const isMinor = isBaby || isChild || isPreTeen || isTeen;
  const isMature = ageTier === 'mature';
  const isVeteran = ageTier === 'veteran';

  const faceShape: AvatarFaceShape = avatar.faceShape || 'oval';
  const eyeShape: AvatarEyeShape = avatar.eyeShape || 'amendoado';
  const eyebrowStyle: AvatarEyebrowStyle =
    avatar.eyebrowStyle || (isFemale ? 'arqueada' : 'natural');
  const noseShape: AvatarNoseShape = avatar.noseShape || 'classico';
  const mouthShape: AvatarMouthShape = avatar.mouthShape || 'natural';
  const facialMark: AvatarFacialMark = isMinor
    ? 'nenhuma'
    : avatar.facialMark && avatar.facialMark !== 'nenhuma'
    ? avatar.facialMark
    : avatar.accessory === 'cicatriz'
    ? 'cicatriz_bochecha'
    : 'nenhuma';

  // 3D PBR + Subsurface Scattering Skin Color Ramp (subtle pallor when sick)
  const rawSkin = normalizeAvatarSkinTone(avatar.skinTone);
  const baseSkin = expression === 'sick' ? mixColors(rawSkin, '#D8DFD2', 0.24) : rawSkin;
  const skinHighlight = shiftColor(baseSkin, 40, 32, 26);
  const skinLit = shiftColor(baseSkin, 18, 13, 9);
  const skinSSS = shiftColor(baseSkin, 12, -16, -20);
  const skinSide = shiftColor(baseSkin, -26, -32, -35);
  const skinShadow = shiftColor(baseSkin, -54, -58, -58);
  const skinDeepAO = shiftColor(baseSkin, -84, -86, -84);
  const skinRimCool = mixColors(skinHighlight, '#93C5FD', 0.25);

  // Subtle Realistic Skin-Toned Healed Scar Palette
  const scarCrease = mixColors(baseSkin, skinShadow, 0.34);
  const scarTissue = mixColors(baseSkin, skinHighlight, 0.45);

  // 3D Volumetric Hair Color Ramp (with multi-tier tonal lock colors)
  const rawHair = avatar.hairColor || '#18181B';
  const hairBase = isVeteran
    ? mixColors(rawHair, '#AEB6C2', 0.72)
    : isMature
    ? mixColors(rawHair, '#9CA3AF', 0.26)
    : rawHair;
  const hairHighlight = shiftColor(hairBase, 62, 56, 52);
  const hairStrandLight = shiftColor(hairBase, 38, 34, 30);
  const hairMid = shiftColor(hairBase, 18, 15, 13);
  const hairShadowLock = shiftColor(hairBase, -20, -20, -20);
  const hairRootAO = shiftColor(hairBase, -36, -36, -36);
  const hairDeepCrevice = shiftColor(hairBase, -54, -54, -54);

  // 3D Iris Color Ramp
  const irisBase = avatar.eyeColor || '#2E2018';
  const irisLimbal = shiftColor(irisBase, -60, -60, -60);
  const irisGlow = shiftColor(irisBase, 62, 56, 44);
  const lashColor = mixColors(hairDeepCrevice, '#120D11', 0.68);
  const lashShadowColor = mixColors(skinDeepAO, '#1B1318', 0.52);

  // 3D Lip Color Ramp (Varied feminine lip shades by mouthShape for distinct facial look)
  const femaleLipHex =
    mouthShape === 'cheio'
      ? '#B83253'
      : mouthShape === 'sorriso'
      ? '#C84855'
      : mouthShape === 'fino'
      ? '#9E4256'
      : mouthShape === 'firme'
      ? '#8F2940'
      : mouthShape === 'determinado'
      ? '#A8263C'
      : '#AE4A58';
  const lipBase = isFemale
    ? mixColors(baseSkin, femaleLipHex, 0.62)
    : mixColors(baseSkin, '#883B3B', 0.44);
  const lipUpper = shiftColor(lipBase, -24, -26, -24);
  const lipLower = shiftColor(lipBase, 16, 10, 12);
  const lipHighlight = shiftColor(lipBase, 54, 46, 48);

  const metrics = getFaceMetrics(faceShape, isFemale, ageTier);
  const facePath = metrics.d;
  const L = 80 - metrics.templeW; // Exact Left Temple X (e.g. 32..36)
  const R = 80 + metrics.templeW; // Exact Right Temple X (e.g. 124..128)
  const leftCheekCenter = 80 - metrics.cheekW * 0.62;
  const rightCheekCenter = 80 + metrics.cheekW * 0.62;

  const eyeScaleY = isBaby
    ? 1.22
    : isChild
    ? 1.15
    : isPreTeen
    ? 1.07
    : eyeShape === 'arredondado'
    ? 1.16
    : eyeShape === 'focado'
    ? 0.75
    : eyeShape === 'profundo'
    ? 0.92
    : 1.0;
  const eyeTilt = isBaby || isChild
    ? 0
    : eyeShape === 'expressivo'
    ? -2.0
    : eyeShape === 'focado'
    ? -1.1
    : 0;

  // Reusable 3D sculpted mustache with individual hair strand texture (fios)
  const renderMustache3D = (thick: boolean) => (
    <g>
      <path
        d={
          thick
            ? 'M 57 110.8 C 61 100.2, 73 100.0, 80 103.5 C 87 100.0, 99 100.2, 103 110.8 C 97 113.0, 88 110.6, 80 109.0 C 72 110.6, 63 113.0, 57 110.8 Z'
            : 'M 59.5 109.5 C 63.5 102.2, 74 101.8, 80 104.8 C 86 101.8, 96.5 102.2, 100.5 109.5 C 94.5 111.0, 86 109.2, 80 107.6 C 74 109.2, 65.5 111.0, 59.5 109.5 Z'
        }
        fill={`url(#${uid}-hair3d)`}
      />
      <path
        d={
          thick
            ? 'M 62 109.5 Q 64 104, 67 103 M 66 110.2 Q 69 103.5, 72 102.5 M 71 110.2 Q 74 103.5, 76 103 M 76 109.6 Q 78 104.5, 79.5 104 M 84 109.6 Q 82 104.5, 80.5 104 M 89 110.2 Q 86 103.5, 84 103 M 94 110.2 Q 91 103.5, 88 102.5 M 98 109.5 Q 96 104, 93 103'
            : 'M 64 108.6 Q 66 104.5, 69 104 M 69 109.0 Q 72 104, 75 103.8 M 75 108.6 Q 77 105, 79 105 M 85 108.6 Q 83 105, 81 105 M 91 109.0 Q 88 104, 85 103.8 M 96 108.6 Q 94 104.5, 91 104'
        }
        stroke={hairDeepCrevice}
        strokeWidth="0.85"
        strokeOpacity="0.65"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M 63 106.2 Q 72 103.2, 79 105.4 M 81 105.4 Q 88 103.2, 97 106.2"
        stroke={hairHighlight}
        strokeWidth={thick ? '1.15' : '0.9'}
        strokeOpacity="0.52"
        fill="none"
        strokeLinecap="round"
      />
    </g>
  );

  return (
    <>
      <defs>
        {/* 3D Soft Volumetric Blur Filters for Realistic Digital 3D Model Shading */}
        <filter id={`${uid}-soft3d`} x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="2.6" />
        </filter>
        <filter id={`${uid}-micro3d`} x="-15%" y="-15%" width="130%" height="130%">
          <feGaussianBlur stdDeviation="1.15" />
        </filter>

        {/* 3D Base Skin Spherical + Subsurface Gradient */}
        <radialGradient id={`${uid}-skin3d`} cx="46%" cy="34%" r="72%" fx="44%" fy="30%">
          <stop offset="0%" stopColor={skinHighlight} />
          <stop offset="25%" stopColor={skinLit} />
          <stop offset="55%" stopColor={baseSkin} />
          <stop offset="76%" stopColor={skinSSS} />
          <stop offset="92%" stopColor={skinSide} />
          <stop offset="100%" stopColor={skinShadow} />
        </radialGradient>

        {/* Proportional Full-Face Side-Plane 3D Contour Gradient (Auto-Adapts to ANY Face Width!) */}
        <linearGradient id={`${uid}-faceSide3d`} x1="0%" y1="50%" x2="100%" y2="50%">
          <stop offset="0%" stopColor={skinShadow} stopOpacity="0.3" />
          <stop offset="14%" stopColor={skinSSS} stopOpacity="0.08" />
          <stop offset="32%" stopColor={baseSkin} stopOpacity="0" />
          <stop offset="68%" stopColor={baseSkin} stopOpacity="0" />
          <stop offset="86%" stopColor={skinSide} stopOpacity="0.12" />
          <stop offset="100%" stopColor={skinShadow} stopOpacity="0.34" />
        </linearGradient>

        {/* 3D Jaw & Temple Vertical Ambient Occlusion Overlay */}
        <linearGradient id={`${uid}-jawAO`} x1="0%" y1="10%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={skinHighlight} stopOpacity="0.08" />
          <stop offset="55%" stopColor={baseSkin} stopOpacity="0" />
          <stop offset="86%" stopColor={skinSide} stopOpacity="0.16" />
          <stop offset="100%" stopColor={skinShadow} stopOpacity="0.3" />
        </linearGradient>

        {/* Exact-Contour Rim Light Stroke Gradient (Always stays on face outer boundary) */}
        <linearGradient id={`${uid}-rimBorder`} x1="0%" y1="0%" x2="100%" y2="80%">
          <stop offset="0%" stopColor={skinHighlight} stopOpacity="0.35" />
          <stop offset="50%" stopColor={skinShadow} stopOpacity="0.55" />
          <stop offset="85%" stopColor={skinRimCool} stopOpacity="0.45" />
          <stop offset="100%" stopColor={skinDeepAO} stopOpacity="0.7" />
        </linearGradient>

        {/* Subsurface Malar Cheek Warmth */}
        <radialGradient id={`${uid}-cheekSSS`} cx="50%" cy="50%" r="50%">
          <stop
            offset="0%"
            stopColor={isPressingEffort ? '#DC2626' : isFemale ? '#F43F5E' : '#E05A56'}
            stopOpacity={isPressingEffort ? '0.46' : isBaby ? '0.28' : isFemale ? '0.25' : '0.18'}
          />
          <stop offset="65%" stopColor={skinSSS} stopOpacity={isBaby ? '0.12' : '0.08'} />
          <stop offset="100%" stopColor={baseSkin} stopOpacity="0" />
        </radialGradient>

        {/* Soft Forehead & Cheekbone 3D Sheen */}
        <radialGradient id={`${uid}-specGlow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.3" />
          <stop offset="55%" stopColor={skinHighlight} stopOpacity="0.14" />
          <stop offset="100%" stopColor={baseSkin} stopOpacity="0" />
        </radialGradient>

        {/* Orbital Eye Socket 3D Cavity AO */}
        <radialGradient id={`${uid}-socketAO`} cx="50%" cy="48%" r="52%">
          <stop offset="0%" stopColor={skinDeepAO} stopOpacity="0.34" />
          <stop offset="62%" stopColor={skinShadow} stopOpacity="0.16" />
          <stop offset="100%" stopColor={baseSkin} stopOpacity="0" />
        </radialGradient>

        {/* 3D Curved Sclera Eyeball Shading */}
        <radialGradient id={`${uid}-sclera3d`} cx="46%" cy="46%" r="56%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="62%" stopColor="#E7E0D8" />
          <stop offset="86%" stopColor="#BFB4AA" />
          <stop offset="100%" stopColor="#8E8177" />
        </radialGradient>

        {/* 3D Iris Dome Refraction Gradient */}
        <linearGradient id={`${uid}-iris3d`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={irisLimbal} />
          <stop offset="35%" stopColor={irisBase} />
          <stop offset="78%" stopColor={irisGlow} />
          <stop offset="100%" stopColor={irisLimbal} />
        </linearGradient>

        {/* 3D Nose Bridge & Tip Gradients */}
        <linearGradient id={`${uid}-noseSideL`} x1="100%" y1="50%" x2="0%" y2="50%">
          <stop offset="0%" stopColor={baseSkin} stopOpacity="0" />
          <stop offset="52%" stopColor={skinSide} stopOpacity="0.22" />
          <stop offset="100%" stopColor={skinShadow} stopOpacity="0.3" />
        </linearGradient>
        <linearGradient id={`${uid}-noseSideR`} x1="0%" y1="50%" x2="100%" y2="50%">
          <stop offset="0%" stopColor={baseSkin} stopOpacity="0" />
          <stop offset="46%" stopColor={skinShadow} stopOpacity="0.26" />
          <stop offset="100%" stopColor={skinDeepAO} stopOpacity="0.34" />
        </linearGradient>
        <radialGradient id={`${uid}-noseTip3d`} cx="38%" cy="34%" r="62%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
          <stop offset="42%" stopColor={skinHighlight} stopOpacity="0.58" />
          <stop offset="80%" stopColor={skinSSS} stopOpacity="0.32" />
          <stop offset="100%" stopColor={skinShadow} stopOpacity="0.52" />
        </radialGradient>

        {/* 3D Lip Gradients */}
        <linearGradient id={`${uid}-lipUp`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={lipBase} />
          <stop offset="100%" stopColor={shiftColor(lipUpper, -18, -18, -18)} />
        </linearGradient>
        <linearGradient id={`${uid}-lipLow`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={lipHighlight} />
          <stop offset="42%" stopColor={lipLower} />
          <stop offset="100%" stopColor={lipUpper} />
        </linearGradient>

        {/* 3D Volumetric Hair Gradients */}
        <linearGradient id={`${uid}-hair3d`} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor={hairMid} />
          <stop offset="22%" stopColor={hairStrandLight} />
          <stop offset="54%" stopColor={hairBase} />
          <stop offset="86%" stopColor={hairRootAO} />
          <stop offset="100%" stopColor={hairDeepCrevice} />
        </linearGradient>
        <linearGradient id={`${uid}-hairSpec`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={hairHighlight} stopOpacity="0" />
          <stop offset="30%" stopColor={hairHighlight} stopOpacity="0.42" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.22" />
          <stop offset="72%" stopColor={hairHighlight} stopOpacity="0.35" />
          <stop offset="100%" stopColor={hairHighlight} stopOpacity="0" />
        </linearGradient>

        {/* Fade do raspado: cabelo curto que some nas laterais e na nuca */}
        <linearGradient id={`${uid}-fadeHair`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={hairBase} stopOpacity="0.88" />
          <stop offset="45%" stopColor={hairBase} stopOpacity="0.62" />
          <stop offset="78%" stopColor={hairBase} stopOpacity="0.28" />
          <stop offset="100%" stopColor={hairBase} stopOpacity="0.04" />
        </linearGradient>
        <linearGradient id={`${uid}-fadeSide`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#000000" stopOpacity="0.55" />
          <stop offset="18%" stopColor="#000000" stopOpacity="0" />
          <stop offset="82%" stopColor="#000000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.55" />
        </linearGradient>

        {/* 3D Ear Gradients */}
        <linearGradient id={`${uid}-earL`} x1="0%" y1="20%" x2="100%" y2="85%">
          <stop offset="0%" stopColor={skinLit} />
          <stop offset="55%" stopColor={skinSSS} />
          <stop offset="100%" stopColor={skinShadow} />
        </linearGradient>
        <linearGradient id={`${uid}-earR`} x1="100%" y1="20%" x2="0%" y2="85%">
          <stop offset="0%" stopColor={skinSide} />
          <stop offset="55%" stopColor={skinSSS} />
          <stop offset="100%" stopColor={skinDeepAO} />
        </linearGradient>

        {/* Face Clip Path for Internal 3D Shading Planes & Beards */}
        <clipPath id={`${uid}-faceClip`}>
          <path d={facePath} />
        </clipPath>

        {/* Left & Right Eye Aperture Clip Paths */}
        <clipPath id={`${uid}-eyeClipL`}>
          <path
            d={`M 44.5 75 C 47.8 ${75 - 8.2 * eyeScaleY}, 61.2 ${
              75 - 8.2 * eyeScaleY
            }, 66.5 75 C 61.2 ${75 + 6.8 * eyeScaleY}, 47.8 ${
              75 + 6.8 * eyeScaleY
            }, 44.5 75 Z`}
            transform={eyeTilt ? `rotate(${eyeTilt} 55.5 75)` : undefined}
          />
        </clipPath>
        <clipPath id={`${uid}-eyeClipR`}>
          <path
            d={`M 93.5 75 C 98.8 ${75 - 8.2 * eyeScaleY}, 112.2 ${
              75 - 8.2 * eyeScaleY
            }, 115.5 75 C 112.2 ${75 + 6.8 * eyeScaleY}, 98.8 ${
              75 + 6.8 * eyeScaleY
            }, 93.5 75 Z`}
            transform={eyeTilt ? `rotate(${-eyeTilt} 104.5 75)` : undefined}
          />
        </clipPath>
      </defs>

      {/* FEMININE 3D BACK HAIR LAYER (9 Distinct Female Hairstyles!) */}
      {isFemale && !isBaby && (
        <g data-testid="avatar-female-back-hair">
          {/* 1. LONGO (Long flowing waist/chest-length locks) */}
          {(avatar.hairStyle === 'longo' ||
            ![
              'longo',
              'ondulado',
              'cacheado',
              'chanel',
              'coque',
              'afro',
              'liso',
              'franja',
              'dreads',
              'careca',
              'calvo',
              'raspado',
            ].includes(avatar.hairStyle)) && (
            <g>
              <path
                d={`M ${L - 6} 26 C ${L - 18} 54, ${L - 18} 112, ${L - 6} 150 C ${L + 5} 154, ${
                  L + 16
                } 138, ${L + 16} 110 L ${R - 16} 110 C ${R - 16} 138, ${R - 5} 154, ${
                  R + 6
                } 150 C ${R + 18} 112, ${R + 18} 54, ${R + 6} 26 Z`}
                fill={`url(#${uid}-hair3d)`}
              />
              <path
                d={`M ${L - 10} 46 C ${L - 15} 80, ${L - 14} 116, ${L - 5} 146 M ${L - 5} 48 C ${
                  L - 10
                } 82, ${L - 9} 116, ${L + 1} 144 M ${R + 10} 46 C ${R + 15} 80, ${R + 14} 116, ${
                  R + 5
                } 146 M ${R + 5} 48 C ${R + 10} 82, ${R + 9} 116, ${R - 1} 144`}
                stroke={hairHighlight}
                strokeWidth="1.4"
                strokeOpacity="0.5"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* 2. ONDULADO (Glamour S-waves with scalloped wavy outer silhouette) */}
          {avatar.hairStyle === 'ondulado' && (
            <g>
              <path
                d={`M ${L - 5} 28 C ${L - 21} 48, ${L - 9} 72, ${L - 20} 96 C ${L - 23} 118, ${
                  L - 8
                } 136, ${L - 4} 149 C ${L + 9} 151, ${L + 16} 134, ${L + 16} 108 L ${
                  R - 16
                } 108 C ${R - 16} 134, ${R - 9} 151, ${R + 6} 149 C ${R + 12} 136, ${
                  R + 25
                } 116, ${R + 21} 94 C ${R + 11} 72, ${R + 23} 48, ${R + 6} 28 Z`}
                fill={`url(#${uid}-hair3d)`}
              />
              <path
                d={`M ${L - 11} 45 Q ${L - 4} 68, ${L - 15} 94 Q ${L - 18} 120, ${L - 5} 144 M ${
                  R + 12
                } 45 Q ${R + 5} 68, ${R + 16} 94 Q ${R + 19} 120, ${R + 6} 144`}
                stroke={hairHighlight}
                strokeWidth="1.5"
                strokeOpacity="0.55"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* 3. CACHEADO (Voluminous 3D cascading ringlet curl clusters) */}
          {avatar.hairStyle === 'cacheado' && (
            <g>
              <path
                d={`M ${L - 10} 26 C ${L - 24} 54, ${L - 22} 114, ${L - 7} 146 C ${L + 5} 150, ${
                  L + 16
                } 136, ${L + 15} 108 L ${R - 15} 108 C ${R - 16} 136, ${R - 5} 150, ${
                  R + 7
                } 146 C ${R + 22} 114, ${R + 24} 54, ${R + 10} 26 Z`}
                fill={`url(#${uid}-hair3d)`}
              />
              {[
                { cx: L - 12, cy: 48, r: 9.5 },
                { cx: L - 15, cy: 67, r: 10.5 },
                { cx: L - 14, cy: 88, r: 10.5 },
                { cx: L - 13, cy: 109, r: 10.0 },
                { cx: L - 9, cy: 128, r: 9.2 },
                { cx: L - 4, cy: 142, r: 7.8 },
                { cx: R + 12, cy: 48, r: 9.5 },
                { cx: R + 15, cy: 67, r: 10.5 },
                { cx: R + 14, cy: 88, r: 10.5 },
                { cx: R + 13, cy: 109, r: 10.0 },
                { cx: R + 9, cy: 128, r: 9.2 },
                { cx: R + 4, cy: 142, r: 7.8 },
              ].map((c, idx) => (
                <circle
                  key={`f-curl-b-${idx}`}
                  cx={c.cx}
                  cy={c.cy}
                  r={c.r}
                  fill={`url(#${uid}-hair3d)`}
                  stroke={hairDeepCrevice}
                  strokeWidth="0.7"
                  strokeOpacity="0.4"
                />
              ))}
            </g>
          )}

          {/* 4. CHANEL (Chin-length sleek French Bob exposing neck & shoulders) */}
          {avatar.hairStyle === 'chanel' && (
            <g>
              <path
                d={`M ${L - 4} 30 C ${L - 15} 56, ${L - 15} 100, ${L + 5} 123 C ${L + 13} 127, ${
                  L + 18
                } 118, ${L + 16} 102 L ${R - 16} 102 C ${R - 18} 118, ${R - 13} 127, ${
                  R - 5
                } 123 C ${R + 15} 100, ${R + 15} 56, ${R + 4} 30 Z`}
                fill={`url(#${uid}-hair3d)`}
              />
              <path
                d={`M ${L - 7} 54 C ${L - 11} 80, ${L - 7} 106, ${L + 5} 121 M ${R + 7} 54 C ${
                  R + 11
                } 80, ${R + 7} 106, ${R - 5} 121`}
                stroke={hairHighlight}
                strokeWidth="1.35"
                strokeOpacity="0.52"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* 5. COQUE (High 3D Crown Bun with golden clasp — neck completely open!) */}
          {avatar.hairStyle === 'coque' && (
            <g>
              <circle
                cx="80"
                cy="11"
                r="16.5"
                fill={`url(#${uid}-hair3d)`}
                stroke={hairDeepCrevice}
                strokeWidth="1.1"
              />
              <path
                d="M 68 9 C 74 2, 86 2, 92 9 M 70 14 C 76 8, 84 8, 90 14"
                stroke={hairHighlight}
                strokeWidth="1.3"
                strokeOpacity="0.58"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d="M 65 17 Q 80 22, 95 17"
                stroke="#D4AF37"
                strokeWidth="2.3"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* 6. AFRO (Voluminous 3D spherical Afro halo cloud) */}
          {avatar.hairStyle === 'afro' && (
            <g>
              <ellipse
                cx="80"
                cy="42"
                rx={metrics.templeW + 22}
                ry="41"
                fill={`url(#${uid}-hair3d)`}
              />
              {[
                { cx: 52, cy: 10, r: 12 },
                { cx: 69, cy: 6, r: 13 },
                { cx: 91, cy: 6, r: 13 },
                { cx: 108, cy: 10, r: 12 },
                { cx: L - 13, cy: 26, r: 11.5 },
                { cx: L - 17, cy: 46, r: 12 },
                { cx: L - 16, cy: 66, r: 11.5 },
                { cx: L - 10, cy: 84, r: 10 },
                { cx: R + 13, cy: 26, r: 11.5 },
                { cx: R + 17, cy: 46, r: 12 },
                { cx: R + 16, cy: 66, r: 11.5 },
                { cx: R + 10, cy: 84, r: 10 },
              ].map((c, idx) => (
                <circle
                  key={`f-afro-b-${idx}`}
                  cx={c.cx}
                  cy={c.cy}
                  r={c.r}
                  fill={`url(#${uid}-hair3d)`}
                  stroke={hairDeepCrevice}
                  strokeWidth="0.95"
                  strokeOpacity="0.55"
                />
              ))}
            </g>
          )}

          {/* 7. LISO (Pin-straight vertical sleek curtain hair) */}
          {avatar.hairStyle === 'liso' && (
            <g>
              <path
                d={`M ${L - 6} 24 L ${L - 10} 150 L ${L + 14} 150 L ${L + 14} 106 L ${
                  R - 14
                } 106 L ${R - 14} 150 L ${R + 10} 150 L ${R + 6} 24 Z`}
                fill={`url(#${uid}-hair3d)`}
              />
              <path
                d={`M ${L - 6} 42 L ${L - 8} 148 M ${L - 2} 44 L ${L - 3} 148 M ${R + 6} 42 L ${
                  R + 8
                } 148 M ${R + 2} 44 L ${R + 3} 148`}
                stroke={hairHighlight}
                strokeWidth="1.35"
                strokeOpacity="0.52"
                fill="none"
              />
            </g>
          )}

          {/* 8. FRANJA (Medium shoulder-length layered Wolf/Lob cut with outward flipped ends) */}
          {avatar.hairStyle === 'franja' && (
            <g>
              <path
                d={`M ${L - 5} 28 C ${L - 14} 60, ${L - 10} 108, ${L - 18} 133 C ${L - 4} 138, ${
                  L + 12
                } 134, ${L + 16} 112 L ${R - 16} 112 C ${R - 12} 134, ${R + 4} 138, ${
                  R + 18
                } 133 C ${R + 10} 108, ${R + 14} 60, ${R + 5} 28 Z`}
                fill={`url(#${uid}-hair3d)`}
              />
              <path
                d={`M ${L - 7} 56 C ${L - 9} 92, ${L - 7} 116, ${L - 14} 131 M ${R + 7} 56 C ${
                  R + 9
                } 92, ${R + 7} 116, ${R + 14} 131`}
                stroke={hairHighlight}
                strokeWidth="1.4"
                strokeOpacity="0.52"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* 9. DREADS / TRANÇAS (Long feminine box braids with gold cuffs) */}
          {avatar.hairStyle === 'dreads' && (
            <g>
              {[0, 1, 2].map((idx) => {
                const xl = L - 11 + idx * 5;
                const xr = R + 11 - idx * 5;
                return (
                  <g key={`f-braid-b-${idx}`}>
                    <path
                      d={`M ${xl + 2} 34 C ${xl - 2} 72, ${xl - 2} 114, ${xl} 148`}
                      stroke={hairDeepCrevice}
                      strokeWidth="6.4"
                      strokeLinecap="round"
                      fill="none"
                    />
                    <path
                      d={`M ${xl + 2} 34 C ${xl - 2} 72, ${xl - 2} 114, ${xl} 148`}
                      stroke={`url(#${uid}-hair3d)`}
                      strokeWidth="4.9"
                      strokeLinecap="round"
                      fill="none"
                    />
                    <path
                      d={`M ${xl + 2} 34 C ${xl - 2} 72, ${xl - 2} 114, ${xl} 148`}
                      stroke={hairHighlight}
                      strokeWidth="1.3"
                      strokeOpacity="0.48"
                      strokeDasharray="2.5 2.5"
                      strokeLinecap="round"
                      fill="none"
                    />
                    <path
                      d={`M ${xr - 2} 34 C ${xr + 2} 72, ${xr + 2} 114, ${xr} 148`}
                      stroke={hairDeepCrevice}
                      strokeWidth="6.4"
                      strokeLinecap="round"
                      fill="none"
                    />
                    <path
                      d={`M ${xr - 2} 34 C ${xr + 2} 72, ${xr + 2} 114, ${xr} 148`}
                      stroke={`url(#${uid}-hair3d)`}
                      strokeWidth="4.9"
                      strokeLinecap="round"
                      fill="none"
                    />
                    <path
                      d={`M ${xr - 2} 34 C ${xr + 2} 72, ${xr + 2} 114, ${xr} 148`}
                      stroke={hairHighlight}
                      strokeWidth="1.3"
                      strokeOpacity="0.48"
                      strokeDasharray="2.5 2.5"
                      strokeLinecap="round"
                      fill="none"
                    />
                  </g>
                );
              })}
            </g>
          )}
        </g>
      )}

      {/* BACK HAIR LAYER (Only active at 18+ for male characters!) */}
      {!isMinor && !isFemale && avatar.hairStyle === 'longo' && (
        <g>
          <path
            d={`M ${L - 6} 52 C ${L - 15} 82, ${L - 13} 124, ${L - 1} 145 C ${L + 9} 138, ${
              L + 12
            } 116, ${L + 10} 92 L ${R - 10} 92 C ${R - 12} 116, ${R - 9} 138, ${R + 1} 145 C ${
              R + 13
            } 124, ${R + 15} 82, ${R + 6} 52 Z`}
            fill={`url(#${uid}-hair3d)`}
          />
          <path
            d={`M ${L - 6} 56 C ${L - 11} 86, ${L - 9} 118, ${L - 1} 138 M ${L - 2} 60 C ${
              L - 7
            } 88, ${L - 5} 118, ${L + 3} 135 M ${R + 6} 56 C ${R + 11} 86, ${R + 9} 118, ${
              R + 1
            } 138 M ${R + 2} 60 C ${R + 7} 88, ${R + 5} 118, ${R - 3} 135`}
            stroke={hairHighlight}
            strokeWidth="1.3"
            strokeOpacity="0.45"
            fill="none"
          />
        </g>
      )}
      {!isMinor && !isFemale && avatar.hairStyle === 'mullet' && (
        <g>
          <path
            d={`M ${L - 4} 70 C ${L - 10} 96, ${L - 8} 126, ${L + 2} 141 C ${L + 10} 134, ${
              L + 12
            } 116, ${L + 10} 94 L ${R - 10} 94 C ${R - 12} 116, ${R - 10} 134, ${R - 2} 141 C ${
              R + 8
            } 126, ${R + 10} 96, ${R + 4} 70 Z`}
            fill={`url(#${uid}-hair3d)`}
          />
          <path
            d={`M ${L - 4} 76 C ${L - 7} 100, ${L - 5} 122, ${L + 2} 137 M ${R + 4} 76 C ${
              R + 7
            } 100, ${R + 5} 122, ${R - 2} 137`}
            stroke={hairHighlight}
            strokeWidth="1.3"
            strokeOpacity="0.5"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d={`M ${L - 6} 78 C ${L - 8} 102, ${L - 6} 122, ${L} 139 M ${R + 6} 78 C ${
              R + 8
            } 102, ${R + 6} 122, ${R} 139`}
            stroke={hairDeepCrevice}
            strokeWidth="1.2"
            strokeOpacity="0.65"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      )}
      {/* DREADS BACK LOCKS (Male only) */}
      {!isMinor && !isFemale && avatar.hairStyle === 'dreads' && (
        <g>
          {/* Left Hanging Dreadlock Bundle */}
          {[0, 1, 2].map((idx) => {
            const x0 = L - 10 + idx * 5.2;
            return (
              <g key={`dread-back-l-${idx}`}>
                <path
                  d={`M ${x0 + 3} 38 C ${x0 - 2} 72, ${x0 - 2} 108, ${x0 + 1} 137`}
                  stroke={hairDeepCrevice}
                  strokeWidth="7.4"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d={`M ${x0 + 3} 38 C ${x0 - 2} 72, ${x0 - 2} 108, ${x0 + 1} 137`}
                  stroke={`url(#${uid}-hair3d)`}
                  strokeWidth="5.8"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d={`M ${x0 + 3} 38 C ${x0 - 2} 72, ${x0 - 2} 108, ${x0 + 1} 137`}
                  stroke={hairHighlight}
                  strokeWidth="1.4"
                  strokeOpacity="0.45"
                  strokeDasharray="2.2 2.8"
                  strokeLinecap="round"
                  fill="none"
                />
              </g>
            );
          })}
          {/* Right Hanging Dreadlock Bundle */}
          {[0, 1, 2].map((idx) => {
            const x0 = R + 10 - idx * 5.2;
            return (
              <g key={`dread-back-r-${idx}`}>
                <path
                  d={`M ${x0 - 3} 38 C ${x0 + 2} 72, ${x0 + 2} 108, ${x0 - 1} 137`}
                  stroke={hairDeepCrevice}
                  strokeWidth="7.4"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d={`M ${x0 - 3} 38 C ${x0 + 2} 72, ${x0 + 2} 108, ${x0 - 1} 137`}
                  stroke={`url(#${uid}-hair3d)`}
                  strokeWidth="5.8"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d={`M ${x0 - 3} 38 C ${x0 + 2} 72, ${x0 + 2} 108, ${x0 - 1} 137`}
                  stroke={hairHighlight}
                  strokeWidth="1.4"
                  strokeOpacity="0.45"
                  strokeDasharray="2.2 2.8"
                  strokeLinecap="round"
                  fill="none"
                />
              </g>
            );
          })}
        </g>
      )}
      {!isMinor && !isFemale && (avatar.hairStyle === 'coque' || avatar.hairStyle === 'coque_masc') && (
        <g>
          <circle
            cx="80"
            cy={avatar.hairStyle === 'coque_masc' ? 12 : 14}
            r={avatar.hairStyle === 'coque_masc' ? 12.5 : 15}
            fill={`url(#${uid}-hair3d)`}
            stroke={hairDeepCrevice}
            strokeWidth="0.8"
          />
          <path
            d="M 70 11 C 75 6, 85 6, 90 11 M 72 14 C 76 10, 84 10, 88 14"
            stroke={hairHighlight}
            strokeWidth="1.2"
            strokeOpacity="0.55"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M 69 13 C 75 8, 85 8, 91 13"
            stroke={hairDeepCrevice}
            strokeWidth="1.2"
            strokeOpacity="0.68"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      )}
      {!isMinor && !isFemale && avatar.hairStyle === 'chanel' && (
        <path
          d={`M ${L - 7} 54 C ${L - 13} 84, ${L - 10} 120, ${L + 4} 133 C ${L + 8} 112, ${
            L + 7
          } 88, ${L + 5} 68 L ${R - 5} 68 C ${R - 7} 88, ${R - 8} 112, ${R - 4} 133 C ${
            R + 10
          } 120, ${R + 13} 84, ${R + 7} 54 Z`}
          fill={`url(#${uid}-hair3d)`}
        />
      )}

      {/* 3D SCULPTED EARS (6 selectable shapes, dynamically anchored to L & R of active Face Shape) */}
      {(() => {
        const earShape = avatar.earShape || 'natural';
        const cfg =
          earShape === 'pequena'
            ? { out: 7.2, topY: 71, midY: 82, botY: 93, innerRx: 1.8, innerRy: 3.6, pointed: false, rounded: false }
            : earShape === 'grande'
            ? { out: 13.5, topY: 61, midY: 82, botY: 103, innerRx: 3.1, innerRy: 5.8, pointed: false, rounded: false }
            : earShape === 'aberta'
            ? { out: 16.0, topY: 65, midY: 81, botY: 97, innerRx: 3.2, innerRy: 5.2, pointed: false, rounded: false }
            : earShape === 'pontuda'
            ? { out: 10.4, topY: 64, midY: 81, botY: 96, innerRx: 2.3, innerRy: 4.5, pointed: true, rounded: false }
            : earShape === 'arredondada'
            ? { out: 11.4, topY: 66, midY: 83, botY: 100, innerRx: 2.7, innerRy: 5.0, pointed: false, rounded: true }
            : { out: 10.2, topY: 67, midY: 82, botY: 98, innerRx: 2.4, innerRy: 4.6, pointed: false, rounded: false };

        const leftEarD = cfg.pointed
          ? `M ${L + 2} ${cfg.topY + 3} Q ${L - cfg.out * 0.55} ${cfg.topY - 1}, ${L - cfg.out} ${cfg.topY + 1} C ${L - cfg.out * 0.96} ${cfg.midY - 5}, ${
              L - cfg.out * 0.78
            } ${cfg.midY + 6}, ${L - 2} ${cfg.botY + 1} L ${L + 3} ${cfg.botY - 3} Z`
          : cfg.rounded
          ? `M ${L + 2} ${cfg.topY} C ${L - cfg.out * 1.05} ${cfg.topY - 2}, ${L - cfg.out * 1.1} ${
              cfg.midY
            }, ${L - cfg.out * 0.95} ${cfg.botY - 6} C ${L - cfg.out * 0.7} ${cfg.botY + 3}, ${L - 1} ${
              cfg.botY + 3
            }, ${L + 3} ${cfg.botY - 3} Z`
          : `M ${L + 2} ${cfg.topY} C ${L - cfg.out * 0.72} ${cfg.topY - 3}, ${L - cfg.out * 1.08} ${
              cfg.topY + 6
            }, ${L - cfg.out * 0.88} ${cfg.midY + 2} C ${L - cfg.out * 0.68} ${cfg.botY - 3}, ${L - 2} ${
              cfg.botY + 2
            }, ${L + 3} ${cfg.botY - 2} Z`;

        const rightEarD = cfg.pointed
          ? `M ${R - 2} ${cfg.topY + 3} Q ${R + cfg.out * 0.55} ${cfg.topY - 1}, ${R + cfg.out} ${cfg.topY + 1} C ${R + cfg.out * 0.96} ${cfg.midY - 5}, ${
              R + cfg.out * 0.78
            } ${cfg.midY + 6}, ${R + 2} ${cfg.botY + 1} L ${R - 3} ${cfg.botY - 3} Z`
          : cfg.rounded
          ? `M ${R - 2} ${cfg.topY} C ${R + cfg.out * 1.05} ${cfg.topY - 2}, ${R + cfg.out * 1.1} ${
              cfg.midY
            }, ${R + cfg.out * 0.95} ${cfg.botY - 6} C ${R + cfg.out * 0.7} ${cfg.botY + 3}, ${R + 1} ${
              cfg.botY + 3
            }, ${R - 3} ${cfg.botY - 3} Z`
          : `M ${R - 2} ${cfg.topY} C ${R + cfg.out * 0.72} ${cfg.topY - 3}, ${R + cfg.out * 1.08} ${
              cfg.topY + 6
            }, ${R + cfg.out * 0.88} ${cfg.midY + 2} C ${R + cfg.out * 0.68} ${cfg.botY - 3}, ${R + 2} ${
              cfg.botY + 2
            }, ${R - 3} ${cfg.botY - 2} Z`;

        const helixOut = Math.max(4, cfg.out * 0.56);
        const lobeY = cfg.botY - 1;

        return (
          <g data-testid="avatar-ears" data-ear-shape={earShape}>
            {/* Left Ear */}
            <path d={leftEarD} fill={`url(#${uid}-earL)`} stroke={skinShadow} strokeWidth="0.8" />
            <path
              d={`M ${L} ${cfg.topY + 4} C ${L - helixOut} ${cfg.topY + 3}, ${L - helixOut * 1.15} ${
                cfg.midY - 4
              }, ${L - helixOut * 0.88} ${cfg.midY + 3} C ${L - helixOut * 0.65} ${cfg.botY - 7}, ${L - 1} ${
                cfg.botY - 5
              }, ${L + 1} ${cfg.botY - 7}`}
              fill="none"
              stroke={skinHighlight}
              strokeWidth="1.3"
              strokeOpacity="0.52"
              strokeLinecap="round"
            />
            <ellipse
              cx={L - Math.max(1, cfg.out * 0.14)}
              cy={cfg.midY}
              rx={cfg.innerRx}
              ry={cfg.innerRy}
              fill={skinDeepAO}
              fillOpacity="0.58"
            />

            {/* Right Ear */}
            <path d={rightEarD} fill={`url(#${uid}-earR)`} stroke={skinDeepAO} strokeWidth="0.8" />
            <path
              d={`M ${R} ${cfg.topY + 4} C ${R + helixOut} ${cfg.topY + 3}, ${R + helixOut * 1.15} ${
                cfg.midY - 4
              }, ${R + helixOut * 0.88} ${cfg.midY + 3} C ${R + helixOut * 0.65} ${cfg.botY - 7}, ${R + 1} ${
                cfg.botY - 5
              }, ${R - 1} ${cfg.botY - 7}`}
              fill="none"
              stroke={skinLit}
              strokeWidth="1.25"
              strokeOpacity="0.45"
              strokeLinecap="round"
            />
            <ellipse
              cx={R + Math.max(1, cfg.out * 0.14)}
              cy={cfg.midY}
              rx={cfg.innerRx}
              ry={cfg.innerRy}
              fill={skinDeepAO}
              fillOpacity="0.34"
            />

            {/* Optional Earrings */}
            {!isMinor && (avatar.accessory === 'brinco' || (isFemale && age >= 18)) && (
              <g>
                <circle cx={L - 2} cy={lobeY} r="2.5" fill="#D4AF37" />
                <circle cx={L - 2.6} cy={lobeY - 0.7} r="0.85" fill="#FFFBEB" />
                <circle cx={R + 2} cy={lobeY} r="2.5" fill="#D4AF37" />
                <circle cx={R + 1.4} cy={lobeY - 0.7} r="0.85" fill="#FFFBEB" />
              </g>
            )}
          </g>
        );
      })()}

      {/* 3D CRANIUM & FACE VOLUME */}
      <g>
        {/* Base 3D Head Cast Shadow onto Neck */}
        <path d={facePath} fill="#000000" fillOpacity="0.12" transform="translate(0, 2.2)" filter={`url(#${uid}-soft3d)`} />

        {/* Primary 3D Subsurface Skin Fill */}
        <path d={facePath} fill={`url(#${uid}-skin3d)`} />

        {/* Internal 3D Sculpted Facial Planes (Clipped to Exact Face Contour) */}
        <g clipPath={`url(#${uid}-faceClip)`}>
          {/* Proportional Side-Plane Shading (Automatically scales to exact faceShape bounding box) */}
          <path d={facePath} fill={`url(#${uid}-faceSide3d)`} />

          {/* Vertical Jaw & Chin Ambient Occlusion */}
          <path d={facePath} fill={`url(#${uid}-jawAO)`} opacity={isFemale ? 0.52 : 1} />

          {/* Soft Blurred Subsurface Scattering Cheek Warmth & Proportional Highlights */}
          <g filter={`url(#${uid}-soft3d)`}>
            <ellipse
              cx={leftCheekCenter}
              cy="91"
              rx={metrics.cheekW * 0.34}
              ry="11"
              fill={`url(#${uid}-cheekSSS)`}
            />
            <ellipse
              cx={rightCheekCenter}
              cy="91"
              rx={metrics.cheekW * 0.34}
              ry="11"
              fill={`url(#${uid}-cheekSSS)`}
            />
            <ellipse cx="80" cy="92" rx="10" ry="7" fill={`url(#${uid}-cheekSSS)`} />

            {/* Forehead Frontal Bossing 3D Specular Highlight (Centered symmetrically) */}
            <ellipse cx="80" cy="46" rx="22" ry="10" fill={`url(#${uid}-specGlow)`} />

            {/* Left & Right Zygomatic Cheekbone 3D Highlights (Proportional to cheekW!) */}
            <ellipse
              cx={leftCheekCenter - 1}
              cy="84"
              rx={metrics.cheekW * 0.25}
              ry="6"
              fill={`url(#${uid}-specGlow)`}
            />
            <ellipse
              cx={rightCheekCenter + 1}
              cy="84"
              rx={metrics.cheekW * 0.24}
              ry="5.8"
              fill={`url(#${uid}-specGlow)`}
            />

            {/* Chin 3D Spherical Nodule Highlight */}
            <ellipse
              cx="80"
              cy={metrics.chinY - 8.5}
              rx="10"
              ry="5.5"
              fill={`url(#${uid}-specGlow)`}
            />
          </g>

          {/* Centered Scalp Top Specular Dome Highlight for Bald / Shaved / Receding Heads */}
          {(avatar.hairStyle === 'careca' ||
            avatar.hairStyle === 'calvo' ||
            avatar.hairStyle === 'raspado') && (
            <ellipse
              data-testid="avatar-bald-sheen"
              cx="80"
              cy="34"
              rx="17"
              ry="7.5"
              fill={`url(#${uid}-specGlow)`}
              opacity="0.72"
            />
          )}

          {/* Mentolabial Sulcus Shadow under Lower Lip */}
          <path
            d="M 67 122.5 Q 80 126.8, 93 122.5 Q 80 124.8, 67 122.5 Z"
            fill={skinDeepAO}
            fillOpacity="0.26"
            filter={`url(#${uid}-micro3d)`}
          />
        </g>

        {/* Outer Contour & Studio Rim Light strictly along facePath perimeter (Never cuts inside the face!) */}
        <path
          d={facePath}
          fill="none"
          stroke={`url(#${uid}-rimBorder)`}
          strokeWidth="1.15"
        />
      </g>

      {/* 10. AGING FEATURES & FACIAL MARKS UNDER LAYER */}
      {(facialMark === 'olheiras' || isMature || isVeteran) && (
        <g
          opacity={facialMark === 'olheiras' ? 0.52 : isVeteran ? 0.44 : 0.25}
          filter={`url(#${uid}-micro3d)`}
        >
          <path
            d="M 44 79.5 Q 55.5 86.5, 67 79.5 Q 55.5 83.2, 44 79.5 Z"
            fill={mixColors(skinDeepAO, '#4C1D3D', 0.34)}
          />
          <path
            d="M 93 79.5 Q 104.5 86.5, 116 79.5 Q 104.5 83.2, 93 79.5 Z"
            fill={mixColors(skinDeepAO, '#4C1D3D', 0.34)}
          />
        </g>
      )}

      {/* Sardas Suaves */}
      {facialMark === 'sardas' && (
        <g fill={skinDeepAO} fillOpacity="0.36">
          <circle cx="48" cy="88" r="1.0" />
          <circle cx="53" cy="91" r="0.85" />
          <circle cx="57" cy="87" r="0.95" />
          <circle cx="45" cy="92" r="0.75" />
          <circle cx="61" cy="90" r="0.85" />
          <circle cx="77" cy="87" r="0.75" />
          <circle cx="83" cy="88" r="0.75" />
          <circle cx="99" cy="90" r="0.85" />
          <circle cx="104" cy="87" r="0.95" />
          <circle cx="108" cy="91" r="0.85" />
          <circle cx="112" cy="88" r="1.0" />
          <circle cx="115" cy="92" r="0.75" />
        </g>
      )}

      {/* Sinais / Pintas */}
      {facialMark === 'sinais' && (
        <g>
          <circle cx="103" cy="103" r="1.5" fill={skinDeepAO} fillOpacity="0.82" />
          <circle cx="102.5" cy="102.5" r="0.45" fill={skinHighlight} fillOpacity="0.4" />
          <circle cx="49" cy="85" r="1.05" fill={skinDeepAO} fillOpacity="0.68" />
        </g>
      )}

      {/* 3D Aging Sculpted Folds (Forehead, Nasolabial, Crow's Feet) */}
      {(isMature || isVeteran) && (
        <g opacity={isVeteran ? 0.56 : 0.32}>
          <path
            d="M 67 96 Q 59 104, 58 115"
            stroke={skinDeepAO}
            strokeWidth="1.3"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M 93 96 Q 101 104, 102 115"
            stroke={skinDeepAO}
            strokeWidth="1.3"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M 58 48 Q 80 45.5, 102 48"
            stroke={skinDeepAO}
            strokeWidth="1.1"
            fill="none"
            strokeLinecap="round"
          />
          {isVeteran && (
            <>
              <path
                d="M 62 43.5 Q 80 41.5, 98 43.5"
                stroke={skinDeepAO}
                strokeWidth="0.95"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d="M 42 73 L 38.5 71.5 M 42 75 L 37.5 75 M 42 77 L 38.5 78.5"
                stroke={skinDeepAO}
                strokeWidth="0.9"
                strokeLinecap="round"
              />
              <path
                d="M 118 73 L 121.5 71.5 M 118 75 L 122.5 75 M 118 77 L 121.5 78.5"
                stroke={skinDeepAO}
                strokeWidth="0.9"
                strokeLinecap="round"
              />
            </>
          )}
        </g>
      )}

      {/* 3. EYES (3D Orbital Sockets, Curved Sclera, Multi-Layer Iris, Dual Catchlights, 3D Eyelids) */}
      <g>
        {/* Orbital Socket 3D Ambient Occlusion */}
        <ellipse
          cx="55.5"
          cy="74"
          rx="14.5"
          ry="9.5"
          fill={`url(#${uid}-socketAO)`}
          filter={`url(#${uid}-micro3d)`}
        />
        <ellipse
          cx="104.5"
          cy="74"
          rx="14.5"
          ry="9.5"
          fill={`url(#${uid}-socketAO)`}
          filter={`url(#${uid}-micro3d)`}
        />

        {alive ? (
          <>
            {/* LEFT EYE */}
            <g clipPath={`url(#${uid}-eyeClipL)`}>
              <ellipse cx="55.5" cy="75" rx="12.5" ry="8.5" fill={`url(#${uid}-sclera3d)`} />
              <circle cx="65" cy="75.4" r="1.9" fill="#D47A76" fillOpacity="0.8" />
              <circle cx="56" cy="74.8" r={isBaby ? 6.4 : isChild ? 6.0 : 5.6} fill={irisLimbal} />
              <circle
                cx="56"
                cy="74.8"
                r={isBaby ? 5.6 : isChild ? 5.2 : 4.8}
                fill={`url(#${uid}-iris3d)`}
              />
              <circle
                cx="56"
                cy="74.8"
                r={isBaby ? 3.6 : 3.3}
                fill="none"
                stroke={irisGlow}
                strokeWidth="0.8"
                strokeOpacity="0.6"
                strokeDasharray="1.4 1.1"
              />
              <circle cx="56" cy="74.8" r={isBaby ? 2.4 : 2.15} fill="#07070A" />
              <path
                d="M 43 67 L 68 67 L 68 73.2 Q 55.5 70.6, 43 73.2 Z"
                fill="#09080D"
                fillOpacity="0.36"
              />
              <circle cx="54.1" cy="73.0" r={isBaby ? 1.85 : 1.6} fill="#FFFFFF" fillOpacity="0.97" />
              <circle cx="57.9" cy="76.5" r={isBaby ? 0.92 : 0.78} fill="#FFFFFF" fillOpacity="0.76" />
            </g>

            {/* RIGHT EYE */}
            <g clipPath={`url(#${uid}-eyeClipR)`}>
              <ellipse cx="104.5" cy="75" rx="12.5" ry="8.5" fill={`url(#${uid}-sclera3d)`} />
              <circle cx="95" cy="75.4" r="1.9" fill="#D47A76" fillOpacity="0.8" />
              <circle cx="104" cy="74.8" r={isBaby ? 6.4 : isChild ? 6.0 : 5.6} fill={irisLimbal} />
              <circle
                cx="104"
                cy="74.8"
                r={isBaby ? 5.6 : isChild ? 5.2 : 4.8}
                fill={`url(#${uid}-iris3d)`}
              />
              <circle
                cx="104"
                cy="74.8"
                r={isBaby ? 3.6 : 3.3}
                fill="none"
                stroke={irisGlow}
                strokeWidth="0.8"
                strokeOpacity="0.6"
                strokeDasharray="1.4 1.1"
              />
              <circle cx="104" cy="74.8" r={isBaby ? 2.4 : 2.15} fill="#07070A" />
              <path
                d="M 92 67 L 117 67 L 117 73.2 Q 104.5 70.6, 92 73.2 Z"
                fill="#09080D"
                fillOpacity="0.36"
              />
              <circle cx="102.1" cy="73.0" r={isBaby ? 1.85 : 1.6} fill="#FFFFFF" fillOpacity="0.97" />
              <circle cx="105.9" cy="76.5" r={isBaby ? 0.92 : 0.78} fill="#FFFFFF" fillOpacity="0.76" />
            </g>

            {/* 3D Upper Eyelid Fold Crease & Lash Line (hidden during effort squint so ghost creases never peek over narrowed lids) */}
            {!isPressingEffort && (
              <>
                <g transform={eyeTilt ? `rotate(${eyeTilt} 55.5 75)` : undefined}>
                  <path
                    d={`M 43.8 ${71.3 - 3.6 * eyeScaleY} Q 55.5 ${65.8 - 4.4 * eyeScaleY}, 66.8 ${
                      71.8 - 3.3 * eyeScaleY
                    }`}
                    fill="none"
                    stroke={skinDeepAO}
                    strokeWidth={eyeShape === 'profundo' && !isBaby ? '1.65' : '1.2'}
                    strokeOpacity="0.7"
                    strokeLinecap="round"
                  />
                  <path
                    d={`M 45.2 75.5 C 48.2 ${75 + 6.5 * eyeScaleY}, 60.8 ${
                      75 + 6.5 * eyeScaleY
                    }, 65.8 75.2`}
                    fill="none"
                    stroke={skinHighlight}
                    strokeWidth="1.05"
                    strokeOpacity="0.58"
                    strokeLinecap="round"
                  />
                  {isFemale && !isBaby ? (
                    (() => {
                      const leftLashes = buildFemaleEyeLashes('left', eyeScaleY, isChild || isPreTeen);
                      return (
                        <g data-testid="avatar-female-lashes-left">
                          <path
                            d={leftLashes.upperSoftShadowD}
                            fill="none"
                            stroke={lashShadowColor}
                            strokeWidth="2.1"
                            strokeOpacity="0.24"
                            strokeLinecap="round"
                          />
                          <path
                            d={leftLashes.upperTightlineD}
                            fill={lashColor}
                            fillOpacity="0.92"
                          />
                          {leftLashes.upperStrands.map((strand, idx) => (
                            <path
                              key={`fl-u-${idx}`}
                              d={strand.d}
                              fill={lashColor}
                              fillOpacity={strand.opacity}
                            />
                          ))}
                          {!isChild && !isPreTeen && (
                            <>
                              <path
                                d={leftLashes.lowerRimD}
                                fill="none"
                                stroke={lashShadowColor}
                                strokeWidth="0.72"
                                strokeOpacity="0.3"
                                strokeLinecap="round"
                              />
                              {leftLashes.lowerStrands.map((strand, idx) => (
                                <path
                                  key={`fl-l-${idx}`}
                                  d={strand.d}
                                  fill={lashColor}
                                  fillOpacity={strand.opacity}
                                />
                              ))}
                            </>
                          )}
                        </g>
                      );
                    })()
                  ) : (
                    <path
                      d={`M 44.2 75.2 C 47.6 ${74.8 - 8.2 * eyeScaleY}, 61.4 ${
                        74.8 - 8.2 * eyeScaleY
                      }, 66.6 75`}
                      fill="none"
                      stroke="#141116"
                      strokeWidth="2.0"
                      strokeLinecap="round"
                    />
                  )}
                </g>

                <g transform={eyeTilt ? `rotate(${-eyeTilt} 104.5 75)` : undefined}>
                  <path
                    d={`M 93.2 ${71.8 - 3.3 * eyeScaleY} Q 104.5 ${65.8 - 4.4 * eyeScaleY}, 116.2 ${
                      71.3 - 3.6 * eyeScaleY
                    }`}
                    fill="none"
                    stroke={skinDeepAO}
                    strokeWidth={eyeShape === 'profundo' && !isBaby ? '1.65' : '1.2'}
                    strokeOpacity="0.7"
                    strokeLinecap="round"
                  />
                  <path
                    d={`M 94.2 75.2 C 99.2 ${75 + 6.5 * eyeScaleY}, 111.8 ${
                      75 + 6.5 * eyeScaleY
                    }, 114.8 75.5`}
                    fill="none"
                    stroke={skinHighlight}
                    strokeWidth="1.05"
                    strokeOpacity="0.58"
                    strokeLinecap="round"
                  />
                  {isFemale && !isBaby ? (
                    (() => {
                      const rightLashes = buildFemaleEyeLashes('right', eyeScaleY, isChild || isPreTeen);
                      return (
                        <g data-testid="avatar-female-lashes-right">
                          <path
                            d={rightLashes.upperSoftShadowD}
                            fill="none"
                            stroke={lashShadowColor}
                            strokeWidth="2.1"
                            strokeOpacity="0.24"
                            strokeLinecap="round"
                          />
                          <path
                            d={rightLashes.upperTightlineD}
                            fill={lashColor}
                            fillOpacity="0.92"
                          />
                          {rightLashes.upperStrands.map((strand, idx) => (
                            <path
                              key={`fr-u-${idx}`}
                              d={strand.d}
                              fill={lashColor}
                              fillOpacity={strand.opacity}
                            />
                          ))}
                          {!isChild && !isPreTeen && (
                            <>
                              <path
                                d={rightLashes.lowerRimD}
                                fill="none"
                                stroke={lashShadowColor}
                                strokeWidth="0.72"
                                strokeOpacity="0.3"
                                strokeLinecap="round"
                              />
                              {rightLashes.lowerStrands.map((strand, idx) => (
                                <path
                                  key={`fr-l-${idx}`}
                                  d={strand.d}
                                  fill={lashColor}
                                  fillOpacity={strand.opacity}
                                />
                              ))}
                            </>
                          )}
                        </g>
                      );
                    })()
                  ) : (
                    <path
                      d={`M 93.4 75 C 98.6 ${74.8 - 8.2 * eyeScaleY}, 112.4 ${
                        74.8 - 8.2 * eyeScaleY
                      }, 115.8 75.2`}
                      fill="none"
                      stroke="#141116"
                      strokeWidth="2.0"
                      strokeLinecap="round"
                    />
                  )}
                </g>
              </>
            )}
            {/* Dynamic Expression Eye Overlays (Effort squint / Sick tired eyelids & under-eye bags / Happy eye crinkles) */}
            {isPressingEffort && (
              <g data-testid="avatar-expression-effort-eyes">
                {/* Firmly narrowed upper eyelids matched exactly to the upper squint crease so no sclera peeks above */}
                <path
                  d="M 41.0 69.8 Q 55.5 71.8, 69.0 74.0 L 69.0 65.8 Q 55.5 62.6, 41.0 62.0 Z"
                  fill={mixColors(baseSkin, skinShadow, 0.14)}
                />
                <path
                  d="M 91.0 74.0 Q 104.5 71.8, 119.0 69.8 L 119.0 62.0 Q 104.5 62.6, 91.0 65.8 Z"
                  fill={mixColors(baseSkin, skinShadow, 0.14)}
                />
                {/* Lower eyelids pushed upward matched exactly to the lower squint contour */}
                <path
                  d="M 41.5 80.2 Q 55.5 78.0, 68.8 79.2 L 68.8 85.8 Q 55.5 86.4, 41.5 85.4 Z"
                  fill={mixColors(baseSkin, skinShadow, 0.1)}
                />
                <path
                  d="M 91.2 79.2 Q 104.5 78.0, 118.5 80.2 L 118.5 85.4 Q 104.5 86.4, 91.2 85.8 Z"
                  fill={mixColors(baseSkin, skinShadow, 0.1)}
                />
                {/* Crisp strained upper eyelid creases (exact same curve as the masks above) */}
                <path
                  d="M 42.5 69.8 Q 55.5 71.8, 68.2 74.0 M 91.8 74.0 Q 104.5 71.8, 117.5 69.8"
                  fill="none"
                  stroke="#181216"
                  strokeWidth="1.95"
                  strokeLinecap="round"
                />
                {/* Soft lower eyelid rim & tension shadow matching the lower masks */}
                <path
                  d="M 43.2 80.2 Q 55.5 78.0, 67.4 79.2 M 92.6 79.2 Q 104.5 78.0, 116.8 80.2"
                  fill="none"
                  stroke={skinDeepAO}
                  strokeWidth="1.15"
                  strokeOpacity="0.6"
                  strokeLinecap="round"
                />
                <path
                  d="M 44.8 82.0 Q 55.5 80.0, 66.2 81.2 M 93.8 81.2 Q 104.5 80.0, 115.2 82.0"
                  fill="none"
                  stroke={skinDeepAO}
                  strokeWidth="0.9"
                  strokeOpacity="0.38"
                  strokeLinecap="round"
                />
                {/* Tight outer eye tension wrinkles (crow's feet) */}
                <path
                  d="M 41.2 71.2 L 37.6 69.6 M 41.2 74.2 L 37.9 75.4 M 118.8 71.2 L 122.4 69.6 M 118.8 74.2 L 122.1 75.4"
                  fill="none"
                  stroke={skinDeepAO}
                  strokeWidth="1.15"
                  strokeOpacity="0.58"
                  strokeLinecap="round"
                />
                {/* Subtle forehead strain line */}
                <path
                  d="M 59 53.2 Q 80 55.8, 101 53.2"
                  fill="none"
                  stroke={skinDeepAO}
                  strokeWidth="1.1"
                  strokeOpacity="0.46"
                  strokeLinecap="round"
                />
              </g>
            )}
            {!isPressingEffort && expression === 'sick' && (
              <g data-testid="avatar-expression-sick-eyes">
                {/* Heavy fatigued upper lids */}
                <path
                  d="M 43.5 69.5 Q 55.5 72.8, 67.5 71.2 L 67.5 66 L 43.5 66 Z"
                  fill={mixColors(baseSkin, skinShadow, 0.35)}
                  fillOpacity="0.88"
                />
                <path
                  d="M 92.5 71.2 Q 104.5 72.8, 116.5 69.5 L 116.5 66 L 92.5 66 Z"
                  fill={mixColors(baseSkin, skinShadow, 0.35)}
                  fillOpacity="0.88"
                />
                {/* Soft under-eye dark circles */}
                <path
                  d="M 46.5 82.8 Q 55.5 86.2, 64.5 83.2"
                  fill="none"
                  stroke={mixColors(skinDeepAO, '#64748B', 0.45)}
                  strokeWidth="2.1"
                  strokeOpacity="0.45"
                  strokeLinecap="round"
                />
                <path
                  d="M 95.5 83.2 Q 104.5 86.2, 113.5 82.8"
                  fill="none"
                  stroke={mixColors(skinDeepAO, '#64748B', 0.45)}
                  strokeWidth="2.1"
                  strokeOpacity="0.45"
                  strokeLinecap="round"
                />
                {/* Subtle fever/fatigue forehead sweat drop */}
                <path
                  d="M 111.5 46 C 113.6 50.2, 114.2 52.8, 111.5 53.4 C 108.8 52.8, 109.4 50.2, 111.5 46 Z"
                  fill="#BAE6FD"
                  fillOpacity="0.72"
                  stroke="#7DD3FC"
                  strokeWidth="0.5"
                />
              </g>
            )}
            {expression === 'happy' && !isBaby && (
              <g data-testid="avatar-expression-happy-cheeks" opacity="0.55">
                <path
                  d="M 45.5 81.2 Q 55.5 83.6, 65 81.2"
                  fill="none"
                  stroke={skinHighlight}
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
                <path
                  d="M 95 81.2 Q 104.5 83.6, 114.5 81.2"
                  fill="none"
                  stroke={skinHighlight}
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              </g>
            )}
          </>
        ) : (
          <g>
            <path
              d="M 45 75 Q 55.5 80, 66 75"
              fill="none"
              stroke={skinDeepAO}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M 94 75 Q 104.5 80, 115 75"
              fill="none"
              stroke={skinDeepAO}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </g>
        )}
      </g>

      {/* 4. EYEBROWS (6 Sculpted 3D Styles with Strand Texture & Scar Interruptions) */}
      {(() => {
        if (isBaby) {
          const babyLeftBrowD = 'M 47 63.4 Q 55.5 59.6, 64 62.6';
          const babyRightBrowD = 'M 96 62.6 Q 104.5 59.6, 113 63.4';
          return (
            <g opacity="0.42">
              <path
                d={babyLeftBrowD}
                stroke={`url(#${uid}-hair3d)`}
                strokeWidth="1.5"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d={babyRightBrowD}
                stroke={`url(#${uid}-hair3d)`}
                strokeWidth="1.5"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          );
        }

        const baseBrowThickness =
          eyebrowStyle === 'espessa'
            ? 4.6
            : eyebrowStyle === 'fina'
            ? 2.2
            : isFemale
            ? 2.7
            : 3.7;
        const browThickness = isChild
          ? baseBrowThickness * 0.76
          : isPreTeen
          ? baseBrowThickness * 0.86
          : isTeen
          ? baseBrowThickness * 0.94
          : baseBrowThickness;

        let leftBrowD = 'M 42.5 63.2 Q 54 58.2, 67.5 62.2';
        let rightBrowD = 'M 92.5 62.2 Q 106 58.2, 117.5 63.2';

        if (isPressingEffort) {
          // Smoothly follows the upper squinted eyelid angle (outer higher -> inner lower, zero hump)
          leftBrowD = 'M 42.2 63.4 Q 55.5 65.8, 68.2 68.4';
          rightBrowD = 'M 91.8 68.4 Q 104.5 65.8, 117.8 63.4';
        } else if (eyebrowStyle === 'arqueada') {
          leftBrowD = 'M 42.5 64.2 Q 53 56.2, 67.5 62.2';
          rightBrowD = 'M 92.5 62.2 Q 107 56.2, 117.5 64.2';
        } else if (eyebrowStyle === 'reta') {
          leftBrowD = 'M 42.5 62.0 Q 55 60.6, 67.5 61.6';
          rightBrowD = 'M 92.5 61.6 Q 105 60.6, 117.5 62.0';
        } else if (eyebrowStyle === 'intensa' && !isChild) {
          leftBrowD = 'M 42.5 61.0 Q 55 59.0, 67.5 64.8';
          rightBrowD = 'M 92.5 64.8 Q 105 59.0, 117.5 61.0';
        } else if (eyebrowStyle === 'fina') {
          leftBrowD = 'M 44 63.2 Q 54 58, 66.5 61.8';
          rightBrowD = 'M 93.5 61.8 Q 106 58, 116 63.2';
        }

        // Dynamic expression eyebrow modulation (overrides base brow posture naturally)
        if (!isPressingEffort && alive) {
          if (expression === 'sick' || expression === 'sad') {
            leftBrowD = 'M 42.5 65.2 Q 55.5 61.2, 67.5 58.6';
            rightBrowD = 'M 92.5 58.6 Q 104.5 61.2, 117.5 65.2';
          } else if (expression === 'happy') {
            leftBrowD = 'M 42.5 61.8 Q 54 55.4, 67.5 60.2';
            rightBrowD = 'M 92.5 60.2 Q 106 55.4, 117.5 61.8';
          }
        }

        return (
          <g>
            {/* Brow Ridge Soft Cast Shadow */}
            <path
              d={leftBrowD}
              transform={isPressingEffort ? 'translate(0, 1.1)' : 'translate(0, 1.8)'}
              stroke={skinDeepAO}
              strokeWidth={isPressingEffort ? browThickness + 0.4 : browThickness + 0.8}
              strokeOpacity={isPressingEffort ? '0.3' : '0.22'}
              fill="none"
              strokeLinecap="round"
              filter={`url(#${uid}-micro3d)`}
            />
            <path
              d={rightBrowD}
              transform={isPressingEffort ? 'translate(0, 1.1)' : 'translate(0, 1.8)'}
              stroke={skinDeepAO}
              strokeWidth={isPressingEffort ? browThickness + 0.4 : browThickness + 0.8}
              strokeOpacity={isPressingEffort ? '0.3' : '0.22'}
              fill="none"
              strokeLinecap="round"
              filter={`url(#${uid}-micro3d)`}
            />

            {/* Main 3D Brow Hair Volume */}
            <path
              d={leftBrowD}
              stroke={`url(#${uid}-hair3d)`}
              strokeWidth={browThickness}
              fill="none"
              strokeLinecap="round"
            />
            <path
              d={rightBrowD}
              stroke={`url(#${uid}-hair3d)`}
              strokeWidth={browThickness}
              fill="none"
              strokeLinecap="round"
            />

            {/* Top Specular Brow Hair Strand Texture */}
            <path
              d={leftBrowD}
              transform="translate(0, -0.7)"
              stroke={hairHighlight}
              strokeWidth="0.9"
              strokeOpacity="0.48"
              fill="none"
              strokeLinecap="round"
              strokeDasharray="3.5 1.8"
            />
            <path
              d={rightBrowD}
              transform="translate(0, -0.7)"
              stroke={hairHighlight}
              strokeWidth="0.9"
              strokeOpacity="0.48"
              fill="none"
              strokeLinecap="round"
              strokeDasharray="3.5 1.8"
            />

            {/* Realistic Eyebrow Hair Gap when cut by a Scar */}
            {facialMark === 'cicatriz_sobrancelha' && (
              <path
                d={isPressingEffort ? 'M 49.8 61.5 L 51.8 68.2' : 'M 49.8 57.5 L 51.8 64.2'}
                stroke={baseSkin}
                strokeWidth="2.1"
                strokeLinecap="round"
              />
            )}
            {facialMark === 'cicatriz_olho' && (
              <path
                d={isPressingEffort ? 'M 102.8 62.5 L 103.8 69.0' : 'M 102.8 57.5 L 103.8 64.0'}
                stroke={baseSkin}
                strokeWidth="2.0"
                strokeLinecap="round"
              />
            )}

            {((eyebrowStyle === 'intensa' && !isChild && !isPreTeen) || isPressingEffort) && (
              <g
                stroke={skinDeepAO}
                strokeWidth={isPressingEffort ? '1.5' : '1.15'}
                strokeOpacity={isPressingEffort ? '0.68' : '0.54'}
                strokeLinecap="round"
              >
                <line x1="76.5" y1={isPressingEffort ? '60.4' : '59'} x2="76.2" y2={isPressingEffort ? '67.6' : '65.2'} />
                <line x1="80" y1={isPressingEffort ? '61.2' : '60'} x2="80" y2={isPressingEffort ? '67.0' : '63.5'} />
                <line x1="83.5" y1={isPressingEffort ? '60.4' : '59'} x2="83.8" y2={isPressingEffort ? '67.6' : '65.2'} />
              </g>
            )}
          </g>
        );
      })()}

      {/* 5. NOSE — proporções por idade: bebê e criança têm nariz de botão,
          curto e estreito, sem ponte longa de adulto. */}
      {(() => {
        if (isBaby || isChild) {
          const tipY = isBaby ? 94 : 93;
          const halfW = isBaby ? 6.2 : 7.4;
          return (
            <g data-testid="avatar-child-nose">
              {/* Sombra macia sob a pontinha */}
              <ellipse cx="80" cy={tipY + 4.6} rx={halfW + 1.6} ry="2.4" fill={skinDeepAO} fillOpacity="0.2" filter={`url(#${uid}-soft3d)`} />
              {/* Pontinha arredondada */}
              <ellipse cx="80" cy={tipY} rx={halfW * 0.72} ry={isBaby ? 3.1 : 3.6} fill={`url(#${uid}-noseTip3d)`} opacity="0.85" />
              {/* Asinhas discretas */}
              <path d={`M ${80 - halfW} ${tipY - 1.6} Q ${80 - halfW - 1.4} ${tipY + 2.2}, ${80 - halfW + 2.4} ${tipY + 3.2}`} fill="none" stroke={skinDeepAO} strokeWidth="1" strokeOpacity="0.34" strokeLinecap="round" />
              <path d={`M ${80 + halfW} ${tipY - 1.6} Q ${80 + halfW + 1.4} ${tipY + 2.2}, ${80 + halfW - 2.4} ${tipY + 3.2}`} fill="none" stroke={skinDeepAO} strokeWidth="1" strokeOpacity="0.34" strokeLinecap="round" />
              {/* Narininhas pequenas */}
              <ellipse cx={80 - halfW * 0.52} cy={tipY + 2.7} rx="1.25" ry="0.95" fill={skinDeepAO} fillOpacity="0.62" />
              <ellipse cx={80 + halfW * 0.52} cy={tipY + 2.7} rx="1.25" ry="0.95" fill={skinDeepAO} fillOpacity="0.62" />
              <circle cx="78.6" cy={tipY - 1.1} r="1.15" fill="#FFFFFF" fillOpacity="0.4" />
            </g>
          );
        }
        const wingOffset =
          noseShape === 'largo' ? 2.6 : noseShape === 'afilado' ? -1.8 : noseShape === 'marcado' ? 1.5 : 0;
        const tipY =
          noseShape === 'arrebitado' ? 91.5 : noseShape === 'aquilino' ? 94.6 : 93.2;
        const bridgeShiftX = noseShape === 'marcado' ? 1.2 : 0;
        return (
          <g>
            <ellipse cx="80" cy={tipY + 5} rx={8.6 + wingOffset} ry="3" fill={skinDeepAO} fillOpacity="0.3" filter={`url(#${uid}-soft3d)`} />
            {/* Planos laterais da ponte, estreitos e suaves */}
            <g filter={`url(#${uid}-soft3d)`} opacity={isFemale ? 0.55 : 0.8}>
              <path d={`M 75.2 69 C ${74.4 + bridgeShiftX} 79, ${72.8 - wingOffset * 0.4} 88, ${70.6 - wingOffset} 94.4 L 80 ${tipY + 3} L 80 69 Z`} fill={`url(#${uid}-noseSideL)`} />
              <path d={`M 84.8 69 C ${85.6 + bridgeShiftX} 79, ${87.2 + wingOffset * 0.4} 88, ${89.4 + wingOffset} 94.4 L 80 ${tipY + 3} L 80 69 Z`} fill={`url(#${uid}-noseSideR)`} />
            </g>
            {!isMinor && noseShape === 'aquilino' && (
              <ellipse cx="80" cy="81" rx="3.2" ry="5" fill={skinHighlight} fillOpacity="0.34" filter={`url(#${uid}-soft3d)`} />
            )}
            {/* Asas do nariz */}
            <path d={`M ${71.6 - wingOffset} 90.8 C ${67.8 - wingOffset} 92.6, ${68.4 - wingOffset} 97.2, ${73.4 - wingOffset * 0.6} 97.6`} fill="none" stroke={skinDeepAO} strokeWidth="1.15" strokeOpacity="0.48" strokeLinecap="round" />
            <path d={`M ${88.4 + wingOffset} 90.8 C ${92.2 + wingOffset} 92.6, ${91.6 + wingOffset} 97.2, ${86.6 + wingOffset * 0.6} 97.6`} fill="none" stroke={skinDeepAO} strokeWidth="1.15" strokeOpacity="0.52" strokeLinecap="round" />
            <ellipse cx={75.4 - wingOffset * 0.45} cy={tipY + 3.3} rx="1.9" ry="1.1" transform="rotate(-16 75.4 96.5)" fill={skinDeepAO} fillOpacity="0.72" />
            <ellipse cx={84.6 + wingOffset * 0.45} cy={tipY + 3.3} rx="1.9" ry="1.1" transform="rotate(16 84.6 96.5)" fill={skinDeepAO} fillOpacity="0.72" />
            {/* Brilho da ponte: faixa fina e discreta, não uma coluna */}
            <path d={`M 79.5 70 Q ${79.6 + bridgeShiftX} 80, 79.5 ${tipY - 2.4}`} stroke={skinHighlight} strokeWidth={noseShape === 'largo' ? '2.2' : noseShape === 'afilado' ? '1.2' : '1.6'} strokeOpacity="0.4" fill="none" strokeLinecap="round" filter={`url(#${uid}-soft3d)`} />
            <ellipse cx="80" cy={tipY} rx={noseShape === 'largo' ? 5.8 : noseShape === 'afilado' ? 4 : 4.8} ry="3.9" fill={`url(#${uid}-noseTip3d)`} opacity="0.9" />
            <circle cx="79.3" cy={tipY - 0.9} r="1.35" fill="#FFFFFF" fillOpacity="0.42" />
          </g>
        );
      })()}

      {/* PHILTRUM 3D COLUMNS */}
      {!isBaby && !isChild && (
      <g>
        <ellipse cx="80" cy="103.8" rx="1.7" ry="3" fill={skinDeepAO} fillOpacity="0.1" filter={`url(#${uid}-soft3d)`} />
      </g>
      )}

      {/* 8. FACIAL HAIR — BEARD BASE LAYER (Conforms to exact Face Shape contour & meets hair sideburns seamlessly!) */}
      {!isMinor && !isFemale && avatar.facialHair !== 'nenhum' && (
        <g>
          {/* Barba por Fazer (3D Stubble clipped to exact face contour) */}
          {avatar.facialHair === 'por_fazer' && (
            <g clipPath={`url(#${uid}-faceClip)`}>
              <path
                d={`M ${L} 68 C ${L} 106, ${80 - metrics.jawW} 136, 80 ${metrics.chinY} C ${
                  80 + metrics.jawW
                } 136, ${R} 106, ${R} 68 C ${R - 4} 94, 111 108, 102 106 C 97 99, 88 99, 80 101 C 72 99, 63 99, 58 106 C 49 108, ${
                  L + 4
                } 94, ${L} 68 Z`}
                fill={hairRootAO}
                fillOpacity="0.34"
              />
            </g>
          )}

          {/* Barba Curta Aparada (Boxed 3D Beard conforming to faceShape with strand texture) */}
          {avatar.facialHair === 'barba_curta' && (
            <g clipPath={`url(#${uid}-faceClip)`}>
              <path
                d={`M ${L} 68 C ${L} 108, ${80 - metrics.jawW} 138, 80 ${
                  metrics.chinY + 1
                } C ${80 + metrics.jawW} 138, ${R} 108, ${R} 68 C ${
                  R - 4
                } 95, 111 109, 102 107 C 97 100, 88 100, 80 102 C 72 100, 63 100, 58 107 C 49 109, ${
                  L + 4
                } 95, ${L} 68 Z`}
                fill={`url(#${uid}-hair3d)`}
                fillOpacity="0.96"
              />
              {/* Beard hair strand texture lines */}
              <path
                d="M 48 116 Q 50 126, 56 132 M 55 118 Q 58 129, 63 135 M 63 122 Q 66 133, 70 138 M 72 125 Q 74 135, 76 140 M 80 126 L 80 140 M 88 125 Q 86 135, 84 140 M 97 122 Q 94 133, 90 138 M 105 118 Q 102 129, 97 135 M 112 116 Q 110 126, 104 132"
                stroke={hairDeepCrevice}
                strokeWidth="1.0"
                strokeOpacity="0.65"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d="M 56 130 Q 80 138, 104 130 M 62 134 Q 80 140, 98 134"
                stroke={hairHighlight}
                strokeWidth="1.15"
                strokeOpacity="0.45"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* Barba Cheia Volumosa (Full 3D Sculpted Mafia Beard with strand texture) */}
          {avatar.facialHair === 'barba' && (
            <g>
              <path
                d={`M ${L} 67 C ${L - 1} 112, ${80 - metrics.jawW - 2} 142, 80 ${
                  metrics.chinY + 5
                } C ${80 + metrics.jawW + 2} 142, ${R + 1} 112, ${R} 67 C ${
                  R - 4.2
                } 94, 111 109, 102 107 C 97 100, 88 100, 80 102 C 72 100, 63 100, 58 107 C 49 109, ${
                  L + 4.2
                } 94, ${L} 67 Z`}
                fill={`url(#${uid}-hair3d)`}
              />
              {/* Full Beard 3D Strand Texture */}
              <path
                d="M 45 112 Q 48 125, 55 135 M 52 115 Q 56 129, 62 139 M 60 119 Q 64 134, 69 142 M 69 123 Q 72 136, 75 144 M 77 125 Q 78 137, 79 145 M 83 125 Q 82 137, 81 145 M 91 123 Q 88 136, 85 144 M 100 119 Q 96 134, 91 142 M 108 115 Q 104 129, 98 139 M 115 112 Q 112 125, 105 135"
                stroke={hairDeepCrevice}
                strokeWidth="1.1"
                strokeOpacity="0.68"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d="M 50 125 Q 80 141, 110 125 M 58 134 Q 80 144, 102 134"
                stroke={hairHighlight}
                strokeWidth="1.25"
                strokeOpacity="0.48"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* Sculpted Symmetrical Mouth Cutout Cushion (Inspired by BitLife Reference Images 1, 2, 4, 5) */}
          {(avatar.facialHair === 'barba_curta' ||
            avatar.facialHair === 'barba' ||
            avatar.facialHair === 'por_fazer') && (
            <path
              d="M 60 111.5 C 63 105.5, 97 105.5, 100 111.5 C 101 118.5, 96 125.5, 86 125.5 L 83.5 119.8 L 76.5 119.8 L 74 125.5 C 64 125.5, 59 118.5, 60 111.5 Z"
              fill={baseSkin}
              fillOpacity={avatar.facialHair === 'por_fazer' ? '0.68' : '0.94'}
            />
          )}
        </g>
      )}

      {/* 6. MOUTH & LIPS (6 3D Lip Geometries with Cupid's Bow, Commissure Shadows & Specular Sheen) */}
      {(() => {
        if (isBaby) {
          if (expression === 'sick' || expression === 'sad') {
            return (
              <g data-testid="avatar-expression-mouth">
                <path
                  d="M 70 115.8 Q 80 109.6, 90 115.8"
                  fill="none"
                  stroke={lipUpper}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
                <path
                  d="M 73.5 117.2 Q 80 114.8, 86.5 117.2"
                  fill="none"
                  stroke={skinDeepAO}
                  strokeWidth="1.0"
                  strokeOpacity="0.4"
                  strokeLinecap="round"
                />
              </g>
            );
          }
          return (
            <g data-testid="avatar-expression-mouth">
              {/* Soft Baby Lower Lip Cast Shadow */}
              <path
                d="M 71 118.2 Q 80 121.6, 89 118.2"
                fill={skinDeepAO}
                fillOpacity="0.4"
              />
              {/* 3D Baby Smile Oral Cavity */}
              <path
                d="M 72 111 Q 80 110, 88 111 C 87.4 117.6, 72.6 117.6, 72 111 Z"
                fill="#5A1A22"
                stroke={lipUpper}
                strokeWidth="1.15"
              />
              {/* Cute Single Baby Milk Tooth (Dentinho de Leite 3D) */}
              <rect
                x="77.9"
                y="110.6"
                width="4.2"
                height="3.2"
                rx="1.1"
                fill="#FFFFFF"
              />
              {/* Soft Pink Baby Tongue */}
              <path
                d="M 75 115.4 Q 80 113.2, 85 115.4 Q 80 117.4, 75 115.4 Z"
                fill="#E57373"
              />
              {/* Glossy Baby Lower Lip Rim Highlight */}
              <path
                d="M 73.5 116.4 Q 80 118.6, 86.5 116.4"
                fill="none"
                stroke={lipLower}
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <ellipse cx="80" cy="117.6" rx="4.5" ry="0.9" fill="#FFFFFF" fillOpacity="0.34" />
              {/* Cute Chubby Baby Smile Dimples */}
              <path
                d="M 69.4 109.2 Q 68.2 111.2, 69.6 113 M 90.6 109.2 Q 91.8 111.2, 90.4 113"
                fill="none"
                stroke={skinDeepAO}
                strokeWidth="1.1"
                strokeOpacity="0.52"
                strokeLinecap="round"
              />
            </g>
          );
        }

        if (isPressingEffort) {
          return (
            <g data-testid="avatar-expression-effort-mouth">
              {/* Nasolabial effort strain creases pulling cheeks outward */}
              <path
                d="M 59.5 100.5 Q 55.5 108.5, 58.2 117.2 M 100.5 100.5 Q 104.5 108.5, 101.8 117.2"
                fill="none"
                stroke={skinDeepAO}
                strokeWidth="1.45"
                strokeOpacity="0.58"
                strokeLinecap="round"
              />
              {/* Soft shadow beneath lower tense lip */}
              <ellipse cx="80" cy="120.2" rx="13.5" ry="2.2" fill={skinDeepAO} fillOpacity="0.42" />
              {/* Outer tense mouth rim & inner cavity */}
              <path
                d="M 63.0 113.8 C 65.5 107.6, 94.5 107.6, 97.0 113.8 C 94.5 119.8, 65.5 119.8, 63.0 113.8 Z"
                fill="#5B1B22"
                stroke={lipUpper}
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
              {/* Clenched upper & lower teeth rows */}
              <path
                d="M 65.2 113.0 C 67.6 109.2, 92.4 109.2, 94.8 113.0 L 94.2 113.6 L 65.8 113.6 Z"
                fill="#F8FAFC"
              />
              <path
                d="M 65.8 114.2 L 94.2 114.2 L 94.8 114.9 C 92.2 118.2, 67.8 118.2, 65.2 114.9 Z"
                fill="#E2E8F0"
              />
              {/* Individual teeth vertical dividers */}
              <g stroke="#94A3B8" strokeWidth="0.65" strokeOpacity="0.72">
                <line x1="70.5" y1="110.2" x2="70.5" y2="117.0" />
                <line x1="75.2" y1="109.8" x2="75.2" y2="117.4" />
                <line x1="80.0" y1="109.6" x2="80.0" y2="117.5" />
                <line x1="84.8" y1="109.8" x2="84.8" y2="117.4" />
                <line x1="89.5" y1="110.2" x2="89.5" y2="117.0" />
              </g>
              {/* Dark bite seam between clenched teeth */}
              <line x1="64.6" y1="113.8" x2="95.4" y2="113.8" stroke="#3B151A" strokeWidth="1.25" />
              {/* Strained mouth corners */}
              <path
                d="M 61.8 112.0 Q 60.4 114.2, 62.6 116.8 M 98.2 112.0 Q 99.6 114.2, 97.4 116.8"
                fill="none"
                stroke={skinDeepAO}
                strokeWidth="1.15"
                strokeOpacity="0.55"
                strokeLinecap="round"
              />
            </g>
          );
        }

        const mouthScale = isChild ? 0.86 : isPreTeen ? 0.93 : 1.0;
        const mouthW =
          (mouthShape === 'cheio' ? 16.2 : mouthShape === 'fino' ? 13.5 : isFemale ? 15.6 : 15.0) *
          mouthScale;
        const upperH =
          (mouthShape === 'cheio' ? 5.0 : mouthShape === 'fino' ? 2.4 : isFemale ? 4.3 : 3.6) *
          mouthScale;
        const lowerH =
          (mouthShape === 'cheio' ? 6.5 : mouthShape === 'fino' ? 3.2 : isFemale ? 5.7 : 4.8) *
          mouthScale;
        const baseCornerDY = isChild
          ? -1.2
          : mouthShape === 'sorriso'
          ? -1.7
          : mouthShape === 'determinado' || !alive
          ? 1.9
          : mouthShape === 'firme'
          ? 0.4
          : isFemale
          ? -0.7
          : 0;
        const cornerDY = !alive
          ? 2.2
          : expression === 'sick'
          ? 3.1
          : expression === 'sad'
          ? 2.6
          : expression === 'happy'
          ? Math.min(baseCornerDY, isVeryHappy ? -3.4 : -2.4)
          : baseCornerDY;

        const leftX = 80 - mouthW;
        const rightX = 80 + mouthW;
        const centerY = isChild ? 111.5 : 112.5;
        const cornerY = centerY + cornerDY;

        return (
          <g data-testid="avatar-expression-mouth">
            {/* Lower Lip Cast Shadow */}
            <path
              d={`M ${leftX + 4} ${centerY + lowerH - 0.5} Q 80 ${
                centerY + lowerH + 3.6
              }, ${rightX - 4} ${centerY + lowerH - 0.5}`}
              fill={skinDeepAO}
              fillOpacity="0.46"
            />

            {/* 3D Lower Lip Pillow Volume */}
            <path
              d={`M ${leftX + 1.2} ${cornerY} Q 80 ${centerY + (isVeryHappy ? 3.2 : 1.2)}, ${
                rightX - 1.2
              } ${cornerY} C ${rightX - 3} ${centerY + lowerH + (isVeryHappy ? 2.6 : 1.8)}, ${
                leftX + 3
              } ${centerY + lowerH + (isVeryHappy ? 2.6 : 1.8)}, ${leftX + 1.2} ${cornerY} Z`}
              fill={`url(#${uid}-lipLow)`}
            />

            {/* Bright Subtle Teeth Gleam on Very Happy Expression */}
            {isVeryHappy && alive && (
              <path
                d={`M ${leftX + 3.8} ${cornerY + 0.6} Q 80 ${centerY + 0.3}, ${rightX - 3.8} ${cornerY + 0.6} Q 80 ${centerY + 3.4}, ${leftX + 3.8} ${cornerY + 0.6} Z`}
                fill="#FFFFFF"
                fillOpacity="0.92"
              />
            )}

            {/* 3D Lower Lip Glossy Specular Highlight */}
            <ellipse
              cx="80"
              cy={centerY + lowerH * 0.52 + (isVeryHappy ? 1.1 : 0)}
              rx={mouthW * 0.46}
              ry={Math.max(1.0, lowerH * 0.24)}
              fill="#FFFFFF"
              fillOpacity={mouthShape === 'cheio' || isFemale ? '0.35' : '0.24'}
            />

            {/* 3D Upper Lip with Sculpted Cupid's Bow */}
            <path
              d={`M ${leftX} ${cornerY} C ${leftX + 5} ${centerY - upperH}, 76 ${
                centerY - upperH - 0.8
              }, 77.8 ${centerY - upperH + 0.6} Q 80 ${
                centerY - upperH + 1.8
              }, 82.2 ${centerY - upperH + 0.6} C 84 ${
                centerY - upperH - 0.8
              }, ${rightX - 5} ${centerY - upperH}, ${rightX} ${cornerY} Q 80 ${
                centerY + 1.2
              }, ${leftX} ${cornerY} Z`}
              fill={`url(#${uid}-lipUp)`}
            />

            {/* Cupid's Bow Upper Rim Specular Edge */}
            <path
              d={`M 75.5 ${centerY - upperH + 0.2} Q 80 ${
                centerY - upperH + 2.1
              }, 84.5 ${centerY - upperH + 0.2}`}
              fill="none"
              stroke={skinHighlight}
              strokeWidth="0.8"
              strokeOpacity="0.45"
              strokeLinecap="round"
            />

            {/* Deep Oral Commissure Line & Corner Dimples */}
            <path
              d={`M ${leftX - 0.4} ${cornerY} Q 73 ${centerY + 0.6}, 80 ${
                centerY + 0.2
              } Q 87 ${centerY + 0.6}, ${rightX + 0.4} ${cornerY}`}
              fill="none"
              stroke={shiftColor(lipUpper, -36, -32, -32)}
              strokeWidth="1.45"
              strokeLinecap="round"
            />
            <circle cx={leftX - 0.4} cy={cornerY} r="1.15" fill={skinDeepAO} fillOpacity="0.54" />
            <circle cx={rightX + 0.4} cy={cornerY} r="1.15" fill={skinDeepAO} fillOpacity="0.54" />
          </g>
        );
      })()}

      {/* 8b. FACIAL HAIR — MUSTACHE & CONNECTED GOATEE OVERLAY LAYER */}
      {!isMinor && !isFemale && avatar.facialHair !== 'nenhum' && (
        <g>
          {avatar.facialHair === 'bigode' && renderMustache3D(false)}
          {avatar.facialHair === 'bigode_chevron' && renderMustache3D(true)}
          {/* Connected Sculpted Circle Beard / Cavanhaque (Inspired by BitLife Reference Images 1, 2, 4, 5) */}
          {avatar.facialHair === 'cavanhaque' && (
            <g>
              <path
                d={`M 55.5 113 C 56 101.5, 68 99.5, 80 103.5 C 92 99.5, 104 101.5, 104.5 113 C 105 129, 96 ${
                  metrics.chinY
                }, 80 ${metrics.chinY} C 64 ${
                  metrics.chinY
                }, 55 129, 55.5 113 Z M 60.5 112.5 C 60 119, 64 125.5, 74 125.5 L 76.5 119.5 L 83.5 119.5 L 86 125.5 C 96 125.5, 100 119, 99.5 112.5 C 97 107.2, 87 107.5, 80 107.2 C 73 107.5, 63 107.2, 60.5 112.5 Z`}
                fill={`url(#${uid}-hair3d)`}
                fillRule="evenodd"
              />
              <path
                d="M 65 131 Q 71 138, 75 140 M 80 128 L 80 140 M 95 131 Q 89 138, 85 140 M 64 106 Q 72 103, 79 105.5 M 81 105.5 Q 88 103, 96 106"
                stroke={hairDeepCrevice}
                strokeWidth="0.9"
                strokeOpacity="0.65"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d="M 67 134 Q 80 139, 93 134"
                stroke={hairHighlight}
                strokeWidth="1.1"
                strokeOpacity="0.45"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          )}
          {(avatar.facialHair === 'barba_curta' || avatar.facialHair === 'barba') && (
            <g>
              {renderMustache3D(avatar.facialHair === 'barba')}
            </g>
          )}
        </g>
      )}

      {/* 9. REALISTIC SKIN-TONED SCARS (Subtle dermal color, interrupted across eye/eyebrow/lip) */}
      {facialMark === 'cicatriz_olho' && (
        <g opacity="0.68">
          <path
            d="M 102.0 49.0 Q 103.2 56.5, 103.8 64.2"
            stroke={scarCrease}
            strokeWidth="1.35"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M 103.0 49.0 Q 104.2 56.5, 104.8 64.2"
            stroke={scarTissue}
            strokeWidth="0.85"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M 104.2 81.5 Q 104.9 88.0, 105.4 94.5"
            stroke={scarCrease}
            strokeWidth="1.35"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M 105.2 81.5 Q 105.9 88.0, 106.4 94.5"
            stroke={scarTissue}
            strokeWidth="0.85"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      )}
      {facialMark === 'cicatriz_sobrancelha' && (
        <g opacity="0.68">
          <path
            d="M 48.8 51.5 L 52.2 64.6"
            stroke={scarCrease}
            strokeWidth="1.35"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M 49.8 51.5 L 53.2 64.6"
            stroke={scarTissue}
            strokeWidth="0.85"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      )}
      {facialMark === 'cicatriz_bochecha' && (
        <g opacity="0.66">
          <path
            d="M 98.5 87.5 Q 104.0 94.5, 108.5 102.5"
            stroke={scarCrease}
            strokeWidth="1.4"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M 99.5 87.2 Q 105.0 94.2, 109.5 102.2"
            stroke={scarTissue}
            strokeWidth="0.85"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      )}
      {facialMark === 'cicatriz_labio' && (
        <g opacity="0.68">
          <path
            d="M 71.2 101.2 L 70.4 107.8"
            stroke={scarCrease}
            strokeWidth="1.3"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M 72.1 101.2 L 71.3 107.8"
            stroke={scarTissue}
            strokeWidth="0.8"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M 69.5 117.8 L 68.7 124.2"
            stroke={scarCrease}
            strokeWidth="1.3"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M 70.4 117.8 L 69.6 124.2"
            stroke={scarTissue}
            strokeWidth="0.8"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* OPTIONAL EYEWEAR ACCESSORY (Rendered before overhanging front hair locks so hair layers naturally!) */}
      {!isBaby && avatar.accessory === 'oculos' && (
        <g>
          <rect
            x="40"
            y="65"
            width="30"
            height="19"
            rx="5"
            fill="#090D16"
            fillOpacity="0.24"
            stroke="#D4AF37"
            strokeWidth="2.0"
          />
          <rect
            x="90"
            y="65"
            width="30"
            height="19"
            rx="5"
            fill="#090D16"
            fillOpacity="0.24"
            stroke="#D4AF37"
            strokeWidth="2.0"
          />
          <path d="M 70 73 Q 80 70, 90 73" stroke="#D4AF37" strokeWidth="2.0" fill="none" />
          <line x1={L} y1="71" x2="40" y2="72" stroke="#D4AF37" strokeWidth="1.8" />
          <line x1="120" y1="72" x2={R} y2="71" stroke="#D4AF37" strokeWidth="1.8" />
          <path
            d="M 44 68 L 51 81 M 94 68 L 101 81"
            stroke="#FFFFFF"
            strokeWidth="1.4"
            strokeOpacity="0.3"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* 7A. PROGRESSIVE YOUTH GROWING HAIR STAGES (Ages 1-17 before adult hairstyle locks in at 18!) */}
      {/* Stage 0: Bebê (1-3 anos) — cabelo curto, ralinho e recortado,
          acompanhando o crânio, sem tufão na testa. */}
      {isBaby && (() => {
        const faint = avatar.hairStyle === 'careca' || avatar.hairStyle === 'calvo' || avatar.hairStyle === 'raspado';
        const curly = avatar.hairStyle === 'cacheado' || avatar.hairStyle === 'afro';
        const capD = `M ${L + 3} 56 C ${L + 1} 34, 52 19, 80 19 C 108 19, ${R - 1} 34, ${R - 3} 56 C ${R - 7} 41, 103 30, 80 30 C 57 30, ${L + 7} 41, ${L + 3} 56 Z`;
        const curls = [
          { cx: 51, cy: 35, r: 5.6 }, { cx: 61, cy: 28, r: 6 }, { cx: 72, cy: 24.5, r: 6.2 },
          { cx: 84, cy: 24.5, r: 6.2 }, { cx: 95, cy: 28, r: 6 }, { cx: 106, cy: 35, r: 5.6 },
          { cx: 57, cy: 41, r: 5 }, { cx: 68, cy: 36, r: 5.2 }, { cx: 80, cy: 34, r: 5.4 },
          { cx: 92, cy: 36, r: 5.2 }, { cx: 102, cy: 41, r: 5 },
        ];
        return (
          <g data-testid="avatar-baby-hair">
            <clipPath id={`${uid}-clip-baby-hair`}><path d={capD} /></clipPath>
            <path d={capD} fill={hairBase} fillOpacity={faint ? 0.16 : curly ? 0.82 : 0.52} />
            <g clipPath={`url(#${uid}-clip-baby-hair)`}>
              {/* Fios fininhos dentro do recorte, seguindo o crânio */}
              <path
                d="M 48 44 C 56 30, 68 24, 80 23 M 52 50 C 60 36, 70 29, 82 28 M 112 44 C 104 30, 92 24, 80 23 M 108 50 C 100 36, 90 29, 78 28 M 62 26 C 70 21, 90 21, 98 26"
                stroke={hairDeepCrevice}
                strokeWidth="0.9"
                strokeOpacity={faint ? 0.18 : 0.42}
                fill="none"
                strokeLinecap="round"
              />
              <path
                d="M 56 38 C 64 27, 74 23, 84 23"
                stroke={hairHighlight}
                strokeWidth="1"
                strokeOpacity="0.4"
                fill="none"
                strokeLinecap="round"
              />
            </g>
            {curly && (
              <g data-testid="avatar-baby-curls">
                {curls.map((c, i) => (
                  <g key={`bc-${i}`}>
                    <circle cx={c.cx} cy={c.cy} r={c.r} fill={hairBase} stroke={hairDeepCrevice} strokeWidth="0.7" strokeOpacity="0.6" />
                    <path d={`M ${c.cx - c.r * 0.5} ${c.cy + 0.6} A ${c.r * 0.55} ${c.r * 0.55} 0 0 1 ${c.cx + c.r * 0.5} ${c.cy + 0.6}`} stroke={hairHighlight} strokeWidth="0.85" strokeOpacity="0.55" fill="none" strokeLinecap="round" />
                  </g>
                ))}
              </g>
            )}
          </g>
        );
      })()}

      {/* 7-FEM. DEDICATED FEMININE 3D FRONT HAIRSTYLES (9 distinct 3D feminine front hairstyles) */}
      {isFemale && !isBaby && (() => {
        const fStyle = avatar.hairStyle;
        if (fStyle === 'careca') return null;

        if (fStyle === 'raspado') {
          const fadeD = `M ${L - 2} 78 L ${L - 2} 14 L ${R + 2} 14 L ${R + 2} 78 C ${R - 3} 56, ${R - 8} 38, 80 38 C ${L + 8} 38, ${L + 3} 56, ${L - 2} 78 Z`;
          return (
            <g data-testid="avatar-female-hair" data-hair-style={fStyle} clipPath={`url(#${uid}-faceClip)`}>
              <path d={fadeD} fill={`url(#${uid}-fadeHair)`} />
              <path d={`M ${L + 7} 47 C 58 36, 102 36, ${R - 7} 47`} stroke={hairDeepCrevice} strokeWidth="1" strokeOpacity="0.35" fill="none" strokeLinecap="round" />
            </g>
          );
        }

        if (fStyle === 'calvo') {
          return (
            <g data-testid="avatar-female-hair" data-hair-style={fStyle} clipPath={`url(#${uid}-faceClip)`}>
              <path d={`M ${L - 2} 82 L ${L - 2} 34 C ${L + 4} 32, ${L + 10} 34, ${L + 11} 42 C ${L + 10} 54, ${L + 6} 68, ${L - 2} 82 Z`} fill={`url(#${uid}-hair3d)`} />
              <path d={`M ${R + 2} 82 L ${R + 2} 34 C ${R - 4} 32, ${R - 10} 34, ${R - 11} 42 C ${R - 10} 54, ${R - 6} 68, ${R + 2} 82 Z`} fill={`url(#${uid}-hair3d)`} />
            </g>
          );
        }

        if (fStyle === 'coque') {
          // Sleek crown updo swept back into the top bun with delicate loose ear tendrils
          const coqueFrontD = `M ${L} 82 C ${L - 4} 64, ${L - 5} 40, ${L + 2} 22 C 52 7, 108 7, ${
            R - 2
          } 22 C ${R + 5} 40, ${R + 4} 64, ${R} 82 C ${R - 2} 66, ${R - 3} 48, 105 36 C 92 26, 68 26, 55 36 C ${
            L + 3
          } 48, ${L + 2} 66, ${L} 82 Z`;
          const tendrilsD = `M ${L} 72 C ${L - 5} 88, ${L - 3} 106, ${L + 2} 118 C ${L - 1} 104, ${
            L - 1
          } 88, ${L + 2} 74 Z M ${R} 72 C ${R + 5} 88, ${R + 3} 106, ${R - 2} 118 C ${R + 1} 104, ${
            R + 1
          } 88, ${R - 2} 74 Z`;
          return (
            <g data-testid="avatar-female-hair" data-hair-style={fStyle}>
              <clipPath id={`${uid}-clip-female-hair`}>
                <path d={coqueFrontD} />
              </clipPath>
              <path
                d={coqueFrontD}
                transform="translate(0, 2.0)"
                fill={skinDeepAO}
                fillOpacity="0.26"
                clipPath={`url(#${uid}-faceClip)`}
              />
              <path d={coqueFrontD} fill={`url(#${uid}-hair3d)`} />
              <path d={tendrilsD} fill={`url(#${uid}-hair3d)`} />
              <g clipPath={`url(#${uid}-clip-female-hair)`}>
                <path
                  d="M 80 28 C 68 18, 56 10, 50 18 M 80 28 C 74 16, 66 8, 64 4 M 80 28 C 86 16, 94 8, 96 4 M 80 28 C 92 18, 104 10, 110 18"
                  stroke={hairDeepCrevice}
                  strokeWidth="1.2"
                  strokeOpacity="0.6"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d="M 56 20 C 70 11, 90 11, 104 20"
                  stroke={hairHighlight}
                  strokeWidth="1.4"
                  strokeOpacity="0.65"
                  fill="none"
                  strokeLinecap="round"
                />
              </g>
            </g>
          );
        }

        if (fStyle === 'afro') {
          // Sculpted curly afro crown hairline with natural baby-hair curls along temples
          const afroFrontD = `M ${L - 6} 76 C ${L - 12} 62, ${L - 12} 38, ${L - 2} 22 C 48 6, 112 6, ${
            R + 2
          } 22 C ${R + 12} 38, ${R + 12} 62, ${R + 6} 76 C ${R + 1} 64, ${R - 1} 49, 105 40 C 98 34, 91 37, 85 33 C 80 30, 75 34, 68 33 C 61 32, 57 37, 52 41 C ${
            L + 1
          } 49, ${L - 1} 64, ${L - 6} 76 Z`;
          return (
            <g data-testid="avatar-female-hair" data-hair-style={fStyle}>
              <path
                d={afroFrontD}
                transform="translate(0, 2.2)"
                fill={skinDeepAO}
                fillOpacity="0.28"
                clipPath={`url(#${uid}-faceClip)`}
              />
              <path d={afroFrontD} fill={`url(#${uid}-hair3d)`} />
              <path
                d="M 54 24 C 58 19, 64 21, 63 26 M 74 20 C 79 15, 86 17, 84 23 M 94 23 C 99 19, 105 22, 103 27 M 45 38 C 49 34, 54 37, 52 42 M 107 38 C 111 34, 115 38, 112 43"
                stroke={hairHighlight}
                strokeWidth="1.25"
                strokeOpacity="0.62"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d="M 52 40 C 56 36, 61 38, 59 42 M 78 32 C 81 29, 86 31, 84 35 M 102 39 C 106 36, 109 39, 107 43"
                stroke={hairDeepCrevice}
                strokeWidth="1.1"
                strokeOpacity="0.65"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          );
        }

        if (fStyle === 'chanel') {
          // Sharp chin-length Chanel Bob with side-swept diagonal fringe and inward-curving jaw tips
          const bobDropY = isMinor ? 114 : 122;
          const chanelFrontD = `M ${L - 3} ${bobDropY - 8} C ${L - 9} 92, ${L - 9} 48, ${
            L - 1
          } 24 C 48 6, 112 6, ${R + 1} 24 C ${R + 9} 48, ${R + 9} 92, ${
            R + 3
          } ${bobDropY - 8} C ${R} ${bobDropY + 2}, ${R - 10} ${bobDropY + 6}, ${
            R - 14
          } ${bobDropY + 2} C ${R - 6} 102, ${R - 3} 74, ${R - 2} 50 C 98 44, 78 42, 58 31 C 51 37, ${
            L + 3
          } 46, ${L + 2} 56 C ${L + 3} 78, ${L + 6} 102, ${L + 14} ${
            bobDropY + 2
          } C ${L + 10} ${bobDropY + 6}, ${L} ${bobDropY + 2}, ${L - 3} ${bobDropY - 8} Z`;
          return (
            <g data-testid="avatar-female-hair" data-hair-style={fStyle}>
              <clipPath id={`${uid}-clip-female-hair`}>
                <path d={chanelFrontD} />
              </clipPath>
              <path
                d={chanelFrontD}
                transform="translate(0, 2.2)"
                fill={skinDeepAO}
                fillOpacity="0.28"
                clipPath={`url(#${uid}-faceClip)`}
              />
              <path d={chanelFrontD} fill={`url(#${uid}-hair3d)`} />
              <g clipPath={`url(#${uid}-clip-female-hair)`}>
                <path
                  d={`M 58 14 C 74 20, 96 32, ${R + 2} 54 M 58 14 C 46 24, ${L - 4} 52, ${
                    L - 2
                  } 106 M 62 22 C 80 28, 100 38, ${R} 76 M ${R + 2} 56 C ${R + 4} 82, ${
                    R + 1
                  } 104, ${R - 8} ${bobDropY}`}
                  stroke={hairDeepCrevice}
                  strokeWidth="1.25"
                  strokeOpacity="0.65"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d={`M 60 12 C 78 18, 98 28, ${R - 1} 46 M 52 18 C 43 32, ${L - 2} 64, ${L + 2} 104`}
                  stroke={hairHighlight}
                  strokeWidth="1.35"
                  strokeOpacity="0.62"
                  fill="none"
                  strokeLinecap="round"
                />
              </g>
            </g>
          );
        }

        if (fStyle === 'liso') {
          // Sleek Japanese-style straight bangs (franja reta) across forehead + pin-straight long side locks
          const lisoDropY = isMinor ? 128 : 148;
          const lisoFrontD = `M ${L - 4} ${lisoDropY} L ${L - 6} 46 C ${L - 6} 22, 50 5, 80 5 C 110 5, ${
            R + 6
          } 22, ${R + 6} 46 L ${R + 4} ${lisoDropY} L ${R - 4} ${lisoDropY} L ${
            R - 3
          } 45 L 105 46 L 103 41 L 100 46 L 82 46 L 80 40 L 78 46 L 60 46 L 58 41 L 55 46 L ${
            L + 3
          } 45 L ${L + 4} ${lisoDropY} Z`;
          return (
            <g data-testid="avatar-female-hair" data-hair-style={fStyle}>
              <clipPath id={`${uid}-clip-female-hair`}>
                <path d={lisoFrontD} />
              </clipPath>
              <path
                d={lisoFrontD}
                transform="translate(0, 2.2)"
                fill={skinDeepAO}
                fillOpacity="0.28"
                clipPath={`url(#${uid}-faceClip)`}
              />
              <path d={lisoFrontD} fill={`url(#${uid}-hair3d)`} />
              <g clipPath={`url(#${uid}-clip-female-hair)`}>
                <path
                  d={`M ${L - 4} 26 C 58 17, 102 17, ${R + 4} 26 L ${R + 4} 34 C 102 25, 58 25, ${
                    L - 4
                  } 34 Z`}
                  fill={hairHighlight}
                  fillOpacity="0.46"
                />
                <path
                  d={`M 64 10 L 61 45 M 74 8 L 73 45 M 86 8 L 87 45 M 96 10 L 99 45 M ${
                    L - 1
                  } 46 L ${L - 1} ${lisoDropY - 4} M ${R + 1} 46 L ${R + 1} ${lisoDropY - 4}`}
                  stroke={hairDeepCrevice}
                  strokeWidth="1.2"
                  strokeOpacity="0.65"
                  fill="none"
                  strokeLinecap="round"
                />
              </g>
            </g>
          );
        }

        if (fStyle === 'franja') {
          // Soft feathered curtain bangs parted in center + medium layered cheekbone wings
          const franjaDropY = isMinor ? 120 : 134;
          const franjaFrontD = `M ${L - 4} ${franjaDropY} C ${L - 9} 96, ${L - 9} 48, ${
            L - 1
          } 24 C 48 6, 70 4, 80 7 C 90 4, 112 6, ${R + 1} 24 C ${R + 9} 48, ${R + 9} 96, ${
            R + 4
          } ${franjaDropY} C ${R - 4} ${franjaDropY - 12}, ${R - 4} 84, ${R - 2} 54 C 102 52, 88 42, 80 27 C 72 42, 58 52, ${
            L + 2
          } 54 C ${L + 4} 84, ${L + 4} ${franjaDropY - 12}, ${L - 4} ${franjaDropY} Z`;
          return (
            <g data-testid="avatar-female-hair" data-hair-style={fStyle}>
              <clipPath id={`${uid}-clip-female-hair`}>
                <path d={franjaFrontD} />
              </clipPath>
              <path
                d={franjaFrontD}
                transform="translate(0, 2.2)"
                fill={skinDeepAO}
                fillOpacity="0.28"
                clipPath={`url(#${uid}-faceClip)`}
              />
              <path d={franjaFrontD} fill={`url(#${uid}-hair3d)`} />
              <g clipPath={`url(#${uid}-clip-female-hair)`}>
                <path
                  d={`M 80 9 L 80 27 M 79 14 C 68 20, 56 34, ${L + 1} 52 M 81 14 C 92 20, 104 34, ${
                    R - 1
                  } 52 M 77 19 C 64 28, 50 44, ${L - 2} 84 M 83 19 C 96 28, 110 44, ${R + 2} 84`}
                  stroke={hairDeepCrevice}
                  strokeWidth="1.25"
                  strokeOpacity="0.68"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d="M 76 14 C 63 21, 52 34, 46 48 M 84 14 C 97 21, 108 34, 114 48"
                  stroke={hairHighlight}
                  strokeWidth="1.35"
                  strokeOpacity="0.62"
                  fill="none"
                  strokeLinecap="round"
                />
              </g>
            </g>
          );
        }

        if (fStyle === 'cacheado') {
          // Voluminous 3D spiral curls and ringlets framing forehead and cheeks
          const curlDropY = isMinor ? 124 : 140;
          const cacheadoFrontD = `M ${L - 6} ${curlDropY} C ${L - 14} 112, ${L - 15} 82, ${
            L - 10
          } 56 C ${L - 13} 36, 44 10, 66 6 C 75 4, 85 4, 94 6 C 116 10, ${R + 13} 36, ${
            R + 10
          } 56 C ${R + 15} 82, ${R + 14} 112, ${R + 6} ${curlDropY} C ${R - 2} ${
            curlDropY - 10
          }, ${R - 1} 102, ${R - 3} 82 C ${R - 6} 70, ${R - 1} 58, ${R - 4} 46 C 102 36, 94 42, 86 33 C 80 27, 74 37, 66 33 C 58 29, 53 39, ${
            L + 4
          } 46 C ${L + 1} 58, ${L + 6} 70, ${L + 3} 82 C ${L + 1} 102, ${L + 2} ${
            curlDropY - 10
          }, ${L - 6} ${curlDropY} Z`;
          return (
            <g data-testid="avatar-female-hair" data-hair-style={fStyle}>
              <clipPath id={`${uid}-clip-female-hair`}>
                <path d={cacheadoFrontD} />
              </clipPath>
              <path
                d={cacheadoFrontD}
                transform="translate(0, 2.2)"
                fill={skinDeepAO}
                fillOpacity="0.28"
                clipPath={`url(#${uid}-faceClip)`}
              />
              <path d={cacheadoFrontD} fill={`url(#${uid}-hair3d)`} />
              <g clipPath={`url(#${uid}-clip-female-hair)`}>
                <path
                  d={`M 54 20 C 46 28, 56 38, 48 46 M 72 14 C 66 22, 76 30, 68 36 M 90 14 C 96 22, 86 30, 94 36 M 106 20 C 114 28, 104 38, 112 46 M ${
                    L - 3
                  } 54 C ${L - 9} 64, ${L + 1} 74, ${L - 5} 86 M ${L - 4} 88 C ${L - 10} 98, ${L} 110, ${
                    L - 4
                  } 124 M ${R + 3} 54 C ${R + 9} 64, ${R - 1} 74, ${R + 5} 86 M ${R + 4} 88 C ${
                    R + 10
                  } 98, ${R} 110, ${R + 4} 124`}
                  stroke={hairDeepCrevice}
                  strokeWidth="1.4"
                  strokeOpacity="0.7"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d={`M 56 18 C 50 25, 58 33, 52 40 M 104 18 C 110 25, 102 33, 108 40 M ${
                    L - 2
                  } 60 C ${L - 7} 68, ${L} 76, ${L - 3} 84 M ${R + 2} 60 C ${R + 7} 68, ${R} 76, ${
                    R + 3
                  } 84`}
                  stroke={hairHighlight}
                  strokeWidth="1.35"
                  strokeOpacity="0.65"
                  fill="none"
                  strokeLinecap="round"
                />
              </g>
            </g>
          );
        }

        if (fStyle === 'dreads') {
          // Center-parted feminine box braids / dreads framing face with golden hair cuffs
          const dreadDropY = isMinor ? 126 : 144;
          const dreadsFrontD = `M ${L - 6} ${dreadDropY} C ${L - 10} 102, ${L - 10} 52, ${
            L - 2
          } 24 C 48 7, 72 5, 80 9 C 88 5, 112 7, ${R + 2} 24 C ${R + 10} 52, ${R + 10} 102, ${
            R + 6
          } ${dreadDropY} L ${R - 3} ${dreadDropY} C ${R - 2} 102, ${R - 2} 66, ${
            R - 3
          } 46 C 102 34, 88 28, 80 22 C 72 28, 58 34, ${L + 3} 46 C ${L + 2} 66, ${
            L + 2
          } 102, ${L + 3} ${dreadDropY} Z`;
          return (
            <g data-testid="avatar-female-hair" data-hair-style={fStyle}>
              <clipPath id={`${uid}-clip-female-hair`}>
                <path d={dreadsFrontD} />
              </clipPath>
              <path
                d={dreadsFrontD}
                transform="translate(0, 2.2)"
                fill={skinDeepAO}
                fillOpacity="0.28"
                clipPath={`url(#${uid}-faceClip)`}
              />
              <path d={dreadsFrontD} fill={`url(#${uid}-hair3d)`} />
              <g clipPath={`url(#${uid}-clip-female-hair)`}>
                <path
                  d={`M 80 9 L 80 23 M 74 11 C 58 20, ${L - 1} 44, ${L - 1} ${dreadDropY} M 66 14 C 50 26, ${
                    L - 5
                  } 54, ${L - 5} ${dreadDropY} M 86 11 C 102 20, ${R + 1} 44, ${R + 1} ${dreadDropY} M 94 14 C 110 26, ${
                    R + 5
                  } 54, ${R + 5} ${dreadDropY}`}
                  stroke={hairDeepCrevice}
                  strokeWidth="1.5"
                  strokeOpacity="0.75"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d={`M 77 12 C 62 22, ${L + 1} 46, ${L + 1} 118 M 83 12 C 98 22, ${R - 1} 46, ${R - 1} 118`}
                  stroke={hairHighlight}
                  strokeWidth="1.2"
                  strokeOpacity="0.58"
                  fill="none"
                  strokeLinecap="round"
                />
              </g>
              {/* Gold braid cuffs */}
              <rect x={L - 5} y="92" width="7" height="3.2" rx="1" fill="#D4AF37" stroke="#85681A" strokeWidth="0.5" />
              <rect x={R - 2} y="92" width="7" height="3.2" rx="1" fill="#D4AF37" stroke="#85681A" strokeWidth="0.5" />
              <rect x={L - 4} y="116" width="6.5" height="3.2" rx="1" fill="#D4AF37" stroke="#85681A" strokeWidth="0.5" />
              <rect x={R - 2.5} y="116" width="6.5" height="3.2" rx="1" fill="#D4AF37" stroke="#85681A" strokeWidth="0.5" />
            </g>
          );
        }

        if (fStyle === 'ondulado') {
          // Deep Hollywood side-part with glamorous S-wave sweeping over right brow
          const waveDropY = isMinor ? 126 : 144;
          const onduladoFrontD = `M ${L - 4} ${waveDropY} C ${L - 11} 108, ${L - 9} 52, ${
            L - 1
          } 25 C 48 6, 108 4, ${R + 2} 25 C ${R + 11} 52, ${R + 12} 108, ${
            R + 5
          } ${waveDropY} C ${R - 3} ${waveDropY - 12}, ${R - 5} 104, ${R - 1} 82 C ${
            R + 2
          } 66, ${R - 6} 54, 96 45 C 82 36, 70 39, 58 29 C 51 37, ${L + 2} 48, ${
            L + 3
          } 64 C ${L + 5} 84, ${L + 2} 108, ${L - 4} ${waveDropY} Z`;
          return (
            <g data-testid="avatar-female-hair" data-hair-style={fStyle}>
              <clipPath id={`${uid}-clip-female-hair`}>
                <path d={onduladoFrontD} />
              </clipPath>
              <path
                d={onduladoFrontD}
                transform="translate(0, 2.2)"
                fill={skinDeepAO}
                fillOpacity="0.28"
                clipPath={`url(#${uid}-faceClip)`}
              />
              <path d={onduladoFrontD} fill={`url(#${uid}-hair3d)`} />
              <g clipPath={`url(#${uid}-clip-female-hair)`}>
                <path
                  d={`M 58 14 C 76 16, 98 26, ${R + 3} 52 C ${R + 7} 74, ${R - 1} 92, ${
                    R + 4
                  } 118 M 58 14 C 46 24, ${L - 5} 48, ${L - 2} 76 C ${L + 1} 96, ${L - 5} 114, ${
                    L - 3
                  } 136 M 62 21 C 80 24, 98 34, ${R} 62`}
                  stroke={hairDeepCrevice}
                  strokeWidth="1.3"
                  strokeOpacity="0.68"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d={`M 62 12 C 82 14, 102 24, ${R + 1} 48 M 50 20 C 42 36, ${L - 3} 62, ${L} 92`}
                  stroke={hairHighlight}
                  strokeWidth="1.4"
                  strokeOpacity="0.65"
                  fill="none"
                  strokeLinecap="round"
                />
              </g>
            </g>
          );
        }

        // Default 'longo' (Center-parted sleek long layers with open forehead & long flowing locks)
        const sideDropY = isMinor ? 126 : 146;
        const femaleFrontD = `M ${L - 3} ${sideDropY} C ${L - 9} 96, ${L - 9} 52, ${
          L - 1
        } 26 C 48 7, 71 4, 80 8 C 89 4, 112 7, ${R + 1} 26 C ${R + 9} 52, ${R + 9} 96, ${
          R + 3
        } ${sideDropY} C ${R - 4} ${sideDropY - 12}, ${R - 4} 84, ${R - 2} 52 C 106 38, 92 29, 80 23 C 68 29, 54 38, ${
          L + 2
        } 52 C ${L + 4} 84, ${L + 4} ${sideDropY - 12}, ${L - 3} ${sideDropY} Z`;

        return (
          <g data-testid="avatar-female-hair" data-hair-style={fStyle}>
            <clipPath id={`${uid}-clip-female-hair`}>
              <path d={femaleFrontD} />
            </clipPath>
            <path
              d={femaleFrontD}
              transform="translate(0, 2.2)"
              fill={skinDeepAO}
              fillOpacity="0.28"
              clipPath={`url(#${uid}-faceClip)`}
            />
            <path d={femaleFrontD} fill={`url(#${uid}-hair3d)`} />
            <g clipPath={`url(#${uid}-clip-female-hair)`}>
              <path
                d={`M ${L - 8} 29 C 52 9, 108 9, ${R + 8} 29 L ${R + 8} 2 L ${L - 8} 2 Z`}
                fill={hairStrandLight}
                fillOpacity="0.38"
              />
              <path
                d={`M 80 8 L 80 23 M 77 12 C 58 18, 43 36, ${L - 2} 72 M 83 12 C 102 18, 117 36, ${
                  R + 2
                } 72 M 76 18 C 56 26, 44 48, ${L} 98 M 84 18 C 104 26, 116 48, ${
                  R
                } 98 M ${L - 2} 58 C ${L - 5} 86, ${L - 4} 112, ${L - 2} ${
                  sideDropY - 4
                } M ${R + 2} 58 C ${R + 5} 86, ${R + 4} 112, ${R + 2} ${sideDropY - 4}`}
                stroke={hairDeepCrevice}
                strokeWidth="1.25"
                strokeOpacity="0.65"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d={`M 75 11 C 56 18, 45 36, ${L + 1} 68 M 85 11 C 104 18, 115 36, ${
                  R - 1
                } 68`}
                stroke={hairHighlight}
                strokeWidth="1.25"
                strokeOpacity="0.6"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          </g>
        );
      })()}

      {/* Stage 1: Criança (4-8 anos) — Short Sprouting 3D Childhood Growing Hair */}
      {!isFemale && isChild && (() => {
        const childHairD = `M ${L + 2} 66 C ${L} 50, ${L - 1} 31, 51 17 C 66 10, 94 10, 109 17 C ${
          R + 1
        } 31, ${R} 50, ${R - 2} 66 C ${R - 3} 56, ${R - 5} 45, 105 40 L 101 44 L 96 39 L 87 44 L 82 39 L 74 44 L 69 39 L 60 43 L 55 39 C ${
          L + 5
        } 45, ${L + 3} 56, ${L + 2} 66 Z`;
        return (
          <g data-testid="avatar-child-growing-hair">
            <clipPath id={`${uid}-clip-child-hair`}>
              <path d={childHairD} />
            </clipPath>
            <path
              d={childHairD}
              transform="translate(0, 2.0)"
              fill={skinDeepAO}
              fillOpacity="0.28"
              clipPath={`url(#${uid}-faceClip)`}
            />
            <path d={childHairD} fill={`url(#${uid}-hair3d)`} />
            {/* Playful top sprouting crown tuft */}
            <path
              d="M 74 14 C 73 7, 81 4, 87 9 C 83 8, 79 10, 78 14 Z"
              fill={`url(#${uid}-hair3d)`}
            />
            <g clipPath={`url(#${uid}-clip-child-hair)`}>
              <path
                d={`M ${L} 30 C 56 15, 104 15, ${R} 30 L ${R} 10 L ${L} 10 Z`}
                fill={hairStrandLight}
                fillOpacity="0.34"
              />
              <path
                d="M 52 28 C 66 19, 94 19, 108 28 M 48 35 C 66 26, 94 26, 112 35 M 58 19 L 55 39 M 70 16 L 68 41 M 80 15 L 80 42 M 90 16 L 91 41 M 102 19 L 104 39"
                stroke={hairDeepCrevice}
                strokeWidth="1.15"
                strokeOpacity="0.66"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d="M 55 24 C 68 15, 92 15, 105 24 M 64 18 L 62 36 M 76 16 L 75 37 M 86 16 L 87 37"
                stroke={hairHighlight}
                strokeWidth="1.05"
                strokeOpacity="0.58"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          </g>
        );
      })()}

      {/* Stage 2: Pré-adolescente (9-13 anos) — Medium Growing 3D Pre-Teen Locks */}
      {!isFemale && isPreTeen && (() => {
        const preteenHairD = `M ${L + 1} 73 C ${L - 1} 56, ${L - 3} 32, 49 13 C 65 5, 95 5, 111 13 C ${
          R + 3
        } 32, ${R + 1} 56, ${R - 1} 73 C ${R - 2.5} 61, ${R - 4.5} 48, 106 41 C 98 45, 90 42, 84 45 L 80 40 C 73 45, 63 45, 56 41 L 52 45 C ${
          L + 5
        } 47, ${L + 2.5} 61, ${L + 1} 73 Z`;
        return (
          <g data-testid="avatar-preteen-growing-hair">
            <clipPath id={`${uid}-clip-preteen-hair`}>
              <path d={preteenHairD} />
            </clipPath>
            <path
              d={preteenHairD}
              transform="translate(0, 2.0)"
              fill={skinDeepAO}
              fillOpacity="0.3"
              clipPath={`url(#${uid}-faceClip)`}
            />
            <path d={preteenHairD} fill={`url(#${uid}-hair3d)`} />
            <g clipPath={`url(#${uid}-clip-preteen-hair)`}>
              <path
                d={`M ${L - 2} 29 C 54 12, 106 12, ${R + 2} 29 L ${R + 2} 6 L ${L - 2} 6 Z`}
                fill={hairStrandLight}
                fillOpacity="0.36"
              />
              <path
                d={`M ${L} 35 C 56 21, 98 20, ${R} 35 L ${R} 23 C 96 12, 58 12, ${L} 24 Z`}
                fill={hairShadowLock}
                fillOpacity="0.38"
              />
              <path
                d={`M 45 26 C 64 14, 96 14, 115 26 M 43 34 C 62 23, 98 23, 117 34 M 54 14 C 50 26, 49 35, 52 44 M 68 11 C 64 24, 63 34, 65 44 M 82 11 C 80 24, 79 34, 81 44 M 96 12 C 98 24, 100 34, 99 43 M ${
                  L + 2.5
                } 46 C ${L + 1} 57, ${L + 1} 66, ${L + 1} 72 M ${R - 2.5} 46 C ${
                  R - 1
                } 57, ${R - 1} 66, ${R - 1} 72`}
                stroke={hairDeepCrevice}
                strokeWidth="1.2"
                strokeOpacity="0.7"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d="M 48 22 C 66 11, 94 11, 112 22 M 60 14 C 57 25, 56 34, 58 42 M 75 12 C 73 24, 72 34, 74 42 M 90 12 C 91 24, 92 34, 92 42"
                stroke={hairHighlight}
                strokeWidth="1.05"
                strokeOpacity="0.58"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          </g>
        );
      })()}

      {/* Stage 3: Adolescente (14-17 anos) — Fuller Tousled 3D Adolescent Growing Hair */}
      {!isFemale && isTeen && (() => {
        const teenHairD = `M ${L + 0.8} 78 C ${L - 2} 60, ${L - 5} 34, 47 11 C 63 3, 97 3, 113 11 C ${
          R + 5
        } 34, ${R + 2} 60, ${R - 0.8} 78 C ${R - 2.2} 64, ${R - 4.2} 49, 107 40 C 100 45, 92 42, 86 46 L 82 40 C 74 46, 64 46, 56 40 C 51 45, ${
          L + 8
        } 46, ${L + 5.5} 42 C ${L + 4} 51, ${L + 2.2} 64, ${L + 0.8} 78 Z`;
        return (
          <g data-testid="avatar-teen-growing-hair">
            <clipPath id={`${uid}-clip-teen-hair`}>
              <path d={teenHairD} />
            </clipPath>
            <path
              d={teenHairD}
              transform="translate(0, 2.0)"
              fill={skinDeepAO}
              fillOpacity="0.32"
              clipPath={`url(#${uid}-faceClip)`}
            />
            <path d={teenHairD} fill={`url(#${uid}-hair3d)`} />
            <g clipPath={`url(#${uid}-clip-teen-hair)`}>
              <path
                d={`M ${L - 4} 28 C 52 9, 108 9, ${R + 4} 28 L ${R + 4} 4 L ${L - 4} 4 Z`}
                fill={hairStrandLight}
                fillOpacity="0.4"
              />
              <path
                d={`M ${L - 2} 36 C 54 20, 76 28, 96 19 C 106 15, 115 22, ${R + 2} 34 L ${
                  R + 2
                } 24 C 110 14, 94 10, 78 17 C 60 24, 46 16, ${L - 2} 28 Z`}
                fill={hairShadowLock}
                fillOpacity="0.42"
              />
              <path
                d={`M 43 24 C 62 11, 98 11, 117 24 M 41 32 C 60 20, 100 20, 119 32 M 52 12 C 47 25, 46 36, 49 45 M 65 9 C 60 23, 59 35, 62 45 M 78 8 C 75 23, 74 35, 76 46 M 91 9 C 92 23, 93 35, 91 45 M 104 12 C 107 24, 108 35, 106 43 M ${
                  L + 2.5
                } 45 C ${L + 1} 57, ${L + 1} 68, ${L + 0.8} 76 M ${R - 2.5} 45 C ${
                  R - 1
                } 57, ${R - 1} 68, ${R - 0.8} 76`}
                stroke={hairDeepCrevice}
                strokeWidth="1.25"
                strokeOpacity="0.72"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d="M 46 20 C 64 9, 96 9, 114 20 M 58 11 C 54 24, 53 35, 55 44 M 72 9 C 69 23, 68 35, 70 45 M 85 9 C 85 23, 85 35, 84 45 M 98 11 C 100 23, 101 34, 99 43"
                stroke={hairHighlight}
                strokeWidth="1.1"
                strokeOpacity="0.62"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          </g>
        );
      })()}

      {/* 7. ADULT HAIRSTYLES (Locked in from age 18+!) — BITLIFE-INSPIRED + STYLIZED 3D CARTOON LAYERED LOCKS & TAPERED SIDEBURNS */}
      {!isMinor && !isFemale && <g>
        {/* 1) CARECA LISO (Clean smooth scalp with zero detached hair geometry) */}
        {avatar.hairStyle === 'careca' && null}

        {/* 2) ENTRADAS / CALVO CLÁSSICO (Clipped strictly to face contour so side hair never floats off-head) */}
        {avatar.hairStyle === 'calvo' && (
          <g clipPath={`url(#${uid}-faceClip)`}>
            {/* Left & Right Temple Hair Crowns hugging exact head contour */}
            <path
              d={`M ${L - 2} 80 L ${L - 2} 34 C ${L + 4} 32, ${L + 10} 34, ${L + 11} 42 C ${
                L + 10
              } 52, ${L + 7} 61, ${L + 4.5} 70 C ${L + 3} 75, ${L + 1.5} 78, ${L - 2} 80 Z`}
              fill={`url(#${uid}-hair3d)`}
            />
            <path
              d={`M ${R + 2} 80 L ${R + 2} 34 C ${R - 4} 32, ${R - 10} 34, ${R - 11} 42 C ${
                R - 10
              } 52, ${R - 7} 61, ${R - 4.5} 70 C ${R - 3} 75, ${R - 1.5} 78, ${R + 2} 80 Z`}
              fill={`url(#${uid}-hair3d)`}
            />
            <path
              d={`M ${L + 6} 38 C ${L + 4} 48, ${L + 2.5} 58, ${L + 1.8} 72 M ${R - 6} 38 C ${
                R - 4
              } 48, ${R - 2.5} 58, ${R - 1.8} 72`}
              stroke={hairDeepCrevice}
              strokeWidth="1.15"
              strokeOpacity="0.68"
              fill="none"
              strokeLinecap="round"
            />
            <path
              d={`M ${L + 7.5} 40 C ${L + 5.5} 49, ${L + 4} 58, ${L + 3} 68 M ${R - 7.5} 40 C ${
                R - 5.5
              } 49, ${R - 4} 58, ${R - 3} 68`}
              stroke={hairHighlight}
              strokeWidth="0.95"
              strokeOpacity="0.52"
              fill="none"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* 3) RASPADO / FADE — degradê de verdade: mais cabelo no topo,
            sumindo nas laterais, com fios curtos seguindo o crânio. */}
        {avatar.hairStyle === 'raspado' && (() => {
          const fadeD = `M ${L - 2} 78 L ${L - 2} 14 L ${R + 2} 14 L ${R + 2} 78 C ${R - 3} 56, ${R - 8} 38, 80 38 C ${L + 8} 38, ${L + 3} 56, ${L - 2} 78 Z`;
          const strands: string[] = [];
          for (let row = 0; row < 5; row++) {
            const y = 24 + row * 4.6;
            for (let col = 0; col < 13; col++) {
              const x = 44 + col * 6 + (row % 2) * 3;
              const t = (x - 80) / 40;
              const yy = y + t * t * 7;
              strands.push(`M ${x} ${yy} l 2 -3.4`);
            }
          }
          return (
            <g data-testid="avatar-fade-hair" clipPath={`url(#${uid}-faceClip)`}>
              <clipPath id={`${uid}-clip-fade`}><path d={fadeD} /></clipPath>
              <path d={fadeD} fill={`url(#${uid}-fadeHair)`} />
              <g clipPath={`url(#${uid}-clip-fade)`}>
                <path d={strands.join(' ')} stroke={hairDeepCrevice} strokeWidth="0.8" strokeOpacity="0.34" strokeLinecap="round" fill="none" />
                <path d="M 52 26 Q 80 17, 108 26" stroke={hairHighlight} strokeWidth="2.4" strokeOpacity="0.28" fill="none" strokeLinecap="round" filter={`url(#${uid}-soft3d)`} />
                {/* Laterais mais claras que o topo, como no degradê da barbearia */}
                <rect x={L - 2} y="14" width={R - L + 4} height="64" fill={`url(#${uid}-fadeSide)`} opacity="0.5" style={{ mixBlendMode: 'multiply' }} />
              </g>
              {/* Linha do corte limpa na testa */}
              <path d={`M ${L + 7} 47 C 58 36, 102 36, ${R - 7} 47`} stroke={hairDeepCrevice} strokeWidth="1" strokeOpacity="0.35" fill="none" strokeLinecap="round" />
            </g>
          );
        })()}

        {/* 4) CLÁSSICO ITALIANO / CAESAR FEATHERED CROP (Inspired by BitLife Reference Image 5!) */}
        {avatar.hairStyle === 'classico' && (() => {
          const d = `M ${L + 0.8} 79.5 C ${L - 1.5} 62, ${L - 4} 34, 49 12 C 64 4, 96 4, 111 12 C ${
            R + 4
          } 34, ${R + 1.5} 62, ${R - 0.8} 79.5 C ${R - 2.2} 66, ${R - 4.2} 52, ${
            R - 6
          } 42 L ${R - 9} 39 L ${R - 11} 42 C 105 39, 98 39, 93 42 L 91 39 C 86 42, 78 42, 72 40 L 70 43 C 63 40, 58 38, 55 42 L 52 38 L 49 42 C 46 38, ${
            L + 9
          } 39, ${L + 6} 42 C ${L + 4.2} 52, ${L + 2.2} 66, ${L + 0.8} 79.5 Z`;
          return (
            <g>
              <clipPath id={`${uid}-clip-classico`}>
                <path d={d} />
              </clipPath>
              {/* Exact-shape Hair Cast Shadow onto Forehead */}
              <path
                d={d}
                transform="translate(0, 2.0)"
                fill={skinDeepAO}
                fillOpacity="0.32"
                clipPath={`url(#${uid}-faceClip)`}
              />
              <path d={d} fill={`url(#${uid}-hair3d)`} />
              {/* Layered Tonal Sculpted Lock Bands (BitLife Image 5 style) */}
              <g clipPath={`url(#${uid}-clip-classico)`}>
                <path
                  d={`M ${L - 4} 32 C 52 10, 108 10, ${R + 4} 32 L ${R + 4} 6 L ${L - 4} 6 Z`}
                  fill={hairStrandLight}
                  fillOpacity="0.32"
                />
                <path
                  d={`M ${L} 37 C 54 21, 98 20, ${R} 36 L ${R} 24 C 96 12, 58 12, ${L} 25 Z`}
                  fill={hairShadowLock}
                  fillOpacity="0.38"
                />
                {/* Sculpted Strand Texture Lines (Fios) */}
                <path
                  d={`M 45 26 C 64 14, 96 14, 115 26 M 42 33 C 62 22, 98 22, 118 33 M 48 39 C 64 31, 94 31, 112 39 M ${
                    L + 3
                  } 44 C ${L + 1} 56, ${L + 1} 68, ${L + 0.8} 77 M ${R - 3} 44 C ${
                    R - 1
                  } 56, ${R - 1} 68, ${R - 0.8} 77`}
                  stroke={hairDeepCrevice}
                  strokeWidth="1.05"
                  strokeOpacity="0.42"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d="M 48 22 C 66 11, 94 11, 112 22 M 45 29 C 64 19, 96 19, 115 29"
                  stroke={hairHighlight}
                  strokeWidth="1"
                  strokeOpacity="0.38"
                  fill="none"
                  strokeLinecap="round"
                />
              </g>
            </g>
          );
        })()}

        {/* 5) ONDULADO LATERAL (Inspired by BitLife Reference Image 4 — Swept S-Waves & Forehead Lock!) */}
        {avatar.hairStyle === 'ondulado' && (() => {
          const d = `M ${L + 0.8} 79.5 C ${L - 1.5} 64, ${L - 3} 49, ${L + 1} 40 C ${
            L - 8
          } 38, ${L - 9} 24, ${L + 2} 18 C 46 8, 58 8, 66 6 C 76 2, 90 4, 102 10 C 114 10, ${
            R + 3
          } 19, ${R - 1} 28 C ${R + 5} 34, ${R + 3} 48, ${R - 0.8} 79.5 C ${R - 2.2} 66, ${
            R - 4.2
          } 52, ${R - 6.5} 40 C 105 36, 93 40, 80 39 C 66 38, 54 34, ${L + 7} 38 C ${
            L + 4.2
          } 52, ${L + 2.2} 66, ${L + 0.8} 79.5 Z`;
          return (
            <g>
              <clipPath id={`${uid}-clip-ondulado`}>
                <path d={d} />
              </clipPath>
              <path
                d={d}
                transform="translate(0, 2.0)"
                fill={skinDeepAO}
                fillOpacity="0.32"
                clipPath={`url(#${uid}-faceClip)`}
              />
              <path d={d} fill={`url(#${uid}-hair3d)`} />
              {/* Layered Sculpted S-Wave Tonal Locks inside Crown (BitLife Image 4 style) */}
              <g clipPath={`url(#${uid}-clip-ondulado)`}>
                <path
                  d={`M ${L - 6} 29 C 48 16, 68 23, 86 15 C 98 10, 112 16, ${R + 4} 26 L ${
                    R + 4
                  } 16 C 108 6, 92 4, 76 10 C 58 16, 44 10, ${L - 6} 20 Z`}
                  fill={hairStrandLight}
                  fillOpacity="0.42"
                />
                <path
                  d={`M ${L - 4} 36 C 50 24, 70 31, 90 23 C 102 18, 114 25, ${R + 2} 35 L ${
                    R + 2
                  } 28 C 110 18, 96 13, 82 19 C 64 26, 48 19, ${L - 4} 30 Z`}
                  fill={hairDeepCrevice}
                  fillOpacity="0.45"
                />
                {/* Sculpted S-Wave Strand Lines */}
                <path
                  d={`M ${L - 2} 25 C 48 13, 68 20, 88 12 C 102 7, 115 14, ${R} 24 M ${
                    L - 2
                  } 32 C 50 20, 72 28, 92 20 C 104 15, 115 22, ${R - 2} 33 M ${L + 2} 37 C 56 28, 76 34, 98 28 M ${
                    L + 2.5
                  } 46 C ${L + 1} 58, ${L + 1} 68, ${L + 0.8} 77 M ${R - 2.5} 44 C ${
                    R - 1
                  } 56, ${R - 1} 68, ${R - 0.8} 77`}
                  stroke={hairDeepCrevice}
                  strokeWidth="1.35"
                  strokeOpacity="0.74"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d={`M ${L} 22 C 50 10, 70 17, 90 9 M ${L} 29 C 52 17, 74 25, 94 17`}
                  stroke={hairHighlight}
                  strokeWidth="1.15"
                  strokeOpacity="0.6"
                  fill="none"
                  strokeLinecap="round"
                />
              </g>
              {/* Overhanging Left Temple Wavy Lock (Signature detail from BitLife Reference Image 4!) */}
              <path
                d={`M ${L + 15} 35 C ${L + 5} 37, ${L + 1} 45, ${L + 5} 53 C ${L + 6} 47, ${
                  L + 10
                } 41, ${L + 19} 37 Z`}
                fill={`url(#${uid}-hair3d)`}
              />
              <path
                d={`M ${L + 16} 36 C ${L + 7} 39, ${L + 3} 45, ${L + 5} 52`}
                stroke={hairHighlight}
                strokeWidth="0.95"
                strokeOpacity="0.55"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          );
        })()}

        {/* 6) CURTO ARREPIADO / SPIKY MESSY CROP (Inspired by BitLife Reference Image 3!) */}
        {avatar.hairStyle === 'curto' && (() => {
          const d = `M ${L + 0.8} 79.5 C ${L - 1.5} 62, ${L - 4} 42, ${L - 2} 28 L ${
            L - 5
          } 25 C ${L} 18, 42 15, 48 14 L 46 9 C 54 8, 62 10, 67 12 L 62 5 C 72 5, 81 9, 86 13 L 84 6 C 93 7, 100 11, 104 15 L 105 10 C 112 12, 118 17, 121 22 L 124 19 C ${
            R + 4
          } 28, ${R + 3} 48, ${R - 0.8} 79.5 C ${R - 2.2} 65, ${R - 4.2} 50, ${
            R - 7
          } 39 C 106 31, 91 31, 80 41.5 C 69 31, 54 31, ${L + 7} 39 C ${L + 4.2} 50, ${
            L + 2.2
          } 65, ${L + 0.8} 79.5 Z`;
          return (
            <g>
              <clipPath id={`${uid}-clip-curto`}>
                <path d={d} />
              </clipPath>
              <path
                d={d}
                transform="translate(0, 2.0)"
                fill={skinDeepAO}
                fillOpacity="0.32"
                clipPath={`url(#${uid}-faceClip)`}
              />
              <path d={d} fill={`url(#${uid}-hair3d)`} />
              {/* Bold Sculpted Multi-Tone Inner Spiky Lock Shapes (BitLife Image 3 style!) */}
              <g clipPath={`url(#${uid}-clip-curto)`}>
                {/* Lighter Sculpted Upper Crown Spikes */}
                <path
                  d="M 42 26 L 52 14 L 58 23 L 68 10 L 78 25 L 86 11 L 96 24 L 106 14 L 116 26 L 116 6 L 42 6 Z"
                  fill={hairStrandLight}
                  fillOpacity="0.46"
                />
                {/* Mid-Shadow Sculpted V-Locks */}
                <path
                  d="M 46 35 L 58 21 L 67 31 L 78 18 L 83 32 L 94 20 L 103 31 L 113 24 L 118 37 L 80 43 Z"
                  fill={hairShadowLock}
                  fillOpacity="0.44"
                />
                {/* Crisp Strand Texture Accent Lines */}
                <path
                  d={`M 48 33 L 58 20 L 66 30 M 69 31 L 78 17 L 83 32 M 86 31 L 95 19 L 103 30 M ${
                    L + 2.5
                  } 44 C ${L + 1} 56, ${L + 1} 68, ${L + 0.8} 77 M ${R - 2.5} 44 C ${
                    R - 1
                  } 56, ${R - 1} 68, ${R - 0.8} 77`}
                  stroke={hairDeepCrevice}
                  strokeWidth="1.2"
                  strokeOpacity="0.7"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M 52 15 L 58 23 M 68 11 L 77 24 M 86 12 L 95 23 M 105 15 L 114 25"
                  stroke={hairHighlight}
                  strokeWidth="1.15"
                  strokeOpacity="0.62"
                  fill="none"
                  strokeLinecap="round"
                />
              </g>
            </g>
          );
        })()}

        {/* 7) CACHEADO DEFINIDO (Inspired by BitLife Reference Image 1 — Sculpted Overlapping Curl Clusters!) */}
        {avatar.hairStyle === 'cacheado' && (() => {
          // Outer & inner curl puffs built from overlapping circles and scalloped paths
          const outerPuffs = [
            { cx: L - 1, cy: 58, r: 7.5 },
            { cx: L - 3, cy: 47, r: 8.5 },
            { cx: L - 1, cy: 35, r: 9.5 },
            { cx: L + 5, cy: 24, r: 10 },
            { cx: 50, cy: 16, r: 10.5 },
            { cx: 64, cy: 12, r: 11 },
            { cx: 80, cy: 10.5, r: 11 },
            { cx: 96, cy: 12, r: 11 },
            { cx: 110, cy: 16, r: 10.5 },
            { cx: R - 5, cy: 24, r: 10 },
            { cx: R + 1, cy: 35, r: 9.5 },
            { cx: R + 3, cy: 47, r: 8.5 },
            { cx: R + 1, cy: 58, r: 7.5 },
          ];
          const midPuffs = [
            { cx: L + 3, cy: 49, r: 7.5 },
            { cx: L + 6, cy: 37, r: 8.5 },
            { cx: 50, cy: 27, r: 9 },
            { cx: 64, cy: 22, r: 9.5 },
            { cx: 80, cy: 20, r: 9.5 },
            { cx: 96, cy: 22, r: 9.5 },
            { cx: 110, cy: 27, r: 9 },
            { cx: R - 6, cy: 37, r: 8.5 },
            { cx: R - 3, cy: 49, r: 7.5 },
          ];
          const frontLinePuffs = [
            { cx: L + 5, cy: 43, r: 6.5 },
            { cx: 49, cy: 35, r: 7 },
            { cx: 60, cy: 31, r: 7.2 },
            { cx: 73, cy: 29.5, r: 7.5 },
            { cx: 87, cy: 29.5, r: 7.5 },
            { cx: 100, cy: 31, r: 7.2 },
            { cx: 111, cy: 35, r: 7 },
            { cx: R - 5, cy: 43, r: 6.5 },
          ];

          // Mask out the face opening below the curly hairline & tapered sideburns
          const hairCoreD = `M ${L + 0.5} 75 C ${L - 5} 52, ${L - 4} 22, 48 11 C 64 4, 96 4, 112 11 C ${
            R + 4
          } 22, ${R + 5} 52, ${R - 0.5} 75 C ${R - 2} 63, ${R - 3.5} 52, ${
            R - 6
          } 44 C 108 33, 94 31, 80 31 C 66 31, 52 33, ${L + 6} 44 C ${L + 3.5} 52, ${
            L + 2
          } 63, ${L + 0.5} 75 Z`;

          return (
            <g>
              {/* Soft Cast Shadow under Curly Hairline */}
              <path
                d={`M ${L + 3} 47 C 50 32, 110 32, ${R - 3} 47 C 110 36, 50 36, ${L + 3} 47 Z`}
                fill={skinDeepAO}
                fillOpacity="0.38"
                filter={`url(#${uid}-micro3d)`}
              />

              {/* Tier 1: Outer Crown Curl Puffs */}
              <g fill={`url(#${uid}-hair3d)`} stroke={hairDeepCrevice} strokeWidth="0.9">
                {outerPuffs.map((p, i) => (
                  <circle key={`op-${i}`} cx={p.cx} cy={p.cy} r={p.r} />
                ))}
              </g>

              {/* Core Volume Fill + Tapered Curly Sideburns */}
              <path d={hairCoreD} fill={`url(#${uid}-hair3d)`} />

              {/* Tier 2: Mid-Crown Sculpted Curl Clusters (BitLife Image 1 layered curl texture!) */}
              <g>
                {midPuffs.map((p, i) => (
                  <g key={`mp-${i}`}>
                    <circle
                      cx={p.cx}
                      cy={p.cy}
                      r={p.r}
                      fill={i % 2 === 0 ? hairMid : hairBase}
                      stroke={hairDeepCrevice}
                      strokeWidth="1.0"
                    />
                    <path
                      d={`M ${p.cx - p.r * 0.58} ${p.cy - p.r * 0.18} A ${p.r * 0.66} ${p.r * 0.66} 0 0 1 ${p.cx + p.r * 0.58} ${p.cy - p.r * 0.18} M ${p.cx - p.r * 0.34} ${p.cy + p.r * 0.34} A ${p.r * 0.42} ${p.r * 0.42} 0 0 0 ${p.cx + p.r * 0.34} ${p.cy + p.r * 0.34}`}
                      stroke={hairHighlight}
                      strokeWidth="1.15"
                      strokeOpacity="0.6"
                      fill="none"
                      strokeLinecap="round"
                    />
                  </g>
                ))}
              </g>

              {/* Tier 3: Front Hairline Curl Clusters */}
              <g>
                {frontLinePuffs.map((p, i) => (
                  <g key={`fp-${i}`}>
                    <circle
                      cx={p.cx}
                      cy={p.cy}
                      r={p.r}
                      fill={hairBase}
                      stroke={hairDeepCrevice}
                      strokeWidth="0.95"
                    />
                    <path
                      d={`M ${p.cx - 3.5} ${p.cy - 1.5} Q ${p.cx} ${p.cy - 4.5}, ${
                        p.cx + 3.5
                      } ${p.cy - 1.5}`}
                      stroke={hairStrandLight}
                      strokeWidth="1.0"
                      strokeOpacity="0.55"
                      fill="none"
                      strokeLinecap="round"
                    />
                  </g>
                ))}
              </g>

            </g>
          );
        })()}

        {/* 8) DREADS / TRANÇAS FRONT CROWN & FOREHEAD LOCK (Inspired by BitLife Reference Image 2!) */}
        {avatar.hairStyle === 'dreads' && (
          <g>
            {/* Base Dark Scalp Root Volume */}
            <path
              d={`M ${L - 4} 58 C ${L - 8} 28, 48 8, 80 8 C 112 8, ${R + 8} 28, ${
                R + 4
              } 58 C ${R - 2} 44, 108 31, 80 31 C 52 31, ${L + 2} 44, ${L - 4} 58 Z`}
              fill={hairDeepCrevice}
            />

            {/* Left Framing Front Dreadlock Tubes */}
            {[0, 1].map((idx) => {
              const xTop = 58 - idx * 12;
              const xSide = L - 2 - idx * 5.5;
              const yBottom = 132 + idx * 4;
              return (
                <g key={`dread-front-l-${idx}`}>
                  <path
                    d={`M ${xTop} 18 C ${xSide + 6} 26, ${xSide} 64, ${xSide + 2} ${yBottom}`}
                    stroke={hairDeepCrevice}
                    strokeWidth="7.8"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d={`M ${xTop} 18 C ${xSide + 6} 26, ${xSide} 64, ${xSide + 2} ${yBottom}`}
                    stroke={`url(#${uid}-hair3d)`}
                    strokeWidth="6.0"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d={`M ${xTop} 18 C ${xSide + 6} 26, ${xSide} 64, ${xSide + 2} ${yBottom}`}
                    stroke={hairHighlight}
                    strokeWidth="1.6"
                    strokeOpacity="0.52"
                    strokeDasharray="2.0 2.6"
                    strokeLinecap="round"
                    fill="none"
                  />
                </g>
              );
            })}

            {/* Right Framing Front Dreadlock Tubes */}
            {[0, 1].map((idx) => {
              const xTop = 102 + idx * 12;
              const xSide = R + 2 + idx * 5.5;
              const yBottom = 132 + idx * 4;
              return (
                <g key={`dread-front-r-${idx}`}>
                  <path
                    d={`M ${xTop} 18 C ${xSide - 6} 26, ${xSide} 64, ${xSide - 2} ${yBottom}`}
                    stroke={hairDeepCrevice}
                    strokeWidth="7.8"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d={`M ${xTop} 18 C ${xSide - 6} 26, ${xSide} 64, ${xSide - 2} ${yBottom}`}
                    stroke={`url(#${uid}-hair3d)`}
                    strokeWidth="6.0"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d={`M ${xTop} 18 C ${xSide - 6} 26, ${xSide} 64, ${xSide - 2} ${yBottom}`}
                    stroke={hairHighlight}
                    strokeWidth="1.6"
                    strokeOpacity="0.52"
                    strokeDasharray="2.0 2.6"
                    strokeLinecap="round"
                    fill="none"
                  />
                </g>
              );
            })}

            {/* Top Crown Interlocking Braided Dread Tubes */}
            {[
              'M 42 22 C 58 10, 82 10, 102 18',
              'M 46 28 C 64 16, 86 16, 110 25',
              'M 52 33 C 70 23, 90 23, 108 33',
            ].map((pathD, i) => (
              <g key={`dread-crown-${i}`}>
                <path
                  d={pathD}
                  stroke={hairDeepCrevice}
                  strokeWidth="7.4"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d={pathD}
                  stroke={`url(#${uid}-hair3d)`}
                  strokeWidth="5.6"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d={pathD}
                  stroke={hairHighlight}
                  strokeWidth="1.5"
                  strokeOpacity="0.55"
                  strokeDasharray="2.0 2.6"
                  strokeLinecap="round"
                  fill="none"
                />
              </g>
            ))}

            {/* Signature Loose Dreadlock Strand Curving Across Forehead (BitLife Image 2 detail!) */}
            <path
              d="M 85 28 C 91 37, 101 44, 105 53"
              stroke={hairDeepCrevice}
              strokeWidth="4.4"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M 85 28 C 91 37, 101 44, 105 53"
              stroke={`url(#${uid}-hair3d)`}
              strokeWidth="3.1"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M 85 28 C 91 37, 101 44, 105 53"
              stroke={hairHighlight}
              strokeWidth="1.0"
              strokeOpacity="0.55"
              strokeDasharray="1.8 2.2"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        )}

        {/* 9) POMPADOUR VOLUMOSO (High Sculpted Mafia Wave + Tapered Sideburns) */}
        {avatar.hairStyle === 'pompadour' && (() => {
          const d = `M ${L + 0.8} 79.5 C ${L - 1.5} 62, ${L - 4} 36, 48 6 C 65 -2, 95 -2, 112 6 C ${
            R + 4
          } 36, ${R + 1.5} 62, ${R - 0.8} 79.5 C ${R - 2.2} 65, ${R - 4.2} 50, ${
            R - 6.5
          } 39 C 102 35, 88 33, 80 34 C 72 33, 58 35, ${L + 6.5} 39 C ${L + 4.2} 50, ${
            L + 2.2
          } 65, ${L + 0.8} 79.5 Z`;
          return (
            <g>
              <clipPath id={`${uid}-clip-pompadour`}>
                <path d={d} />
              </clipPath>
              <path
                d={d}
                transform="translate(0, 2.0)"
                fill={skinDeepAO}
                fillOpacity="0.32"
                clipPath={`url(#${uid}-faceClip)`}
              />
              <path d={d} fill={`url(#${uid}-hair3d)`} />
              <g clipPath={`url(#${uid}-clip-pompadour)`}>
                <path
                  d={`M ${L} 24 C 58 4, 102 4, ${R} 24 L ${R} 2 L ${L} 2 Z`}
                  fill={hairStrandLight}
                  fillOpacity="0.38"
                />
                <path
                  d="M 43 17 C 64 6, 96 6, 117 17"
                  stroke={`url(#${uid}-hairSpec)`}
                  strokeWidth="7"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d={`M 46 34 C 52 17, 62 7, 70 3 M 56 34 C 63 17, 72 7, 78 3 M 68 33 C 74 17, 81 7, 85 3 M 80 33 C 85 17, 90 7, 93 4 M 92 34 C 97 18, 100 9, 102 6 M 104 36 C 108 21, 110 12, 111 9 M ${
                    L + 2.5
                  } 44 C ${L + 1} 56, ${L + 1} 68, ${L + 0.8} 77 M ${R - 2.5} 44 C ${
                    R - 1
                  } 56, ${R - 1} 68, ${R - 0.8} 77`}
                  stroke={hairDeepCrevice}
                  strokeWidth="1.25"
                  strokeOpacity="0.72"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d="M 51 34 C 58 17, 67 7, 74 3 M 62 33 C 69 17, 77 7, 82 3 M 74 33 C 80 17, 86 7, 89 3 M 86 34 C 91 18, 95 8, 98 5 M 98 35 C 103 20, 105 10, 107 7"
                  stroke={hairHighlight}
                  strokeWidth="1.0"
                  strokeOpacity="0.6"
                  fill="none"
                  strokeLinecap="round"
                />
              </g>
            </g>
          );
        })()}

        {/* 10) EXECUTIVO REPARTIDO (Clean Side Parting with Sculpted Swept Locks & Tapered Sideburns) */}
        {avatar.hairStyle === 'executivo' && (() => {
          const d = `M ${L + 0.8} 79.5 C ${L - 1.5} 62, ${L - 4} 35, 50 10 C 66 3, 94 3, 110 10 C ${
            R + 4
          } 35, ${R + 1.5} 62, ${R - 0.8} 79.5 C ${R - 2.2} 65, ${R - 4.2} 50, ${
            R - 6.5
          } 39 C 100 37, 74 36, 55 31 C 50 38, ${L + 8} 41, ${L + 6.5} 43 C ${
            L + 4.2
          } 52, ${L + 2.2} 65, ${L + 0.8} 79.5 Z`;
          return (
            <g>
              <clipPath id={`${uid}-clip-executivo`}>
                <path d={d} />
              </clipPath>
              <path
                d={d}
                transform="translate(0, 2.0)"
                fill={skinDeepAO}
                fillOpacity="0.32"
                clipPath={`url(#${uid}-faceClip)`}
              />
              <path d={d} fill={`url(#${uid}-hair3d)`} />
              <g clipPath={`url(#${uid}-clip-executivo)`}>
                <path
                  d={`M 54 24 C 72 10, 102 10, ${R} 26 L ${R} 6 L 50 6 Z`}
                  fill={hairStrandLight}
                  fillOpacity="0.35"
                />
                <path
                  d="M 55 20 C 74 11, 100 12, 116 23"
                  stroke={`url(#${uid}-hairSpec)`}
                  strokeWidth="6"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d={`M 54 28 C 66 15, 88 10, 112 18 M 55 31 C 70 20, 94 16, 117 25 M 62 34 C 78 26, 100 24, 120 33 M ${
                    L + 2.5
                  } 44 C ${L + 1} 56, ${L + 1} 68, ${L + 0.8} 77 M ${R - 2.5} 44 C ${
                    R - 1
                  } 56, ${R - 1} 68, ${R - 0.8} 77`}
                  stroke={hairDeepCrevice}
                  strokeWidth="1.2"
                  strokeOpacity="0.72"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d="M 55 29.5 C 68 17, 91 13, 115 22 M 58 32.5 C 74 23, 97 20, 119 29"
                  stroke={hairHighlight}
                  strokeWidth="1.0"
                  strokeOpacity="0.6"
                  fill="none"
                  strokeLinecap="round"
                />
                {/* Clean Razor Parting Line */}
                <path
                  d="M 55 31 L 49 16"
                  stroke={skinLit}
                  strokeWidth="1.35"
                  strokeOpacity="0.65"
                  strokeLinecap="round"
                />
              </g>
            </g>
          );
        })()}

        {/* 11) PENTEADO P/ TRÁS / SLICKED BACK, MULLET, COQUE MASCULINO & COQUE */}
        {(avatar.hairStyle === 'slicked' ||
          avatar.hairStyle === 'mullet' ||
          avatar.hairStyle === 'coque_masc' ||
          avatar.hairStyle === 'coque') && (() => {
          const isMullet = avatar.hairStyle === 'mullet';
          const d = `M ${L + 0.8} 79.5 C ${L - 1.5} 62, ${L - 4} 35, 50 9 C 66 3, 94 3, 110 9 C ${
            R + 4
          } 35, ${R + 1.5} 62, ${R - 0.8} 79.5 C ${R - 2.2} 65, ${R - 4.2} 50, ${
            R - 6.5
          } 39 C 100 35, 60 35, ${L + 6.5} 39 C ${L + 4.2} 50, ${L + 2.2} 65, ${
            L + 0.8
          } 79.5 Z`;
          return (
            <g>
              <clipPath id={`${uid}-clip-slicked`}>
                <path d={d} />
              </clipPath>
              <path
                d={d}
                transform="translate(0, 2.0)"
                fill={skinDeepAO}
                fillOpacity="0.32"
                clipPath={`url(#${uid}-faceClip)`}
              />
              <path d={d} fill={`url(#${uid}-hair3d)`} />
              <g clipPath={`url(#${uid}-clip-slicked)`}>
                <path
                  d="M 45 19 Q 80 9, 115 19"
                  stroke={`url(#${uid}-hairSpec)`}
                  strokeWidth="6.2"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d={`M 45 36 C 50 20, 58 10, 66 5 M 55 36 C 61 19, 69 9, 75 5 M 67 35 C 73 19, 78 9, 81 5 M 79 35 C 83 19, 87 9, 89 5 M 91 35 C 95 19, 97 10, 99 6 M 103 36 C 107 21, 108 12, 110 9 M ${
                    L + 2.5
                  } 44 C ${L + 1} 56, ${L + 1} 68, ${L + 0.8} 77 M ${R - 2.5} 44 C ${
                    R - 1
                  } 56, ${R - 1} 68, ${R - 0.8} 77`}
                  stroke={hairDeepCrevice}
                  strokeWidth="1.2"
                  strokeOpacity="0.72"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d="M 50 36 C 56 19, 64 9, 71 5 M 61 35 C 67 19, 74 9, 78 5 M 73 35 C 78 19, 83 9, 85 5 M 85 35 C 89 19, 92 9, 94 5 M 97 36 C 101 20, 103 11, 105 7"
                  stroke={hairHighlight}
                  strokeWidth="1.0"
                  strokeOpacity="0.6"
                  fill="none"
                  strokeLinecap="round"
                />
              </g>
              {/* Mullet 70s Feathered Forehead Side Locks */}
              {isMullet && (
                <g>
                  <path
                    d={`M 60 36 C 50 38, ${L + 4} 44, ${L + 3} 52 C ${L + 5} 45, 52 40, 64 36 Z M 100 36 C 110 38, ${
                      R - 4
                    } 44, ${R - 3} 52 C ${R - 5} 45, 108 40, 96 36 Z`}
                    fill={`url(#${uid}-hair3d)`}
                  />
                </g>
              )}
            </g>
          );
        })()}

        {/* 12) TOPETE QUIFF MODERNO (Sculpted Upturned Front Wave + Tight Tapered Sides) */}
        {avatar.hairStyle === 'topete' && (() => {
          const d = `M ${L + 0.8} 79.5 C ${L - 1.5} 62, ${L - 3} 38, 52 10 C 64 2, 74 -1, 86 2 C 98 5, 106 8, 111 14 C ${
            R + 3
          } 36, ${R + 1.5} 62, ${R - 0.8} 79.5 C ${R - 2.2} 65, ${R - 4.2} 50, ${
            R - 6.5
          } 39 C 102 36, 86 32, 68 35 C 55 37, ${L + 9} 39, ${L + 6.5} 41 C ${
            L + 4.2
          } 51, ${L + 2.2} 65, ${L + 0.8} 79.5 Z`;
          return (
            <g>
              <clipPath id={`${uid}-clip-topete`}>
                <path d={d} />
              </clipPath>
              <path
                d={d}
                transform="translate(0, 2.0)"
                fill={skinDeepAO}
                fillOpacity="0.32"
                clipPath={`url(#${uid}-faceClip)`}
              />
              <path d={d} fill={`url(#${uid}-hair3d)`} />
              <g clipPath={`url(#${uid}-clip-topete)`}>
                <path
                  d="M 54 33 C 58 14, 72 3, 94 5 L 88 26 C 74 22, 62 25, 54 33 Z"
                  fill={hairStrandLight}
                  fillOpacity="0.4"
                />
                <path
                  d={`M 55 35 C 60 18, 72 7, 88 4 M 64 34 C 70 18, 82 8, 97 7 M 75 34 C 82 20, 92 12, 105 11 M 88 35 C 95 24, 103 18, 113 17 M ${
                    L + 2.5
                  } 44 C ${L + 1} 56, ${L + 1} 68, ${L + 0.8} 77 M ${R - 2.5} 44 C ${
                    R - 1
                  } 56, ${R - 1} 68, ${R - 0.8} 77`}
                  stroke={hairDeepCrevice}
                  strokeWidth="1.25"
                  strokeOpacity="0.72"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d="M 59 34 C 65 18, 77 7, 92 5 M 70 34 C 76 19, 87 10, 101 9 M 82 34 C 89 22, 98 15, 109 14"
                  stroke={hairHighlight}
                  strokeWidth="1.05"
                  strokeOpacity="0.62"
                  fill="none"
                  strokeLinecap="round"
                />
              </g>
            </g>
          );
        })()}

        {/* 13) FRANJA / CROP EUROPEU (Textured Forward Layered Fringe) */}
        {avatar.hairStyle === 'franja' && (() => {
          const d = `M ${L + 0.8} 79.5 C ${L - 1.5} 62, ${L - 4} 35, 50 10 C 66 4, 94 4, 110 10 C ${
            R + 4
          } 35, ${R + 1.5} 62, ${R - 0.8} 79.5 C ${R - 2.2} 65, ${R - 4.2} 52, ${
            R - 6
          } 43 L 108 46 L 105 42 L 95 47 L 92 43 L 81 48 L 78 43 L 67 47 L 64 42 L 53 46 L 50 42 L ${
            L + 6
          } 44 C ${L + 4.2} 52, ${L + 2.2} 65, ${L + 0.8} 79.5 Z`;
          return (
            <g>
              <clipPath id={`${uid}-clip-franja`}>
                <path d={d} />
              </clipPath>
              <path
                d={d}
                transform="translate(0, 2.0)"
                fill={skinDeepAO}
                fillOpacity="0.32"
                clipPath={`url(#${uid}-faceClip)`}
              />
              <path d={d} fill={`url(#${uid}-hair3d)`} />
              <g clipPath={`url(#${uid}-clip-franja)`}>
                <path
                  d={`M ${L} 28 C 56 14, 104 14, ${R} 28 L ${R} 6 L ${L} 6 Z`}
                  fill={hairStrandLight}
                  fillOpacity="0.36"
                />
                <path
                  d={`M 60 12 C 52 21, 46 34, 45 45 M 68 10 C 62 21, 56 35, 55 46 M 76 9 C 72 21, 68 36, 67 47 M 84 9 C 83 21, 81 36, 81 48 M 92 10 C 94 21, 95 36, 95 47 M 100 12 C 105 22, 108 35, 108 46 M ${
                    L + 2.5
                  } 46 C ${L + 1} 58, ${L + 1} 68, ${L + 0.8} 77 M ${R - 2.5} 46 C ${
                    R - 1
                  } 58, ${R - 1} 68, ${R - 0.8} 77`}
                  stroke={hairDeepCrevice}
                  strokeWidth="1.2"
                  strokeOpacity="0.72"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d="M 64 11 C 57 21, 51 35, 50 45 M 72 10 C 67 21, 62 36, 61 46 M 80 9 C 78 21, 75 36, 75 47 M 88 10 C 89 21, 88 36, 88 47 M 96 11 C 100 22, 102 35, 102 46"
                  stroke={hairHighlight}
                  strokeWidth="1.0"
                  strokeOpacity="0.6"
                  fill="none"
                  strokeLinecap="round"
                />
              </g>
            </g>
          );
        })()}

        {/* 14) AFRO / BLACK POWER (Symmetrical 3D Rounded Cloud with Layered Coiled Clusters) */}
        {avatar.hairStyle === 'afro' && (() => {
          const d = `M ${L + 0.5} 75 C ${L - 10} 48, 21 18, 46 5 C 65 -3, 95 -3, 114 5 C 139 18, ${
            R + 10
          } 48, ${R - 0.5} 75 C ${R - 2} 62, ${R - 4} 46, ${R - 7} 37 C 98 33, 62 33, ${
            L + 7
          } 37 C ${L + 4} 46, ${L + 2} 62, ${L + 0.5} 75 Z`;
          return (
            <g>
              <clipPath id={`${uid}-clip-afro`}>
                <path d={d} />
              </clipPath>
              <path
                d={d}
                transform="translate(0, 2.0)"
                fill={skinDeepAO}
                fillOpacity="0.32"
                clipPath={`url(#${uid}-faceClip)`}
              />
              <path d={d} fill={`url(#${uid}-hair3d)`} />
              <g clipPath={`url(#${uid}-clip-afro)`} fill="none" strokeLinecap="round">
                <path
                  d="M 38 17 C 62 5, 98 5, 122 17"
                  stroke={`url(#${uid}-hairSpec)`}
                  strokeWidth="7"
                />
                <path
                  d="M 32 46 Q 36 39, 41 44 Q 46 49, 42 54 M 34 32 Q 39 25, 45 30 Q 50 35, 45 40 M 42 19 Q 48 12, 54 18 Q 59 24, 53 29 M 54 11 Q 61 5, 67 11 Q 72 17, 65 22 M 69 8 Q 76 2, 82 8 Q 87 14, 80 19 M 84 9 Q 91 3, 97 9 Q 102 15, 95 20 M 99 13 Q 106 8, 111 14 Q 116 20, 109 25 M 111 22 Q 118 17, 122 24 Q 126 31, 119 35 M 117 35 Q 124 31, 127 38 Q 129 45, 122 49 M 49 28 Q 56 22, 62 28 Q 67 34, 60 38 M 65 25 Q 72 19, 78 25 Q 83 31, 76 35 M 81 25 Q 88 19, 94 25 Q 99 31, 92 35 M 97 28 Q 104 22, 110 28 Q 115 34, 108 38"
                  stroke={hairDeepCrevice}
                  strokeWidth="1.35"
                  strokeOpacity="0.78"
                />
                <path
                  d="M 35 30 Q 40 24, 46 29 M 44 17 Q 50 11, 56 17 M 56 9 Q 63 4, 69 10 M 71 6 Q 78 1, 84 7 M 86 7 Q 93 2, 99 8 M 101 11 Q 108 7, 113 13 M 113 20 Q 120 16, 123 23 M 51 26 Q 58 21, 64 27 M 67 23 Q 74 18, 80 24 M 83 23 Q 90 18, 96 24 M 99 26 Q 106 21, 112 27"
                  stroke={hairHighlight}
                  strokeWidth="1.1"
                  strokeOpacity="0.65"
                />
              </g>
            </g>
          );
        })()}

        {/* 15) MÉDIO REPARTIDO / CURTAIN & FEMALE FRONT LAYERS (Clean Center Part with zero forehead smudge!) */}
        {(avatar.hairStyle === 'liso' ||
          avatar.hairStyle === 'longo' ||
          avatar.hairStyle === 'chanel') && (() => {
          const d = `M ${L + 0.8} 79.5 C ${L - 3} 52, ${L - 4} 22, 51 9 C 67 3, 93 3, 109 9 C ${
            R + 4
          } 22, ${R + 3} 52, ${R - 0.8} 79.5 C ${R - 2.2} 65, ${R - 3.5} 48, 103 42 C 91 39, 83 34, 80 29 C 77 34, 69 39, 57 42 C ${
            L + 3.5
          } 48, ${L + 2.2} 65, ${L + 0.8} 79.5 Z`;
          return (
            <g>
              <clipPath id={`${uid}-clip-liso`}>
                <path d={d} />
              </clipPath>
              <path
                d={d}
                transform="translate(0, 2.0)"
                fill={skinDeepAO}
                fillOpacity="0.32"
                clipPath={`url(#${uid}-faceClip)`}
              />
              <path d={d} fill={`url(#${uid}-hair3d)`} />
              <g clipPath={`url(#${uid}-clip-liso)`}>
                <path
                  d={`M ${L} 28 C 52 12, 74 12, 80 24 C 86 12, 108 12, ${R} 28 L ${R} 6 L ${L} 6 Z`}
                  fill={hairStrandLight}
                  fillOpacity="0.36"
                />
                <path
                  d={`M 80 12 C 66 14, 48 25, ${L + 1} 52 M 79 17 C 67 22, 52 32, ${
                    L + 3
                  } 60 M 78 22 C 69 29, 58 36, 48 44 M 80 12 C 94 14, 112 25, ${
                    R - 1
                  } 52 M 81 17 C 93 22, 108 32, ${R - 3} 60 M 82 22 C 91 29, 102 36, 112 44`}
                  stroke={hairDeepCrevice}
                  strokeWidth="1.2"
                  strokeOpacity="0.72"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d={`M 79 14 C 65 18, 49 28, ${L + 2} 55 M 78 19 C 68 25, 55 34, 45 45 M 81 14 C 95 18, 111 28, ${
                    R - 2
                  } 55 M 82 19 C 92 25, 105 34, 115 45`}
                  stroke={hairHighlight}
                  strokeWidth="1.0"
                  strokeOpacity="0.6"
                  fill="none"
                  strokeLinecap="round"
                />
              </g>
            </g>
          );
        })()}

        {/* 16) CORTE MILITAR / FLAT-TOP CREW CUT */}
        {avatar.hairStyle === 'militar' && (() => {
          const d = `M ${L + 0.8} 77 C ${L - 1} 54, ${L - 1} 23, 50 13 C 65 9, 95 9, 110 13 C ${
            R + 1
          } 23, ${R + 1} 54, ${R - 0.8} 77 C ${R - 2} 63, ${R - 3.8} 48, ${
            R - 7
          } 38 C 98 35, 62 35, ${L + 7} 38 C ${L + 3.8} 48, ${L + 2} 63, ${L + 0.8} 77 Z`;
          return (
            <g>
              <clipPath id={`${uid}-clip-militar`}>
                <path d={d} />
              </clipPath>
              <path
                d={d}
                transform="translate(0, 1.8)"
                fill={skinDeepAO}
                fillOpacity="0.3"
                clipPath={`url(#${uid}-faceClip)`}
              />
              <path d={d} fill={`url(#${uid}-hair3d)`} />
              <g clipPath={`url(#${uid}-clip-militar)`}>
                <path
                  d="M 48 21 Q 80 15, 112 21"
                  stroke={`url(#${uid}-hairSpec)`}
                  strokeWidth="4.5"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d="M 46 36 L 49 16 M 54 35 L 57 14 M 62 35 L 64 13 M 70 35 L 72 12 M 78 35 L 79 12 M 86 35 L 86 12 M 94 35 L 93 13 M 102 35 L 100 14 M 110 36 L 107 16"
                  stroke={hairDeepCrevice}
                  strokeWidth="1.15"
                  strokeOpacity="0.7"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d="M 50 35 L 53 15 M 58 35 L 60 13 M 66 35 L 68 12 M 74 35 L 75 12 M 82 35 L 82 12 M 90 35 L 89 13 M 98 35 L 96 14 M 106 35 L 103 15"
                  stroke={hairHighlight}
                  strokeWidth="0.95"
                  strokeOpacity="0.58"
                  fill="none"
                  strokeLinecap="round"
                />
              </g>
            </g>
          );
        })()}
      </g>}

      {/* ACABAMENTO ESCULPIDO: luz suave e simétrica, sombras apenas nas
          bordas do rosto e sob as estruturas — sem faixas duras nem linhas
          fixas sobre o cabelo (os fios vivem dentro de cada corte). */}
      <g data-testid="avatar-sculpted-finish" pointerEvents="none">
        <g clipPath={`url(#${uid}-faceClip)`}>
          {/* Luz principal difusa, centrada um pouco à esquerda */}
          <ellipse cx="66" cy="56" rx="38" ry="46" fill={`url(#${uid}-specGlow)`} opacity="0.34" filter={`url(#${uid}-soft3d)`} />
          {/* Sombra de contorno só nas bordas laterais, igual dos dois lados */}
          <ellipse cx={L - 2} cy="84" rx="10" ry="46" fill={skinShadow} fillOpacity="0.16" filter={`url(#${uid}-soft3d)`} />
          <ellipse cx={R + 2} cy="84" rx="10" ry="46" fill={skinShadow} fillOpacity="0.2" filter={`url(#${uid}-soft3d)`} />
          {/* Sombra macia sob a linha do cabelo, colada na testa */}
          {!isBaby && avatar.hairStyle !== 'careca' && avatar.hairStyle !== 'calvo' && avatar.hairStyle !== 'raspado' && (
            <path d={`M ${L + 6} 42 Q 80 30, ${R - 6} 42 L ${R - 6} 47 Q 80 35, ${L + 6} 47 Z`} fill={skinShadow} fillOpacity="0.07" filter={`url(#${uid}-soft3d)`} />
          )}
          {/* Órbitas: sombra leve sob a sobrancelha */}
          <ellipse cx="55.5" cy="67" rx="12" ry="4.5" fill={skinShadow} fillOpacity="0.1" filter={`url(#${uid}-soft3d)`} />
          <ellipse cx="104.5" cy="67" rx="12" ry="4.5" fill={skinShadow} fillOpacity="0.1" filter={`url(#${uid}-soft3d)`} />
          {/* Maçãs do rosto: volume e calor da pele */}
          <ellipse cx={leftCheekCenter} cy="94" rx="14" ry="10" fill={`url(#${uid}-cheekSSS)`} opacity="0.55" />
          <ellipse cx={rightCheekCenter} cy="94" rx="14" ry="10" fill={`url(#${uid}-cheekSSS)`} opacity="0.55" />
          {/* Queixo: luz discreta, sem faixa de sombra na mandíbula */}
          <ellipse cx="80" cy={metrics.chinY - 7} rx="10" ry="5" fill={`url(#${uid}-specGlow)`} opacity="0.36" />
          {/* Lábio inferior: brilho úmido discreto (não no bebê, que tem boca própria) */}
          {!isBaby && (
            <ellipse cx="80" cy="117.5" rx="7.5" ry="1.8" fill="#FFFFFF" fillOpacity={isFemale ? 0.24 : 0.14} filter={`url(#${uid}-micro3d)`} />
          )}
        </g>
      </g>
    </>
  );
};

export const AvatarPortrait: React.FC<AvatarPortraitProps> = ({
  avatar: rawAvatar,
  age,
  gender,
  imprisoned = false,
  alive = true,
  happiness,
  health,
  isSick = false,
  size = 88,
  className = '',
  transparentBg = false,
}) => {
  const reactId = useId().replace(/:/g, '');
  const uid = `av3d_${reactId}`;
  const avatar: AvatarConfig = { ...DEFAULT_AVATAR, ...(rawAvatar || {}) };
  const expression = resolvePortraitExpression(happiness, health, isSick);
  const effectiveGender = gender || avatar.gender || 'M';
  const isFemale = effectiveGender === 'F';

  const ageTier = getEffectiveAgeTier(age, avatar.agingLevel || 'auto');
  const isBaby = ageTier === 'baby';
  const isChild = ageTier === 'child';
  const isPreTeen = ageTier === 'preteen';
  const isTeen = ageTier === 'teen';

  // Miniature body & head stature scaling anchored at bottom center (80, 160)
  const stageScale = isBaby
    ? 0.76
    : isChild
    ? 0.8
    : isPreTeen
    ? 0.88
    : isTeen
    ? 0.94
    : 1.0;
  const stageTx = Number((80 * (1 - stageScale)).toFixed(2));
  const stageTy = Number((160 * (1 - stageScale)).toFixed(2));

  const bgBase = avatar.bgTone || '#16171E';
  const bgCenter = shiftColor(bgBase, 18, 20, 26);
  const bgEdge = shiftColor(bgBase, -12, -12, -14);

  // 3D Neck Skin Palette (Matched to Head Skin)
  const baseSkin = normalizeAvatarSkinTone(avatar.skinTone);
  const skinLit = shiftColor(baseSkin, 14, 10, 6);
  const skinSSS = shiftColor(baseSkin, 10, -16, -20);
  const skinSide = shiftColor(baseSkin, -28, -34, -36);
  const skinShadow = shiftColor(baseSkin, -56, -60, -60);
  const skinDeepAO = shiftColor(baseSkin, -88, -90, -88);

  const FEMALE_OUTFIT_IDS: AvatarConfig['outfit'][] = AVATAR_OUTFITS_FEMALE.map((o) => o.id);

  const resolveFemaleOutfit = (raw: AvatarConfig['outfit'] | undefined): AvatarConfig['outfit'] => {
    if (raw === 'neutro' || raw === 'prisao') return raw;
    if (raw && FEMALE_OUTFIT_IDS.includes(raw)) return raw;
    const legacyMap: Partial<Record<AvatarConfig['outfit'], AvatarConfig['outfit']>> = {
      casual: 'cardiga_lavanda',
      polo: 'blusa_perola',
      jaqueta_jeans: 'blusa_perola',
      blazer: 'tailleur_vinho',
      colete_social: 'tailleur_vinho',
      terno: 'vestido_esmeralda',
      sobretudo: 'vestido',
      gala: 'vestido_azul_noite',
      terno_seda: 'vestido_dourado',
    };
    return (raw && legacyMap[raw]) || 'vestido';
  };

  const babyOutfitYear: 1 | 2 | 3 = age <= 1 ? 1 : age === 2 ? 2 : 3;

  const effectiveOutfit:
    | AvatarConfig['outfit']
    | 'bebe'
    | 'crianca'
    | 'preadolescente'
    | 'adolescente' = imprisoned
    ? 'prisao'
    : isBaby
    ? 'bebe'
    : isChild
    ? 'crianca'
    : isPreTeen
    ? 'preadolescente'
    : isTeen && age < 17
    ? 'adolescente'
    : isFemale
    ? resolveFemaleOutfit(avatar.outfit)
    : avatar.outfit || 'neutro';

  const neckPathD = isBaby
    ? 'M 66.5 103 C 66.5 110, 65 116, 60 123 L 100 123 C 95 116, 93.5 110, 93.5 103 Z'
    : isChild
    ? 'M 64 104 C 64 115, 61.5 125, 54 134 L 106 134 C 98.5 125, 96 115, 96 104 Z'
    : isPreTeen
    ? 'M 62.5 103 C 62.5 116, 59.5 127, 51.5 135 L 108.5 135 C 100.5 127, 97.5 116, 97.5 103 Z'
    : isFemale
    ? 'M 64.5 102 C 64.5 117, 61 128, 53 136 L 107 136 C 99 128, 95.5 117, 95.5 102 Z'
    : 'M 61 102 C 61 117, 58 128, 49 136 L 111 136 C 102 128, 99 117, 99 102 Z';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 160 160"
      data-expression={expression}
      className={`${
        transparentBg ? '' : 'rounded-xl border border-white/12 shadow-inner '
      }shrink-0 overflow-hidden ${className}`}
      role="img"
      aria-label="Retrato tridimensional estilizado do personagem"
    >
      <defs>
        <radialGradient id={`${uid}-studioBg`} cx="50%" cy="42%" r="68%">
          <stop offset="0%" stopColor={bgCenter} />
          <stop offset="68%" stopColor={bgBase} />
          <stop offset="100%" stopColor={bgEdge} />
        </radialGradient>
        <radialGradient id={`${uid}-backRim`} cx="50%" cy="44%" r="48%">
          <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.14" />
          <stop offset="65%" stopColor="#93C5FD" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>

        {/* 3D Cylindrical Neck Shading */}
        <linearGradient id={`${uid}-neck3d`} x1="0%" y1="30%" x2="100%" y2="55%">
          <stop offset="0%" stopColor={skinSide} />
          <stop offset="28%" stopColor={skinLit} />
          <stop offset="60%" stopColor={baseSkin} />
          <stop offset="84%" stopColor={skinSSS} />
          <stop offset="100%" stopColor={skinShadow} />
        </linearGradient>

        {/* 3D Suit / Fabric Gradients */}
        <linearGradient id={`${uid}-suitDark`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#2A2D3A" />
          <stop offset="45%" stopColor="#1A1C24" />
          <stop offset="100%" stopColor="#0C0D12" />
        </linearGradient>
        <linearGradient id={`${uid}-coat3d`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#2B241F" />
          <stop offset="50%" stopColor="#1A1512" />
          <stop offset="100%" stopColor="#0D0A09" />
        </linearGradient>
        <linearGradient id={`${uid}-tux3d`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#23232B" />
          <stop offset="45%" stopColor="#131318" />
          <stop offset="100%" stopColor="#08080B" />
        </linearGradient>
        <linearGradient id={`${uid}-blazer3d`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#273248" />
          <stop offset="50%" stopColor="#182030" />
          <stop offset="100%" stopColor="#0D121C" />
        </linearGradient>
        <linearGradient id={`${uid}-casual3d`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#3B271E" />
          <stop offset="50%" stopColor="#241711" />
          <stop offset="100%" stopColor="#140C09" />
        </linearGradient>
        <linearGradient id={`${uid}-prison3d`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#EA580C" />
          <stop offset="55%" stopColor="#C2410C" />
          <stop offset="100%" stopColor="#7C2D12" />
        </linearGradient>
        <linearGradient id={`${uid}-dress3d`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#991B1B" />
          <stop offset="55%" stopColor="#6B1111" />
          <stop offset="100%" stopColor="#3B0707" />
        </linearGradient>
        <linearGradient id={`${uid}-shirt3d`} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#FAF8F5" />
          <stop offset="65%" stopColor="#E2DFD7" />
          <stop offset="100%" stopColor="#B8B3A8" />
        </linearGradient>
        <linearGradient id={`${uid}-tie3d`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#B91C1C" />
          <stop offset="50%" stopColor="#881313" />
          <stop offset="100%" stopColor="#4C0808" />
        </linearGradient>
        <linearGradient id={`${uid}-neutralTee3d`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#464B58" />
          <stop offset="52%" stopColor="#2F333E" />
          <stop offset="100%" stopColor="#1B1E26" />
        </linearGradient>
        <linearGradient id={`${uid}-dressEmerald3d`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="55%" stopColor="#047857" />
          <stop offset="100%" stopColor="#064E3B" />
        </linearGradient>
        <linearGradient id={`${uid}-dressSapphire3d`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="55%" stopColor="#1D4ED8" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
        <linearGradient id={`${uid}-blousePearl3d`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#FFF7ED" />
          <stop offset="55%" stopColor="#F3E8D8" />
          <stop offset="100%" stopColor="#D6C2AA" />
        </linearGradient>
        <linearGradient id={`${uid}-tailleurWine3d`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#9D174D" />
          <stop offset="55%" stopColor="#6D1237" />
          <stop offset="100%" stopColor="#450A22" />
        </linearGradient>
        <linearGradient id={`${uid}-cardiganLav3d`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#A78BFA" />
          <stop offset="55%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#4C1D95" />
        </linearGradient>
        <linearGradient id={`${uid}-dressGold3d`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="52%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#926C15" />
        </linearGradient>
        <linearGradient id={`${uid}-babyRomper3d`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor={isFemale ? '#FDA4AF' : '#7DD3FC'} />
          <stop offset="55%" stopColor={isFemale ? '#F43F5E' : '#0284C7'} />
          <stop offset="100%" stopColor={isFemale ? '#9F1239' : '#075985'} />
        </linearGradient>
        <linearGradient id={`${uid}-babyOveralls3d`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor={isFemale ? '#FB7185' : '#3B82F6'} />
          <stop offset="55%" stopColor={isFemale ? '#BE123C' : '#1D4ED8'} />
          <stop offset="100%" stopColor={isFemale ? '#881337' : '#1E3A8A'} />
        </linearGradient>
        <linearGradient id={`${uid}-babySweater3d`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor={isFemale ? '#C084FC' : '#34D399'} />
          <stop offset="55%" stopColor={isFemale ? '#9333EA' : '#059669'} />
          <stop offset="100%" stopColor={isFemale ? '#581C87' : '#065F46'} />
        </linearGradient>
        <linearGradient id={`${uid}-childShirt3d`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor={isFemale ? '#F472B6' : '#38BDF8'} />
          <stop offset="52%" stopColor={isFemale ? '#DB2777' : '#0284C7'} />
          <stop offset="100%" stopColor={isFemale ? '#831843' : '#075985'} />
        </linearGradient>
        <linearGradient id={`${uid}-preteenHoodie3d`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor={isFemale ? '#A78BFA' : '#10B981'} />
          <stop offset="52%" stopColor={isFemale ? '#7C3AED' : '#047857'} />
          <stop offset="100%" stopColor={isFemale ? '#4C1D95' : '#064E3B'} />
        </linearGradient>
        <filter id={`${uid}-bodyBlur`} x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="2.4" />
        </filter>
        <clipPath id={`${uid}-torsoClip`}><path d="M 8 162 C 12 136, 34 122, 58 118 L 102 118 C 126 122, 148 136, 152 162 Z" /></clipPath>
        <radialGradient id={`${uid}-vignette`} cx="50%" cy="44%" r="72%">
          <stop offset="62%" stopColor="#000000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.34" />
        </radialGradient>
        <linearGradient id={`${uid}-teenJacket3d`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor={isFemale ? '#9D174D' : '#334155'} />
          <stop offset="50%" stopColor={isFemale ? '#6D1237' : '#1E293B'} />
          <stop offset="100%" stopColor={isFemale ? '#3F0A20' : '#0F172A'} />
        </linearGradient>
      </defs>

      {/* Neutral Discreet 3D Studio Backdrop */}
      {!transparentBg && (
        <>
          <rect width="160" height="160" fill={`url(#${uid}-studioBg)`} />
          <circle cx="80" cy="70" r="64" fill={`url(#${uid}-backRim)`} />
        </>
      )}

      {/* AGE-PROPORTIONED MINIATURE & LIFE-STAGE GROUP */}
      <g
        data-testid="avatar-stage-group"
        data-age-tier={ageTier}
        data-stage-scale={stageScale}
        transform={`translate(${stageTx}, ${stageTy}) scale(${stageScale})`}
      >
        {/* 3D NECK, SHOULDERS & VESTIMENTA (OUTFIT) LAYER */}
        <g>
          {/* 3D Sculpted Neck & Trapezius Base */}
          <path d={neckPathD} fill={`url(#${uid}-neck3d)`} />
          {/* Sternocleidomastoid & Throat Subtle 3D Tendon Shading */}
          {!isBaby && !isChild && (
            <path
              d="M 65 114 Q 72 128, 75 137 M 95 114 Q 88 128, 85 137"
              stroke={skinShadow}
              strokeWidth="1.2"
              strokeOpacity="0.32"
              fill="none"
              strokeLinecap="round"
            />
          )}
          {/* Deep Head/Chin Cast Shadow onto Upper Neck */}
          <ellipse
            cx="80"
            cy={isBaby ? 112 : 115}
            rx={isBaby ? 14.5 : isChild ? 18 : isFemale ? 18.5 : 21}
            ry={isBaby ? 6 : 8.5}
            fill={skinDeepAO}
            fillOpacity="0.34"
            filter={`url(#${uid}-bodyBlur)`}
          />

          {/* OUTFIT 0A: ROUPINHAS DE BEBÊ (1-3 anos — troca automaticamente 1 vez por ano!) */}
          {effectiveOutfit === 'bebe' && (
            <g data-testid="avatar-baby-outfit" data-baby-outfit-year={babyOutfitYear}>
              {babyOutfitYear === 1 && (
                /* Ano 1: Macacão fofo de recém-nascido com golinha arredondada e estrelinha bordada */
                <g>
                  <path
                    d="M 35 162 C 37 136, 48 122, 63 118 L 97 118 C 112 122, 123 136, 125 162 Z"
                    fill={`url(#${uid}-babyRomper3d)`}
                    stroke="#0F172A"
                    strokeOpacity="0.45"
                    strokeWidth="0.9"
                  />
                  {/* Gola Peter-Pan arredondada bem ajustada ao pescoço */}
                  <path
                    d="M 60 118 C 61 129, 71 131, 80 125 C 89 131, 99 129, 100 118 C 93 122, 86 123, 80 123 C 74 123, 67 122, 60 118 Z"
                    fill={`url(#${uid}-shirt3d)`}
                    stroke="#CBD5E1"
                    strokeWidth="0.9"
                  />
                  {/* Botões frontais do macacão */}
                  <circle cx="80" cy="136" r="2.1" fill="#FEF3C7" stroke="#D4AF37" strokeWidth="0.7" />
                  <circle cx="80" cy="147" r="2.1" fill="#FEF3C7" stroke="#D4AF37" strokeWidth="0.7" />
                  {/* Pequeno bolso com bordado */}
                  <path
                    d="M 94 139 L 106 139 L 106 149 C 106 152, 94 152, 94 149 Z"
                    fill="#FFFFFF"
                    fillOpacity="0.22"
                    stroke="#FFFFFF"
                    strokeOpacity="0.45"
                    strokeWidth="0.8"
                  />
                  <circle cx="100" cy="145" r="2.2" fill="#FDE68A" />
                </g>
              )}

              {babyOutfitYear === 2 && (
                /* Ano 2: Blusinha creme listrada + Jardineira infantil com alças e botões dourados */
                <g>
                  {/* Blusinha creme de manga comprida */}
                  <path
                    d="M 34 162 C 36 135, 48 122, 63 118 L 97 118 C 112 122, 124 135, 126 162 Z"
                    fill={`url(#${uid}-shirt3d)`}
                    stroke="#94A3B8"
                    strokeWidth="0.8"
                  />
                  {/* Listras suaves nas mangas */}
                  <path
                    d="M 38 142 L 122 142 M 36 152 L 124 152"
                    stroke={isFemale ? '#FDA4AF' : '#93C5FD'}
                    strokeWidth="2.4"
                    strokeOpacity="0.55"
                  />
                  {/* Gola redonda */}
                  <path
                    d="M 62 118 C 70 126, 90 126, 98 118"
                    fill="none"
                    stroke="#CBD5E1"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  {/* Alças + Peitoral da Jardineira */}
                  <path
                    d="M 55 121 L 63 121 L 65 137 L 95 137 L 97 121 L 105 121 L 109 162 L 51 162 Z"
                    fill={`url(#${uid}-babyOveralls3d)`}
                    stroke="#0F172A"
                    strokeOpacity="0.4"
                    strokeWidth="0.9"
                  />
                  {/* Botões dourados das alças */}
                  <circle cx="60" cy="138" r="2.6" fill="#FDE68A" stroke="#B45309" strokeWidth="0.7" />
                  <circle cx="100" cy="138" r="2.6" fill="#FDE68A" stroke="#B45309" strokeWidth="0.7" />
                  {/* Bolso central */}
                  <rect
                    x="70"
                    y="144"
                    width="20"
                    height="12"
                    rx="3"
                    fill="#000000"
                    fillOpacity="0.14"
                    stroke="#FDE68A"
                    strokeOpacity="0.55"
                    strokeWidth="0.8"
                  />
                </g>
              )}

              {babyOutfitYear === 3 && (
                /* Ano 3: Suéter de passeio infantil com gola polo / golinha boneca e detalhe clássico */
                <g>
                  <path
                    d="M 33 162 C 35 135, 47 121, 63 118 L 97 118 C 113 121, 125 135, 127 162 Z"
                    fill={`url(#${uid}-babySweater3d)`}
                    stroke="#0F172A"
                    strokeOpacity="0.45"
                    strokeWidth="0.9"
                  />
                  {/* Faixa frontal delicada de tricô */}
                  <path
                    d="M 40 144 Q 80 149, 120 144"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeOpacity="0.35"
                    strokeWidth="2.5"
                    strokeDasharray="3 2.5"
                  />
                  {/* Gola branca bem ajustada */}
                  <path
                    d="M 61 118 L 72 130 L 80 124 L 88 130 L 99 118 C 91 122, 69 122, 61 118 Z"
                    fill={`url(#${uid}-shirt3d)`}
                    stroke="#CBD5E1"
                    strokeWidth="0.85"
                  />
                  {isFemale ? (
                    /* Lacinho delicado na gola */
                    <g>
                      <path d="M 80 126 L 73 123 L 74 130 Z M 80 126 L 87 123 L 86 130 Z" fill="#F472B6" />
                      <circle cx="80" cy="126.5" r="2" fill="#FCE7F3" />
                    </g>
                  ) : (
                    /* Carcela com 2 botões do suéter polo */
                    <g>
                      <line x1="80" y1="125" x2="80" y2="142" stroke="#064E3B" strokeWidth="1.2" />
                      <circle cx="80" cy="132" r="1.7" fill="#FEF3C7" />
                      <circle cx="80" cy="139" r="1.7" fill="#FEF3C7" />
                    </g>
                  )}
                </g>
              )}
            </g>
          )}

          {/* OUTFIT 0E: ROUPA NEUTRA INICIAL (Criação de personagem / antes dos 17 anos) */}
          {effectiveOutfit === 'neutro' && (
            <g data-testid="avatar-neutral-outfit">
              <path
                d={
                  isFemale
                    ? 'M 18 162 C 21 141, 38 131, 59 128 L 101 128 C 122 131, 139 141, 142 162 Z'
                    : 'M 10 162 C 12 139, 32 130, 58 127 L 102 127 C 128 130, 148 139, 150 162 Z'
                }
                fill={`url(#${uid}-neutralTee3d)`}
                stroke="#0F1117"
                strokeWidth="0.95"
              />
              {/* Gola careca canelada neutra */}
              <path
                d="M 57 127 C 66 138, 94 138, 103 127 C 98 135, 90 140, 80 140 C 70 140, 62 135, 57 127 Z"
                fill="#525866"
                stroke="#272A34"
                strokeWidth="0.9"
              />
              {/* Sutis costuras de ombro */}
              <path
                d="M 46 134 C 38 142, 34 152, 32 162 M 114 134 C 122 142, 126 152, 128 162"
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity="0.1"
                strokeWidth="1.1"
              />
            </g>
          )}

          {/* OUTFIT 0B: CAMISETA INFANTIL COM GOLA LISTRADA (Criança 4-8 anos) */}
          {effectiveOutfit === 'crianca' && (
            <g data-testid="avatar-child-outfit">
              <path
                d="M 22 162 C 24 142, 40 132, 60 128 L 100 128 C 120 132, 136 142, 138 162 Z"
                fill={`url(#${uid}-childShirt3d)`}
                stroke="#082F49"
                strokeWidth="0.9"
              />
              {/* Striped Cheerful Chest Band */}
              <path
                d="M 27 148 Q 80 153, 133 148 L 135 154 Q 80 159, 25 154 Z"
                fill="#FDE047"
                fillOpacity="0.88"
              />
              {/* 3D Ribbed Crew-Neck Child Collar */}
              <path
                d="M 58 127 C 68 138, 92 138, 102 127 C 98 134, 90 139, 80 139 C 70 139, 62 134, 58 127 Z"
                fill={`url(#${uid}-shirt3d)`}
                stroke="#0284C7"
                strokeWidth="1.0"
              />
            </g>
          )}

          {/* OUTFIT 0C: MOLETOM JUVENIL 3D (Pré-adolescente 9-13 anos) */}
          {effectiveOutfit === 'preadolescente' && (
            <g data-testid="avatar-preteen-outfit">
              <path
                d="M 16 162 C 18 140, 36 130, 58 127 L 102 127 C 124 130, 142 140, 144 162 Z"
                fill={`url(#${uid}-preteenHoodie3d)`}
                stroke="#022C22"
                strokeWidth="0.95"
              />
              {/* Inner White Crew Tee Under Hoodie */}
              <path
                d="M 61 127 C 72 135, 88 135, 99 127 L 91 143 L 69 143 Z"
                fill={`url(#${uid}-shirt3d)`}
              />
              {/* 3D Sculpted Hoodie Collar Fold */}
              <path
                d="M 52 126 C 46 135, 58 145, 74 146 L 71 134 C 63 132, 57 129, 52 126 Z M 108 126 C 114 135, 102 145, 86 146 L 89 134 C 97 132, 103 129, 108 126 Z"
                fill="#065F46"
                stroke="#10B981"
                strokeWidth="0.8"
              />
              {/* Hoodie Drawstrings */}
              <path
                d="M 73 143 L 72 157 M 87 143 L 88 157"
                stroke="#F8FAFC"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* OUTFIT 0D: JAQUETA COLEGIAL JOVEM 3D (Adolescente 14-17 anos) */}
          {effectiveOutfit === 'adolescente' && (
            <g data-testid="avatar-teen-outfit">
              <path
                d="M 12 162 C 14 139, 34 130, 58 127 L 80 154 L 102 127 C 126 130, 146 139, 148 162 Z"
                fill={`url(#${uid}-teenJacket3d)`}
                stroke="#090D16"
                strokeWidth="0.95"
              />
              {/* Inner Youth Tee */}
              <path
                d="M 60 127 C 72 135, 88 135, 100 127 L 89 162 L 71 162 Z"
                fill="#E2E8F0"
              />
              {/* Varsity Jacket Collar & Lapels */}
              <path
                d="M 56 125 L 44 139 L 55 145 L 68 162 L 61 127 Z M 104 125 L 116 139 L 105 145 L 92 162 L 99 127 Z"
                fill="#1E293B"
                stroke="#D4AF37"
                strokeWidth="0.85"
              />
            </g>
          )}

          {/* OUTFIT 1: TERNO ITALIANO SOB MEDIDA */}
          {effectiveOutfit === 'terno' && (
            <g>
              <path
                d="M 10 162 C 12 139, 32 130, 58 127 L 80 155 L 102 127 C 128 130, 148 139, 150 162 Z"
                fill={`url(#${uid}-suitDark)`}
                stroke="#090A0F"
                strokeWidth="1.05"
              />
              {/* Risca-de-giz italiana sutil + costura de ombro estruturada */}
              <path
                d="M 28 144 L 26 162 M 38 137 L 36 162 M 48 132 L 47 162 M 112 132 L 113 162 M 122 137 L 124 162 M 132 144 L 134 162"
                stroke="#FFFFFF"
                strokeOpacity="0.08"
                strokeWidth="0.7"
              />
              <path
                d="M 26 138 C 36 133, 46 130, 57 128 M 134 138 C 124 133, 114 130, 103 128"
                stroke="#FFFFFF"
                strokeOpacity="0.16"
                strokeWidth="1.1"
                fill="none"
              />
              {/* Camisa egípcia com sombra do nó */}
              <path d="M 60 126 L 80 155 L 100 126 Q 80 132, 60 126 Z" fill={`url(#${uid}-shirt3d)`} />
              {/* Gravata de seda vinho com vincos e brilho diagonal */}
              <path d="M 75.2 134.2 L 84.8 134.2 L 83.2 141.5 L 76.8 141.5 Z" fill="#991B1B" stroke="#450A0A" strokeWidth="0.55" />
              <path d="M 76.8 141.5 L 83.2 141.5 L 85.8 162 L 74.2 162 Z" fill={`url(#${uid}-tie3d)`} />
              <path d="M 77 146 L 83.5 149 M 76 153 L 84.5 156" stroke="#FCA5A5" strokeOpacity="0.22" strokeWidth="0.8" />
              {/* Colarinho engomado com pontas estruturadas */}
              <path
                d="M 59 125 L 75.5 136 L 68 143.5 L 55 130 Z"
                fill="#FFFFFF"
                stroke="#CBD5E1"
                strokeWidth="0.7"
              />
              <path
                d="M 101 125 L 84.5 136 L 92 143.5 L 105 130 Z"
                fill="#E2E8F0"
                stroke="#94A3B8"
                strokeWidth="0.7"
              />
              {/* Lapelas bico-de-lança italianas com acabamento pespontado */}
              <path
                d="M 56 126 L 43 139 L 52 142.5 L 48.5 148 L 75.5 162 L 60 127 Z"
                fill="#272B38"
                stroke="#43495E"
                strokeWidth="0.85"
              />
              <path
                d="M 104 126 L 117 139 L 108 142.5 L 111.5 148 L 84.5 162 L 100 127 Z"
                fill="#1D202B"
                stroke="#34394A"
                strokeWidth="0.85"
              />
              {/* Lenço de bolso dobrado em seda creme + broche dourado */}
              <path d="M 104 152 L 112 147 L 117 152 Z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="0.5" />
              <line x1="102" y1="152.5" x2="119" y2="152.5" stroke="#090A0F" strokeWidth="1.2" />
              <circle cx="53.5" cy="147.5" r="2.0" fill="#D4AF37" stroke="#78350F" strokeWidth="0.5" />
              <circle cx="53" cy="147" r="0.7" fill="#FEF9C3" />
            </g>
          )}

          {/* OUTFIT 2: SOBRETUDO DE LÃ DA MÁFIA */}
          {effectiveOutfit === 'sobretudo' && (
            <g>
              <path
                d="M 6 162 C 9 137, 30 128, 56 125 L 80 156 L 104 125 C 130 128, 151 137, 154 162 Z"
                fill={`url(#${uid}-coat3d)`}
                stroke="#090807"
                strokeWidth="1.05"
              />
              {/* Dragonas de ombro e textura de cashemere */}
              <path d="M 19 141 C 29 134, 42 130, 54 127 M 141 141 C 131 134, 118 130, 106 127" stroke="#6B5A4E" strokeOpacity="0.45" strokeWidth="1.4" fill="none" />
              <path d="M 61 126 L 80 153 L 99 126 Q 80 132, 61 126 Z" fill={`url(#${uid}-shirt3d)`} />
              {/* Cachecol de lã grafite dobrado + gravata */}
              <path d="M 75.5 134 L 84.5 134 L 85.5 162 L 74.5 162 Z" fill="#7F1D1D" />
              <path
                d="M 60 125 L 76 135 L 70 141 L 57 129 Z M 100 125 L 84 135 L 90 141 L 103 129 Z"
                fill="#F1F5F9"
              />
              <path d="M 55 125 L 74 162 L 62 127 Z M 105 125 L 86 162 L 98 127 Z" fill="#18181F" />
              {/* Gola alta de sobretudo de lã com pesponto */}
              <path
                d="M 54 121 L 33 137 L 45 143.5 L 39.5 151 L 70 162 L 58 126 Z"
                fill="#372D27"
                stroke="#57483F"
                strokeWidth="0.9"
              />
              <path
                d="M 106 121 L 127 137 L 115 143.5 L 120.5 151 L 90 162 L 102 126 Z"
                fill="#28201C"
                stroke="#453931"
                strokeWidth="0.9"
              />
              <circle cx="62" cy="153" r="2.1" fill="#181310" stroke="#786354" strokeWidth="0.6" />
              <circle cx="98" cy="153" r="2.1" fill="#181310" stroke="#786354" strokeWidth="0.6" />
            </g>
          )}

          {/* OUTFIT 3: SMOKING / GALA DE ALTA COSTURA */}
          {effectiveOutfit === 'gala' && (
            <g>
              <path
                d="M 10 162 C 12 139, 32 130, 58 127 L 80 156 L 102 127 C 128 130, 148 139, 150 162 Z"
                fill={`url(#${uid}-tux3d)`}
                stroke="#07070A"
                strokeWidth="1"
              />
              <path d="M 60 126 L 80 157 L 100 126 Q 80 132, 60 126 Z" fill={`url(#${uid}-shirt3d)`} />
              {/* Pregas finas na camisa de gala */}
              <path d="M 73 137 L 73 158 M 76 138 L 76 160 M 84 138 L 84 160 M 87 137 L 87 158" stroke="#CBD5E1" strokeWidth="0.6" />
              <path
                d="M 59 125 L 75 135 L 69 141 L 56 129 Z M 101 125 L 85 135 L 91 141 L 104 129 Z"
                fill="#FFFFFF"
                stroke="#E2E8F0"
                strokeWidth="0.5"
              />
              <circle cx="80" cy="145" r="1.5" fill="#D4AF37" stroke="#78350F" strokeWidth="0.4" />
              <circle cx="80" cy="152" r="1.5" fill="#D4AF37" stroke="#78350F" strokeWidth="0.4" />
              {/* Gravata borboleta de seda rubi com brilho */}
              <path
                d="M 67.5 130.5 L 78 135 L 67.5 139.5 Z M 92.5 130.5 L 82 135 L 92.5 139.5 Z"
                fill="#991B1B"
                stroke="#450A0A"
                strokeWidth="0.65"
              />
              <rect x="77.2" y="132.8" width="5.6" height="4.8" rx="1.3" fill="#7F1D1D" stroke="#FCA5A5" strokeOpacity="0.25" strokeWidth="0.5" />
              {/* Lapelas xale acetinadas com brilho */}
              <path
                d="M 56 125 C 43 136, 47 150, 74 162 L 61 127 Z"
                fill="#2D2D3B"
                stroke="#58586E"
                strokeWidth="0.9"
              />
              <path
                d="M 104 125 C 117 136, 113 150, 86 162 L 99 127 Z"
                fill="#22222E"
                stroke="#464659"
                strokeWidth="0.9"
              />
              <path d="M 105 151 L 114 147 L 117 151.5 Z" fill="#F8FAFC" />
            </g>
          )}

          {/* OUTFIT 4: BLAZER EXECUTIVO MILANÊS */}
          {effectiveOutfit === 'blazer' && (
            <g>
              <path
                d="M 10 162 C 12 139, 32 130, 58 127 L 80 155 L 102 127 C 128 130, 148 139, 150 162 Z"
                fill={`url(#${uid}-blazer3d)`}
                stroke="#0A0F1A"
                strokeWidth="1"
              />
              {/* Malha gola alta preta de cashmere por baixo */}
              <path d="M 58 124 C 72 129, 88 129, 102 124 L 88 162 L 72 162 Z" fill="#14151B" />
              <path
                d="M 58 124 C 72 129, 88 129, 102 124 L 100 133 C 87 137, 73 137, 60 133 Z"
                fill="#1F212B"
                stroke="#373B4D"
                strokeWidth="0.75"
              />
              {[66, 73, 80, 87, 94].map((rx) => (
                <line key={rx} x1={rx} y1="126.5" x2={rx} y2="134.5" stroke="#2D3140" strokeWidth="0.7" />
              ))}
              {/* Lapelas marinho estruturadas com brilho de alfaiataria */}
              <path
                d="M 56 125 L 44 140 L 72 162 L 60 127 Z"
                fill="#2F3E5B"
                stroke="#4B6087"
                strokeWidth="0.85"
              />
              <path
                d="M 104 125 L 116 140 L 88 162 L 100 127 Z"
                fill="#232E44"
                stroke="#3A4C6E"
                strokeWidth="0.85"
              />
              {/* Lenço bordô no bolso e pin metálico */}
              <path d="M 104 152 L 112 148 L 116 152 Z" fill="#991B1B" />
              <circle cx="53.5" cy="146" r="1.7" fill="#D4AF37" />
            </g>
          )}

          {/* OUTFIT 5: JAQUETA DE COURO ITALIANO */}
          {effectiveOutfit === 'casual' && (
            <g>
              <path
                d="M 10 162 C 12 139, 32 130, 58 127 L 80 154 L 102 127 C 128 130, 148 139, 150 162 Z"
                fill={`url(#${uid}-casual3d)`}
                stroke="#120B08"
                strokeWidth="1"
              />
              {/* Costuras matelassê nos ombros */}
              <path d="M 22 145 L 40 134 M 28 150 L 45 139 M 138 145 L 120 134 M 132 150 L 115 139" stroke="#5C3F31" strokeOpacity="0.45" strokeWidth="0.85" />
              <path d="M 59 127 C 72 135, 88 135, 101 127 L 90 162 L 70 162 Z" fill="#181920" />
              <path d="M 59 127 C 72 135, 88 135, 101 127" fill="none" stroke="#363948" strokeWidth="2.4" />
              {/* Corrente discreta sobre a camiseta */}
              <path d="M 67 134 Q 80 144, 93 134" fill="none" stroke="#D4AF37" strokeOpacity="0.7" strokeWidth="0.9" />
              <path
                d="M 56 124 L 41 139 L 54 146 L 67 162 L 61 127 Z"
                fill="#52372B"
                stroke="#755242"
                strokeWidth="0.85"
              />
              <path
                d="M 104 124 L 119 139 L 106 146 L 93 162 L 99 127 Z"
                fill="#3E281F"
                stroke="#5E4032"
                strokeWidth="0.85"
              />
              <line x1="68" y1="142" x2="68" y2="162" stroke="#CBD5E1" strokeWidth="1.1" strokeDasharray="2 1.3" />
              <line x1="92" y1="142" x2="92" y2="162" stroke="#CBD5E1" strokeWidth="1.1" strokeDasharray="2 1.3" />
              <circle cx="49" cy="140" r="1.4" fill="#CBD5E1" />
              <circle cx="111" cy="140" r="1.4" fill="#CBD5E1" />
            </g>
          )}

          {/* OUTFIT 5B: CAMISA POLO PIQUÊ CLÁSSICA */}
          {effectiveOutfit === 'polo' && (
            <g data-testid="avatar-outfit-polo">
              <defs>
                <linearGradient id={`${uid}-poloGrad`} x1="15%" y1="0%" x2="85%" y2="100%">
                  <stop offset="0%" stopColor="#059669" />
                  <stop offset="55%" stopColor="#065F46" />
                  <stop offset="100%" stopColor="#022C22" />
                </linearGradient>
              </defs>
              <path
                d="M 12 162 C 14 140, 34 130, 58 127 L 80 148 L 102 127 C 126 130, 146 140, 148 162 Z"
                fill={`url(#${uid}-poloGrad)`}
                stroke="#022C22"
                strokeWidth="0.95"
              />
              <path d="M 32 138 C 36 146, 36 154, 34 162 M 128 138 C 124 146, 124 154, 126 162" stroke="#022C22" strokeOpacity="0.35" strokeWidth="1.1" fill="none" />
              <path d="M 75.5 134 L 84.5 134 L 84.5 156 L 75.5 156 Z" fill="#047857" stroke="#34D399" strokeOpacity="0.55" strokeWidth="0.7" />
              <circle cx="80" cy="141" r="1.4" fill="#F8FAFC" stroke="#064E3B" strokeWidth="0.4" />
              <circle cx="80" cy="148.5" r="1.4" fill="#F8FAFC" stroke="#064E3B" strokeWidth="0.4" />
              <path
                d="M 56 125 L 75 136 L 67 144.5 L 50.5 131 Z M 104 125 L 85 136 L 93 144.5 L 109.5 131 Z"
                fill="#047857"
                stroke="#6EE7B7"
                strokeOpacity="0.7"
                strokeWidth="0.8"
              />
              {/* Pequeno brasão bordado no peito */}
              <circle cx="105" cy="150" r="2.6" fill="none" stroke="#FDE68A" strokeWidth="0.85" />
            </g>
          )}

          {/* OUTFIT 5C: JAQUETA DENIM ESTILIZADA */}
          {effectiveOutfit === 'jaqueta_jeans' && (
            <g data-testid="avatar-outfit-jaqueta_jeans">
              <defs>
                <linearGradient id={`${uid}-denimGrad`} x1="12%" y1="0%" x2="88%" y2="100%">
                  <stop offset="0%" stopColor="#2563EB" />
                  <stop offset="55%" stopColor="#1E3A8A" />
                  <stop offset="100%" stopColor="#172554" />
                </linearGradient>
              </defs>
              <path
                d="M 10 162 C 12 139, 32 130, 58 127 L 80 154 L 102 127 C 128 130, 148 139, 150 162 Z"
                fill={`url(#${uid}-denimGrad)`}
                stroke="#172554"
                strokeWidth="1"
              />
              <path d="M 60 127 C 72 135, 88 135, 100 127 L 89 162 L 71 162 Z" fill={`url(#${uid}-shirt3d)`} />
              {/* Costuras frontais duplas em linha âmbar + bolsos */}
              <path d="M 48 144 L 46 162 M 112 144 L 114 162" stroke="#F59E0B" strokeOpacity="0.65" strokeWidth="0.85" strokeDasharray="2 1.2" />
              <path
                d="M 56 124 L 42 139 L 54 146 L 68 162 L 61 127 Z M 104 124 L 118 139 L 106 146 L 92 162 L 99 127 Z"
                fill="#1D4ED8"
                stroke="#F59E0B"
                strokeWidth="0.85"
                strokeDasharray="2.5 1.2"
              />
              <circle cx="63" cy="148" r="1.7" fill="#D97706" stroke="#FEF3C7" strokeWidth="0.4" />
              <circle cx="63" cy="156" r="1.7" fill="#D97706" stroke="#FEF3C7" strokeWidth="0.4" />
            </g>
          )}

          {/* OUTFIT 5D: COLETE SOCIAL DE ALFAIATE */}
          {effectiveOutfit === 'colete_social' && (
            <g data-testid="avatar-outfit-colete_social">
              <defs>
                <linearGradient id={`${uid}-waistcoat3d`} x1="15%" y1="0%" x2="85%" y2="100%">
                  <stop offset="0%" stopColor="#334155" />
                  <stop offset="52%" stopColor="#1E293B" />
                  <stop offset="100%" stopColor="#0F172A" />
                </linearGradient>
              </defs>
              <path
                d="M 10 162 C 12 139, 32 130, 58 127 L 80 155 L 102 127 C 128 130, 148 139, 150 162 Z"
                fill={`url(#${uid}-shirt3d)`}
                stroke="#94A3B8"
                strokeWidth="0.9"
              />
              <path d="M 75.5 134 L 84.5 134 L 83 141 L 77 141 Z" fill="#1E3A8A" />
              <path d="M 77 141 L 83 141 L 85.5 162 L 74.5 162 Z" fill="#1D4ED8" />
              <path
                d="M 30 162 C 33 142, 45 132, 58 127 L 75 154 L 80 162 Z M 130 162 C 127 142, 115 132, 102 127 L 85 154 L 80 162 Z"
                fill={`url(#${uid}-waistcoat3d)`}
                stroke="#475569"
                strokeWidth="0.9"
              />
              {/* Corrente de relógio de bolso dourada no colete */}
              <path d="M 80 157 Q 95 163, 111 155" fill="none" stroke="#D4AF37" strokeWidth="1.05" />
              <path
                d="M 59 125 L 75.5 136 L 68 143 L 55 130 Z M 101 125 L 84.5 136 L 92 143 L 105 130 Z"
                fill="#FFFFFF"
                stroke="#CBD5E1"
                strokeWidth="0.7"
              />
              <circle cx="80" cy="156.5" r="1.6" fill="#D4AF37" />
            </g>
          )}

          {/* OUTFIT 5E: TERNO DE SEDA DON CORLEONE */}
          {effectiveOutfit === 'terno_seda' && (
            <g data-testid="avatar-outfit-terno_seda">
              <defs>
                <linearGradient id={`${uid}-donSilk`} x1="15%" y1="0%" x2="85%" y2="100%">
                  <stop offset="0%" stopColor="#26202F" />
                  <stop offset="50%" stopColor="#14111A" />
                  <stop offset="100%" stopColor="#09070C" />
                </linearGradient>
                <linearGradient id={`${uid}-goldSilkTie`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FDE68A" />
                  <stop offset="50%" stopColor="#D4AF37" />
                  <stop offset="100%" stopColor="#92400E" />
                </linearGradient>
              </defs>
              <path
                d="M 8 162 C 11 138, 31 129, 58 126 L 80 155 L 102 126 C 129 129, 149 138, 152 162 Z"
                fill={`url(#${uid}-donSilk)`}
                stroke="#D4AF37"
                strokeWidth="0.95"
              />
              <path d="M 60 126 L 80 155 L 100 126 Q 80 132, 60 126 Z" fill="#1F1A24" />
              <path d="M 75.2 134 L 84.8 134 L 83.2 141 L 76.8 141 Z" fill="#B45309" stroke="#FDE68A" strokeOpacity="0.4" strokeWidth="0.4" />
              <path d="M 76.8 141 L 83.2 141 L 85.8 162 L 74.2 162 Z" fill={`url(#${uid}-goldSilkTie)`} />
              <path
                d="M 59 125 L 75.5 136 L 68 143 L 55 130 Z M 101 125 L 84.5 136 L 92 143 L 105 130 Z"
                fill="#272130"
                stroke="#D4AF37"
                strokeWidth="0.7"
              />
              <path
                d="M 56 125 L 41 138 L 51 142.5 L 47.5 148.5 L 75 162 L 60 127 Z M 104 125 L 119 138 L 109 142.5 L 112.5 148.5 L 85 162 L 100 127 Z"
                fill="#241E2C"
                stroke="#D4AF37"
                strokeWidth="0.9"
              />
              {/* Rosa vermelha na lapela + lenço dourado */}
              <circle cx="53" cy="147" r="3.1" fill="#DC2626" stroke="#7F1D1D" strokeWidth="0.6" />
              <circle cx="52.4" cy="146.5" r="1.3" fill="#FCA5A5" fillOpacity="0.7" />
              <path d="M 104 152 L 112 147 L 117 152 Z" fill="#FDE68A" stroke="#B45309" strokeWidth="0.5" />
            </g>
          )}

          {/* OUTFITS FEMININOS DIVERSOS (7 modelos elegantes em cores variadas!) */}
          {effectiveOutfit === 'vestido' && (
            <g data-testid="avatar-female-outfit" data-outfit-id="vestido">
              <path
                d="M 19 162 C 22 142, 40 133, 60 129 L 100 129 C 120 133, 138 142, 141 162 Z"
                fill={`url(#${uid}-neck3d)`}
              />
              <path d="M 60 131 Q 80 143, 100 131" fill="none" stroke="#D4AF37" strokeWidth="1.5" strokeLinecap="round" />
              <circle cx="80" cy="139" r="2.2" fill="#D4AF37" />
              <path
                d="M 24 162 C 28 144, 42 137, 56 136 L 80 151 L 104 136 C 118 137, 132 144, 136 162 Z"
                fill={`url(#${uid}-dress3d)`}
                stroke="#B91C1C"
                strokeWidth="0.9"
              />
            </g>
          )}

          {effectiveOutfit === 'vestido_esmeralda' && (
            <g data-testid="avatar-female-outfit" data-outfit-id="vestido_esmeralda">
              <path
                d="M 19 162 C 22 142, 40 133, 60 129 L 100 129 C 120 133, 138 142, 141 162 Z"
                fill={`url(#${uid}-neck3d)`}
              />
              {/* Vestido Verde Esmeralda com decote coração e colar dourado */}
              <path
                d="M 22 162 C 26 142, 40 134, 54 133 C 62 142, 72 144, 80 149 C 88 144, 98 142, 106 133 C 120 134, 134 142, 138 162 Z"
                fill={`url(#${uid}-dressEmerald3d)`}
                stroke="#065F46"
                strokeWidth="0.9"
              />
              <path d="M 61 131 Q 80 141, 99 131" fill="none" stroke="#FDE68A" strokeWidth="1.3" strokeLinecap="round" />
              <path d="M 78 137 L 80 142 L 82 137 L 80 134 Z" fill="#34D399" stroke="#FDE68A" strokeWidth="0.6" />
            </g>
          )}

          {effectiveOutfit === 'vestido_azul_noite' && (
            <g data-testid="avatar-female-outfit" data-outfit-id="vestido_azul_noite">
              <path
                d="M 19 162 C 22 142, 40 133, 60 129 L 100 129 C 120 133, 138 142, 141 162 Z"
                fill={`url(#${uid}-neck3d)`}
              />
              {/* Vestido Azul-Noite de gala com alças finas e colar de pérolas */}
              <path
                d="M 25 162 C 28 145, 42 138, 54 137 L 54 131 L 60 131 L 61 139 Q 80 148, 99 139 L 100 131 L 106 131 L 106 137 C 118 138, 132 145, 135 162 Z"
                fill={`url(#${uid}-dressSapphire3d)`}
                stroke="#1E3A8A"
                strokeWidth="0.9"
              />
              {/* Colar de pérolas */}
              {[63, 69, 75, 80, 85, 91, 97].map((px, i) => (
                <circle key={px} cx={px} cy={132 + Math.sin((i / 6) * Math.PI) * 5.2} r="1.7" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="0.4" />
              ))}
            </g>
          )}

          {effectiveOutfit === 'blusa_perola' && (
            <g data-testid="avatar-female-outfit" data-outfit-id="blusa_perola">
              {/* Blusa feminina de seda pérola com decote V suave e lenço rosê */}
              <path
                d="M 18 162 C 21 141, 38 131, 58 128 L 80 148 L 102 128 C 122 131, 139 141, 142 162 Z"
                fill={`url(#${uid}-blousePearl3d)`}
                stroke="#C7B299"
                strokeWidth="0.9"
              />
              {/* Gola de seda dobrada */}
              <path
                d="M 56 128 L 46 139 L 76 150 L 60 129 Z M 104 128 L 114 139 L 84 150 L 100 129 Z"
                fill="#FFFBF5"
                stroke="#D6C2AA"
                strokeWidth="0.7"
              />
              {/* Lenço / laço rosê delicado */}
              <path d="M 76 146 L 68 156 L 77 153 Z M 84 146 L 92 156 L 83 153 Z" fill="#E11D48" fillOpacity="0.88" />
              <circle cx="80" cy="147" r="2.6" fill="#FB7185" />
            </g>
          )}

          {effectiveOutfit === 'tailleur_vinho' && (
            <g data-testid="avatar-female-outfit" data-outfit-id="tailleur_vinho">
              {/* Tailleur feminino bordô acinturado sobre blusa creme */}
              <path
                d="M 18 162 C 21 141, 38 131, 58 128 L 102 128 C 122 131, 139 141, 142 162 Z"
                fill={`url(#${uid}-tailleurWine3d)`}
                stroke="#450A22"
                strokeWidth="0.9"
              />
              {/* Blusa creme interna com decote redondo feminino */}
              <path
                d="M 60 129 Q 80 141, 100 129 L 89 162 L 71 162 Z"
                fill={`url(#${uid}-blousePearl3d)`}
              />
              {/* Lapelas finas femininas com broche dourado */}
              <path
                d="M 58 128 L 48 140 L 71 162 L 62 129 Z M 102 128 L 112 140 L 89 162 L 98 129 Z"
                fill="#831843"
                stroke="#F472B6"
                strokeOpacity="0.35"
                strokeWidth="0.7"
              />
              <circle cx="56" cy="144" r="2.3" fill="#D4AF37" />
              <circle cx="56" cy="144" r="1" fill="#FFFBEB" />
            </g>
          )}

          {effectiveOutfit === 'cardiga_lavanda' && (
            <g data-testid="avatar-female-outfit" data-outfit-id="cardiga_lavanda">
              {/* Cardigã lavanda feminino sobre regata branca */}
              <path
                d="M 19 162 C 22 141, 39 131, 59 128 L 101 128 C 121 131, 138 141, 141 162 Z"
                fill={`url(#${uid}-cardiganLav3d)`}
                stroke="#4C1D95"
                strokeWidth="0.9"
              />
              {/* Regata branca interna */}
              <path
                d="M 61 129 C 69 138, 91 138, 99 129 L 91 162 L 69 162 Z"
                fill={`url(#${uid}-shirt3d)`}
              />
              {/* Bordas caneladas do cardigã + botões perolados */}
              <path d="M 61 129 L 69 162 M 99 129 L 91 162" stroke="#DDD6FE" strokeWidth="2.2" />
              <circle cx="67" cy="146" r="1.7" fill="#F5F3FF" />
              <circle cx="68.5" cy="155" r="1.7" fill="#F5F3FF" />
            </g>
          )}

          {effectiveOutfit === 'vestido_dourado' && (
            <g data-testid="avatar-female-outfit" data-outfit-id="vestido_dourado">
              <path
                d="M 19 162 C 22 142, 40 133, 60 129 L 100 129 C 120 133, 138 142, 141 162 Z"
                fill={`url(#${uid}-neck3d)`}
              />
              {/* Vestido de gala Champagne Dourado com ombros caídos elegantes */}
              <path
                d="M 22 162 C 25 144, 41 137, 57 136 Q 80 146, 103 136 C 119 137, 135 144, 138 162 Z"
                fill={`url(#${uid}-dressGold3d)`}
                stroke="#926C15"
                strokeWidth="0.9"
              />
              {/* Brilho acetinado e pingente rubi */}
              <path d="M 42 146 Q 80 155, 118 146" fill="none" stroke="#FFFBEB" strokeOpacity="0.45" strokeWidth="1.4" />
              <path d="M 62 131 Q 80 140, 98 131" fill="none" stroke="#FDE68A" strokeWidth="1.2" />
              <circle cx="80" cy="138" r="2.2" fill="#E11D48" stroke="#FDE68A" strokeWidth="0.7" />
            </g>
          )}

          {effectiveOutfit !== 'bebe' &&
            effectiveOutfit !== 'crianca' &&
            effectiveOutfit !== 'preadolescente' &&
            effectiveOutfit !== 'adolescente' && (
              <FemaleOutfitSvg uid={uid} outfit={effectiveOutfit} />
            )}

          {/* OUTFIT 7: UNIFORME DE PRISÃO */}
          {effectiveOutfit === 'prisao' && (
            <g>
              <path
                d="M 10 162 C 12 139, 32 130, 58 127 L 80 154 L 102 127 C 128 130, 148 139, 150 162 Z"
                fill={`url(#${uid}-prison3d)`}
              />
              <path
                d="M 60 127 C 72 134, 88 134, 100 127 L 86 150 L 74 150 Z"
                fill="#E5E7EB"
              />
              <path
                d="M 56 125 L 44 139 L 72 158 L 60 127 Z M 104 125 L 116 139 L 88 158 L 100 127 Z"
                fill="#EA580C"
                stroke="#9A3412"
                strokeWidth="0.9"
              />
              <rect x="96" y="146" width="18" height="7" rx="1.5" fill="#F8FAFC" stroke="#475569" strokeWidth="0.6" />
              <line x1="99" y1="149.5" x2="111" y2="149.5" stroke="#0F172A" strokeWidth="1.2" strokeDasharray="2 1" />
            </g>
          )}
        </g>

        {/* STYLIZED 3D CHARACTER HEAD (Scaled & Positioned Proportionally Above Neck & Shoulders) */}
        <g transform="translate(14.4, 4.2) scale(0.82)">
          <Stylized3DHeadContent
            uid={uid}
            avatar={avatar}
            age={age}
            gender={gender}
            alive={alive}
            happiness={happiness}
            health={health}
            isSick={isSick}
          />
        </g>
      </g>

      {/* ACABAMENTO DO CORPO: sombra de contato, dobras de tecido, luz nos
          ombros e vinheta de estúdio sobre roupa e pescoço. */}
      <g data-testid="avatar-body-finish" pointerEvents="none" clipPath={`url(#${uid}-torsoClip)`}>
        <path d="M 18 162 C 24 140, 44 128, 64 124 L 64 162 Z" fill="#FFFFFF" fillOpacity="0.05" />
        <path d="M 142 162 C 136 140, 116 128, 96 124 L 96 162 Z" fill="#000000" fillOpacity="0.09" />
        <path d="M 34 140 Q 44 150, 42 162 M 126 140 Q 116 150, 118 162 M 52 132 Q 58 146, 56 162 M 108 132 Q 102 146, 104 162" stroke="#000000" strokeWidth="2.4" strokeOpacity="0.13" fill="none" strokeLinecap="round" filter={`url(#${uid}-bodyBlur)`} />
      </g>
      {!transparentBg && <rect width="160" height="160" fill={`url(#${uid}-vignette)`} pointerEvents="none" />}

      {/* Subtle Prison Bars Overlay when Imprisoned */}
      {imprisoned && (
        <g opacity="0.42">
          <rect x="26" y="0" width="4" height="160" fill="#09090B" />
          <rect x="27" y="0" width="1.2" height="160" fill="#52525B" />
          <rect x="61" y="0" width="4" height="160" fill="#09090B" />
          <rect x="62" y="0" width="1.2" height="160" fill="#52525B" />
          <rect x="96" y="0" width="4" height="160" fill="#09090B" />
          <rect x="97" y="0" width="1.2" height="160" fill="#52525B" />
          <rect x="131" y="0" width="4" height="160" fill="#09090B" />
          <rect x="132" y="0" width="1.2" height="160" fill="#52525B" />
        </g>
      )}
    </svg>
  );
};
