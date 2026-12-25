// Auth service: Supabase Auth owns passwords (hashed server-side), Google
// sign-in, confirmation and recovery emails. This app never stores a password.
export async function loadSupabase() {
  let cfg = { supabaseUrl: '', supabaseAnonKey: '' };
  try {
    const r = await fetch('/api/config', { headers: { Accept: 'application/json' } });
    if (r.ok) cfg = await r.json();
  } catch { /* offline or local preview: guest mode still works */ }
  if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) return null;
  const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
  return createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
}

export class AuthService {
  constructor(supabase) { this.db = supabase; }
  get available() { return !!this.db; }
  async session() {
    if (!this.db) return null;
    const { data } = await this.db.auth.getSession();
    return data.session;
  }
  onChange(cb) {
    if (!this.db) return;
    this.db.auth.onAuthStateChange((_event, session) => cb(session));
  }
  async signInGoogle() {
    const { error } = await this.db.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin + '/' },
    });
    if (error) throw error;
  }
  async signIn(email, password) {
    const { data, error } = await this.db.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data.session;
  }
  async signUp(name, email, password) {
    const { data, error } = await this.db.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: name },
        emailRedirectTo: window.location.origin + '/',
      },
    });
    if (error) throw error;
    return data; // session is null when email confirmation is required
  }
  async resetPassword(email) {
    const { error } = await this.db.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + '/?recovery=1',
    });
    if (error) throw error;
  }
  async updatePassword(password) {
    const { error } = await this.db.auth.updateUser({ password });
    if (error) throw error;
  }
  async updateEmail(email) {
    const { error } = await this.db.auth.updateUser({ email });
    if (error) throw error;
  }
  async updateName(userId, name) {
    await this.db.auth.updateUser({ data: { display_name: name } });
    const { error } = await this.db.from('profiles').upsert({ id: userId, display_name: name });
    if (error) throw error;
  }
  async profileName(user) {
    const meta = user?.user_metadata?.display_name || user?.user_metadata?.full_name || '';
    if (!this.db || !user) return meta;
    const { data } = await this.db.from('profiles').select('display_name').eq('id', user.id).maybeSingle();
    return data?.display_name || meta;
  }
  async ensureProfile(user) {
    if (!this.db || !user) return;
    const name = user.user_metadata?.display_name || user.user_metadata?.full_name || '';
    await this.db.from('profiles').upsert({ id: user.id, display_name: name });
  }
  async signOut() { if (this.db) await this.db.auth.signOut(); }
  async deleteAccount() {
    // Preferred: a security-definer RPC that deletes the auth user itself.
    const { error } = await this.db.rpc('delete_own_account');
    if (error) throw error;
  }
}

export function friendlyAuthError(e) {
  const m = String(e?.message || '').toLowerCase();
  if (m.includes('invalid login credentials')) return 'Email ou senha errados.';
  if (m.includes('email not confirmed')) return 'Confirma seu email pra entrar.';
  if (m.includes('already registered') || m.includes('already exists')) return 'Esse email já tem conta. Entra com ele.';
  if (m.includes('password')) return 'Senha precisa de pelo menos 6 caracteres.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Muitas tentativas. Espera um pouco.';
  if (m.includes('network') || m.includes('fetch')) return 'Sem internet agora. Tenta de novo.';
  return 'Não deu certo. Tenta de novo.';
}
