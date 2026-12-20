import React, { useEffect, useRef, useState } from 'react';
import { ChevronRight, FolderOpen, Play, Plus, Trash2 } from 'lucide-react';
import { GameState } from '../game/types';
import { getOrgRankLabel } from '../game/constants';
import { formatCurrency, calculateNetWorth } from '../game/engine';
import { AvatarPortrait } from './AvatarPortrait';
import { OrgFlag } from './OrgFlag';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  savedGames: GameState[];
  onStartNew: () => void;
  onContinueLife: (lifeId: string) => void;
  onDeleteLife: (lifeId: string) => void;
  onStartTestMode?: () => void;
  onImportJson: (jsonText: string) => void;
  importError: string | null;
}

/** Logo exclusiva de pistola clássica da máfia em aço escovado e ouro envelhecido */
const MafiaGunLogo: React.FC = () => (
  <div
    data-testid="gun-logo-emblem"
    className="relative inline-flex items-center justify-center"
  >
    {/* Aura discreta carmesim e dourada atrás do emblema */}
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -inset-4 rounded-full opacity-55 blur-2xl"
      style={{
        background:
          'radial-gradient(circle, rgba(212,175,55,0.28) 0%, rgba(153,27,27,0.34) 48%, transparent 74%)',
      }}
    />

    <svg
      width="210"
      height="108"
      viewBox="0 0 220 112"
      fill="none"
      role="img"
      aria-label="Logo de Arma Mafia Life"
      className="relative w-[176px] sm:w-[214px] h-auto drop-shadow-[0_14px_28px_rgba(0,0,0,0.78)]"
    >
      <defs>
        <linearGradient id="gunSlideGold" x1="28" y1="18" x2="202" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8E7A1" />
          <stop offset="32%" stopColor="#D4AF37" />
          <stop offset="70%" stopColor="#9D7A22" />
          <stop offset="100%" stopColor="#E6C665" />
        </linearGradient>
        <linearGradient id="gunSteelBody" x1="36" y1="24" x2="196" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B3D47" />
          <stop offset="45%" stopColor="#1D1E24" />
          <stop offset="100%" stopColor="#111116" />
        </linearGradient>
        <linearGradient id="gunFrameDark" x1="40" y1="44" x2="148" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2B2C34" />
          <stop offset="100%" stopColor="#121217" />
        </linearGradient>
        <linearGradient id="gunGripWood" x1="44" y1="56" x2="78" y2="104" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6E1818" />
          <stop offset="50%" stopColor="#491012" />
          <stop offset="100%" stopColor="#2A090B" />
        </linearGradient>
        <linearGradient id="crestLine" x1="8" y1="56" x2="212" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D4AF37" stopOpacity="0" />
          <stop offset="22%" stopColor="#D4AF37" stopOpacity="0.48" />
          <stop offset="50%" stopColor="#F5DD8A" stopOpacity="0.72" />
          <stop offset="78%" stopColor="#D4AF37" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Moldura geométrica Art-Déco discreta atrás da arma */}
      <line x1="8" y1="56" x2="212" y2="56" stroke="url(#crestLine)" strokeWidth="1" />
      <path
        d="M52 10 H168 L178 18 M52 10 L42 18"
        stroke="#D4AF37"
        strokeOpacity="0.34"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <path
        d="M66 104 H168 L176 98"
        stroke="#D4AF37"
        strokeOpacity="0.24"
        strokeWidth="1"
        strokeLinecap="round"
      />

      {/* Cão (hammer) engatilhado */}
      <path
        d="M44 26 L36 18 C34.5 16.5 32 18 33 20.5 L37.5 29 Z"
        fill="url(#gunSlideGold)"
        stroke="#0A0A0D"
        strokeWidth="1"
      />

      {/* Ponta do cano (muzzle) */}
      <rect
        x="192"
        y="27"
        width="10"
        height="11"
        rx="1.5"
        fill="url(#gunSlideGold)"
        stroke="#0D0D11"
        strokeWidth="1"
      />

      {/* Ferrolho (slide) principal em aço escuro com contorno dourado */}
      <path
        d="M44 22 H188 C191.5 22 194 24.2 194 27.5 V42.5 H43 L40 37 V26 C40 23.6 41.8 22 44 22 Z"
        fill="url(#gunSteelBody)"
        stroke="url(#gunSlideGold)"
        strokeWidth="1.6"
      />

      {/* Alça e massa de mira */}
      <path d="M48 22 L51 17.5 H57 L58.5 22 Z" fill="url(#gunSlideGold)" />
      <path d="M180 22 L183 17 H187.5 L189 22 Z" fill="url(#gunSlideGold)" />

      {/* Janela de ejeção dourada */}
      <path
        d="M112 24.5 H140 L137.5 31.5 H112 Z"
        fill="#0D0D11"
        stroke="#D4AF37"
        strokeOpacity="0.72"
        strokeWidth="1.1"
      />

      {/* Friso metálico superior do ferrolho */}
      <line
        x1="78"
        y1="35.5"
        x2="188"
        y2="35.5"
        stroke="url(#gunSlideGold)"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeOpacity="0.88"
      />

      {/* Ranhuras traseiras (slide serrations) */}
      <g stroke="#D4AF37" strokeWidth="1.45" strokeLinecap="round" strokeOpacity="0.78">
        <line x1="48" y1="26.5" x2="45.5" y2="39" />
        <line x1="53.5" y1="26.5" x2="51" y2="39" />
        <line x1="59" y1="26.5" x2="56.5" y2="39" />
        <line x1="64.5" y1="26.5" x2="62" y2="39" />
        <line x1="70" y1="26.5" x2="67.5" y2="39" />
      </g>

      {/* Armação inferior (frame) + protetor de guarda-mato */}
      <path
        d="M42 42.5 H187 L183 49.5 H132 L127 54 H96 L83 62 L69 102 C68 104.8 65.4 106.5 62.5 106.5 H38.5 C35.2 106.5 33 103.5 34.2 100.4 L48.5 57.5 C49.5 54.4 48 51.2 44.5 50 L37.5 47.6 C35.5 46.8 36 42.5 42 42.5 Z"
        fill="url(#gunFrameDark)"
        stroke="url(#gunSlideGold)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Guarda-mato (trigger guard) */}
      <path
        d="M84 53.5 H122 C125 53.5 126.8 56.2 125.7 59 L121.8 68.5 C120.8 71 118.4 72.5 115.6 72.5 H83.5"
        fill="none"
        stroke="url(#gunSlideGold)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Gatilho curvado */}
      <path
        d="M107.5 54 C106 60.5 103 65 98.5 67.5"
        fill="none"
        stroke="#F2D77E"
        strokeWidth="2.3"
        strokeLinecap="round"
      />

      {/* Trava de segurança e pino de desmontagem */}
      <rect x="75" y="45" width="16" height="4" rx="1.5" fill="url(#gunSlideGold)" />
      <circle cx="98" cy="47" r="2.2" fill="#D4AF37" />

      {/* Empunhadura (grip) em madeira carmesim com detalhe em losango dourado */}
      <path
        d="M54 58 L75 61 L63.5 98.5 L42 97.5 Z"
        fill="url(#gunGripWood)"
        stroke="#D4AF37"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      {/* Textura diagonal da empunhadura */}
      <g stroke="#D4AF37" strokeOpacity="0.28" strokeWidth="0.9">
        <line x1="54" y1="64" x2="71" y2="71" />
        <line x1="51.5" y1="71" x2="68.5" y2="78" />
        <line x1="49" y1="78" x2="66" y2="85" />
        <line x1="46.5" y1="85" x2="63.5" y2="92" />
      </g>
      {/* Medalhão dourado central na coronha */}
      <polygon
        points="58.5,73 63,78 58.5,83 54,78"
        fill="#D4AF37"
        stroke="#1C0809"
        strokeWidth="0.9"
      />
      {/* Parafusos de latão */}
      <circle cx="63.5" cy="64" r="1.8" fill="#F2D77E" />
      <circle cx="53.5" cy="92.5" r="1.8" fill="#F2D77E" />
    </svg>
  </div>
);

export const TitleScreen: React.FC<TitleScreenProps> = ({
  savedGames,
  onStartNew,
  onContinueLife,
  onDeleteLife,
  onImportJson,
  importError,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const primaryAliveSave = savedGames.find((s) => s.character.alive) ?? null;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'BUTTON' || activeTag === 'INPUT') return;
        e.preventDefault();
        if (primaryAliveSave && primaryAliveSave.lifeId) {
          onContinueLife(primaryAliveSave.lifeId);
        } else {
          onStartNew();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [primaryAliveSave, onContinueLife, onStartNew]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const hasSavedGames = savedGames.length > 0;

  return (
    <main className="relative min-h-screen w-full overflow-x-hidden bg-[#09090B] flex flex-col justify-between">
      {/* Subtle Top & Bottom Art-Deco Gold Hairlines */}
      <div className="pointer-events-none absolute top-0 inset-x-0 h-px noir-gold-hairline z-20" />
      <div className="pointer-events-none absolute bottom-0 inset-x-0 h-px noir-gold-hairline opacity-40 z-20" />

      {/* Clean Noir Obsidian Studio Backdrop (sem imagem de fundo) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 52% at 50% 18%, rgba(153,27,27,0.18) 0%, rgba(18,14,16,0.55) 45%, #09090B 82%)',
          }}
        />
        <div
          className="absolute inset-0 opacity-45"
          style={{
            background:
              'radial-gradient(circle at 50% 0%, rgba(212,175,55,0.11) 0%, transparent 56%)',
          }}
        />
        {/* Moldura geométrica sutil nas bordas em telas maiores */}
        <div className="hidden lg:block absolute inset-6 rounded-3xl border border-white/[0.04]" />
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-4 py-4 sm:py-6 sm:px-8 lg:px-14 landscape:max-h-[100dvh]">
        <div
          className={`w-full ${
            hasSavedGames
              ? 'max-w-5xl grid grid-cols-1 sm:grid-cols-12 gap-5 lg:gap-10 items-center'
              : 'max-w-4xl grid grid-cols-1 sm:grid-cols-12 gap-6 sm:gap-10 lg:gap-14 items-center'
          }`}
        >
          {/* Brand Column: Gun Logo + Title (+ Actions when saved lives exist) */}
          <div
            className={`${
              hasSavedGames
                ? 'sm:col-span-6'
                : 'sm:col-span-7'
            } flex flex-col items-center sm:items-start text-center sm:text-left space-y-3 sm:space-y-4`}
          >
            {/* Bespoke Gun Logo & Typography Lockup */}
            <div className="space-y-2 sm:space-y-3 animate-title-reveal flex flex-col items-center sm:items-start">
              <div className="scale-90 sm:scale-100 origin-center sm:origin-left">
                <MafiaGunLogo />
              </div>

              <div className="space-y-1.5 text-center sm:text-left">
                <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.24em] text-[#D4AF37]/85 font-semibold justify-center sm:justify-start">
                  <span className="h-px w-6 bg-[#D4AF37]/45" />
                  <span>Crônica de Poder e Honra</span>
                  <span className="h-px w-6 bg-[#D4AF37]/45" />
                </div>

                <h1 className="font-display text-3xl sm:text-4xl lg:text-6xl font-bold tracking-tight text-[#F4F1EA] leading-[1.04]">
                  Mafia Life
                  <span className="block text-lg sm:text-xl lg:text-3xl font-semibold text-[#D4AF37] mt-1">
                    O Império do Crime
                  </span>
                </h1>

                <p className="text-xs sm:text-sm text-[#B8B3AA] leading-relaxed max-w-md mx-auto sm:mx-0">
                  Escolha sua origem adulta — Civil, Associado ou Herdeiro — e construa seu império rodada após rodada entre negócios, alianças, justiça e disputas de rua.
                </p>
              </div>
            </div>

            {/* Action Buttons inline only when saved lives occupy the right column */}
            {hasSavedGames && (
              <div
                style={{ animationDelay: '100ms' }}
                className="animate-title-reveal w-full max-w-md space-y-2.5 mx-auto sm:mx-0"
              >
                <button
                  type="button"
                  data-start={!primaryAliveSave ? 'true' : undefined}
                  data-testid="start-new-life-btn"
                  onClick={onStartNew}
                  className={`btn-tactile w-full min-h-[46px] inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl font-semibold text-sm text-center leading-tight cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF37] ${
                    primaryAliveSave
                      ? 'border border-[#D4AF37]/50 bg-[#15151B] hover:bg-[#1E1E27] text-[#F1D579]'
                      : 'bg-gradient-to-b from-[#B91C1C] to-[#871414] hover:from-[#CC2424] hover:to-[#991B1B] border border-[#D4AF37]/45 shadow-lg shadow-[#991B1B]/30 text-[#F4F1EA]'
                  }`}
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>Criar Nova Vida</span>
                </button>

                <div className="flex flex-wrap items-stretch justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="btn-tactile flex-1 min-w-[160px] min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-white/12 bg-[#121218] hover:bg-[#1B1B24] hover:border-[#D4AF37]/35 text-[#E4E0D8] text-xs sm:text-sm font-medium text-center leading-tight cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
                  >
                    <FolderOpen className="w-4 h-4 text-[#D4AF37] shrink-0" />
                    <span>Importar Arquivo</span>
                  </button>

                  <PWAInstallButton variant="title" />
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileChange}
                  className="hidden"
                  aria-label="Importar arquivo de progresso"
                />

                {importError && (
                  <p className="text-xs sm:text-sm text-red-400 pt-1" role="alert">
                    {importError}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Right Action Panel when no saved lives exist */}
          {!hasSavedGames && (
            <section
              style={{ animationDelay: '100ms' }}
              className="sm:col-span-5 animate-title-reveal w-full max-w-sm sm:max-w-none mx-auto rounded-2xl border border-white/10 bg-[#101015]/92 p-5 sm:p-6 shadow-2xl space-y-3"
            >
              <div className="border-b border-white/8 pb-2.5 space-y-0.5 text-center sm:text-left">
                <div className="text-xs uppercase tracking-[0.16em] text-[#D4AF37] font-semibold">
                  Começar Campanha
                </div>
                <p className="text-[11px] text-[#9C978E]">
                  Inicie uma nova trajetória ou recupere um arquivo local.
                </p>
              </div>

              <button
                type="button"
                data-start="true"
                data-testid="start-new-life-btn"
                onClick={onStartNew}
                className="btn-tactile w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl font-semibold text-sm text-center leading-tight cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF37] bg-gradient-to-b from-[#B91C1C] to-[#871414] hover:from-[#CC2424] hover:to-[#991B1B] border border-[#D4AF37]/45 shadow-lg shadow-[#991B1B]/30 text-[#F4F1EA]"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Criar Nova Vida</span>
              </button>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="btn-tactile w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-white/12 bg-[#121218] hover:bg-[#1B1B24] hover:border-[#D4AF37]/35 text-[#E4E0D8] text-xs sm:text-sm font-medium text-center leading-tight cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
                >
                  <FolderOpen className="w-4 h-4 text-[#D4AF37] shrink-0" />
                  <span>Importar Arquivo</span>
                </button>

                <PWAInstallButton variant="title" />
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
                aria-label="Importar arquivo de progresso"
              />

              {importError && (
                <p className="text-xs sm:text-sm text-red-400 pt-1 text-center sm:text-left" role="alert">
                  {importError}
                </p>
              )}
            </section>
          )}

          {/* Saved Lives Panel (right column on landscape/desktop) */}
          {hasSavedGames && (
            <section
              data-testid="saved-lives-list"
              style={{ animationDelay: '70ms' }}
              className="sm:col-span-6 animate-title-reveal w-full max-w-md sm:max-w-none mx-auto rounded-2xl border border-white/10 bg-[#101015]/95 p-4 sm:p-5 shadow-2xl space-y-3"
            >
              <div className="flex items-center justify-between gap-2 border-b border-white/8 pb-2.5">
                <span className="text-xs uppercase tracking-[0.16em] text-[#D4AF37] font-semibold">
                  Vidas Salvas ({savedGames.length})
                </span>
                <span className="text-[11px] text-[#9C978E]">
                  Escolha uma vida para continuar
                </span>
              </div>

              <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-0.5">
                {savedGames.map((save, idx) => {
                  const lifeId = save.lifeId || `save-${idx}`;
                  const savedOrg = save.membership
                    ? save.organizations.find((o) => o.id === save.membership?.orgId)
                    : null;
                  const isConfirmingDelete = confirmDeleteId === lifeId;

                  return (
                    <div
                      key={lifeId}
                      data-testid={`saved-life-card-${lifeId}`}
                      className="rounded-xl border border-white/10 bg-[#15151C] hover:border-[#D4AF37]/40 transition-colors p-3 sm:p-3.5 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <AvatarPortrait
                            avatar={save.character.avatar}
                            age={save.character.age}
                            imprisoned={save.police.imprisoned}
                            alive={save.character.alive}
                            size={46}
                            className="shrink-0 ring-1 ring-[#D4AF37]/45"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-display font-bold text-[#F4F1EA] leading-snug break-words">
                              {save.character.firstName} {save.character.lastName}
                            </div>
                            <div className="text-[11px] text-[#A8A39B] mt-0.5 flex flex-wrap items-center gap-1.5 leading-snug">
                              {savedOrg && (
                                <OrgFlag orgId={savedOrg.id} className="w-4 h-3 shrink-0" />
                              )}
                              <span className="break-words">
                                {save.character.age}{' '}
                                {save.character.age === 1 ? 'ano' : 'anos'} ·{' '}
                                {save.character.birthCity}
                                {save.membership
                                  ? ` · ${getOrgRankLabel(save.membership.rank, save.membership.orgId)}`
                                  : ''}
                              </span>
                            </div>
                            {!save.character.alive && (
                              <span className="inline-block text-[10px] font-semibold text-red-400 mt-0.5">
                                Falecido
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-[10px] uppercase tracking-wider text-[#8E8A82]">
                            Patrimônio
                          </div>
                          <div className="font-mono-num text-xs sm:text-sm text-[#D4AF37] font-bold">
                            {formatCurrency(calculateNetWorth(save))}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-white/8">
                        {save.character.alive ? (
                          <button
                            type="button"
                            data-start={idx === 0 ? 'true' : undefined}
                            data-testid={`continue-life-btn-${lifeId}`}
                            onClick={() => onContinueLife(lifeId)}
                            className="btn-tactile flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-gradient-to-b from-[#B31F1F] to-[#8C1616] hover:from-[#C72424] hover:to-[#991B1B] border border-[#D4AF37]/40 text-[#F4F1EA] font-semibold text-xs cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5 shrink-0 fill-current" />
                            <span>Continuar Vida</span>
                            <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-80" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            data-testid={`open-legacy-btn-${lifeId}`}
                            onClick={() => onContinueLife(lifeId)}
                            className="btn-tactile flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-white/15 bg-[#1C1C25] hover:bg-[#252530] text-[#E4E0D8] font-semibold text-xs cursor-pointer"
                          >
                            <span>Abrir Legado</span>
                          </button>
                        )}

                        {isConfirmingDelete ? (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              data-testid={`confirm-delete-life-${lifeId}`}
                              onClick={() => {
                                setConfirmDeleteId(null);
                                onDeleteLife(lifeId);
                              }}
                              className="min-h-[44px] px-3 py-2 rounded-lg bg-red-800 hover:bg-red-700 text-[#F4F1EA] text-[11px] font-semibold cursor-pointer"
                            >
                              Apagar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[44px] px-3 py-2 rounded-lg border border-white/15 bg-[#16161D] text-[#C5C0B8] text-[11px] font-medium cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            data-testid={`delete-life-btn-${lifeId}`}
                            onClick={() => setConfirmDeleteId(lifeId)}
                            aria-label={`Excluir vida de ${save.character.firstName} ${save.character.lastName}`}
                            title="Excluir vida salva"
                            className="btn-tactile min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-white/10 bg-[#121218] hover:border-red-500/60 hover:text-red-300 text-[#9C978E] cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Discreet Bottom Bar */}
      <footer className="relative z-10 px-4 py-4 sm:px-8 text-center text-[11px] text-[#7D7870]">
        <span>Salvamento automático local ativo · 100% offline no navegador</span>
        <span className="hidden sm:inline"> · Enter ou Espaço para iniciar</span>
      </footer>
    </main>
  );
};
