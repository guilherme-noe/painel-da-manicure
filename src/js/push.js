// Web Push client: permission + subscription for daily reminders.
// The server sends the notification, so it arrives with the app closed.
export const REMINDER_LOCAL_KEY = 'painelManicure.reminder';
export const DEFAULT_REMINDER = { enabled: false, time: '19:00', timezone: 'America/Manaus' };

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
  return navigator.serviceWorker.ready;
}
export async function currentSubscription() {
  if (!pushSupported()) return null;
  const reg = await registration().catch(() => null);
  return reg ? reg.pushManager.getSubscription() : null;
}
export async function subscribePush() {
  if (!pushSupported()) throw new Error('unsupported');
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('permission-denied');
  const res = await fetch('/api/config', { headers: { Accept: 'application/json' } });
  const cfg = res.ok ? await res.json() : {};
  if (!cfg.vapidPublicKey) throw new Error('push-not-configured');
  const reg = await registration();
  const existing = await reg.pushManager.getSubscription();
  if (existing) return existing;
  return reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(cfg.vapidPublicKey),
  });
}
export async function unsubscribePush() {
  const sub = await currentSubscription().catch(() => null);
  if (!sub) return null;
  const endpoint = sub.endpoint;
  await sub.unsubscribe().catch(() => {});
  return endpoint;
}
export async function showTestNotification() {
  if (!pushSupported()) throw new Error('unsupported');
  if (Notification.permission !== 'granted') {
    const p = await Notification.requestPermission();
    if (p !== 'granted') throw new Error('permission-denied');
  }
  const reg = await registration();
  await reg.showNotification('Painel da Manicure 💅', {
    body: 'Teste: já registrou os atendimentos de hoje?',
    icon: '/assets/icons/icon-192.png',
    badge: '/assets/icons/icon-192.png',
    tag: 'lembrete-teste',
    data: { url: '/' },
  });
}
export function subscriptionRow(sub, userId) {
  const json = sub.toJSON();
  return {
    user_id: userId,
    endpoint: json.endpoint,
    p256dh: json.keys?.p256dh || '',
    auth: json.keys?.auth || '',
  };
}
