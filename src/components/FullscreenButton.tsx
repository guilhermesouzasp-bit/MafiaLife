import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize, Minimize } from 'lucide-react';

/**
 * Botão flutuante de tela cheia (FAB).
 *
 * Fica fixo sobre o jogo, no canto inferior direito da coluna do
 * jogo (máx. 520px), acima da barra de navegação inferior e
 * respeitando a safe-area do Android — visível em todas as telas,
 * sem sumir ao rolar e sem cobrir o rodapé/versão.
 *
 * Em navegador de verdade (Chrome Android, desktop) usa a Fullscreen
 * API no elemento raiz e alterna o ícone enquanto estiver ativo.
 * Se a API estiver indisponível ou o pedido for bloqueado (ex.:
 * webview de app), mostra um aviso curto dentro do jogo em vez de
 * travar ou deixar a tela preta.
 */
export function FullscreenButton() {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  useEffect(
    () => () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    },
    []
  );

  const showNotice = useCallback((message: string) => {
    setNotice(message);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => setNotice(null), 3500);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      const root = document.documentElement;
      if (!root.requestFullscreen) {
        showNotice('Tela cheia não é suportada aqui. Abra o jogo no Chrome para usar.');
        return;
      }
      await root.requestFullscreen();
    } catch {
      showNotice('Tela cheia bloqueada aqui. Abra o jogo no Chrome para usar.');
    }
  }, [showNotice]);

  // Alinha o FAB ao canto direito da coluna do jogo (max-w 520px),
  // mesmo em telas largas; no celular fica a 12px da borda.
  const fabRight = 'max(12px, calc(50% - 260px + 12px))';
  // Acima da barra de navegação inferior (64px) + respiro, com safe-area.
  const fabBottom = 'calc(env(safe-area-inset-bottom, 0px) + 76px)';

  return (
    <>
      <button
        type="button"
        data-testid="fullscreen-toggle"
        onClick={toggleFullscreen}
        aria-label={isFullscreen ? 'Sair da tela cheia' : 'Entrar em tela cheia'}
        title={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
        className="btn-tactile fixed z-[80] inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#D4AF37]/60 bg-[#09090B]/90 text-[#D4AF37] shadow-[0_8px_24px_rgba(0,0,0,0.65)] backdrop-blur-md transition-all hover:border-[#D4AF37] hover:text-[#F7DC7F] active:scale-95 cursor-pointer"
        style={{ right: fabRight, bottom: fabBottom }}
      >
        {isFullscreen ? (
          <Minimize className="h-5 w-5 shrink-0" />
        ) : (
          <Maximize className="h-5 w-5 shrink-0" />
        )}
      </button>
      {notice && (
        <div
          role="status"
          className="fixed z-[81] w-max max-w-[92vw] rounded-xl border border-[#D4AF37]/40 bg-[#09090B]/92 px-3.5 py-2 text-center text-xs text-[#F4F1EA] shadow-[0_8px_28px_rgba(0,0,0,0.6)] backdrop-blur-md"
          style={{
            right: fabRight,
            bottom: 'calc(env(safe-area-inset-bottom, 0px) + 136px)',
          }}
        >
          {notice}
        </div>
      )}
    </>
  );
}
