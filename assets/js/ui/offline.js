/**
 * Offline support, page side.
 *
 * Registers the service worker (sw.js) that keeps a checked copy of the
 * directory on the device, tells people when that copy is ready, and shows a
 * plain banner when they've lost signal. Phone calls don't need data, so the
 * banner says so: the numbers on the page still work.
 *
 * Everything here is optional. If the browser has no service workers, the
 * page isn't on HTTPS, or anything throws, the directory works exactly as
 * before. Nothing is stored or sent.
 */

const WIFI_OFF = '<svg class="icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h.01"/><path d="M8.5 16.43a5 5 0 0 1 7 0"/><path d="M5 12.86a10 10 0 0 1 5.17-2.69"/><path d="M19 12.86a10 10 0 0 0-2.01-1.52"/><path d="M2 8.82a15 15 0 0 1 4.18-2.65"/><path d="M22 8.82a15 15 0 0 0-11.29-3.76"/><path d="m2 2 20 20"/></svg>';
const SAVED = '<svg class="icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/></svg>';

export const OFFLINE_TEXT = {
  banner: (updated) =>
    `<strong>You’re offline.</strong> This is the copy saved on this device${updated ? ` (directory updated ${updated})` : ''}. ` +
    'Phone numbers still work for calls. The street map and directions need a connection.',
  backOnline: 'You’re back online.',
  wentOffline: 'You’re offline. The saved directory still works, and you can still call.',
  saved: 'Saved on this device. If you lose signal, this page still opens and every phone number still works.',
};

/** Service workers need a secure context; skip quietly anywhere they can't run. */
export function canUseOffline(win) {
  return Boolean(win && win.isSecureContext && win.navigator && 'serviceWorker' in win.navigator);
}

/**
 * @param {object} opts
 * @param {Window} opts.win
 * @param {HTMLElement|null} opts.banner  shown while offline (announcements go through `announce`)
 * @param {HTMLElement|null} opts.note    footer line shown once the offline copy is saved
 * @param {string} [opts.updated]         "December 17, 2026"
 * @param {(msg: string) => void} [opts.announce]  toast for changes during the visit
 * @param {string} [opts.swUrl]
 */
export function initOffline({ win, banner, note, updated = '', announce = () => {}, swUrl = './sw.js' }) {
  const showBanner = (offline) => {
    if (!banner) return;
    if (offline) banner.innerHTML = `<p class="wrap offline-banner__inner">${WIFI_OFF}<span>${OFFLINE_TEXT.banner(updated)}</span></p>`;
    banner.hidden = !offline;
  };

  const isOffline = () => win.navigator && win.navigator.onLine === false;
  showBanner(isOffline());
  win.addEventListener('offline', () => { showBanner(true); announce(OFFLINE_TEXT.wentOffline); });
  win.addEventListener('online', () => { showBanner(false); announce(OFFLINE_TEXT.backOnline); });

  if (!canUseOffline(win)) return { registered: Promise.resolve(false) };

  const sw = win.navigator.serviceWorker;
  const register = () => sw.register(swUrl, { scope: './' }).then(() => true);
  const registered = new Promise((resolve) => {
    const go = () => register().then(resolve, (err) => { console.warn('Offline copy not available:', err); resolve(false); });
    // Wait for the page to finish loading so saving the copy never competes with first paint.
    if (win.document.readyState === 'complete') go();
    else win.addEventListener('load', go, { once: true });
  });

  // `ready` resolves only once a worker is active, and a worker only activates
  // after its complete, checked copy is saved.
  sw.ready.then(() => {
    if (!note) return;
    note.innerHTML = `${SAVED}<span>${OFFLINE_TEXT.saved}</span>`;
    note.hidden = false;
  }).catch(() => {});

  return { registered };
}
