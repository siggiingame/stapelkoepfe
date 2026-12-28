// Hält die App ohne Internet bereit und lädt neue Versionen im Hintergrund.

/** Eine neue Version wird erst benutzt, wenn isIdle() stimmt. So unterbricht sie nie ein laufendes Spiel. */
export async function keepOffline(isIdle) {
  const { serviceWorker } = navigator;
  if (!serviceWorker) return;
  serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
  try {
    const registration = await serviceWorker.register('sw.js');
    const switchOver = () => { if (isIdle()) registration.waiting?.postMessage('activate'); };
    registration.addEventListener('updatefound', () => {
      const worker = registration.installing;
      worker.addEventListener('statechange', () => { if (worker.state === 'installed') switchOver(); });
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return;
      switchOver();
      registration.update().catch(() => {});
    });
    switchOver();
  } catch { /* Ohne diese Technik läuft das Spiel weiter, dann eben nur mit Internet. */ }
}
