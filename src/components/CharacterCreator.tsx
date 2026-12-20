import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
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
  AVATAR_SKIN_TONES,
  DEFAULT_AVATAR,
  INITIAL_ORGANIZATIONS,
  LAST_NAMES,
  MALE_NAMES,
} from '../game/constants';
import { EXCLUSIVE_GAME_MAPS, getGameMapInfoByCity } from '../game/mapShapes';
import { STARTING_ORIGINS } from '../game/sandbox';
import { AvatarConfig, StartingOriginId } from '../game/types';
import { CreateCharacterInput } from '../game/engine';
import { AvatarPortrait } from './AvatarPortrait';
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

export const CharacterCreator: React.FC<CharacterCreatorProps> = ({ onConfirm, onBack }) => {
  const [activeSection, setActiveSection] = useState<CreatorSectionTab>('registro');
  const [firstName, setFirstName] = useState(
    () => MALE_NAMES[Math.floor(Math.random() * MALE_NAMES.length)]
  );
  const [lastName, setLastName] = useState(
    () => LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)]
  );
  const [birthCity, setBirthCity] = useState<string>(
    () => EXCLUSIVE_GAME_MAPS[Math.floor(Math.random() * EXCLUSIVE_GAME_MAPS.length)].cityName
  );
  const [startingOrigin, setStartingOrigin] = useState<Exclude<StartingOriginId, 'classic'>>('civil');
  const [startingAge, setStartingAge] = useState<number>(24);
  const [startingOrgId, setStartingOrgId] = useState<string>(INITIAL_ORGANIZATIONS[0].id);
  const [avatar, setAvatar] = useState<AvatarConfig>(() => buildRandomCreatorAvatar());
  const [studioTab, setStudioTab] = useState<StudioCategoryTab>('rosto');
  const [error, setError] = useState<string | null>(null);

  const randomizeFaceOnly = () => {
    setAvatar(buildRandomCreatorAvatar());
  };

  const handleRandomize = () => {
    const f = MALE_NAMES[Math.floor(Math.random() * MALE_NAMES.length)];
    const l = LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)];
    const map = EXCLUSIVE_GAME_MAPS[Math.floor(Math.random() * EXCLUSIVE_GAME_MAPS.length)];
    setFirstName(f);
    setLastName(l);
    setBirthCity(map.cityName);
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
    onConfirm({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      birthCity,
      country: 'República de Valdoria',
      avatar: { ...avatar, gender: 'M', agingLevel: 'auto', outfit: 'neutro' },
      startingOrigin,
      startingAge,
      startingOrgId: startingOrigin === 'civil' ? undefined : startingOrgId,
    });
  };

  const sectionSteps: { id: CreatorSectionTab; step: string; label: string; icon: React.ElementType }[] = [
    { id: 'registro', step: '1', label: 'Origem & Início', icon: FileText },
    { id: 'personalizacao', step: '2', label: 'Personalização', icon: Palette },
    { id: 'descricao', step: '3', label: 'Descrição', icon: User },
  ];
  const selectedOriginDef =
    STARTING_ORIGINS.find((o) => o.id === startingOrigin) ?? STARTING_ORIGINS[0];

  const selectedMap = getGameMapInfoByCity(birthCity);
  const cityUf = selectedMap.code;
  const cityDescription = selectedMap.tagline;

  return (
    <div className="min-h-screen bg-[#09090B] text-[#F4F1EA] flex flex-col justify-center px-3 py-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl w-full mx-auto space-y-4">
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
                  Origem &amp; Início da Trajetória
                </h1>
                <p className="text-xs sm:text-sm text-[#A6A199] mt-1">
                  Escolha sua classe social inicial no modo sandbox com passagem de tempo por rodadas e envelhecimento realista.
                </p>
              </div>

              {/* 3 Adult Starting Origins */}
              <div className="space-y-2">
                <span className="block text-xs font-medium text-[#C5C0B8]">
                  Escolha sua Origem (3 Caminhos)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {STARTING_ORIGINS.map((origin) => {
                    const active = startingOrigin === origin.id;
                    return (
                      <button
                        key={origin.id}
                        type="button"
                        data-testid={`origin-card-${origin.id}`}
                        onClick={() => setStartingOrigin(origin.id)}
                        className={`text-left rounded-xl border p-3.5 space-y-2 transition-colors cursor-pointer ${
                          active
                            ? 'border-[#D4AF37] bg-[#1F1A10]'
                            : 'border-white/12 bg-[#18181F] hover:border-white/25'
                        }`}
                      >
                        <div>
                          <div className="font-display text-sm font-bold text-[#F4F1EA] leading-snug">
                            {origin.title}
                          </div>
                          <div className="text-[11px] text-[#D4AF37] mt-0.5">{origin.subtitle}</div>
                        </div>
                        <p className="text-[11px] text-[#B5B0A8] leading-snug">{origin.description}</p>
                        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] font-mono-num text-emerald-400 pt-1.5 border-t border-white/8">
                          <span className="whitespace-nowrap">
                            Caixa: ${origin.startingCash.toLocaleString('pt-BR')}
                          </span>
                          <span className="whitespace-nowrap">
                            Banco: ${origin.startingBank.toLocaleString('pt-BR')}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Starting Age & Org Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-white/10 bg-[#15151B] p-3.5">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#C5C0B8]">Idade Inicial</span>
                    <span className="font-mono-num font-bold text-[#D4AF37]">{startingAge} anos</span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={32}
                    step={1}
                    value={startingAge}
                    onChange={(e) => setStartingAge(Number(e.target.value))}
                    aria-label="Idade inicial do personagem"
                    className="w-full accent-[#D4AF37]"
                  />
                  <div className="flex justify-between text-[10px] font-mono-num text-[#8E8A82]">
                    <span>20 anos</span>
                    <span>Rodada 1</span>
                    <span>32 anos</span>
                  </div>
                </div>

                {startingOrigin !== 'civil' ? (
                  <div className="space-y-1.5">
                    <label htmlFor="startingOrgSelect" className="block text-xs font-medium text-[#C5C0B8]">
                      Família Inicial
                    </label>
                    <select
                      id="startingOrgSelect"
                      data-testid="starting-org-select"
                      value={startingOrgId}
                      onChange={(e) => setStartingOrgId(e.target.value)}
                      className="w-full min-h-[42px] rounded-lg bg-[#1A1A22] border border-white/15 px-3 text-xs sm:text-sm text-[#F4F1EA] focus:outline-none focus:border-[#D4AF37]"
                    >
                      {INITIAL_ORGANIZATIONS.map((org) => (
                        <option key={org.id} value={org.id}>
                          {org.name} ({org.territory})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="text-xs text-[#9C978E] flex items-center leading-snug">
                    Como Civil você começa sem vínculo com Famílias, livre para criar sua própria gangue ou seguir a lei.
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                    placeholder="Ex: Lorenzo"
                    maxLength={24}
                    className="w-full h-11 rounded-lg bg-[#18181F] border border-white/12 px-3.5 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#D4AF37]"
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
                    placeholder="Ex: Bellini"
                    maxLength={24}
                    className="w-full h-11 rounded-lg bg-[#18181F] border border-white/12 px-3.5 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>


                <div className="sm:col-span-2 space-y-2">
                  <span className="block text-xs font-medium text-[#C5C0B8]">
                    Mapa de Origem (Exclusivo do Jogo)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {EXCLUSIVE_GAME_MAPS.map((map) => {
                      const active = birthCity === map.cityName;
                      return (
                        <button
                          key={map.key}
                          type="button"
                          data-testid={`creator-map-${map.key}`}
                          onClick={() => setBirthCity(map.cityName)}
                          className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                            active
                              ? 'border-[#D4AF37] bg-[#1E1A10]'
                              : 'border-white/12 bg-[#18181F] hover:border-white/25'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-[#F4F1EA]">
                              <MapPin className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                              {map.cityName}
                            </span>
                            <span className="font-mono-num text-[11px] font-bold text-[#D4AF37]">
                              {map.code}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#A6A199] mt-1 leading-snug">
                            {map.tagline}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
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
                  className="grid grid-cols-2 sm:grid-cols-4 gap-1 bg-[#171820] p-1.5 border-b border-white/10"
                >
                  {[
                    { id: 'rosto' as StudioCategoryTab, label: 'Rosto & Orelhas', icon: User },
                    { id: 'olhos' as StudioCategoryTab, label: 'Olhos & Sobr.', icon: Eye },
                    { id: 'nariz_boca' as StudioCategoryTab, label: 'Nariz & Boca', icon: Smile },
                    { id: 'cabelo_barba' as StudioCategoryTab, label: 'Cabelo & Barba', icon: Scissors },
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

                <div data-testid="creator-options-scroll-area" className="p-4 space-y-4">
                  {studioTab === 'rosto' && (
                    <div className="space-y-4" data-testid="panel-rosto">
                      {/* 1. Formato do Rosto */}
                      <div>
                        <span className="block text-xs font-medium text-[#C5C0B8] mb-2">
                          1. Formato do Rosto
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                          {AVATAR_FACE_SHAPES.map((shape) => {
                            const active = (avatar.faceShape || 'oval') === shape.id;
                            return (
                              <button
                                key={shape.id}
                                type="button"
                                data-testid={`face-shape-${shape.id}`}
                                onClick={() => setAvatar((p) => ({ ...p, faceShape: shape.id }))}
                                className={`py-2 px-2.5 rounded-lg border text-xs font-medium text-left cursor-pointer transition-colors ${
                                  active
                                    ? 'border-[#D4AF37] bg-[#211C11] text-[#F4F1EA]'
                                    : 'border-white/10 bg-[#1A1B23] text-[#A6A199] hover:border-white/25'
                                }`}
                              >
                                {shape.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* 2. Formato das Orelhas */}
                      <div data-testid="ear-shape-options">
                        <span className="block text-xs font-medium text-[#C5C0B8] mb-2">
                          2. Formato das Orelhas
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                          {AVATAR_EAR_SHAPES.map((ear) => {
                            const active = (avatar.earShape || 'natural') === ear.id;
                            return (
                              <button
                                key={ear.id}
                                type="button"
                                data-testid={`ear-shape-${ear.id}`}
                                onClick={() => setAvatar((p) => ({ ...p, earShape: ear.id }))}
                                className={`py-2 px-2.5 rounded-lg border text-xs font-medium text-left cursor-pointer transition-colors ${
                                  active
                                    ? 'border-[#D4AF37] bg-[#211C11] text-[#F4F1EA]'
                                    : 'border-white/10 bg-[#1A1B23] text-[#A6A199] hover:border-white/25'
                                }`}
                              >
                                {ear.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* 3. Tom de Pele */}
                      <div>
                        <span className="block text-xs font-medium text-[#C5C0B8] mb-2">
                          3. Tom de Pele (Textura 3D Suave)
                        </span>
                        <div className="flex gap-2.5 flex-wrap">
                          {AVATAR_SKIN_TONES.map((tone) => (
                            <button
                              key={tone}
                              type="button"
                              aria-label={`Tom de pele ${tone}`}
                              onClick={() => setAvatar((prev) => ({ ...prev, skinTone: tone }))}
                              className={`w-8 h-8 rounded-full border-2 cursor-pointer transition-transform shadow-md ${
                                avatar.skinTone === tone
                                  ? 'border-[#D4AF37] scale-110 ring-2 ring-[#D4AF37]/30'
                                  : 'border-white/20'
                              }`}
                              style={{
                                background: `radial-gradient(circle at 35% 30%, #ffffff44, ${tone} 65%, #00000055 100%)`,
                              }}
                            />
                          ))}
                        </div>
                      </div>

                      {/* 4. Cicatrizes e Marcas Faciais */}
                      <div>
                        <span className="block text-xs font-medium text-[#C5C0B8] mb-2">
                          4. Cicatrizes & Marcas Faciais Realistas
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                          {AVATAR_FACIAL_MARKS.map((mk) => {
                            const active = (avatar.facialMark || 'nenhuma') === mk.id;
                            return (
                              <button
                                key={mk.id}
                                type="button"
                                data-testid={`facial-mark-${mk.id}`}
                                onClick={() =>
                                  setAvatar((p) => ({
                                    ...p,
                                    facialMark: mk.id,
                                    accessory: mk.id.startsWith('cicatriz')
                                      ? 'cicatriz'
                                      : p.accessory === 'cicatriz'
                                      ? 'nenhum'
                                      : p.accessory,
                                  }))
                                }
                                className={`py-2 px-2.5 rounded-lg border text-xs font-medium text-left cursor-pointer transition-colors ${
                                  active
                                    ? 'border-[#D4AF37] bg-[#211C11] text-[#F4F1EA]'
                                    : 'border-white/10 bg-[#1A1B23] text-[#A6A199] hover:border-white/25'
                                }`}
                              >
                                {mk.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {studioTab === 'olhos' && (
                    <div className="space-y-4" data-testid="panel-olhos">
                      <div>
                        <span className="block text-xs font-medium text-[#C5C0B8] mb-2">
                          Formato dos Olhos
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                          {AVATAR_EYE_SHAPES.map((sh) => {
                            const active = (avatar.eyeShape || 'amendoado') === sh.id;
                            return (
                              <button
                                key={sh.id}
                                type="button"
                                data-testid={`eye-shape-${sh.id}`}
                                onClick={() => setAvatar((p) => ({ ...p, eyeShape: sh.id }))}
                                className={`py-2 px-2.5 rounded-lg border text-xs font-medium text-left cursor-pointer transition-colors ${
                                  active
                                    ? 'border-[#D4AF37] bg-[#211C11] text-[#F4F1EA]'
                                    : 'border-white/10 bg-[#1A1B23] text-[#A6A199] hover:border-white/25'
                                }`}
                              >
                                {sh.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <span className="block text-xs font-medium text-[#C5C0B8] mb-2">
                          Cor da Íris 3D
                        </span>
                        <div className="flex gap-2.5 flex-wrap">
                          {AVATAR_EYE_COLORS.map((color) => (
                            <button
                              key={color}
                              type="button"
                              aria-label={`Cor dos olhos ${color}`}
                              onClick={() => setAvatar((p) => ({ ...p, eyeColor: color }))}
                              className={`w-8 h-8 rounded-full border-2 cursor-pointer transition-transform shadow-md ${
                                avatar.eyeColor === color
                                  ? 'border-[#D4AF37] scale-110 ring-2 ring-[#D4AF37]/30'
                                  : 'border-white/20'
                              }`}
                              style={{
                                background: `radial-gradient(circle at 38% 35%, #ffffff66 8%, ${color} 55%, #07070A 95%)`,
                              }}
                            />
                          ))}
                        </div>
                      </div>

                      <div>
                        <span className="block text-xs font-medium text-[#C5C0B8] mb-2">
                          Sobrancelhas
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                          {AVATAR_EYEBROW_STYLES.map((br) => {
                            const active = (avatar.eyebrowStyle || 'natural') === br.id;
                            return (
                              <button
                                key={br.id}
                                type="button"
                                data-testid={`eyebrow-${br.id}`}
                                onClick={() => setAvatar((p) => ({ ...p, eyebrowStyle: br.id }))}
                                className={`py-2 px-2.5 rounded-lg border text-xs font-medium text-left cursor-pointer transition-colors ${
                                  active
                                    ? 'border-[#D4AF37] bg-[#211C11] text-[#F4F1EA]'
                                    : 'border-white/10 bg-[#1A1B23] text-[#A6A199] hover:border-white/25'
                                }`}
                              >
                                {br.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {studioTab === 'nariz_boca' && (
                    <div className="space-y-4" data-testid="panel-nariz-boca">
                      <div>
                        <span className="block text-xs font-medium text-[#C5C0B8] mb-2">
                          Formato do Nariz
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                          {AVATAR_NOSE_SHAPES.map((ns) => {
                            const active = (avatar.noseShape || 'classico') === ns.id;
                            return (
                              <button
                                key={ns.id}
                                type="button"
                                data-testid={`nose-shape-${ns.id}`}
                                onClick={() => setAvatar((p) => ({ ...p, noseShape: ns.id }))}
                                className={`py-2 px-2.5 rounded-lg border text-xs font-medium text-left cursor-pointer transition-colors ${
                                  active
                                    ? 'border-[#D4AF37] bg-[#211C11] text-[#F4F1EA]'
                                    : 'border-white/10 bg-[#1A1B23] text-[#A6A199] hover:border-white/25'
                                }`}
                              >
                                {ns.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <span className="block text-xs font-medium text-[#C5C0B8] mb-2">
                          Formato da Boca
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                          {AVATAR_MOUTH_SHAPES.map((ms) => {
                            const active = (avatar.mouthShape || 'natural') === ms.id;
                            return (
                              <button
                                key={ms.id}
                                type="button"
                                data-testid={`mouth-shape-${ms.id}`}
                                onClick={() => setAvatar((p) => ({ ...p, mouthShape: ms.id }))}
                                className={`py-2 px-2.5 rounded-lg border text-xs font-medium text-left cursor-pointer transition-colors ${
                                  active
                                    ? 'border-[#D4AF37] bg-[#211C11] text-[#F4F1EA]'
                                    : 'border-white/10 bg-[#1A1B23] text-[#A6A199] hover:border-white/25'
                                }`}
                              >
                                {ms.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {studioTab === 'cabelo_barba' && (
                    <div className="space-y-4" data-testid="panel-cabelo-barba">
                      <div>
                        <span className="block text-xs font-medium text-[#C5C0B8] mb-2">
                          Cor dos Fios (Cabelo & Barba)
                        </span>
                        <div className="flex gap-2.5 flex-wrap">
                          {AVATAR_HAIR_COLORS.map((color) => (
                            <button
                              key={color}
                              type="button"
                              aria-label={`Cor de cabelo ${color}`}
                              onClick={() => setAvatar((prev) => ({ ...prev, hairColor: color }))}
                              className={`w-8 h-8 rounded-full border-2 cursor-pointer transition-transform shadow-md ${
                                avatar.hairColor === color
                                  ? 'border-[#D4AF37] scale-110 ring-2 ring-[#D4AF37]/30'
                                  : 'border-white/20'
                              }`}
                              style={{
                                background: `radial-gradient(circle at 35% 30%, #ffffff44, ${color} 68%, #00000066 100%)`,
                              }}
                            />
                          ))}
                        </div>
                      </div>

                      <div>
                        <span className="block text-xs font-medium text-[#C5C0B8] mb-2">
                          Cabelo & Penteado 3D ({AVATAR_HAIR_STYLES_MALE.length} estilos)
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                          {AVATAR_HAIR_STYLES_MALE.map((h) => {
                            const active = avatar.hairStyle === h.id;
                            return (
                              <button
                                key={h.id}
                                type="button"
                                data-testid={`hair-style-${h.id}`}
                                onClick={() => setAvatar((p) => ({ ...p, hairStyle: h.id }))}
                                className={`py-2 px-2.5 rounded-lg border text-xs font-medium text-left cursor-pointer transition-colors ${
                                  active
                                    ? 'border-[#D4AF37] bg-[#211C11] text-[#F4F1EA]'
                                    : 'border-white/10 bg-[#1A1B23] text-[#A6A199] hover:border-white/25'
                                }`}
                              >
                                {h.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <span className="block text-xs font-medium text-[#C5C0B8] mb-2">
                          Barba & Bigode
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                          {AVATAR_FACIAL_HAIRS.map((fh) => {
                            const active = avatar.facialHair === fh.id;
                            return (
                              <button
                                key={fh.id}
                                type="button"
                                data-testid={`facial-hair-${fh.id}`}
                                onClick={() => setAvatar((p) => ({ ...p, facialHair: fh.id }))}
                                className={`py-2 px-2.5 rounded-lg border text-xs font-medium text-left cursor-pointer transition-colors ${
                                  active
                                    ? 'border-[#D4AF37] bg-[#211C11] text-[#F4F1EA]'
                                    : 'border-white/10 bg-[#1A1B23] text-[#A6A199] hover:border-white/25'
                                }`}
                              >
                                {fh.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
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
                      <div className="font-display text-2xl font-bold text-[#F4F1EA] leading-tight break-words">
                        {firstName || 'Nome'} {lastName || 'Sobrenome'}
                      </div>
                      <div className="text-xs text-[#A6A199] mt-1">
                        {birthCity} ({cityUf}) · República de Valdoria
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 border-t border-white/10 text-xs text-left">
                      <div className="rounded-lg bg-[#1A1B24] border border-white/10 p-3">
                        <div className="text-[10px] uppercase tracking-wider text-[#9C978E]">
                          Origem Escolhida
                        </div>
                        <div className="font-display text-sm font-bold text-[#D4AF37] mt-0.5">
                          {selectedOriginDef.title}
                        </div>
                      </div>

                      <div className="rounded-lg bg-[#1A1B24] border border-white/10 p-3">
                        <div className="text-[10px] uppercase tracking-wider text-[#9C978E]">
                          Início da Trajetória
                        </div>
                        <div className="font-mono-num text-sm font-bold text-[#F4F1EA] mt-0.5">
                          Rodada 1 · {startingAge} anos
                        </div>
                      </div>

                      <div className="sm:col-span-2 rounded-lg bg-[#1A1B24] border border-white/10 p-3">
                        <div className="text-[10px] uppercase tracking-wider text-[#9C978E]">
                          Origem · {birthCity} ({cityUf})
                        </div>
                        <p className="text-xs text-[#D6D2CA] mt-1 leading-relaxed">{cityDescription}</p>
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
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-[#F4F1EA] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
            >
              <UserCheck className="w-4 h-4" />
              Iniciar Trajetória (Rodada 1 · {startingAge} anos)
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
