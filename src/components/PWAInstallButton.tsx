import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'title' | 'settings';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'title' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Suppress completely when already running as an installed standalone PWA
  if (isInstalled) {
    return null;
  }

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      setCopiedUrl(false);
    }
  };

  const renderGuideModal = () => {
    if (!showGuide || typeof document === 'undefined') return null;

    return createPortal(
      <div
        className="animate-backdrop-in fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pwa-install-guide-title"
        data-testid="pwa-install-guide-modal"
      >
        <div className="animate-modal-pop w-full max-w-sm overflow-hidden rounded-2xl border border-[#D4AF37]/35 noir-surface shadow-2xl">
          <div className="h-px w-full noir-gold-hairline" />

          <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <Smartphone className="w-4 h-4 text-[#D4AF37] shrink-0" />
              <h3
                id="pwa-install-guide-title"
                className="font-display text-base font-bold text-[#F4F1EA]"
              >
                {isIOS ? 'Instalar no iPhone / iPad' : 'Instalar no Celular'}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              aria-label="Fechar guia de instalação"
              className="btn-tactile p-1.5 rounded-lg text-[#A6A199] hover:text-[#F4F1EA] hover:bg-white/5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="px-5 py-4 space-y-4 text-xs sm:text-sm text-[#D8D3CA] leading-relaxed">
            {isIOS ? (
              <ol className="space-y-2.5 list-decimal list-inside">
                <li>
                  Toque no botão{' '}
                  <span className="inline-flex items-center gap-1 font-semibold text-[#F4F1EA]">
                    <Share className="w-3.5 h-3.5 text-[#D4AF37]" />
                    Compartilhar
                  </span>{' '}
                  na barra do Safari.
                </li>
                <li>
                  Role para baixo e toque em{' '}
                  <strong className="text-[#D4AF37]">Adicionar à Tela de Início</strong>.
                </li>
                <li>
                  Confirme em <strong className="text-[#F4F1EA]">Adicionar</strong> para abrir em
                  tela cheia e jogar offline.
                </li>
              </ol>
            ) : (
              <>
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                    Instalação Direta no Chrome (Android)
                  </div>
                  <ol className="space-y-1.5 list-decimal list-inside text-xs text-[#C5C0B8]">
                    <li>
                      Abra o link do jogo no <strong className="text-[#F4F1EA]">Google Chrome</strong>.
                    </li>
                    <li>
                      Toque no menu <strong className="text-[#F4F1EA]">⋮</strong> no canto superior
                      direito.
                    </li>
                    <li>
                      Escolha <strong className="text-[#D4AF37]">Instalar aplicativo</strong> (ou{' '}
                      <em>Adicionar à tela inicial</em>).
                    </li>
                  </ol>
                </div>

                <div className="pt-3 border-t border-white/10 space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                    Gerar Arquivo do Aplicativo pelo Celular
                  </div>
                  <p className="text-xs text-[#C5C0B8]">
                    Copie o endereço abaixo, acesse{' '}
                    <strong className="text-[#F4F1EA]">pwabuilder.com</strong> no navegador do
                    celular, cole o link e toque em <strong className="text-[#D4AF37]">Package for Stores → Android</strong> para baixar o arquivo do aplicativo pronto.
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="btn-tactile w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-[#D4AF37]/40 bg-[#1B170D]/90 hover:bg-[#272011] text-xs font-semibold text-[#D4AF37] cursor-pointer"
                  >
                    {copiedUrl ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span className="text-emerald-300">Link copiado!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 shrink-0" />
                        <span>Copiar link do jogo</span>
                      </>
                    )}
                  </button>
                </div>
              </>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="btn-tactile w-full py-2.5 rounded-xl bg-[#181820] hover:bg-[#22222C] border border-white/10 text-xs font-semibold text-[#F4F1EA] cursor-pointer"
            >
              Entendi
            </button>
          </div>
        </div>
      </div>,
      document.body
    );
  };

  // Chromium / Android / Desktop native install flow
  if (isInstallable) {
    if (variant === 'settings') {
      return (
        <button
          type="button"
          data-testid="pwa-install-btn"
          onClick={install}
          className="btn-tactile w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-[#241E0E] to-[#1A150A] hover:from-[#312812] hover:to-[#241D0E] border border-[#D4AF37]/55 text-sm font-semibold text-[#D4AF37] cursor-pointer"
        >
          <span className="flex items-center gap-3">
            <Download className="w-4 h-4 shrink-0" />
            <span>Instalar Aplicativo no Celular</span>
          </span>
          <span className="text-xs text-[#E5C96E]">Instalar</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        data-testid="pwa-install-btn"
        onClick={install}
        className="btn-tactile flex-1 min-w-0 sm:min-w-[160px] inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-3 rounded-xl border border-[#D4AF37]/55 bg-[#1B170D]/90 backdrop-blur-md hover:bg-[#272011] hover:border-[#D4AF37]/80 text-[#F3D878] text-sm font-semibold text-center leading-tight cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Instalar Aplicativo</span>
      </button>
    );
  }

  // iOS Safari guided install flow
  if (isIOS) {
    return (
      <>
        <button
          type="button"
          data-testid="pwa-install-ios-btn"
          onClick={() => setShowGuide(true)}
          className={
            variant === 'settings'
              ? 'btn-tactile w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#181820] hover:bg-[#22222C] border border-[#D4AF37]/35 text-sm text-[#F4F1EA] cursor-pointer'
              : 'btn-tactile flex-1 min-w-0 sm:min-w-[160px] inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-3 rounded-xl border border-white/15 bg-[#121218]/80 backdrop-blur-md hover:bg-[#1D1D26] hover:border-[#D4AF37]/40 text-[#E4E0D8] text-sm font-medium text-center leading-tight cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF37]'
          }
        >
          <span className="flex items-center gap-2.5">
            <Smartphone className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <span>Instalar no iPhone</span>
          </span>
          {variant === 'settings' && <span className="text-xs text-[#D4AF37]">Guia</span>}
        </button>
        {renderGuideModal()}
      </>
    );
  }

  // Settings fallback when beforeinstallprompt hasn't fired yet (e.g. iframe preview or dismissed)
  if (variant === 'settings') {
    return (
      <>
        <button
          type="button"
          data-testid="pwa-install-guide-btn"
          onClick={() => setShowGuide(true)}
          className="btn-tactile w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#181820] hover:bg-[#22222C] border border-[#D4AF37]/30 text-sm text-[#F4F1EA] cursor-pointer"
        >
          <span className="flex items-center gap-3">
            <Smartphone className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <span>Instalar o Aplicativo no Celular</span>
          </span>
          <span className="text-xs text-[#D4AF37]">Como instalar</span>
        </button>
        {renderGuideModal()}
      </>
    );
  }

  return null;
};
