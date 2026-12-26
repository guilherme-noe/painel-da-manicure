// App controller: wires auth + repository + views. Single responsibility:
// state transitions and user actions; rendering lives in views.js.
import { loadSupabase, AuthService, friendlyAuthError } from './auth.js';
import { LocalRepository, SupabaseRepository } from './repositories.js';
import {
  todayStr, yesterdayStr, parsePrice, priceInput, validEmail,
  validateAttendance, validateExpense,
} from './domain.js';
import { installApp } from './pwa.js';
import {
  pushSupported, permissionState, beginPermissionRequest, currentSubscription, subscribePush,
  unsubscribePush, showTestNotification, subscriptionRow,
  REMINDER_LOCAL_KEY, DEFAULT_REMINDER, withTimeout,
} from './push.js';
import {
  loadingHTML, entryHTML, loginHTML, signupHTML, forgotHTML, recoveryHTML,
  guestHTML, checkEmailHTML, panelHTML, sheetHTML,
} from './views.js';

const root = document.querySelector('#root');
const sheetRoot = document.querySelector('#sheetRoot');
const GUEST_NAME_KEY = 'painelManicure.guestName';
const GUEST_MODE_KEY = 'painelManicure.guestMode';

const state = {
  screen: 'loading', // loading|entry|login|signup|forgot|recovery|guest|check-email|panel
  error: '', notice: '', sent: false,
  mode: null, // guest|account
  user: null, email: '', displayName: '',
  data: { attendances: [], expenses: [] },
  tab: 'resumo', resumoPeriod: 'hoje', despPeriod: 'todos',
  billingOpen: false, billingMonth: new Date().getMonth() + 1, billingYear: new Date().getFullYear(),
  clientSearch: '', expandedClient: '', confirmDelete: '', form: null,
  pendingName: '', pendingEmail: '',
  reminder: { ...DEFAULT_REMINDER, supported: true, permission: 'default', subscribed: false, busy: false, status: '', error: '' },
};

let auth = new AuthService(null);
let repository = new LocalRepository();
const localRepo = new LocalRepository();

function render() {
  const screens = {
    loading: () => loadingHTML(),
    entry: () => entryHTML(state.error),
    login: () => loginHTML(state.error),
    signup: () => signupHTML(state.error, { name: state.pendingName, email: state.pendingEmail }),
    forgot: () => forgotHTML(state.error, state.sent),
    recovery: () => recoveryHTML(state.error),
    guest: () => guestHTML(),
    'check-email': () => checkEmailHTML(state.pendingName, state.pendingEmail),
    panel: () => panelHTML(state),
  };
  root.innerHTML = screens[state.screen]();
  sheetRoot.innerHTML = state.screen === 'panel' ? sheetHTML(state) : '';
}
const go = (screen) => { state.screen = screen; state.error = ''; state.sent = false; render(); window.scrollTo(0, 0); };
const busy = (text) => { root.innerHTML = loadingHTML(text); sheetRoot.innerHTML = ''; };

async function loadReminder() {
  const base = { ...DEFAULT_REMINDER, supported: pushSupported(), permission: permissionState(), subscribed: false, busy: false, status: '', error: '' };
  try {
    if (state.mode === 'account' && auth.db) {
      const { data } = await auth.db.from('reminder_settings')
        .select('enabled,reminder_time,timezone').eq('user_id', state.user.id).maybeSingle();
      if (data) {
        base.enabled = !!data.enabled;
        base.time = String(data.reminder_time).slice(0, 5);
        base.timezone = data.timezone || base.timezone;
      }
    } else {
      const saved = JSON.parse(localStorage.getItem(REMINDER_LOCAL_KEY) || 'null');
      if (saved) Object.assign(base, saved);
    }
  } catch { /* tabela ainda não criada: usa padrão */ }
  base.subscribed = !!(await currentSubscription().catch(() => null));
  if (base.enabled && !base.subscribed && state.mode === 'account') {
    base.error = 'Lembrete ligado na conta, mas este celular ainda não confirmou. Toca em Salvar lembrete e permite as notificações.';
  }
  state.reminder = base;
}

async function enterPanel() {
  busy('Abrindo…');
  await loadReminder().catch(() => {});
  try {
    state.data = await repository.load();
  } catch {
    state.data = { attendances: [], expenses: [] };
    state.notice = 'Não consegui carregar agora. Confere a internet.';
  }
  state.screen = 'panel';
  render();
}

async function enterAccount(session) {
  state.mode = 'account';
  state.user = session.user;
  state.email = session.user.email || '';
  repository = new SupabaseRepository(auth.db, session.user.id);
  await auth.ensureProfile(session.user).catch(() => {});
  state.displayName = await auth.profileName(session.user).catch(() => '');
  // Offer to bring guest data along, once, if any exists on this device.
  const local = await localRepo.load();
  if ((local.attendances.length || local.expenses.length) && repository.importLocal) {
    try {
      await repository.importLocal(local);
      await localRepo.clear();
      state.notice = 'Trouxe seus dados deste celular pra sua conta.';
    } catch { /* keep local copy; nothing lost */ }
  }
  localStorage.removeItem(GUEST_MODE_KEY);
  await enterPanel();
}

async function enterGuest(name) {
  state.mode = 'guest';
  state.user = null;
  state.email = '';
  state.displayName = name || localStorage.getItem(GUEST_NAME_KEY) || '';
  if (name) localStorage.setItem(GUEST_NAME_KEY, name);
  localStorage.setItem(GUEST_MODE_KEY, '1');
  repository = localRepo;
  await enterPanel();
}

async function persist(message) {
  try {
    await repository.save(state.data);
    state.notice = message || 'Salvo.';
  } catch {
    state.notice = 'Não salvou. Confere a internet e tenta de novo.';
  }
  render();
}

function requireAuth() {
  if (auth.available) return true;
  state.error = 'Conta indisponível agora. Usa sem conta por enquanto.';
  render();
  return false;
}

function reminderError(e) {
  const code = e?.message || '';
  if (code === 'permission-denied') return 'Notificações bloqueadas pra este site. No Chrome: ⋮ > Configurações > Configurações do site > Notificações > painel-da-manicure.vercel.app > Permitir. Depois volta aqui e toca em Salvar lembrete.';
  if (code === 'permission-dismissed' || code === 'permission-timeout') return 'O pedido de permissão foi fechado sem permitir. Toca em Salvar lembrete de novo e, quando o celular pedir, toca em Permitir. Se não pedir nada, libera no Chrome: ⋮ > Configurações > Configurações do site > Notificações > Permitir.';
  if (code === 'unsupported') return 'Este navegador não aceita notificação. Abre pelo Chrome, instala o app e tenta de novo.';
  if (code === 'sw-timeout' || code === 'subscribe-timeout' || code === 'notification-timeout') return 'Demorou demais neste celular. Fecha o app, abre de novo e tenta outra vez. Se continuar, desinstala e instala pelo Chrome.';
  if (code === 'push-not-configured' || code === 'config-timeout') return 'Não consegui falar com o servidor agora. Confere a internet e tenta de novo.';
  if (code === 'subscribe-failed') return 'O celular recusou ativar a notificação. Abre pelo Chrome, permite notificações e tenta de novo.';
  if (code === 'db-timeout') return 'Não salvou no servidor a tempo. Confere a internet e toca em Salvar lembrete de novo.';
  if (code === 'notification-failed') return 'O celular bloqueou o teste. Permite notificações nas configurações e tenta de novo.';
  if (/jwt|session|auth|permission|row-level|rls/i.test(code)) return 'Sua sessão não confirmou o lembrete. Sai da conta, entra de novo e toca em Salvar lembrete.';
  if (code) return `Não consegui ativar agora (${code.slice(0, 80)}). Toca em Salvar lembrete pra tentar de novo.`;
  return 'Não consegui ativar agora. Toca em Salvar lembrete pra tentar de novo.';
}

// ---------- actions ----------
const actions = {
  'go-entry': () => go('entry'),
  'go-login': () => go('login'),
  'go-signup': () => go('signup'),
  'go-forgot': () => go('forgot'),
  'go-guest': () => go('guest'),
  async google() {
    if (!requireAuth()) return;
    busy('Abrindo…');
    try { await auth.signInGoogle(); } catch (e) { state.error = friendlyAuthError(e); go('entry'); }
  },
  tab(el) { state.tab = el.dataset.value; state.notice = ''; state.confirmDelete = ''; render(); window.scrollTo(0, 0); },
  'resumo-period'(el) { state.resumoPeriod = el.dataset.value; state.notice = ''; render(); },
  'desp-period'(el) { state.despPeriod = el.dataset.value; state.notice = ''; render(); },
  'toggle-billing'() { state.billingOpen = !state.billingOpen; render(); },
  'clear-search'() { state.clientSearch = ''; render(); },
  history(el) { state.expandedClient = state.expandedClient === el.dataset.value ? '' : el.dataset.value; render(); },
  'ask-delete'(el) { state.confirmDelete = el.dataset.value; render(); },
  fab() { state.tab === 'despesas' ? openExpense() : openAttendance(); },
  again(el) {
    const x = state.data.attendances.find((a) => a.id === el.dataset.id);
    if (x) openAttendance(x.clientName, '', x.service, priceInput(x.priceCents));
  },
  'edit-att'(el) {
    const x = state.data.attendances.find((a) => a.id === el.dataset.id);
    if (x) openAttendance(x.clientName, x.id, x.service, priceInput(x.priceCents), x.date);
  },
  'edit-exp'(el) {
    const x = state.data.expenses.find((a) => a.id === el.dataset.id);
    if (x) openExpense(x.id, x.description, priceInput(x.priceCents), x.date);
  },
  async 'delete-att'(el) {
    state.data.attendances = state.data.attendances.filter((x) => x.id !== el.dataset.id);
    state.confirmDelete = '';
    await persist('Atendimento excluído.');
  },
  async 'delete-exp'(el) {
    state.data.expenses = state.data.expenses.filter((x) => x.id !== el.dataset.id);
    state.confirmDelete = '';
    await persist('Despesa excluída.');
  },
  'close-form'() { state.form = null; render(); },
  overlay(el, event) { if (event.target === el) { state.form = null; render(); } },
  'form-date'(el) {
    captureForm();
    state.form.date = el.dataset.value === 'hoje' ? todayStr() : yesterdayStr();
    render();
  },
  async 'install-app'() {
    const installed = await installApp();
    state.notice = installed ? 'App instalado.' : 'No menu do navegador, toca em Instalar app ou Adicionar à tela inicial.';
    render();
  },
  async 'test-notification'() {
    if (state.reminder.busy) return;
    // First thing in the tap, before render/async: start the permission
    // prompt while the browser still counts this as her gesture.
    const permissionPromise = beginPermissionRequest();
    permissionPromise.catch(() => {}); // handled below via showTestNotification
    captureReminder();
    state.reminder.busy = true; state.reminder.error = '';
    state.reminder.status = 'Enviando teste… permite as notificações se o celular pedir.';
    state.notice = ''; render();
    try {
      await showTestNotification(permissionPromise);
      state.reminder.permission = permissionState();
      state.reminder.status = 'Notificação de teste enviada. Olha a barra de notificações.';
    } catch (e) {
      state.reminder.permission = permissionState();
      state.reminder.error = reminderError(e);
      state.reminder.status = '';
    } finally {
      state.reminder.busy = false;
      render();
    }
  },
  export() {
    const payload = JSON.stringify({
      exportedAt: new Date().toISOString(),
      name: state.displayName,
      attendances: state.data.attendances,
      expenses: state.data.expenses,
    }, null, 2);
    const url = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'painel-da-manicure-dados.json';
    a.click();
    URL.revokeObjectURL(url);
    state.notice = 'Dados exportados.';
    render();
  },
  async 'sign-out'() {
    busy('Saindo…');
    if (state.mode === 'account') await auth.signOut().catch(() => {});
    localStorage.removeItem(GUEST_MODE_KEY);
    state.mode = null; state.user = null; state.data = { attendances: [], expenses: [] };
    state.tab = 'resumo'; state.notice = '';
    go('entry');
  },
  async 'delete-account'() {
    busy('Excluindo…');
    try {
      if (state.mode === 'guest') {
        await localRepo.clear();
        localStorage.removeItem(GUEST_NAME_KEY);
        localStorage.removeItem(GUEST_MODE_KEY);
      } else {
        await repository.deleteAllData().catch(() => {});
        await auth.deleteAccount();
        await auth.signOut().catch(() => {});
      }
      state.mode = null; state.user = null; state.data = { attendances: [], expenses: [] };
      state.confirmDelete = ''; state.tab = 'resumo';
      go('entry');
    } catch {
      state.confirmDelete = '';
      state.notice = 'Não consegui excluir agora. Tenta de novo.';
      state.screen = 'panel';
      render();
    }
  },
};

function openAttendance(name = '', id = '', service = '', price = '', date = todayStr()) {
  state.form = {
    kind: 'attendance', id,
    title: id ? 'Corrigir atendimento' : 'Novo atendimento',
    name, service, price, date, error: '',
  };
  state.notice = '';
  render();
}
function openExpense(id = '', description = '', price = '', date = todayStr()) {
  state.form = {
    kind: 'expense', id,
    title: id ? 'Corrigir despesa' : 'Nova despesa',
    description, price, date, error: '',
  };
  state.notice = '';
  render();
}
function captureForm() {
  const f = state.form;
  if (!f) return;
  const val = (id) => document.querySelector('#' + id)?.value ?? '';
  if (f.kind === 'attendance') { f.name = val('fName'); f.service = val('fService'); }
  else f.description = val('fDesc');
  f.price = val('fPrice');
  f.date = val('fDate') || f.date;
}


function captureReminder() {
  const enabledEl = document.querySelector('#reminderEnabled');
  const timeEl = document.querySelector('#reminderTime');
  if (enabledEl) state.reminder.enabled = enabledEl.checked;
  if (timeEl?.value) state.reminder.time = timeEl.value;
  state.reminder.timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Manaus';
}

async function saveReminder(permissionPromise) {
  captureReminder();
  const { enabled, time, timezone } = state.reminder;
  state.reminder.error = '';
  if (state.mode === 'guest') {
    localStorage.setItem(REMINDER_LOCAL_KEY, JSON.stringify({ enabled, time, timezone }));
    state.reminder.status = enabled
      ? `Horário ${time} salvo neste celular. Pra receber a notificação, cria uma conta e entra nela.`
      : 'Lembrete desligado.';
    state.notice = '';
    render();
    return;
  }
  if (!state.user || !auth.db) {
    state.reminder.error = 'Você não está numa conta agora. Entra na conta e toca em Salvar lembrete.';
    render();
    return;
  }
  if (state.reminder.busy) return;
  state.reminder.busy = true;
  state.reminder.status = enabled
    ? (permissionState() === 'granted' ? 'Ativando lembrete…' : 'O celular vai pedir permissão: toca em Permitir pra ativar o lembrete.')
    : 'Desligando lembrete…';
  state.notice = '';
  render();
  try {
    if (enabled) {
      const sub = await subscribePush(permissionPromise);
      const { error } = await withTimeout(auth.db.from('push_subscriptions')
        .upsert(subscriptionRow(sub, state.user.id), { onConflict: 'endpoint' }), 12000, 'db-timeout');
      if (error) throw error;
      state.reminder.subscribed = true;
    } else {
      const endpoint = await unsubscribePush();
      if (endpoint) {
        const { error } = await withTimeout(auth.db.from('push_subscriptions').delete().eq('endpoint', endpoint), 12000, 'db-timeout');
        if (error) throw error;
      }
      state.reminder.subscribed = false;
    }
    const { error } = await withTimeout(auth.db.from('reminder_settings').upsert({
      user_id: state.user.id, enabled, reminder_time: time, timezone,
      updated_at: new Date().toISOString(),
    }), 12000, 'db-timeout');
    if (error) throw error;
    state.reminder.permission = permissionState();
    state.reminder.status = enabled ? `Lembrete ativado pras ${time}.` : 'Lembrete desligado.';
  } catch (e) {
    // Keep the switch exactly as she left it; the card itself explains what
    // failed and that Salvar lembrete retries. Never silently flip it back.
    state.reminder.enabled = enabled;
    state.reminder.permission = permissionState();
    state.reminder.subscribed = !!(await currentSubscription().catch(() => null));
    state.reminder.error = reminderError(e);
    state.reminder.status = '';
  } finally {
    state.reminder.busy = false;
    state.screen = 'panel';
    render();
  }
}

// ---------- forms ----------
const forms = {
  async login() {
    if (!requireAuth()) return;
    const email = document.querySelector('#authEmail').value.trim();
    const password = document.querySelector('#authPassword').value;
    if (!validEmail(email)) { state.error = 'Escreve seu email direitinho.'; render(); return; }
    busy('Entrando…');
    try {
      const session = await auth.signIn(email, password);
      await enterAccount(session);
    } catch (e) { state.error = friendlyAuthError(e); state.screen = 'login'; render(); }
  },
  async signup() {
    if (!requireAuth()) return;
    const name = document.querySelector('#authName').value.trim();
    const email = document.querySelector('#authEmail').value.trim();
    const password = document.querySelector('#authPassword').value;
    const password2 = document.querySelector('#authPassword2').value;
    state.pendingName = name; state.pendingEmail = email;
    if (!name) { state.error = 'Escreve seu nome.'; render(); return; }
    if (!validEmail(email)) { state.error = 'Escreve seu email direitinho.'; render(); return; }
    if (password.length < 6) { state.error = 'Senha precisa de pelo menos 6 caracteres.'; render(); return; }
    if (password !== password2) { state.error = 'As senhas não são iguais.'; render(); return; }
    busy('Criando conta…');
    try {
      const data = await auth.signUp(name, email, password);
      if (data.session) await enterAccount(data.session);
      else { state.screen = 'check-email'; render(); }
    } catch (e) { state.error = friendlyAuthError(e); state.screen = 'signup'; render(); }
  },
  async forgot() {
    if (!requireAuth()) return;
    const email = document.querySelector('#authEmail').value.trim();
    if (!validEmail(email)) { state.error = 'Escreve seu email direitinho.'; render(); return; }
    busy('Enviando…');
    try {
      await auth.resetPassword(email);
      state.sent = true; state.screen = 'forgot'; render();
    } catch (e) { state.error = friendlyAuthError(e); state.screen = 'forgot'; render(); }
  },
  async recovery() {
    const password = document.querySelector('#authPassword').value;
    const password2 = document.querySelector('#authPassword2').value;
    if (password.length < 6) { state.error = 'Senha precisa de pelo menos 6 caracteres.'; render(); return; }
    if (password !== password2) { state.error = 'As senhas não são iguais.'; render(); return; }
    busy('Salvando…');
    try {
      await auth.updatePassword(password);
      const session = await auth.session();
      if (session) await enterAccount(session);
      else go('login');
    } catch (e) { state.error = friendlyAuthError(e); state.screen = 'recovery'; render(); }
  },
  async guest() {
    const name = document.querySelector('#guestName').value.trim();
    await enterGuest(name);
  },
  async profile() {
    const name = document.querySelector('#profileName').value.trim();
    if (!name) { state.notice = 'Escreve seu nome pra salvar.'; render(); return; }
    state.displayName = name;
    if (state.mode === 'guest') {
      localStorage.setItem(GUEST_NAME_KEY, name);
      state.notice = 'Nome salvo.';
      render();
      return;
    }
    const email = document.querySelector('#profileEmail')?.value.trim() || '';
    try {
      await auth.updateName(state.user.id, name);
      if (email && email !== state.email) {
        if (!validEmail(email)) { state.notice = 'Email inválido.'; render(); return; }
        await auth.updateEmail(email);
        state.notice = 'Confirma o email novo na sua caixa de entrada.';
      } else state.notice = 'Salvo.';
    } catch (e) { state.notice = friendlyAuthError(e); }
    render();
  },
  async 'change-password'() {
    const password = document.querySelector('#newPassword').value;
    const password2 = document.querySelector('#newPassword2').value;
    if (password.length < 6) { state.notice = 'Senha precisa de pelo menos 6 caracteres.'; render(); return; }
    if (password !== password2) { state.notice = 'As senhas não são iguais.'; render(); return; }
    try {
      await auth.updatePassword(password);
      state.notice = 'Senha trocada.';
    } catch (e) { state.notice = friendlyAuthError(e); }
    render();
  },
  async reminder() {
    // Start the prompt inside the submit gesture, before any render.
    const enabling = document.querySelector('#reminderEnabled')?.checked && state.mode === 'account';
    const permissionPromise = enabling ? beginPermissionRequest() : null;
    permissionPromise?.catch(() => {});
    await saveReminder(permissionPromise);
  },
  async record() {
    captureForm();
    const f = state.form;
    const error = f.kind === 'attendance' ? validateAttendance(f) : validateExpense(f);
    if (error) { f.error = error; render(); return; }
    const priceCents = parsePrice(f.price);
    if (f.kind === 'attendance') {
      const rec = { id: f.id || crypto.randomUUID(), clientName: f.name.trim(), service: f.service.trim(), date: f.date, priceCents };
      state.data.attendances = f.id
        ? state.data.attendances.map((x) => (x.id === f.id ? rec : x))
        : [...state.data.attendances, rec];
    } else {
      const rec = { id: f.id || crypto.randomUUID(), description: f.description.trim(), date: f.date, priceCents };
      state.data.expenses = f.id
        ? state.data.expenses.map((x) => (x.id === f.id ? rec : x))
        : [...state.data.expenses, rec];
    }
    const wasEdit = !!f.id;
    state.form = null;
    await persist(wasEdit ? 'Corrigido.' : 'Salvo.');
  },
};

document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  const fn = actions[el.dataset.action];
  if (fn) fn(el, event);
});
document.addEventListener('submit', (event) => {
  const form = event.target.closest('[data-form]');
  if (!form) return;
  event.preventDefault();
  forms[form.dataset.form]?.();
});
document.addEventListener('change', (event) => {
  const el = event.target.closest('[data-change]');
  if (!el) return;
  if (el.dataset.change === 'billing-month') state.billingMonth = Number(el.value);
  if (el.dataset.change === 'billing-year') state.billingYear = Number(el.value);
  if (el.dataset.change === 'reminder-enabled' || el.dataset.change === 'reminder-time') {
    // Turning the switch on IS the save action; no separate button needed.
    // Start the permission prompt synchronously in this gesture, before
    // saveReminder renders anything — async-first prompts get swallowed
    // on Samsung and never resolve.
    const enabling = document.querySelector('#reminderEnabled')?.checked && state.mode === 'account';
    const permissionPromise = enabling ? beginPermissionRequest() : null;
    permissionPromise?.catch(() => {});
    saveReminder(permissionPromise);
    return;
  }
  render();
});
document.addEventListener('input', (event) => {
  const el = event.target.closest('[data-input="client-search"]');
  if (!el) return;
  state.clientSearch = el.value;
  const pos = el.selectionStart;
  render();
  const input = document.querySelector('#clientSearchInput');
  if (input) { input.focus(); try { input.setSelectionRange(pos, pos); } catch { /* noop */ } }
});

// ---------- boot ----------
(async function boot() {
  render();
  const supabase = await loadSupabase().catch(() => null);
  auth = new AuthService(supabase);
  const isRecovery = new URLSearchParams(window.location.search).has('recovery')
    || window.location.hash.includes('type=recovery');
  const session = await auth.session().catch(() => null);
  if (session && isRecovery) { go('recovery'); return; }
  if (session) { await enterAccount(session); return; }
  if (localStorage.getItem(GUEST_MODE_KEY)) { await enterGuest(''); return; }
  go('entry');
  auth.onChange(async (next) => {
    if (next && state.mode !== 'account' && state.screen !== 'recovery') {
      await enterAccount(next);
    }
  });
})();
