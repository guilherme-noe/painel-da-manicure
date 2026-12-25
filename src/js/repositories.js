// Repositories: one interface, two adapters (dependency inversion).
// Guest data never leaves the device; account data lives in Supabase and is
// isolated per user by row-level security (auth.uid() = user_id).
const GUEST_KEY = 'painelManicure.guest.v1';
const empty = () => ({ attendances: [], expenses: [] });

export class LocalRepository {
  async load() {
    try {
      const raw = localStorage.getItem(GUEST_KEY);
      const data = raw ? JSON.parse(raw) : empty();
      return {
        attendances: Array.isArray(data.attendances) ? data.attendances : [],
        expenses: Array.isArray(data.expenses) ? data.expenses : [],
      };
    } catch { return empty(); }
  }
  async save(data) { localStorage.setItem(GUEST_KEY, JSON.stringify(data)); }
  async clear() { localStorage.removeItem(GUEST_KEY); }
}

const attFromRow = (r) => ({ id: r.id, clientName: r.client_name, service: r.service, date: r.date, priceCents: r.price_cents });
const expFromRow = (r) => ({ id: r.id, description: r.description, date: r.date, priceCents: r.price_cents });

export class SupabaseRepository {
  constructor(supabase, userId) { this.db = supabase; this.userId = userId; }
  async load() {
    const [a, e] = await Promise.all([
      this.db.from('attendances').select('id,client_name,service,date,price_cents').order('date', { ascending: false }),
      this.db.from('expenses').select('id,description,date,price_cents').order('date', { ascending: false }),
    ]);
    if (a.error) throw a.error;
    if (e.error) throw e.error;
    return { attendances: (a.data || []).map(attFromRow), expenses: (e.data || []).map(expFromRow) };
  }
  // Diff-based save: upsert current rows, delete removed ones. RLS scopes
  // every statement to the signed-in user; user_id is always set explicitly.
  async save(data) {
    const attRows = data.attendances.map((x) => ({
      id: x.id, user_id: this.userId, client_name: x.clientName, service: x.service, date: x.date, price_cents: x.priceCents,
    }));
    const expRows = data.expenses.map((x) => ({
      id: x.id, user_id: this.userId, description: x.description, date: x.date, price_cents: x.priceCents,
    }));
    if (attRows.length) { const r = await this.db.from('attendances').upsert(attRows); if (r.error) throw r.error; }
    if (expRows.length) { const r = await this.db.from('expenses').upsert(expRows); if (r.error) throw r.error; }
    await this.#deleteMissing('attendances', attRows.map((r) => r.id));
    await this.#deleteMissing('expenses', expRows.map((r) => r.id));
  }
  async #deleteMissing(table, keepIds) {
    const { data, error } = await this.db.from(table).select('id');
    if (error) throw error;
    const keep = new Set(keepIds);
    const gone = (data || []).map((r) => r.id).filter((id) => !keep.has(id));
    if (gone.length) {
      const r = await this.db.from(table).delete().in('id', gone);
      if (r.error) throw r.error;
    }
  }
  async importLocal(data) {
    if (!data.attendances.length && !data.expenses.length) return;
    const current = await this.load();
    await this.save({
      attendances: [...current.attendances, ...data.attendances],
      expenses: [...current.expenses, ...data.expenses],
    });
  }
  async deleteAllData() {
    await this.db.from('attendances').delete().eq('user_id', this.userId);
    await this.db.from('expenses').delete().eq('user_id', this.userId);
    await this.db.from('profiles').delete().eq('id', this.userId);
  }
}
