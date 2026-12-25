// Domain: pure rules and formatting. No storage, no DOM, no network.
export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const money = (cents) =>
  'R$ ' + (cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const pad = (n) => String(n).padStart(2, '0');
export const toDateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayStr = () => toDateStr(new Date());
export const yesterdayStr = () => { const d = new Date(); d.setDate(d.getDate() - 1); return toDateStr(d); };
export const fmtDate = (s) =>
  new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(s + 'T12:00:00'));
export const relativeDay = (s) => (s === todayStr() ? 'hoje' : s === yesterdayStr() ? 'ontem' : fmtDate(s));
export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export function parsePrice(v) {
  const cleaned = String(v ?? '').trim().replace(/\./g, '').replace(',', '.');
  const n = parseFloat(cleaned);
  if (!isFinite(n) || n <= 0 || n > 100000) return 0;
  return Math.round(n * 100);
}
export const priceInput = (cents) => String(cents / 100).replace('.', ',');

export function periodRange(period) {
  const today = todayStr();
  if (period === 'hoje') return [today, today];
  if (period === 'todos') return ['0000-01-01', '9999-12-31'];
  const days = period === '7' ? 7 : 30;
  const start = new Date(); start.setDate(start.getDate() - (days - 1));
  return [toDateStr(start), today];
}
export const inPeriod = (item, period) => {
  const [a, b] = periodRange(period);
  return item.date >= a && item.date <= b;
};
export function totalsFrom(atts, exps) {
  const rec = atts.reduce((s, x) => s + x.priceCents, 0);
  const gas = exps.reduce((s, x) => s + x.priceCents, 0);
  const clients = new Set(atts.map((x) => x.clientName.trim().toLowerCase())).size;
  return { rec, gas, sob: rec - gas, n: atts.length, clients };
}
export const totalsFor = (data, period) =>
  totalsFrom(data.attendances.filter((x) => inPeriod(x, period)), data.expenses.filter((x) => inPeriod(x, period)));

export function groupClients(attendances) {
  const map = new Map();
  for (const x of attendances) {
    const key = x.clientName.trim().toLowerCase();
    if (!map.has(key)) map.set(key, { key, name: x.clientName, items: [] });
    map.get(key).items.push(x);
  }
  return [...map.values()]
    .map((c) => {
      c.items.sort((a, b) => b.date.localeCompare(a.date));
      c.total = c.items.reduce((s, x) => s + x.priceCents, 0);
      c.last = c.items[0];
      c.loyal = c.items.length >= 5;
      return c;
    })
    .sort((a, b) => b.last.date.localeCompare(a.last.date));
}
export function stats(data) {
  const clients = groupClients(data.attendances);
  const loyal = clients.filter((c) => c.loyal);
  const topPayer = [...clients].sort((a, b) => b.total - a.total)[0] || null;
  const ticket = data.attendances.length
    ? Math.round(data.attendances.reduce((s, x) => s + x.priceCents, 0) / data.attendances.length)
    : 0;
  return { clients, loyal, topPayer, ticket };
}
export const validDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
export const validEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || '').trim());
export function validateAttendance(f) {
  if (!f.name.trim()) return 'Escreve o nome da cliente pra salvar.';
  if (f.name.trim().length > 80) return 'Nome muito longo.';
  if (!f.service.trim()) return 'Escreve o que você fez pra salvar.';
  if (f.service.trim().length > 80) return 'Serviço muito longo.';
  if (!parsePrice(f.price)) return 'Escreve quanto você recebeu, por exemplo 35 ou 35,50.';
  if (!validDate(f.date)) return 'Escolhe o dia do atendimento.';
  return '';
}
export function validateExpense(f) {
  if (!f.description.trim()) return 'Escreve o que foi a despesa pra salvar.';
  if (f.description.trim().length > 80) return 'Descrição muito longa.';
  if (!parsePrice(f.price)) return 'Escreve quanto você gastou, por exemplo 35 ou 35,50.';
  if (!validDate(f.date)) return 'Escolhe o dia da despesa.';
  return '';
}
export function splitName(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return { first: 'Painel', rest: 'da Manicure' };
  return { first: parts[0], rest: parts.slice(1).join(' ') };
}
