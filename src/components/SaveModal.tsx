import React, { useState } from 'react';
import {
  BookOpen,
  Download,
  Home,
  LogOut,
  Plus,
  Save,
  Settings,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

interface SaveModalProps {
  onClose: () => void;
  muted: boolean;
  onToggleMute: () => void;
  onOpenTutorial?: () => void;
  onManualSave: () => void;
  onExportJson: () => void;
  onNewGame: () => void;
  onReturnTitle: () => void;
  accountEmail: string;
  onLogout: () => void;
}

export const SaveModal: React.FC<SaveModalProps> = ({
  onClose,
  muted,
  onToggleMute,
  onOpenTutorial,
  onManualSave,
  onExportJson,
  onNewGame,
  onReturnTitle,
  accountEmail,
  onLogout,
}) => {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      data-testid="settings-modal"
    >
      <div className="animate-modal-pop w-full max-w-md max-h-[88vh] flex flex-col overflow-hidden rounded-2xl border border-white/15 noir-surface shadow-2xl">
        <div className="h-px w-full noir-gold-hairline shrink-0" />

        <div className="shrink-0 flex items-center justify-between gap-3 px-5 sm:px-6 pt-5 pb-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <Settings className="w-5 h-5 text-[#D4AF37] shrink-0" />
            <h2 id="settings-modal-title" className="font-display text-xl font-bold text-[#F4F1EA]">
              Configurações
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar configurações"
              className="btn-tactile p-2 rounded-lg text-[#A6A199] hover:text-[#F4F1EA] hover:bg-white/5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          data-testid="settings-modal-scroll-body"
          className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-4 pr-3.5 sm:pr-4 space-y-5"
        >
          {/* Áudio */}
          <div className="space-y-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#9C978E]">
              Som do Jogo
            </div>

            <button
              type="button"
              data-testid="settings-sound-toggle-btn"
              onClick={() => {
                onToggleMute();
                setStatusMsg(!muted ? 'Efeitos sonoros silenciados.' : 'Efeitos sonoros ativados.');
              }}
              className="btn-tactile w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#181820] hover:bg-[#22222C] border border-white/10 text-sm text-[#F4F1EA] cursor-pointer"
            >
              <span className="flex items-center gap-3">
                {muted ? (
                  <VolumeX className="w-4 h-4 text-[#8E8A82] shrink-0" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#D4AF37] shrink-0" />
                )}
                <span>Efeitos Sonoros</span>
              </span>
              <span
                className={`text-xs font-semibold ${
                  muted ? 'text-red-400' : 'text-emerald-400'
                }`}
              >
                {muted ? 'Silenciados' : 'Ativados'}
              </span>
            </button>
          </div>

          {/* Ajuda */}
          <div className="pt-3 border-t border-white/10 space-y-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#9C978E]">
              Ajuda
            </div>
            {onOpenTutorial && (
              <button
                type="button"
                data-testid="settings-open-tutorial-btn"
                onClick={() => {
                  onClose();
                  onOpenTutorial();
                }}
                className="btn-tactile w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-[#1C1810] hover:bg-[#272115] border border-[#D4AF37]/40 text-sm text-[#F5D77A] font-medium cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <span>Ver Tutorial Interativo</span>
              </button>
            )}
          </div>

          {/* Progresso */}
          <div className="pt-3 border-t border-white/10 space-y-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#9C978E]">
              Progresso
            </div>
            <p className="text-xs text-[#9C978E]">
              O servidor salva automaticamente após cada ação e avanço de rodada.
            </p>

            <button
              type="button"
              onClick={() => {
                onManualSave();
                setStatusMsg('Progresso sincronizado com o servidor.');
              }}
              className="btn-tactile w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-[#181820] hover:bg-[#22222C] border border-white/10 text-sm text-[#F4F1EA] cursor-pointer"
            >
              <Save className="w-4 h-4 text-[#D4AF37] shrink-0" />
              <span>Salvar Agora</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onExportJson();
                setStatusMsg('Arquivo JSON exportado para download.');
              }}
              className="btn-tactile w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-[#181820] hover:bg-[#22222C] border border-white/10 text-sm text-[#F4F1EA] cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#D4AF37] shrink-0" />
              <span>Exportar Progresso (JSON)</span>
            </button>

            <div className="pt-2 border-t border-white/10 space-y-2.5">
              <button
                type="button"
                onClick={onNewGame}
                className="btn-tactile w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-[#991B1B]/25 hover:bg-[#991B1B]/40 border border-[#991B1B]/55 text-sm text-[#F4F1EA] cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <span>Iniciar Novo Jogo</span>
              </button>

              <button
                type="button"
                onClick={onReturnTitle}
                className="btn-tactile w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-[#16161C] hover:bg-[#1E1E26] border border-white/10 text-sm text-[#C5C0B8] cursor-pointer"
              >
                <Home className="w-4 h-4 shrink-0" />
                <span>Voltar à Tela Inicial</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="btn-tactile w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-[#16161C] hover:bg-[#1E1E26] border border-white/10 text-sm text-[#C5C0B8] cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Sair da conta ({accountEmail})</span>
              </button>
            </div>
          </div>

          {statusMsg && (
            <p className="text-xs text-[#D4AF37]" role="status">
              {statusMsg}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
