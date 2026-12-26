// Runtime config: public Supabase keys come from Vercel environment
// variables, never from source code. The anon/publishable key is public by
// design; row-level security in Supabase is what protects each account.
export default function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'method_not_allowed' });
    return;
  }
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const anonKey =
    process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ supabaseUrl: url, supabaseAnonKey: anonKey, vapidPublicKey: process.env.VAPID_PUBLIC_KEY || '' });
}
