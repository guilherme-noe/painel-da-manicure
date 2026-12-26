// Views: pure HTML builders from state. All user text is escaped.
import {
  esc, money, todayStr, yesterdayStr, fmtDate, relativeDay, plural,
  totalsFor, totalsFrom, inPeriod, groupClients, stats, splitName, priceInput,
} from './domain.js';

export const loadingHTML = (text = 'Abrindo…') => `
  <section class="loading" aria-label="Carregando">
    <img src="/assets/heart-hand.jpg" alt="">
    <div class="loading-text">${esc(text)}</div>
  </section>`;

const backPill = (action = 'go-entry') =>
  `<button type="button" class="back-pill" data-action="${action}"><span class="chev">‹</span>Voltar</button>`;

export function entryHTML(error = '') {
  return `<section class="entry">
    <div class="entry-brand">
      <img src="/assets/heart-hand.jpg" alt="">
      <h1 class="entry-title font-display">Painel <span class="noe">da Manicure</span></h1>
      <div class="entry-sub">Quanto recebeu, quanto gastou e quem você atendeu.</div>
    </div>
    ${error ? `<div class="form-error" style="margin-top:20px">${esc(error)}</div>` : ''}
    <div class="entry-actions">
      <button type="button" class="btn-google" data-action="google">
        <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>
        Entrar com Google</button>
      <div class="divider">ou</div>
      <button type="button" class="btn-primary" data-action="go-signup">Criar conta grátis</button>
      <button type="button" class="btn-soft" data-action="go-login">Já tenho conta</button>
      <button type="button" class="link-btn guest-link" data-action="go-guest">Usar sem conta</button>
    </div>
  </section>`;
}

const field = (label, id, attrs = '', value = '') => `
  <div><label class="field-label" for="${id}">${label}</label>
  <input class="text-input" id="${id}" ${attrs} value="${esc(value)}"></div>`;

export function loginHTML(error = '') {
  return `<section class="entry">${backPill()}
    <h1 class="auth-title font-display">Entrar</h1>
    <form class="auth-form" data-form="login">
      ${error ? `<div class="form-error">${esc(error)}</div>` : ''}
      ${field('Email', 'authEmail', 'type="email" autocomplete="email" inputmode="email" placeholder="seu@email.com"')}
      ${field('Senha', 'authPassword', 'type="password" autocomplete="current-password" placeholder="Sua senha"')}
      <button class="btn-primary" type="submit">Entrar</button>
      <button type="button" class="link-btn" data-action="go-forgot">Esqueci minha senha</button>
    </form></section>`;
}

export function signupHTML(error = '', values = {}) {
  return `<section class="entry">${backPill()}
    <h1 class="auth-title font-display">Criar conta</h1>
    <form class="auth-form" data-form="signup">
      ${error ? `<div class="form-error">${esc(error)}</div>` : ''}
      ${field('Seu nome', 'authName', 'autocomplete="name" autocapitalize="words" placeholder="Ex.: Maria Silva"', values.name || '')}
      ${field('Email', 'authEmail', 'type="email" autocomplete="email" inputmode="email" placeholder="seu@email.com"', values.email || '')}
      ${field('Senha', 'authPassword', 'type="password" autocomplete="new-password" placeholder="Pelo menos 6 caracteres"')}
      ${field('Confirmar senha', 'authPassword2', 'type="password" autocomplete="new-password" placeholder="Repete a senha"')}
      <button class="btn-primary" type="submit">Criar conta grátis</button>
    </form></section>`;
}

export function forgotHTML(error = '', sent = false) {
  return `<section class="entry">${backPill()}
    <h1 class="auth-title font-display">Esqueci minha senha</h1>
    ${sent ? `<div class="success-card">Te mandamos um email pra criar uma senha nova.</div>` : `
    <form class="auth-form" data-form="forgot">
      ${error ? `<div class="form-error">${esc(error)}</div>` : ''}
      ${field('Email', 'authEmail', 'type="email" autocomplete="email" inputmode="email" placeholder="seu@email.com"')}
      <button class="btn-primary" type="submit">Enviar email</button>
    </form>`}</section>`;
}

export function recoveryHTML(error = '') {
  return `<section class="entry">
    <h1 class="auth-title font-display">Senha nova</h1>
    <form class="auth-form" data-form="recovery">
      ${error ? `<div class="form-error">${esc(error)}</div>` : ''}
      ${field('Senha nova', 'authPassword', 'type="password" autocomplete="new-password" placeholder="Pelo menos 6 caracteres"')}
      ${field('Confirmar senha', 'authPassword2', 'type="password" autocomplete="new-password" placeholder="Repete a senha"')}
      <button class="btn-primary" type="submit">Salvar senha</button>
    </form></section>`;
}

export function guestHTML() {
  return `<section class="entry">${backPill()}
    <h1 class="auth-title font-display">Sem conta</h1>
    <div class="warning-card"><b>Seus dados ficam só neste celular.</b>
      Se trocar de aparelho ou limpar o navegador, perde tudo. Com conta, fica salvo.</div>
    <form class="auth-form" data-form="guest">
      ${field('Seu nome (se quiser)', 'guestName', 'autocomplete="name" autocapitalize="words" placeholder="Ex.: Maria Silva"')}
      <button class="btn-primary" type="submit">Entendi, entrar</button>
    </form></section>`;
}

export function checkEmailHTML(name, email) {
  const first = splitName(name).first;
  return `<section class="entry">
    <div class="entry-brand">
      <h1 class="entry-title font-display">Confirma seu <span class="noe">email</span></h1>
      <div class="entry-sub">Mandamos um link pra ${esc(email)}.</div>
    </div>
    <div class="mail-preview" aria-label="Prévia do email">
      <div class="mail-head">
        <img src="/assets/heart-hand.jpg" alt="">
        <div class="mail-brand font-display">Painel <span class="noe">da Manicure</span></div>
      </div>
      <div class="mail-body">
        <h3>Oi, ${esc(first)}!</h3>
        <div>Confirma sua conta pra começar a usar seu painel.</div>
        <span class="mail-btn">Confirmar minha conta</span>
        <div style="color:var(--dim)">O link vale por 24 horas.</div>
      </div>
      <div class="mail-foot">Painel da Manicure</div>
    </div>
    <div class="entry-actions">
      <button type="button" class="btn-soft" data-action="go-login">Já confirmei, entrar</button>
    </div>
  </section>`;
}

export function headerHTML(state) {
  const { first, rest } = splitName(state.displayName);
  return `<header><h1 class="font-display">${esc(first)}${rest ? ` <span class="noe">${esc(rest)}</span>` : ''}</h1>
    <div class="subtitle">Painel da Manicure</div></header>
    ${state.notice ? `<div class="notice">${esc(state.notice)}</div>` : ''}`;
}

const trioHTML = (t) => `<div class="trio">
  <div class="trio-box"><div class="trio-label">Recebi</div><div class="trio-value recebi font-display">${money(t.rec)}</div></div>
  <div class="trio-box"><div class="trio-label">Gastei</div><div class="trio-value gastei font-display">${money(t.gas)}</div></div>
  <div class="trio-box sobrou"><div class="trio-label">Sobrou</div><div class="trio-value sobrou font-display">${money(t.sob)}</div></div>
</div>`;

const selectorHTML = (current, options, action) =>
  `<div class="selector cols${options.length}">${options.map((o) =>
    `<button type="button" class="${current === o.value ? 'active' : ''}" data-action="${action}" data-value="${o.value}">${o.label}</button>`).join('')}</div>`;

const period3 = [{ value: 'hoje', label: 'Hoje' }, { value: '7', label: '7 dias' }, { value: '30', label: '30 dias' }];
const period4 = [...period3, { value: 'todos', label: 'Todos' }];
const periodLabel = (p) => ({ hoje: 'Hoje', 7: 'Últimos 7 dias', 30: 'Últimos 30 dias', todos: 'Todos' }[p]);

function billingHTML(state) {
  const months = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  const years = new Set([new Date().getFullYear()]);
  [...state.data.attendances, ...state.data.expenses].forEach((x) => years.add(Number(x.date.slice(0, 4))));
  const prefix = `${state.billingYear}-${String(state.billingMonth).padStart(2, '0')}`;
  const mt = totalsFrom(
    state.data.attendances.filter((x) => x.date.startsWith(prefix)),
    state.data.expenses.filter((x) => x.date.startsWith(prefix)));
  const yt = totalsFrom(
    state.data.attendances.filter((x) => x.date.startsWith(state.billingYear + '-')),
    state.data.expenses.filter((x) => x.date.startsWith(state.billingYear + '-')));
  return `<div class="billing-card">
    <div class="select-grid">
      <div><label class="field-label" for="billingMonth">Mês</label>
      <select id="billingMonth" data-change="billing-month">${months.map((m, i) =>
        `<option value="${i + 1}"${state.billingMonth === i + 1 ? ' selected' : ''}>${m}</option>`).join('')}</select></div>
      <div><label class="field-label" for="billingYear">Ano</label>
      <select id="billingYear" data-change="billing-year">${[...years].sort((a, b) => b - a).map((y) =>
        `<option value="${y}"${state.billingYear === y ? ' selected' : ''}>${y}</option>`).join('')}</select></div>
    </div>
    <h3 class="billing-heading font-display">${months[state.billingMonth - 1]} de ${state.billingYear}: ${money(mt.rec)}</h3>
    <div class="billing-line">${plural(mt.n, 'atendimento', 'atendimentos')}</div>${trioHTML(mt)}
    <div class="year-block"><h3 class="billing-heading font-display" style="margin-top:0">${state.billingYear}: ${money(yt.rec)}</h3>
    <div class="billing-line">${plural(yt.n, 'atendimento', 'atendimentos')}</div>${trioHTML(yt)}</div>
  </div>`;
}

export function resumoHTML(state) {
  const t = totalsFor(state.data, state.resumoPeriod);
  const label = { hoje: 'Você recebeu hoje', 7: 'Você recebeu nos últimos 7 dias', 30: 'Você recebeu nos últimos 30 dias' }[state.resumoPeriod];
  const s = stats(state.data);
  let html = headerHTML(state) + selectorHTML(state.resumoPeriod, period3, 'resumo-period');
  html += `<section class="main-card">
    <div class="main-label">${label}</div>
    <div class="main-value font-display">${money(t.rec)}</div>
    <div class="main-meta">${plural(t.n, 'atendimento', 'atendimentos')} · ${plural(t.clients, 'cliente', 'clientes')}</div>
    ${trioHTML(t)}
    <div class="main-sentence">Recebeu ${money(t.rec)}, gastou ${money(t.gas)} — sobrou de verdade
      <b class="${t.sob < 0 ? 'negative' : ''}">${money(t.sob)}</b>.</div>
  </section>`;
  html += `<section class="section"><h2 class="section-title font-display">Quanto recebi</h2><div class="period-list">`;
  for (const p of ['hoje', '7', '30']) {
    const pt = totalsFor(state.data, p);
    html += `<button type="button" class="period-row ${state.resumoPeriod === p ? 'active' : ''}" data-action="resumo-period" data-value="${p}">
      <span><span class="period-row-title">${periodLabel(p)}</span>
      <span class="period-row-sub" style="display:block">${plural(pt.n, 'atendimento', 'atendimentos')} · sobrou ${money(pt.sob)}</span></span>
      <span class="period-row-value font-display">${money(pt.rec)}</span></button>`;
  }
  html += `</div></section>
    <button type="button" class="billing-toggle" data-action="toggle-billing">
      <span><span class="billing-title">Mês e ano</span></span>
      <span class="billing-arrow">${state.billingOpen ? '▴' : '▾'}</span></button>`;
  if (state.billingOpen) html += billingHTML(state);
  if (state.data.attendances.length) {
    html += `<section class="section"><h2 class="section-title font-display">Suas clientes</h2>
      <div class="stat-grid">
        <div class="stat-card"><div class="stat-label">Fidelizadas ⭐</div>
          <div class="stat-value font-display">${s.loyal.length}</div>
          <div class="stat-sub">${s.loyal.length ? esc(s.loyal.map((c) => c.name).join(', ')) : '5 atendimentos pra virar fidelizada'}</div></div>
        <div class="stat-card"><div class="stat-label">Quem mais pagou</div>
          <div class="stat-value font-display">${s.topPayer ? money(s.topPayer.total) : money(0)}</div>
          <div class="stat-sub">${s.topPayer ? esc(s.topPayer.name) : '—'}</div></div>
        <div class="stat-card"><div class="stat-label">Ticket médio</div>
          <div class="stat-value font-display">${money(s.ticket)}</div>
          <div class="stat-sub">por atendimento</div></div>
        <div class="stat-card"><div class="stat-label">Atendimentos</div>
          <div class="stat-value font-display">${state.data.attendances.length}</div>
          <div class="stat-sub">no total</div></div>
      </div></section>`;
    const latest = [...state.data.attendances].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
    html += `<section class="section"><div class="section-head">
      <h2 class="section-title font-display">Últimos atendimentos</h2>
      <button type="button" class="ver-todos" data-action="tab" data-value="clientes">Ver todos</button></div>
      <div class="cards">${latest.map((x) => `<div class="record-card"><div class="record-top">
        <div style="min-width:0"><div class="record-name">${esc(x.clientName)}</div>
        <div class="record-sub">${esc(x.service)} · ${relativeDay(x.date)}</div></div>
        <div class="record-value font-display">${money(x.priceCents)}</div></div></div>`).join('')}
      </div></section>`;
  } else {
    html += `<div class="empty-card"><div class="empty-title font-display">Painel vazio, pronto pra começar</div>
      <div class="empty-sub">Registra a primeira cliente na aba Clientes.</div></div>`;
  }
  return html;
}

function attendanceCard(state, x) {
  const confirming = state.confirmDelete === 'att:' + x.id;
  return `<div class="record-card"><div class="record-top">
    <div style="min-width:0"><div class="record-name">${esc(x.clientName)}</div>
    <div class="record-sub16">${esc(x.service)} · ${relativeDay(x.date)}, ${fmtDate(x.date)}</div></div>
    <div class="record-value font-display">${money(x.priceCents)}</div></div>
    <div class="actions">
      <button type="button" class="action soft" data-action="again" data-id="${esc(x.id)}">Fazer de novo</button>
      <button type="button" class="action neutral" data-action="edit-att" data-id="${esc(x.id)}">Editar</button>
      ${confirming
        ? `<button type="button" class="action danger-confirm" data-action="delete-att" data-id="${esc(x.id)}">Excluir de vez?</button>`
        : `<button type="button" class="action danger" data-action="ask-delete" data-value="att:${esc(x.id)}">Excluir</button>`}
    </div></div>`;
}

export function clientesHTML(state) {
  let html = headerHTML(state);
  html += `<div class="tab-title-row"><h2 class="tab-title font-display">Clientes</h2></div>
    <div class="search-wrap"><input class="text-input" id="clientSearchInput" placeholder="Buscar cliente…"
      autocomplete="off" autocorrect="off" spellcheck="false" value="${esc(state.clientSearch)}" data-input="client-search">
      ${state.clientSearch ? '<button type="button" class="clear-search" data-action="clear-search">Limpar</button>' : ''}</div>`;
  let clients = groupClients(state.data.attendances);
  if (state.clientSearch.trim()) {
    const q = state.clientSearch.trim().toLowerCase();
    clients = clients.filter((c) => c.name.toLowerCase().includes(q));
  }
  if (!clients.length) {
    return html + `<div class="empty-card"><div class="empty-title font-display">Nenhuma cliente aqui</div>
      <div class="empty-sub">Toca em “+ Nova cliente” pra registrar.</div></div>`;
  }
  html += `<div class="client-list">${clients.map((c) => {
    const expanded = state.expandedClient === c.key;
    return `<div class="record-card">
      <div class="record-name">${esc(c.name)}${c.loyal ? '<span class="loyal-badge">⭐ fidelizada</span>' : ''}</div>
      <div class="client-line">Veio ${plural(c.items.length, 'vez', 'vezes')} · recebi ${money(c.total)} dela</div>
      <div class="client-last">Última vez: ${esc(c.last.service)} · ${relativeDay(c.last.date)}</div>
      <div class="client-actions">
        <button type="button" class="again" data-action="again" data-id="${esc(c.last.id)}">Atender de novo</button>
        <button type="button" class="history-btn" data-action="history" data-value="${esc(c.key)}">${expanded ? 'Esconder histórico' : 'Ver histórico'}</button>
      </div>
      ${expanded ? `<div class="history"><div class="day-cards">${c.items.map((x) => attendanceCard(state, x)).join('')}</div></div>` : ''}
    </div>`;
  }).join('')}</div>`;
  return html;
}

export function despesasHTML(state) {
  let html = headerHTML(state);
  html += `<div class="tab-title-row"><h2 class="tab-title font-display">Despesas</h2></div>`;
  html += selectorHTML(state.despPeriod, period4, 'desp-period');
  const exps = state.data.expenses.filter((x) => inPeriod(x, state.despPeriod));
  const t = totalsFrom(state.data.attendances.filter((x) => inPeriod(x, state.despPeriod)), exps);
  html += `<div class="period-line">${periodLabel(state.despPeriod)} · gastei <b>${money(t.gas)}</b></div>
    <div style="margin-top:8px">${trioHTML(t)}</div>`;
  if (!exps.length) {
    return html + `<div class="empty-card"><div class="empty-title font-display">Nenhuma despesa aqui</div>
      <div class="empty-sub">Toca em “+ Nova despesa” pra registrar.</div></div>`;
  }
  const groups = new Map();
  [...exps].sort((a, b) => b.date.localeCompare(a.date)).forEach((x) => {
    if (!groups.has(x.date)) groups.set(x.date, []);
    groups.get(x.date).push(x);
  });
  html += `<div class="groups">${[...groups.entries()].map(([date, items]) => `
    <section><div class="day-head"><span>${relativeDay(date).toUpperCase()} · ${fmtDate(date).toUpperCase()}</span>
    <span>${money(items.reduce((s, x) => s + x.priceCents, 0))}</span></div>
    <div class="day-cards">${items.map((x) => {
      const confirming = state.confirmDelete === 'exp:' + x.id;
      return `<div class="record-card"><div class="record-top">
        <div style="min-width:0"><div class="record-name">${esc(x.description)}</div>
        <div class="record-sub16">${relativeDay(x.date)}, ${fmtDate(x.date)}</div></div>
        <div class="record-value expense font-display">− ${money(x.priceCents)}</div></div>
        <div class="actions">
          <button type="button" class="action neutral" data-action="edit-exp" data-id="${esc(x.id)}">Editar</button>
          ${confirming
            ? `<button type="button" class="action danger-confirm" data-action="delete-exp" data-id="${esc(x.id)}">Excluir de vez?</button>`
            : `<button type="button" class="action danger" data-action="ask-delete" data-value="exp:${esc(x.id)}">Excluir</button>`}
        </div></div>`;
    }).join('')}</div></section>`).join('')}</div>`;
  return html;
}


function reminderHTML(state) {
  const r = state.reminder || { enabled: false, time: '19:00' };
  const isGuest = state.mode === 'guest';
  const status = r.error || r.status || (!r.supported
    ? 'Este navegador não aceita notificação. Abre pelo Chrome, instala o app e tenta de novo.'
    : r.permission === 'denied'
      ? 'Notificações bloqueadas pra este site. No Chrome: ⋮ > Configurações > Configurações do site > Notificações > painel-da-manicure.vercel.app > Permitir. Depois toca em Salvar lembrete.'
      : r.enabled && r.subscribed
        ? `Ativado: todo dia às ${esc(r.time)} a gente te lembra de registrar.`
        : r.enabled
          ? 'Ligado aqui, mas ainda não confirmado neste celular. Toca em Salvar lembrete e permite as notificações.'
          : 'Todo dia, no horário que você escolher, a gente te lembra de registrar clientes e ganhos.');
  return `<form class="eu-card" data-form="reminder">
      <div class="eu-label">Lembrete diário</div>
      <div class="reminder-line ${r.error ? 'reminder-error' : ''}" role="status" aria-live="polite">${status}</div>
      ${isGuest ? '<div class="reminder-line"><b>Pra receber a notificação precisa de conta.</b> Sem conta, o horário fica salvo só neste celular.</div>' : ''}
      <label class="reminder-toggle">
        <span>Receber lembrete</span>
        <input type="checkbox" id="reminderEnabled" data-change="reminder-enabled" ${r.enabled ? 'checked' : ''} ${r.busy ? 'disabled' : ''}>
        <span class="switch" aria-hidden="true"></span>
      </label>
      ${!isGuest && r.permission === 'default' ? '<div class="reminder-line">Ao ligar, o celular pede permissão: toca em <b>Permitir</b>.</div>' : ''}
      <div><label class="field-label" for="reminderTime">Horário</label>
      <input class="text-input" id="reminderTime" data-change="reminder-time" type="time" value="${esc(r.time)}"></div>
      <button class="btn-soft" type="submit" ${r.busy ? 'disabled' : ''}>${r.busy ? 'Salvando lembrete…' : 'Salvar lembrete'}</button>
      <button type="button" class="btn-soft" data-action="test-notification" ${r.busy ? 'disabled' : ''}>Testar notificação</button>
    </form>`;
}

export function euHTML(state) {
  const isGuest = state.mode === 'guest';
  let html = headerHTML(state);
  html += `<div class="tab-title-row"><h2 class="tab-title font-display">Eu</h2></div>`;
  if (isGuest) {
    html += `<div class="warning-card"><b>Você está sem conta.</b> Seus dados ficam só neste celular.</div>
      <div class="entry-actions">
        <button type="button" class="btn-primary" data-action="go-signup">Criar conta grátis</button>
      </div>`;
  }
  html += `<form class="eu-card" data-form="profile">
      ${field('Seu nome', 'profileName', 'autocomplete="name" autocapitalize="words"', state.displayName)}
      ${isGuest ? '' : field('Email', 'profileEmail', 'type="email" autocomplete="email" inputmode="email"', state.email)}
      <button class="btn-soft" type="submit">Salvar</button>
    </form>`;
  html += reminderHTML(state);
  if (!isGuest) {
    html += `<form class="eu-card" data-form="change-password">
      <div class="eu-label">Trocar senha</div>
      ${field('Senha nova', 'newPassword', 'type="password" autocomplete="new-password" placeholder="Pelo menos 6 caracteres"')}
      ${field('Confirmar senha', 'newPassword2', 'type="password" autocomplete="new-password" placeholder="Repete a senha"')}
      <button class="btn-soft" type="submit">Trocar senha</button>
    </form>`;
  }
  html += `<div class="eu-card">
      <button type="button" class="btn-soft" data-action="install-app">Instalar app</button>
      <button type="button" class="btn-soft" data-action="export">Exportar meus dados</button>
      <button type="button" class="btn-soft" data-action="sign-out">${isGuest ? 'Sair do modo sem conta' : 'Sair da conta'}</button>
      ${state.confirmDelete === 'account'
        ? `<button type="button" class="btn-primary" style="background:var(--red);box-shadow:none" data-action="delete-account">Excluir de vez?</button>`
        : `<button type="button" class="link-btn" style="color:var(--red)" data-action="ask-delete" data-value="account">${isGuest ? 'Apagar dados deste celular' : 'Excluir minha conta'}</button>`}
    </div>`;
  return html;
}

const icons = {
  resumo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/></svg>',
  clientes: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5"/><circle cx="17" cy="9" r="2.8"/><path d="M16.5 15.2c2.4.3 4.2 1.9 4.9 4.8"/></svg>',
  despesas: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="6" width="19" height="13" rx="2.5"/><path d="M2.5 10h19"/><path d="M6 15h4"/></svg>',
  eu: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.2-6 8-6s7 2 8 6"/></svg>',
};

export function panelHTML(state) {
  const view = { resumo: resumoHTML, clientes: clientesHTML, despesas: despesasHTML, eu: euHTML }[state.tab](state);
  const tabs = [['resumo', 'Resumo'], ['clientes', 'Clientes'], ['despesas', 'Despesas'], ['eu', 'Eu']];
  const fabLabel = state.tab === 'despesas' ? 'Nova despesa' : 'Nova cliente';
  const showFab = state.tab === 'clientes' || state.tab === 'despesas';
  return `<main>${view}</main>
    ${showFab && !state.form ? `<button id="fab" type="button" data-action="fab"><span class="plus">+</span><span>${fabLabel}</span></button>` : ''}
    <nav class="bottom-tabs" aria-label="Abas do painel"><div class="bottom-tabs-inner">
      ${tabs.map(([id, label]) => `<button type="button" class="tab-btn ${state.tab === id ? 'active' : ''}" data-action="tab" data-value="${id}">
        <span class="tab-icon-pill">${icons[id]}</span><span>${label}</span></button>`).join('')}
    </div></nav>`;
}

export function sheetHTML(state) {
  const f = state.form;
  if (!f) return '';
  const isAtt = f.kind === 'attendance';
  const fields = isAtt
    ? field('Nome da cliente', 'fName', 'autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="words" placeholder="Ex.: Maria"', f.name)
      + field('O que você fez?', 'fService', 'autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Ex.: Manicure ou pedicure"', f.service)
      + field('Quanto recebeu? (R$)', 'fPrice', 'inputmode="decimal" autocomplete="off" placeholder="Ex.: 35 ou 35,50"', f.price)
    : field('O que foi?', 'fDesc', 'autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Ex.: Comida, esmaltes, material…"', f.description)
      + field('Quanto gastou? (R$)', 'fPrice', 'inputmode="decimal" autocomplete="off" placeholder="Ex.: 35 ou 35,50"', f.price);
  return `<div class="overlay" data-action="overlay">
    <div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(f.title)}">
      <div class="sheet-top"><div class="sheet-handle"></div>
      <h2 class="sheet-title font-display">${esc(f.title)}</h2></div>
      <form data-form="record">
        <div class="sheet-fields">
          ${f.error ? `<div class="form-error">${esc(f.error)}</div>` : ''}
          ${fields}
          <div><label class="field-label" for="fDate">Que dia foi?</label>
          <input class="text-input" id="fDate" type="date" value="${esc(f.date)}">
          <div class="day-pills">
            <button type="button" class="${f.date === todayStr() ? 'selected' : ''}" data-action="form-date" data-value="hoje">Hoje</button>
            <button type="button" class="${f.date === yesterdayStr() ? 'selected' : ''}" data-action="form-date" data-value="ontem">Ontem</button>
          </div></div>
        </div>
        <div class="sheet-footer">
          <button type="submit" class="save-btn">Salvar</button>
          <button type="button" class="cancel-btn" data-action="close-form">Cancelar</button>
        </div>
      </form>
    </div></div>`;
}
export { priceInput };
