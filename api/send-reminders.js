// Daily reminder sender, called by Vercel Schedules every 15 minutes.
// Auth: Authorization: Bearer <CRON_SECRET>. The same secret is checked
// inside Supabase by security-definer RPCs (stored hashed there), so this
// endpoint never needs the service-role key.
import webpush from 'web-push';

async function rpc(name, body) {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const anon = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  const res = await fetch(`${url}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: {
      apikey: anon,
      Authorization: `Bearer ${anon}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`rpc ${name} ${res.status}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET || '';
  const given = (req.headers.authorization || '').replace(/^Bearer\s+/i, '')
    || req.headers['x-cron-secret'] || '';
  if (!secret || given !== secret) {
    res.status(401).json({ error: 'unauthorized' });
    return;
  }
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    res.status(503).json({ error: 'push_not_configured' });
    return;
  }
  webpush.setVapidDetails(VAPID_SUBJECT || 'mailto:lembrete@painel-da-manicure.vercel.app',
    VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

  let due;
  try {
    due = await rpc('due_reminders', { p_secret: secret });
  } catch (e) {
    res.status(502).json({ error: 'database_unavailable' });
    return;
  }
  let sent = 0; let removed = 0; let failed = 0;
  for (const row of due || []) {
    const payload = JSON.stringify({
      title: 'Painel da Manicure 💅',
      body: 'Já registrou os atendimentos e ganhos de hoje?',
      url: '/',
      tag: 'lembrete-diario',
    });
    try {
      await webpush.sendNotification(
        { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
        payload, { TTL: 3600 });
      await rpc('mark_reminder_sent', {
        p_secret: secret, p_subscription_id: row.subscription_id, p_local_date: row.local_date,
      }).catch(() => {});
      sent += 1;
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) {
        await rpc('delete_push_subscription', { p_secret: secret, p_endpoint: row.endpoint })
          .catch(() => {});
        removed += 1;
      } else failed += 1;
    }
  }
  res.status(200).json({ due: (due || []).length, sent, removed, failed });
}
