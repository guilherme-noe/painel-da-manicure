// Web Push client: permission + subscription for daily reminders.
// Every browser step has a timeout: Samsung Internet/Chrome can leave
// serviceWorker.ready or pushManager.subscribe() pending forever, and the
// UI must never stay stuck on "Salvando lembrete…".
export const REMINDER_LOCAL_KEY = 'painelManicure.reminder';
export const DEFAULT_REMINDER = { enabled: false, time: '19:00', timezone: 'America/Manaus' };

export function withTimeout(promise, ms, code) {
  let timer;
  return Promise.race([
    Promise.resolve(promise),
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(code)), ms); }),
  ]).finally(() => clearTimeout(timer));
}
export function pushSupported() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}
export function permissionState() {
  return 'Notification' in window ? Notification.permission : 'unsupported';
}
function urlBase64ToUint8Array(base64) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}
async function registration() {
  if (!('serviceWorker' in navigator)) throw new Error('unsupported');
  // Register explicitly (don't rely only on pwa.js load listener) and never
  // wait forever for .ready: on some Samsung builds it never resolves when
  // an old worker is stuck installing.
  let reg = await withTimeout(navigator.serviceWorker.getRegistration('/'), 5000, 'sw-timeout').catch(() => null);
  if (!reg) {
    reg = await withTimeout(
      navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }),
      8000, 'sw-timeout');
  } else {
    reg.update().catch(() => {});
  }
  if (reg.active) return reg;
  const worker = reg.installing || reg.waiting;
  if (worker) {
    await withTimeout(new Promise((resolve) => {
      worker.addEventListener('statechange', () => {
        if (worker.state === 'activated' || worker.state === 'redundant') resolve();
      });
    }), 8000, 'sw-timeout').catch(() => {});
  }
  const ready = await withTimeout(navigator.serviceWorker.ready, 5000, 'sw-timeout').catch(() => null);
  return ready || reg;
}
export async function currentSubscription() {
  if (!pushSupported()) return null;
  const reg = await registration().catch(() => null);
  if (!reg?.pushManager) return null;
  return withTimeout(reg.pushManager.getSubscription(), 5000, 'subscribe-timeout').catch(() => null);
}
async function requestPermission() {
  if (Notification.permission === 'granted') return;
  if (Notification.permission === 'denied') throw new Error('permission-denied');
  const permission = await withTimeout(Notification.requestPermission(), 20000, 'permission-timeout');
  if (permission !== 'granted') throw new Error('permission-denied');
}
export async function subscribePush() {
  if (!pushSupported()) throw new Error('unsupported');
  await requestPermission();
  const res = await withTimeout(fetch('/api/config', { headers: { Accept: 'application/json' }, cache: 'no-store' }), 8000, 'config-timeout');
  const cfg = res.ok ? await res.json().catch(() => ({})) : {};
  if (!cfg.vapidPublicKey) throw new Error('push-not-configured');
  const key = urlBase64ToUint8Array(cfg.vapidPublicKey);
  const reg = await registration();
  if (!reg?.pushManager) throw new Error('unsupported');
  let existing = await withTimeout(reg.pushManager.getSubscription(), 5000, 'subscribe-timeout').catch(() => null);
  if (existing) {
    const currentKey = existing.options?.applicationServerKey;
    const same = currentKey && new Uint8Array(currentKey).length === key.length &&
      [...new Uint8Array(currentKey)].every((v, i) => v === key[i]);
    if (same) return existing;
    await withTimeout(existing.unsubscribe(), 5000, 'subscribe-timeout').catch(() => {});
    existing = null;
  }
  try {
    return await withTimeout(reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }), 15000, 'subscribe-timeout');
  } catch (e) {
    if (e.message === 'subscribe-timeout') throw e;
    throw new Error('subscribe-failed');
  }
}
export async function unsubscribePush() {
  const sub = await currentSubscription().catch(() => null);
  if (!sub) return null;
  const endpoint = sub.endpoint;
  await withTimeout(sub.unsubscribe(), 5000, 'subscribe-timeout').catch(() => {});
  return endpoint;
}
export async function showTestNotification() {
  if (!pushSupported()) throw new Error('unsupported');
  await requestPermission();
  const title = 'Painel da Manicure 💅';
  const options = {
    body: 'Teste: já registrou os atendimentos de hoje?',
    icon: '/assets/icons/icon-192.png', badge: '/assets/icons/icon-192.png',
    tag: 'lembrete-teste', data: { url: '/' },
  };
  try {
    const reg = await registration();
    await withTimeout(reg.showNotification(title, options), 8000, 'notification-timeout');
  } catch {
    // Fallback for browsers where SW notification hangs (seen on Samsung).
    try { new Notification(title, options); }
    catch { throw new Error('notification-failed'); }
  }
}
export function subscriptionRow(sub, userId) {
  const json = sub.toJSON();
  return { user_id: userId, endpoint: json.endpoint, p256dh: json.keys?.p256dh || '', auth: json.keys?.auth || '' };
}
