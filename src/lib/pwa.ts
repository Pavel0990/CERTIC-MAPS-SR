'use client';
// Utilidades del service worker (public/sw.js) para el cliente. Sin dependencias de dominio.

/** En desarrollo el service worker no guarda nada (rompería la recarga en caliente); push sí funciona. */
const SW_URL = process.env.NODE_ENV === 'production' ? '/sw.js' : '/sw.js?dev=1';

export function registerServiceWorker() {
  return navigator.serviceWorker.register(SW_URL, { scope: '/', updateViaCache: 'none' });
}

/**
 * Al salir de la cuenta: borra las páginas y datos guardados para usar sin conexión (§6.4), de cualquier versión
 * del service worker. Se borra desde la página y se espera a que termine: antes era un mensaje al worker sin
 * confirmación, y la siguiente persona podía ver páginas de esta cuenta sin conexión (S-02).
 */
export async function clearOfflineCaches() {
  if (!('caches' in window)) return;
  const keys = await caches.keys();
  await Promise.all(keys.filter((k) => /^sr-(pages|data)-/.test(k)).map((k) => caches.delete(k)));
}

export function isIos() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

/** ¿Se abrió desde el ícono de la pantalla de inicio (la app instalada)? */
export function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}
