import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Dices,
  Eye,
  FileText,
  MapPin,
  Palette,
  Scissors,
  Smile,
  Sparkles,
  User,
  UserCheck,
} from 'lucide-react';
import {
  AVATAR_BG_TONES,
  AVATAR_EAR_SHAPES,
  AVATAR_EYEBROW_STYLES,
  AVATAR_EYE_COLORS,
  AVATAR_EYE_SHAPES,
  AVATAR_FACE_SHAPES,
  AVATAR_FACIAL_HAIRS,
  AVATAR_FACIAL_MARKS,
  AVATAR_HAIR_COLORS,
  AVATAR_HAIR_STYLES_MALE,
  AVATAR_MOUTH_SHAPES,
  AVATAR_NOSE_SHAPES,
  AVATAR_SKIN_TONE_OPTIONS,
  AVATAR_SKIN_TONES,
  DEFAULT_AVATAR,
  LAST_NAMES,
  MALE_NAMES,
} from '../game/constants';
import { getNewNortDistrictById } from '../game/newNortMapData';
import { AvatarConfig } from '../game/types';
import { CreateCharacterInput } from '../game/engine';
import { AvatarPortrait } from './AvatarPortrait';
import { NewNort3DMap } from './NewNort3DMap';
import { GameInput } from './VirtualKeyboard';

interface CharacterCreatorProps {
  onConfirm: (input: CreateCharacterInput) => void;
  onBack: () => void;
}

type CreatorSectionTab = 'registro' | 'personalizacao' | 'descricao';
type StudioCategoryTab = 'rosto' | 'olhos' | 'nariz_boca' | 'cabelo_barba';

function buildRandomCreatorAvatar(): AvatarConfig {
  const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
  const chosenMark = pick(AVATAR_FACIAL_MARKS).id;
  return {
    ...DEFAULT_AVATAR,
    gender: 'M',
    agingLevel: 'auto',
    faceShape: pick(AVATAR_FACE_SHAPES).id,
    earShape: pick(AVATAR_EAR_SHAPES).id,
    skinTone: pick(AVATAR_SKIN_TONES),
    eyeColor: pick(AVATAR_EYE_COLORS),
    eyeShape: pick(AVATAR_EYE_SHAPES).id,
    eyebrowStyle: pick(AVATAR_EYEBROW_STYLES).id,
    noseShape: pick(AVATAR_NOSE_SHAPES).id,
    mouthShape: pick(AVATAR_MOUTH_SHAPES).id,
    hairStyle: pick(AVATAR_HAIR_STYLES_MALE).id,
    hairColor: pick(AVATAR_HAIR_COLORS.slice(0, 6)),
    facialHair: pick(AVATAR_FACIAL_HAIRS).id,
    facialMark: chosenMark,
    outfit: 'neutro',
    accessory: chosenMark.startsWith('cicatriz') ? 'cicatriz' : 'nenhum',
    bgTone: pick(AVATAR_BG_TONES),
  };
}


interface OptionStepperProps<T extends string> {
  label: string;
  options: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
  testId: string;
}

/** Uma opção por linha: nome do ajuste em cima, setas para alternar e o
 *  valor escolhido no meio, com a posição na lista. Sem grade de botões. */
function OptionStepper<T extends string>({ label, options, value, onChange, testId }: OptionStepperProps<T>) {
  const index = Math.max(0, options.findIndex((o) => o.id === value));
  const move = (delta: number) => {
    const next = (index + delta + options.length) % options.length;
    onChange(options[next].id);
  };
  return (
    <div data-testid={testId} className="rounded-xl border border-white/10 bg-[#1A1B23] px-3 py-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-[#C5C0B8]">{label}</span>
        <span className="text-[11px] text-[#9C978E] whitespace-nowrap">
          {index + 1} de {options.length}
        </span>
      </div>
      <div className="mt-1.5 flex items-center gap-2">
        <button
          type="button"
          aria-label={`Opção anterior de ${label}`}
          data-testid={`${testId}-anterior`}
          onClick={() => move(-1)}
          className="shrink-0 w-10 h-10 rounded-lg border border-white/12 bg-[#121218] text-[#D6D2CA] hover:border-[#D4AF37] hover:text-[#D4AF37] inline-flex items-center justify-center cursor-pointer transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="flex-1 min-w-0 text-center">
          <span className="block text-sm font-semibold text-[#F4F1EA] leading-tight">{options[index].label}</span>
          <span className="mt-1.5 flex justify-center gap-1" aria-hidden="true">
            {options.map((o, i) => (
              <span key={o.id} className={`h-1 rounded-full ${i === index ? 'w-4 bg-[#D4AF37]' : 'w-1.5 bg-white/20'}`} />
            ))}
          </span>
        </div>
        <button
          type="button"
          aria-label={`Próxima opção de ${label}`}
          data-testid={`${testId}-proxima`}
          onClick={() => move(1)}
          className="shrink-0 w-10 h-10 rounded-lg border border-white/12 bg-[#121218] text-[#D6D2CA] hover:border-[#D4AF37] hover:text-[#D4AF37] inline-flex items-center justify-center cursor-pointer transition-colors"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

interface ColorStepperProps {
  label: string;
  colors: string[];
  value: string;
  onChange: (color: string) => void;
  testId: string;
  swatchBackground: (color: string) => string;
}

/** Cores em uma linha só de amostras, com setas para alternar. */
function ColorStepper({ label, colors, value, onChange, testId, swatchBackground }: ColorStepperProps) {
  const index = Math.max(0, colors.indexOf(value));
  const move = (delta: number) => onChange(colors[(index + delta + colors.length) % colors.length]);
  return (
    <div data-testid={testId} className="rounded-xl border border-white/10 bg-[#1A1B23] px-3 py-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-[#C5C0B8]">{label}</span>
        <span className="text-[11px] text-[#9C978E] whitespace-nowrap">
          {index + 1} de {colors.length}
        </span>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <button
          type="button"
          aria-label={`Cor anterior de ${label}`}
          data-testid={`${testId}-anterior`}
          onClick={() => move(-1)}
          className="shrink-0 w-10 h-10 rounded-lg border border-white/12 bg-[#121218] text-[#D6D2CA] hover:border-[#D4AF37] hover:text-[#D4AF37] inline-flex items-center justify-center cursor-pointer transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="flex-1 flex justify-center gap-2 flex-wrap">
          {colors.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={`${label}: ${color}`}
              onClick={() => onChange(color)}
              className={`w-8 h-8 rounded-full border-2 cursor-pointer transition-transform shadow-md ${
                value === color ? 'border-[#D4AF37] scale-110 ring-2 ring-[#D4AF37]/30' : 'border-white/20'
              }`}
              style={{ background: swatchBackground(color) }}
            />
          ))}
        </div>
        <button
          type="button"
          aria-label={`Próxima cor de ${label}`}
          data-testid={`${testId}-proxima`}
          onClick={() => move(1)}
          className="shrink-0 w-10 h-10 rounded-lg border border-white/12 bg-[#121218] text-[#D6D2CA] hover:border-[#D4AF37] hover:text-[#D4AF37] inline-flex items-center justify-center cursor-pointer transition-colors"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

/**
 * Tom de pele sem setas: os quatro tons mantidos ficam avulsos e clicáveis,
 * em círculos grandes com luz, sombra e anel dourado no tom escolhido.
 */
function SkinTonePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (color: string) => void;
}) {
  return (
    <div data-testid="opcao-tom-pele" className="rounded-xl border border-white/10 bg-[#1A1B23] px-3 py-3">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-[#C5C0B8]">Tom de Pele</span>
        <span className="text-[11px] text-[#9C978E] whitespace-nowrap">
          Tom {AVATAR_SKIN_TONE_OPTIONS.find((tone) => tone.color === value)?.number ?? 2} de pele
        </span>
      </div>
      <div className="mt-3 flex items-start justify-center gap-3 sm:gap-4">
        {AVATAR_SKIN_TONE_OPTIONS.map((tone) => {
          const selected = value === tone.color;
          return (
            <button
              key={tone.number}
              type="button"
              data-testid={`opcao-tom-pele-${tone.number}`}
              aria-label={`Tom de pele ${tone.number}`}
              aria-pressed={selected}
              onClick={() => onChange(tone.color)}
              className="group flex w-14 flex-col items-center gap-1.5 cursor-pointer"
            >
              <span
                className={`relative flex h-12 w-12 items-center justify-center rounded-full border transition-transform duration-150 group-hover:scale-105 ${
                  selected
                    ? 'border-[#F3D878] ring-2 ring-[#D4AF37] ring-offset-2 ring-offset-[#1A1B23] scale-105'
                    : 'border-white/25'
                }`}
                style={{
                  background: `radial-gradient(circle at 32% 26%, rgba(255,255,255,0.62) 0%, rgba(255,255,255,0.16) 24%, ${tone.color} 55%, rgba(0,0,0,0.28) 100%)`,
                  boxShadow:
                    'inset 0 -7px 12px rgba(0,0,0,0.28), inset 0 5px 9px rgba(255,255,255,0.28), 0 5px 12px rgba(0,0,0,0.42)',
                }}
              >
                {selected && (
                  <Check className="h-5 w-5 text-[#3A2115] drop-shadow-[0_1px_1px_rgba(255,255,255,0.65)]" strokeWidth={3} />
                )}
              </span>
              <span
                className={`text-[11px] leading-none whitespace-nowrap ${
                  selected ? 'font-bold text-[#F3D878]' : 'font-medium text-[#9C978E]'
                }`}
              >
                Tom {tone.number}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export const CharacterCreator: React.FC<CharacterCreatorProps> = ({ onConfirm, onBack }) => {
  const [activeSection, setActiveSection] = useState<CreatorSectionTab>('registro');
  const [firstName, setFirstName] = useState(
    () => MALE_NAMES[Math.floor(Math.random() * MALE_NAMES.length)]
  );
  const [lastName, setLastName] = useState(
    () => LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)]
  );
  const [startingDistrict, setStartingDistrict] = useState<string>('corino');
  const [avatar, setAvatar] = useState<AvatarConfig>(() => buildRandomCreatorAvatar());
  const [studioTab, setStudioTab] = useState<StudioCategoryTab>('rosto');
  const [error, setError] = useState<string | null>(null);

  const randomizeFaceOnly = () => {
    setAvatar(buildRandomCreatorAvatar());
  };

  const handleRandomize = () => {
    const f = MALE_NAMES[Math.floor(Math.random() * MALE_NAMES.length)];
    const l = LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)];
    const dists = ['corino', 'sabar', 'orkle', 'bronx', 'atlantic'];
    setFirstName(f);
    setLastName(l);
    setStartingDistrict(dists[Math.floor(Math.random() * dists.length)]);
    randomizeFaceOnly();
    setError(null);
  };

  const navigateSection = (next: CreatorSectionTab) => {
    setActiveSection(next);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) {
      navigateSection('registro');
      setError('Preencha nome e sobrenome para iniciar sua história.');
      return;
    }
    const chosenDistrict = getNewNortDistrictById(startingDistrict);
    onConfirm({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      birthCity: 'New Nort',
      country: 'New Nort',
      avatar: { ...avatar, gender: 'M', agingLevel: 'auto', outfit: 'neutro' },
      startingOrigin: 'associado',
      startingAge: 24,
      startingOrgId: chosenDistrict.ownerOrgId,
      startingDistrict,
      associadoFamilyMode: 'aleatorio',
    });
  };

  const sectionSteps: { id: CreatorSectionTab; step: string; label: string; icon: React.ElementType }[] = [
    { id: 'registro', step: '1', label: 'Identidade e Mapa', icon: FileText },
    { id: 'personalizacao', step: '2', label: 'Personalização', icon: Palette },
    { id: 'descricao', step: '3', label: 'Descrição', icon: User },
  ];

  const selectedDistrict = getNewNortDistrictById(startingDistrict);

  return (
    <div className="min-h-screen bg-[#09090B] text-[#F4F1EA] flex flex-col justify-start px-3 py-4">
      <div className="max-w-[520px] w-full mx-auto space-y-4">
        {/* Top Navigation Bar */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-white/10 bg-[#121216] hover:bg-[#1A1A22] text-sm text-[#D6D2CA] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar</span>
          </button>

          <button
            type="button"
            data-testid="randomize-character-btn"
            onClick={handleRandomize}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#D4AF37]/40 bg-[#161410] hover:bg-[#221E15] text-sm text-[#D4AF37] font-medium transition-colors cursor-pointer"
          >
            <Dices className="w-4 h-4" />
            <span>Gerar Aleatório</span>
          </button>
        </div>

        {/* Separated 3-Screen Layout Switcher */}
        <div
          data-testid="creator-layout-tabs"
          className="grid grid-cols-3 gap-1.5 bg-[#121217] border border-white/10 rounded-xl p-1.5 shadow-lg"
        >
          {sectionSteps.map((step) => {
            const Icon = step.icon;
            const active = activeSection === step.id;
            return (
              <button
                key={step.id}
                type="button"
                data-testid={`creator-tab-${step.id}`}
                onClick={() => navigateSection(step.id)}
                className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-1.5 sm:px-2 py-2.5 rounded-lg text-[clamp(0.62rem,2.6vw,0.75rem)] font-semibold transition-colors cursor-pointer text-center min-w-0 ${
                  active
                    ? 'bg-[#991B1B] text-[#F4F1EA] shadow'
                    : 'text-[#A6A199] hover:text-[#F4F1EA] hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="leading-tight">{step.label}</span>
              </button>
            );
          })}
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-[#111115] border border-white/10 rounded-xl p-4 sm:p-6 shadow-2xl space-y-5"
        >
          {/* SCREEN 1: REGISTRO DE NASCIMENTO */}
          {activeSection === 'registro' && (
            <div data-testid="creator-view-registro" className="space-y-5">
              <div>
                <h1 className="font-display text-xl sm:text-2xl font-bold text-[#F4F1EA]">
                  Identidade e Distrito
                </h1>
                <p className="text-xs text-[#A6A199] mt-1">
                  Defina seu nome e selecione seu distrito inicial em New Nort. Você começará como Associado.
                </p>
              </div>

              {/* 1. Nome e Sobrenome */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="firstName" className="block text-xs font-medium text-[#C5C0B8] mb-1.5">
                    Nome
                  </label>
                  <GameInput
                    id="firstName"
                    label="Nome"
                    mode="text"
                    value={firstName}
                    onValueChange={(val) => {
                      setFirstName(val);
                      setError(null);
                    }}
                    placeholder="Exemplo: Lorenzo"
                    maxLength={24}
                    className="w-full h-11 rounded-lg bg-[#18181F] border border-white/12 px-3 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div>
                  <label htmlFor="lastName" className="block text-xs font-medium text-[#C5C0B8] mb-1.5">
                    Sobrenome
                  </label>
                  <GameInput
                    id="lastName"
                    label="Sobrenome"
                    mode="text"
                    value={lastName}
                    onValueChange={(val) => {
                      setLastName(val);
                      setError(null);
                    }}
                    placeholder="Exemplo: Bellini"
                    maxLength={24}
                    className="w-full h-11 rounded-lg bg-[#18181F] border border-white/12 px-3 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <p className="text-[11px] text-[#9C978E] leading-snug">
                Você inicia sua trajetória como Associado, com sua família de sangue por perto — pais, irmãos e avós — ainda sem esposa ou filhos.
              </p>

              {/* 3. Interactive 3D Map of New Nort */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#C5C0B8] inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#D4AF37]" />
                    New Nort · Distrito Inicial (Mapa)
                  </span>
                  <span className="font-semibold text-[#D4AF37]">{selectedDistrict.name}</span>
                </div>
                <NewNort3DMap
                  compact
                  selectedDistrictId={startingDistrict}
                  playerDistrictId={startingDistrict}
                  onSelectDistrict={(id) => setStartingDistrict(id)}
                  heightClassName="h-[340px]"
                />
              </div>
            </div>
          )}

          {/* SCREEN 2: MENU DE PERSONALIZAÇÃO */}
          {activeSection === 'personalizacao' && (
            <div data-testid="creator-view-personalizacao" className="space-y-4">
              {/* Compact Sticky Live Avatar Preview with Sortear Button Directly Underneath */}
              <div className="sticky top-2 z-20 rounded-xl border border-[#D4AF37]/30 bg-[#14151D]/95 backdrop-blur-md p-3.5 sm:p-4 shadow-xl flex flex-col items-center text-center gap-2.5">
                <AvatarPortrait
                  avatar={avatar}
                  age={18}
                  size={104}
                  className="ring-1 ring-[#D4AF37]/40 shadow-lg shrink-0"
                />
                <button
                  type="button"
                  data-testid="randomize-face-btn"
                  onClick={randomizeFaceOnly}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#1A1B24] hover:bg-[#242118] hover:border-[#D4AF37] text-xs font-semibold text-[#F4F1EA] cursor-pointer transition-colors"
                  title="Sortear aparência física"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                  <span>Sortear</span>
                </button>
                <div className="min-w-0">
                  <h2 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA]">
                    Personalização Física
                  </h2>
                  <p className="text-[11px] text-[#9C978E] leading-snug">
                    Ajuste traços faciais, orelhas, olhos, nariz, boca e cabelo do personagem.
                  </p>
                </div>
              </div>

              {/* Customization Studio Card */}
              <div
                data-testid="creator-options-card"
                className="rounded-xl border border-white/10 bg-[#14151B] overflow-hidden shadow-lg"
              >
                <div
                  data-testid="creator-3d-tabs"
                  className="grid grid-cols-2 gap-1 bg-[#171820] p-1.5 border-b border-white/10"
                >
                  {[
                    { id: 'rosto' as StudioCategoryTab, label: 'Rosto e Orelhas', icon: User },
                    { id: 'olhos' as StudioCategoryTab, label: 'Olhos e Sobrancelhas', icon: Eye },
                    { id: 'nariz_boca' as StudioCategoryTab, label: 'Nariz e Boca', icon: Smile },
                    { id: 'cabelo_barba' as StudioCategoryTab, label: 'Cabelo e Barba', icon: Scissors },
                  ].map((t) => {
                    const Icon = t.icon;
                    const active = studioTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        data-testid={`studio-tab-${t.id}`}
                        onClick={() => setStudioTab(t.id)}
                        className={`inline-flex items-center justify-center gap-1 py-2 px-1.5 rounded-lg text-[clamp(0.65rem,2.7vw,0.75rem)] leading-tight text-center font-semibold cursor-pointer transition-colors min-w-0 ${
                          active
                            ? 'bg-[#991B1B] text-[#F4F1EA]'
                            : 'text-[#A6A199] hover:text-[#F4F1EA] hover:bg-white/5'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div data-testid="creator-options-scroll-area" className="p-3.5 space-y-2.5">
                  {studioTab === 'rosto' && (
                    <div className="space-y-2.5" data-testid="panel-rosto">
                      <OptionStepper
                        label="Formato do Rosto"
                        testId="opcao-formato-rosto"
                        options={AVATAR_FACE_SHAPES}
                        value={avatar.faceShape || 'oval'}
                        onChange={(id) => setAvatar((p) => ({ ...p, faceShape: id }))}
                      />
                      <OptionStepper
                        label="Formato das Orelhas"
                        testId="opcao-formato-orelhas"
                        options={AVATAR_EAR_SHAPES}
                        value={avatar.earShape || 'natural'}
                        onChange={(id) => setAvatar((p) => ({ ...p, earShape: id }))}
                      />
                      <SkinTonePicker
                        value={avatar.skinTone}
                        onChange={(color) => setAvatar((p) => ({ ...p, skinTone: color }))}
                      />
                      <OptionStepper
                        label="Cicatrizes e Marcas Faciais"
                        testId="opcao-marcas-faciais"
                        options={AVATAR_FACIAL_MARKS}
                        value={avatar.facialMark || 'nenhuma'}
                        onChange={(id) =>
                          setAvatar((p) => ({
                            ...p,
                            facialMark: id,
                            accessory: id.startsWith('cicatriz')
                              ? 'cicatriz'
                              : p.accessory === 'cicatriz'
                              ? 'nenhum'
                              : p.accessory,
                          }))
                        }
                      />
                    </div>
                  )}

                  {studioTab === 'olhos' && (
                    <div className="space-y-2.5" data-testid="panel-olhos">
                      <OptionStepper
                        label="Formato dos Olhos"
                        testId="opcao-formato-olhos"
                        options={AVATAR_EYE_SHAPES}
                        value={avatar.eyeShape || 'amendoado'}
                        onChange={(id) => setAvatar((p) => ({ ...p, eyeShape: id }))}
                      />
                      <ColorStepper
                        label="Cor dos Olhos"
                        testId="opcao-cor-olhos"
                        colors={AVATAR_EYE_COLORS}
                        value={avatar.eyeColor}
                        onChange={(color) => setAvatar((p) => ({ ...p, eyeColor: color }))}
                        swatchBackground={(color) => `radial-gradient(circle at 38% 35%, #ffffff66 8%, ${color} 55%, #07070A 95%)`}
                      />
                      <OptionStepper
                        label="Sobrancelhas"
                        testId="opcao-sobrancelhas"
                        options={AVATAR_EYEBROW_STYLES}
                        value={avatar.eyebrowStyle || 'natural'}
                        onChange={(id) => setAvatar((p) => ({ ...p, eyebrowStyle: id }))}
                      />
                    </div>
                  )}

                  {studioTab === 'nariz_boca' && (
                    <div className="space-y-2.5" data-testid="panel-nariz-boca">
                      <OptionStepper
                        label="Formato do Nariz"
                        testId="opcao-formato-nariz"
                        options={AVATAR_NOSE_SHAPES}
                        value={avatar.noseShape || 'classico'}
                        onChange={(id) => setAvatar((p) => ({ ...p, noseShape: id }))}
                      />
                      <OptionStepper
                        label="Formato da Boca"
                        testId="opcao-formato-boca"
                        options={AVATAR_MOUTH_SHAPES}
                        value={avatar.mouthShape || 'natural'}
                        onChange={(id) => setAvatar((p) => ({ ...p, mouthShape: id }))}
                      />
                    </div>
                  )}

                  {studioTab === 'cabelo_barba' && (
                    <div className="space-y-2.5" data-testid="panel-cabelo-barba">
                      <OptionStepper
                        label="Cabelo e Penteado"
                        testId="opcao-cabelo"
                        options={AVATAR_HAIR_STYLES_MALE}
                        value={avatar.hairStyle}
                        onChange={(id) => setAvatar((p) => ({ ...p, hairStyle: id }))}
                      />
                      <ColorStepper
                        label="Cor do Cabelo e da Barba"
                        testId="opcao-cor-cabelo"
                        colors={AVATAR_HAIR_COLORS}
                        value={avatar.hairColor}
                        onChange={(color) => setAvatar((p) => ({ ...p, hairColor: color }))}
                        swatchBackground={(color) => `radial-gradient(circle at 35% 30%, #ffffff44, ${color} 68%, #00000066 100%)`}
                      />
                      <OptionStepper
                        label="Barba e Bigode"
                        testId="opcao-barba"
                        options={AVATAR_FACIAL_HAIRS}
                        value={avatar.facialHair}
                        onChange={(id) => setAvatar((p) => ({ ...p, facialHair: id }))}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* SCREEN 3: DESCRIÇÃO DO PERSONAGEM (sem informações de vestimenta e sem cabelo) */}
          {activeSection === 'descricao' && (
            <div
              data-testid="creator-view-descricao"
              className="space-y-5"
            >
              <div
                data-testid="creator-portrait-preview-card"
                className="rounded-xl border border-[#D4AF37]/30 bg-[#14151D] p-5 sm:p-6 shadow-xl space-y-5"
              >
                <div className="text-center space-y-1">
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F4F1EA]">
                    Descrição do Personagem
                  </h2>
                  <p className="text-xs sm:text-sm text-[#9C978E]">
                    Confira os dados de origem e a aparência do seu personagem antes de iniciar a jornada.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-6">
                  <div className="shrink-0">
                    <AvatarPortrait
                      avatar={avatar}
                      age={18}
                      size={168}
                      className="ring-1 ring-[#D4AF37]/40 shadow-2xl"
                    />
                  </div>

                  <div className="flex-1 w-full space-y-3 text-center sm:text-left">
                    <div>
                      <div className="font-display text-[clamp(1.1rem,5.6vw,1.5rem)] font-bold text-[#F4F1EA] leading-tight whitespace-nowrap">
                        {firstName || 'Nome'} {lastName || 'Sobrenome'}
                      </div>
                      <div className="text-xs text-[#A6A199] mt-1">
                        {selectedDistrict.name} · New Nort
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-white/10 text-xs text-left">
                      <div className="rounded-lg bg-[#1A1B24] border border-white/10 p-3">
                        <div className="text-[10px] uppercase tracking-wider text-[#9C978E]">
                          Cargo Inicial
                        </div>
                        <div className="font-display text-sm font-bold text-[#D4AF37] mt-0.5">
                          Associado
                        </div>
                      </div>

                      <div className="rounded-lg bg-[#1A1B24] border border-white/10 p-3">
                        <div className="text-[10px] uppercase tracking-wider text-[#9C978E]">
                          Início da Trajetória
                        </div>
                        <div className="font-mono-num text-sm font-bold text-[#F4F1EA] mt-0.5">
                          Rodada 1
                        </div>
                      </div>

                      <div className="col-span-2 rounded-lg bg-[#1A1B24] border border-white/10 p-3 space-y-1">
                        <div className="text-[10px] uppercase tracking-wider text-[#9C978E]">
                          Distrito · {selectedDistrict.name}, New Nort
                        </div>
                        <div className="text-xs font-semibold" style={{ color: selectedDistrict.color }}>
                          Família: {selectedDistrict.ownerOrgName}
                        </div>
                        <p className="text-xs text-[#D6D2CA] leading-relaxed">{selectedDistrict.tagline}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {error && (
            <p className="text-sm text-red-400" role="alert">
              {error}
            </p>
          )}

          {/* Footer Step Navigation + Start CTA */}
          <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {activeSection !== 'registro' && (
                <button
                  type="button"
                  onClick={() =>
                    navigateSection(activeSection === 'descricao' ? 'personalizacao' : 'registro')
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-white/12 bg-[#18181F] hover:bg-[#22222B] text-xs sm:text-sm text-[#D6D2CA] font-medium transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Anterior</span>
                </button>
              )}

              {activeSection !== 'descricao' && (
                <button
                  type="button"
                  data-testid="creator-next-step-btn"
                  onClick={() =>
                    navigateSection(activeSection === 'registro' ? 'personalizacao' : 'descricao')
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#D4AF37]/40 bg-[#1B1810] hover:bg-[#272215] text-xs sm:text-sm text-[#D4AF37] font-semibold transition-colors cursor-pointer"
                >
                  <span>
                    {activeSection === 'registro' ? 'Ir para Personalização' : 'Ver Descrição'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="submit"
              data-start="true"
              className="w-full inline-flex items-center justify-center gap-2.5 px-7 py-3 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-[#F4F1EA] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
            >
              <UserCheck className="w-4 h-4" />
              Iniciar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
