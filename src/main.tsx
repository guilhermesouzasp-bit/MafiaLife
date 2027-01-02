import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  const appPath = new URL(import.meta.env.BASE_URL, window.location.origin).pathname;
  void navigator.serviceWorker.getRegistrations().then(async (registrations) => {
    const appRegistrations = registrations.filter((registration) =>
      new URL(registration.scope).pathname === appPath
    );
    if (appRegistrations.length === 0) return;

    await Promise.all(appRegistrations.map((registration) => registration.unregister()));
    const cacheNames = await caches.keys();
    await Promise.all(
      cacheNames.map(async (cacheName) => {
        const cache = await caches.open(cacheName);
        const requests = await cache.keys();
        await Promise.all(
          requests
            .filter((request) => new URL(request.url).pathname.startsWith(appPath))
            .map((request) => cache.delete(request))
        );
        if ((await cache.keys()).length === 0) {
          await caches.delete(cacheName);
        }
      })
    );
    window.location.reload();
  }).catch((error: unknown) => {
    console.error('Não foi possível remover o cache offline antigo do Mafia Life.', error);
  });
}

createRoot(document.getElementById('root')!).render(<App />);
