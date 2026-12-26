import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize, Minimize } from 'lucide-react';

/**
 * Botão flutuante de tela cheia.
 *
 * Em navegador de verdade (Chrome Android, desktop) usa a Fullscreen
 * API no elemento raiz e alterna para "Sair" enquanto estiver ativo.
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

  return (
    <>
      <button
        type="button"
        data-testid="fullscreen-toggle"
        onClick={toggleFullscreen}
        aria-label={isFullscreen ? 'Sair da tela cheia' : 'Entrar em tela cheia'}
        title={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
        className="btn-tactile fixed right-3 z-[80] inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/50 bg-[#09090B]/85 px-3 py-1.5 text-[11px] font-semibold text-[#D4AF37] shadow-[0_4px_18px_rgba(0,0,0,0.55)] backdrop-blur-md transition-colors hover:border-[#D4AF37] hover:text-[#F7DC7F] cursor-pointer"
        style={{ top: 'calc(env(safe-area-inset-top, 0px) + 64px)' }}
      >
        {isFullscreen ? (
          <Minimize className="h-3.5 w-3.5 shrink-0" />
        ) : (
          <Maximize className="h-3.5 w-3.5 shrink-0" />
        )}
        {isFullscreen ? 'Sair' : 'Tela cheia'}
      </button>
      {notice && (
        <div
          role="status"
          className="fixed left-1/2 z-[81] w-max max-w-[92vw] -translate-x-1/2 rounded-xl border border-[#D4AF37]/40 bg-[#09090B]/92 px-3.5 py-2 text-center text-xs text-[#F4F1EA] shadow-[0_8px_28px_rgba(0,0,0,0.6)] backdrop-blur-md"
          style={{ top: 'calc(env(safe-area-inset-top, 0px) + 104px)' }}
        >
          {notice}
        </div>
      )}
    </>
  );
}
