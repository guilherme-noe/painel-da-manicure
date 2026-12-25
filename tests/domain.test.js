import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  esc, parsePrice, totalsFrom, groupClients, stats, splitName,
  validateAttendance, validateExpense,
} from '../src/js/domain.js';

test('esc neutralizes markup', () => {
  assert.equal(esc('<script>"x"</script>'), '&lt;script&gt;&quot;x&quot;&lt;/script&gt;');
});
test('parsePrice accepts pt-BR formats and rejects junk', () => {
  assert.equal(parsePrice('35'), 3500);
  assert.equal(parsePrice('35,50'), 3550);
  assert.equal(parsePrice('1.234,56'), 123456);
  assert.equal(parsePrice('abc'), 0);
  assert.equal(parsePrice('-5'), 0);
  assert.equal(parsePrice('999999'), 0);
});
test('totals: recebi - gastei = sobrou', () => {
  const t = totalsFrom(
    [{ clientName: 'Maria', priceCents: 5000 }, { clientName: 'Ana', priceCents: 3000 }],
    [{ priceCents: 2000 }]);
  assert.deepEqual(t, { rec: 8000, gas: 2000, sob: 6000, n: 2, clients: 2 });
});
test('loyal star from 5 attendances, top payer, ticket', () => {
  const atts = Array.from({ length: 5 }, (_, i) => ({
    id: String(i), clientName: 'Maria', service: 'Manicure', date: '2026-12-2' + i, priceCents: 4000,
  }));
  atts.push({ id: '9', clientName: 'Ana', service: 'Pedicure', date: '2026-12-24', priceCents: 9000 });
  const s = stats({ attendances: atts, expenses: [] });
  assert.equal(s.loyal.length, 1);
  assert.equal(s.loyal[0].name, 'Maria');
  assert.equal(s.topPayer.name, 'Maria');
  assert.equal(s.ticket, Math.round(29000 / 6));
  assert.equal(groupClients(atts)[0].items.length >= 1, true);
});
test('splitName adapts header', () => {
  assert.deepEqual(splitName('Maria Silva'), { first: 'Maria', rest: 'Silva' });
  assert.deepEqual(splitName('Bianca'), { first: 'Bianca', rest: '' });
  assert.deepEqual(splitName(''), { first: 'Painel', rest: 'da Manicure' });
});
test('validation blocks empty/oversized input', () => {
  assert.ok(validateAttendance({ name: '', service: 'x', price: '10', date: '2026-12-24' }));
  assert.ok(validateAttendance({ name: 'a'.repeat(81), service: 'x', price: '10', date: '2026-12-24' }));
  assert.equal(validateAttendance({ name: 'Maria', service: 'Manicure', price: '35', date: '2026-12-24' }), '');
  assert.ok(validateExpense({ description: '', price: '10', date: '2026-12-24' }));
  assert.equal(validateExpense({ description: 'Material', price: '35', date: '2026-01-15' }), '');
});
