import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let refreshing = false;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      const checkForUpdate = () => {
        if (document.visibilityState === 'visible' && navigator.onLine) {
          registration.update().catch(() => {});
        }
      };
      document.addEventListener('visibilitychange', checkForUpdate);
      window.addEventListener('online', checkForUpdate);
      window.addEventListener('focus', checkForUpdate);
      window.setInterval(checkForUpdate, 5 * 60 * 1000);
      // Não espera o primeiro intervalo: se saiu deploy novo (ex.: imagens
      // das casas sem carro), o app instalado atualiza já na abertura.
      checkForUpdate();
    },
  });
}

createRoot(document.getElementById('root')!).render(<App />);
