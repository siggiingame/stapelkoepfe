// Mitteilungen auf dem Sperrbildschirm. Ohne eigenen Server (siehe push.js) muss die App dafür
// offen sein oder gerade erst in den Hintergrund gegangen sein. Auf dem iPhone geht das nur in der App
// auf dem Home-Bildschirm (ab iOS 16.4), nicht in einem Safari-Tab.

/** Kann dieses Gerät überhaupt Mitteilungen zeigen? */
export const canNotify = () => typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator && !window.claude;
/** 'granted', 'denied', 'default' oder '' (geht hier nicht). */
export const notifyState = () => canNotify() ? Notification.permission : '';

/** Fragt das Gerät um Erlaubnis. Muss aus einem Tippen heraus kommen. */
export async function askNotify() {
  if (!canNotify()) return ''; try { return await Notification.requestPermission(); } catch { return Notification.permission; }
}

/** Zeigt eine Mitteilung, wenn sie erlaubt ist. `tag` fasst Mitteilungen derselben Person zusammen. */
export async function notify(title, body, tag = 'capybande', go = '') {
  if (notifyState() !== 'granted') return false;
  const opts = { body, tag, renotify: true, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { url: location.href.replace(/#.*/, ''), go } };
  try { const reg = await navigator.serviceWorker.getRegistration(); if (reg) { await reg.showNotification(title, opts); return true; } } catch {}
  try { new Notification(title, opts); return true; } catch { return false; }
}

/** Nimmt eine Mitteilung zurück, die nicht mehr stimmt. */
export async function unnotify(tag) { if (notifyState() !== 'granted') return; try { const reg = await navigator.serviceWorker.getRegistration(); for (const n of await reg.getNotifications({ tag })) n.close(); } catch {} }

/** Zahl am App-Symbol auf dem Home-Bildschirm. */
export function badge(n) { try { if (n > 0) navigator.setAppBadge?.(n)?.catch?.(() => {}); else navigator.clearAppBadge?.()?.catch?.(() => {}); } catch {} }
