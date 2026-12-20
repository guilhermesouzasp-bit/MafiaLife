import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

let activeOverlayCount = 0;

function syncOverlayBodyClass() {
  if (typeof document === 'undefined') return;
  if (activeOverlayCount > 0) {
    document.body.classList.add('has-active-overlay');
  } else {
    document.body.classList.remove('has-active-overlay');
  }
}

/**
 * Hook que trava a interação da camada de fundo (via classe no body)
 * sempre que qualquer modal, painel flutuante ou transição estiver visível.
 */
export function useOverlayInteractionLock(active = true): void {
  useEffect(() => {
    if (!active || typeof document === 'undefined') return;
    activeOverlayCount += 1;
    syncOverlayBodyClass();
    return () => {
      activeOverlayCount = Math.max(0, activeOverlayCount - 1);
      syncOverlayBodyClass();
    };
  }, [active]);
}

interface ModalPortalProps {
  children: React.ReactNode;
  active?: boolean;
}

/**
 * Monta o overlay diretamente em document.body (fora do fluxo principal do app)
 * e bloqueia cliques/toques na camada inferior enquanto estiver aberto.
 */
export const ModalPortal: React.FC<ModalPortalProps> = ({ children, active = true }) => {
  useOverlayInteractionLock(active);

  if (!active) return null;
  if (typeof document === 'undefined') return <>{children}</>;
  return createPortal(children, document.body);
};
