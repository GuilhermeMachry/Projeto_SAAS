/* HardTrack Solutions — Interface Web Nativa Zero-Build (Etapa 4) */

const DEMO_PERSONAS = {
  b2c: {
    tenant_id: "joao_b2c",
    nome: "João Silva (Gamer / B2C)",
    tipo: "B2C_ENTUSIASTA",
    telegram_chat_id: "11223344",
  },
  b2b: {
    tenant_id: "techparts_b2b",
    nome: "Oficina TechParts (Montadora / B2B)",
    tipo: "B2B_OFICINA",
    telegram_chat_id: "99887766",
  },
};

const ICONS = {
  trendDown: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 17 13.5 8.5 8.5 13.5 2 7"/><polyline points="16 17 22 17 22 11"/></svg>`,
  pencil: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>`,
  trash: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>`,
  clock: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  checkCircle: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
  alertTriangle: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
  send: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>`,
  lock: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
  link: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
  info: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>`,
};

const state = {
  currentView: "b2c",
  tokens: {},
  profiles: {},
  siloInfo: {},
  targets: {},
  history: {},
  alerts: {},
  customTenant: null,
  batchQty: 10,
};

// ---------------- Utilitários ----------------

function fmtBRL(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "—";
  return Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function fmtDate(iso) {
  if (!iso) return "Aguardando varredura";
  try {
    return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "medium" });
  } catch {
    return iso;
  }
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function toast(message, type = "info") {
  const container = document.getElementById("toast-container");
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  const icon = type === "success" ? ICONS.checkCircle : type === "error" || type === "warn" ? ICONS.alertTriangle : ICONS.info;
  el.innerHTML = `<span style="display:flex;flex-shrink:0;">${icon}</span><span>${escapeHtml(message)}</span>`;
  container.appendChild(el);
  setTimeout(() => el.remove(), 4200);
}

function setColorScheme(scheme) {
  document.body.dataset.colorScheme = scheme;
  localStorage.setItem("hardtrack_scheme", scheme);
  document.getElementById("icon-moon").classList.toggle("hidden", scheme === "dark");
  document.getElementById("icon-sun").classList.toggle("hidden", scheme !== "dark");
  renderCurrentView();
}

async function apiFetch(path, options = {}) {
  const t0 = performance.now();
  const res = await fetch(path, options);
  const elapsed = Math.round(performance.now() - t0);

  const latEl = document.getElementById("latency-value");
  if (latEl) {
    latEl.textContent = `${elapsed} ms`;
    latEl.className = `mono ${elapsed < 150 ? "text-success" : ""}`;
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { ok: res.ok, status: res.status, data, elapsed };
}

function authHeaders(tenantId, extra = {}) {
  const token = state.tokens[tenantId];
  const headers = { "Content-Type": "application/json", ...extra };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
}

// ---------------- Autenticação e Seed dos Perfis Demo ----------------

async function ensureDemoPersona(key) {
  const p = DEMO_PERSONAS[key];
  if (state.tokens[p.tenant_id]) return true;

  let res = await apiFetch("/auth/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      tenant_id: p.tenant_id,
      telegram_chat_id: p.telegram_chat_id,
    }),
  });

  if (!res.ok) {
    res = await apiFetch("/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(p),
    });
  }

  if (res.ok && res.data?.access_token) {
    state.tokens[p.tenant_id] = res.data.access_token;
    state.profiles[p.tenant_id] = res.data;
    return true;
  }
  toast(`Falha ao autenticar perfil ${p.tenant_id}`, "error");
  return false;
}

async function loadTenantData(tenantId) {
  const headers = authHeaders(tenantId);
  const [profileRes, siloRes, targetsRes, historyRes, alertsRes] = await Promise.all([
    apiFetch(`/tenants/${tenantId}`, { headers }),
    apiFetch(`/tenants/${tenantId}/silo-info`, { headers }),
    apiFetch(`/tenants/${tenantId}/targets`, { headers }),
    apiFetch(`/tenants/${tenantId}/history?limit=40`, { headers }),
    apiFetch(`/tenants/${tenantId}/alerts?limit=20`, { headers }),
  ]);

  if (profileRes.ok) state.profiles[tenantId] = profileRes.data;
  if (siloRes.ok) state.siloInfo[tenantId] = siloRes.data;
  if (targetsRes.ok) state.targets[tenantId] = targetsRes.data;
  if (historyRes.ok) state.history[tenantId] = historyRes.data;
  if (alertsRes.ok) state.alerts[tenantId] = alertsRes.data;
}

function activeTenantIdForView(view) {
  if (state.customTenant) {
    if (view === "b2c" && state.customTenant.tipo === "B2C_ENTUSIASTA") return state.customTenant.tenant_id;
    if (view === "b2b" && state.customTenant.tipo === "B2B_OFICINA") return state.customTenant.tenant_id;
  }
  return view === "b2b" ? DEMO_PERSONAS.b2b.tenant_id : DEMO_PERSONAS.b2c.tenant_id;
}

// ---------------- Renderização de Gráficos SVG ----------------

function renderPriceChart(containerId, history, accentColor) {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (!history || history.length === 0) {
    container.innerHTML = `<div class="empty-state">${ICONS.info}<span>Sem histórico coletado ainda. Execute uma varredura para gerar leituras.</span></div>`;
    return;
  }

  const isDark = document.body.dataset.colorScheme === "dark";
  const gridColor = isDark ? "rgba(148,163,184,0.16)" : "rgba(15,23,42,0.08)";
  const axisText = isDark ? "#94a3b8" : "#64748b";
  const pointRing = isDark ? "#131720" : "#ffffff";

  const pts = [...history].slice(0, 14).reverse();
  const w = 540;
  const h = 210;
  const padL = 64;
  const padR = 18;
  const padT = 18;
  const padB = 34;

  const prices = pts.map((p) => Number(p.preco_coletado));
  const goals = pts.map((p) => Number(p.preco_alvo));
  const minVal = Math.min(...prices, ...goals) * 0.94;
  const maxVal = Math.max(...prices, ...goals) * 1.06 || 100;
  const midVal = (minVal + maxVal) / 2;
  const span = maxVal - minVal || 1;

  const xOf = (i) => padL + (pts.length === 1 ? (w - padL - padR) / 2 : (i / (pts.length - 1)) * (w - padL - padR));
  const yOf = (v) => padT + (1 - (v - minVal) / span) * (h - padT - padB);

  const linePath = pts.map((p, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(p.preco_coletado).toFixed(1)}`).join(" ");
  const goalPath = pts.map((p, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(p.preco_alvo).toFixed(1)}`).join(" ");

  const areaPath =
    pts.length > 1
      ? `${linePath} L${xOf(pts.length - 1).toFixed(1)},${(h - padB).toFixed(1)} L${xOf(0).toFixed(1)},${(h - padB).toFixed(1)} Z`
      : "";

  const gradId = `area-${containerId}`;

  const circles = pts
    .map((p, i) => {
      const cx = xOf(i).toFixed(1);
      const cy = yOf(p.preco_coletado).toFixed(1);
      const fill = p.alerta_disparado ? "#059669" : accentColor;
      return `<circle cx="${cx}" cy="${cy}" r="4.5" fill="${fill}" stroke="${pointRing}" stroke-width="2">
        <title>${escapeHtml(p.nome_componente)}: ${fmtBRL(p.preco_coletado)} (Meta ${fmtBRL(p.preco_alvo)})</title>
      </circle>`;
    })
    .join("");

  container.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Gráfico de evolução de preços">
      <defs>
        <linearGradient id="${gradId}" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="${accentColor}" stop-opacity="0.18" />
          <stop offset="100%" stop-color="${accentColor}" stop-opacity="0.0" />
        </linearGradient>
      </defs>
      <line x1="${padL}" y1="${padT}" x2="${w - padR}" y2="${padT}" stroke="${gridColor}" stroke-dasharray="3,3" />
      <line x1="${padL}" y1="${yOf(midVal).toFixed(1)}" x2="${w - padR}" y2="${yOf(midVal).toFixed(1)}" stroke="${gridColor}" stroke-dasharray="3,3" />
      <line x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" stroke="${gridColor}" />
      <text x="4" y="${padT + 4}" fill="${axisText}" font-size="10" font-family="JetBrains Mono, monospace">${fmtBRL(maxVal)}</text>
      <text x="4" y="${(yOf(midVal) + 4).toFixed(1)}" fill="${axisText}" font-size="10" font-family="JetBrains Mono, monospace">${fmtBRL(midVal)}</text>
      <text x="4" y="${h - padB + 3}" fill="${axisText}" font-size="10" font-family="JetBrains Mono, monospace">${fmtBRL(minVal)}</text>
      ${areaPath ? `<path d="${areaPath}" fill="url(#${gradId})" />` : ""}
      <path d="${goalPath}" fill="none" stroke="#d97706" stroke-width="1.6" stroke-dasharray="5,4" opacity="0.85" />
      <path d="${linePath}" fill="none" stroke="${accentColor}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
      ${circles}
      <circle cx="${padL + 4}" cy="${h - 10}" r="3.5" fill="#059669" />
      <text x="${padL + 13}" y="${h - 7}" fill="${axisText}" font-size="10.5">Meta atingida</text>
      <line x1="${padL + 106}" y1="${h - 10}" x2="${padL + 124}" y2="${h - 10}" stroke="#d97706" stroke-width="1.6" stroke-dasharray="4,3" />
      <text x="${padL + 130}" y="${h - 7}" fill="${axisText}" font-size="10.5">Preço-alvo</text>
    </svg>
  `;
}

// ---------------- Renderização VIEW 1: B2C ----------------

function renderB2CView() {
  const tid = activeTenantIdForView("b2c");
  const profile = state.profiles[tid];
  const silo = state.siloInfo[tid];
  const targets = state.targets[tid] || [];
  const history = state.history[tid] || [];
  const alerts = state.alerts[tid] || [];

  if (profile) {
    document.getElementById("b2c-tenant-name").textContent = profile.nome;
    document.getElementById("b2c-chat-id").textContent = profile.telegram_chat_id;
  }
  if (silo) {
    document.getElementById("b2c-silo-badge").innerHTML = `${ICONS.lock}<span>${escapeHtml(silo.silo_filename)} (${escapeHtml(silo.permissions_octal)})</span>`;
    document.getElementById("b2c-quota-text").textContent = `${silo.targets_count} / ${silo.targets_quota} URLs`;
    const pct = Math.min(100, Math.round((silo.targets_count / silo.targets_quota) * 100));
    document.getElementById("b2c-quota-bar").style.width = `${pct}%`;
    document.getElementById("b2c-alerts-count").textContent = silo.alerts_count;
    document.getElementById("b2c-silo-size").textContent = `${(silo.size_bytes / 1024).toFixed(1)} KB`;
  }

  document.getElementById("b2c-history-count").textContent = `${history.length} leituras`;

  const grid = document.getElementById("b2c-targets-grid");
  if (targets.length === 0) {
    grid.innerHTML = `<div class="panel"><div class="empty-state">${ICONS.info}<span>Nenhum componente monitorado. Utilize um preset acima ou clique em <strong>Monitorar Peça</strong>.</span></div></div>`;
  } else {
    grid.innerHTML = targets
      .map((t) => {
        const hit = t.ultimo_preco !== null && t.ultimo_preco <= t.preco_alvo;
        const diff = t.ultimo_preco !== null ? t.preco_alvo - t.ultimo_preco : null;
        const statusBadge =
          t.ultimo_preco === null
            ? `<span class="badge badge-neutral">${ICONS.clock} Aguardando</span>`
            : hit
            ? `<span class="badge badge-success">${ICONS.checkCircle} Meta atingida (-${fmtBRL(Math.max(0, diff))})</span>`
            : `<span class="badge badge-warn">Acima em ${fmtBRL(Math.abs(diff))}</span>`;

        return `
          <article class="hw-card ${hit ? "hit" : ""}">
            <div class="hw-card-top">
              <div>
                <h3 class="hw-title">${escapeHtml(t.nome_componente)}</h3>
                <div class="hw-url">${escapeHtml(t.url)}</div>
              </div>
              ${statusBadge}
            </div>
            <div class="price-row">
              <div class="price-col">
                <span>Última Cotação</span>
                <strong class="${hit ? "text-success" : ""}">${fmtBRL(t.ultimo_preco)}</strong>
              </div>
              <div class="price-col">
                <span>Meta Definida</span>
                <strong>${fmtBRL(t.preco_alvo)}</strong>
              </div>
            </div>
            <div class="hw-meta">${ICONS.clock}<span>Checagem: ${fmtDate(t.ultima_checagem)}</span></div>
            <div class="hw-actions">
              <button class="btn btn-success-soft btn-sm" onclick="simulateDrop('${tid}', '${t.id}')">${ICONS.trendDown} Simular Oferta</button>
              <button class="btn btn-secondary btn-sm" onclick="openEditTargetModal('${tid}', '${t.id}')">${ICONS.pencil} Editar</button>
              <button class="btn btn-danger btn-sm" onclick="deleteTarget('${tid}', '${t.id}')">${ICONS.trash} Remover</button>
            </div>
          </article>
        `;
      })
      .join("");
  }

  renderPriceChart("b2c-chart", history, "#3b5bdb");

  const tgBox = document.getElementById("b2c-telegram-preview");
  if (alerts.length === 0) {
    tgBox.innerHTML = `<div class="tg-bubble"><div class="tg-bot">${ICONS.send} @HardTrackAlertsBot</div>Nenhum alerta disparado ainda. Clique em <strong>Simular Oferta</strong> ou <strong>Rodar Varredura</strong>.</div>`;
  } else {
    const latest = alerts[0];
    const target = targets.find((x) => x.id === latest.target_id);
    const compName = target ? target.nome_componente : `Componente #${latest.target_id}`;
    const affUrl = target
      ? `${target.url}${target.url.includes("?") ? "&" : "?"}tag=hardtrack-20&utm_source=hardtrack_saas`
      : "https://kabum.com.br/?tag=hardtrack-20";
    tgBox.innerHTML = `
      <div class="tg-bubble">
        <div class="tg-bot">${ICONS.send} @HardTrackAlertsBot · Chat ID ${escapeHtml(profile?.telegram_chat_id || "")}</div>
        <div class="tg-heading">Oportunidade de Preço — HardTrack Solutions</div>
        <div><strong>Componente:</strong> ${escapeHtml(compName)}</div>
        <div><strong>Detalhe:</strong> ${escapeHtml(latest.mensagem)}</div>
        <div class="tg-link">${ICONS.link} ${escapeHtml(affUrl)}</div>
        <div class="tg-time">${fmtDate(latest.timestamp)} · ${escapeHtml(latest.status)}</div>
      </div>
    `;
  }
}

// ---------------- Renderização VIEW 2: B2B ----------------

function renderB2BView() {
  const tid = activeTenantIdForView("b2b");
  const profile = state.profiles[tid];
  const silo = state.siloInfo[tid];
  const targets = state.targets[tid] || [];
  const history = state.history[tid] || [];
  const alerts = state.alerts[tid] || [];
  const qty = state.batchQty;

  if (profile) {
    document.getElementById("b2b-tenant-name").textContent = profile.nome;
    document.getElementById("b2b-chat-id").textContent = profile.telegram_chat_id;
  }
  if (silo) {
    document.getElementById("b2b-silo-badge").innerHTML = `${ICONS.lock}<span>${escapeHtml(silo.silo_filename)} (${escapeHtml(silo.permissions_octal)})</span>`;
    document.getElementById("b2b-quota-text").textContent = `${silo.targets_count} / ${silo.targets_quota} URLs`;
    const pct = Math.min(100, Math.round((silo.targets_count / silo.targets_quota) * 100));
    document.getElementById("b2b-quota-bar").style.width = `${pct}%`;
    document.getElementById("b2b-kpi-alerts").textContent = `${silo.alerts_count} alertas`;
    document.getElementById("b2b-kpi-size").textContent = `${(silo.size_bytes / 1024).toFixed(1)} KB · ${silo.permissions_octal}`;
  }

  let hits = 0;
  let totalBatchSavings = 0;
  targets.forEach((t) => {
    if (t.ultimo_preco !== null && t.ultimo_preco <= t.preco_alvo) {
      hits += 1;
      totalBatchSavings += Math.max(0, t.preco_alvo - t.ultimo_preco) * qty;
    }
  });

  document.getElementById("b2b-kpi-targets").textContent = targets.length;
  document.getElementById("b2b-kpi-hits").textContent = hits;
  document.getElementById("b2b-kpi-savings").textContent = fmtBRL(totalBatchSavings);
  document.getElementById("b2b-kpi-batch-label").textContent = `Calculado para lote de ${qty} un.`;
  document.getElementById("b2b-history-count").textContent = `${history.length} registros`;

  const tbody = document.getElementById("b2b-table-body");
  if (targets.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="muted" style="text-align:center;padding:24px;">Nenhum item de estoque cadastrado no silo B2B.</td></tr>`;
  } else {
    tbody.innerHTML = targets
      .map((t) => {
        const hit = t.ultimo_preco !== null && t.ultimo_preco <= t.preco_alvo;
        const unitSave = t.ultimo_preco !== null ? Math.max(0, t.preco_alvo - t.ultimo_preco) : 0;
        const batchSave = unitSave * qty;
        const host = (() => {
          try {
            return new URL(t.url).hostname;
          } catch {
            return t.url;
          }
        })();

        return `
          <tr>
            <td><strong>${escapeHtml(t.nome_componente)}</strong><br/><small class="muted mono">ID: ${escapeHtml(t.id)}</small></td>
            <td><code>${escapeHtml(host)}</code></td>
            <td class="mono"><strong class="${hit ? "text-success" : ""}">${fmtBRL(t.ultimo_preco)}</strong></td>
            <td class="mono">${fmtBRL(t.preco_alvo)}</td>
            <td class="mono ${batchSave > 0 ? "text-b2b" : "muted"}"><strong>${batchSave > 0 ? fmtBRL(batchSave) : "—"}</strong> <small>(${qty}x)</small></td>
            <td>${
              t.ultimo_preco === null
                ? `<span class="badge badge-neutral">Pendente</span>`
                : hit
                ? `<span class="badge badge-success">${ICONS.checkCircle} Comprar Lote</span>`
                : `<span class="badge badge-warn">${ICONS.clock} Aguardando</span>`
            }</td>
            <td class="td-right">
              <div class="row-actions">
                <button class="btn btn-success-soft btn-sm" onclick="simulateDrop('${tid}', '${t.id}')" title="Simular oferta promocional">${ICONS.trendDown} Oferta</button>
                <button class="btn btn-secondary btn-sm btn-icon-only" onclick="openEditTargetModal('${tid}', '${t.id}')" title="Editar meta">${ICONS.pencil}</button>
                <button class="btn btn-danger btn-sm btn-icon-only" onclick="deleteTarget('${tid}', '${t.id}')" title="Remover item">${ICONS.trash}</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  renderPriceChart("b2b-chart", history, "#0f766e");

  const alertsList = document.getElementById("b2b-alerts-list");
  if (alerts.length === 0) {
    alertsList.innerHTML = `<div class="empty-state">${ICONS.info}<span>Nenhum alerta auditado ainda.</span></div>`;
  } else {
    alertsList.innerHTML = alerts
      .slice(0, 8)
      .map(
        (a) => `
        <div class="alert-row">
          <div>
            <strong>${escapeHtml(a.mensagem)}</strong>
            <div class="muted mono">Alvo #${escapeHtml(a.target_id)} · Canal: ${escapeHtml(a.canal)}</div>
          </div>
          <div class="muted mono">${fmtDate(a.timestamp)}</div>
        </div>
      `
      )
      .join("");
  }
}

// ---------------- Renderização VIEW 3: COMPARE & SECURITY ----------------

function renderCompareView() {
  const pairs = [
    { prefix: "b2c", tid: DEMO_PERSONAS.b2c.tenant_id },
    { prefix: "b2b", tid: DEMO_PERSONAS.b2b.tenant_id },
  ];

  for (const { prefix, tid } of pairs) {
    const profile = state.profiles[tid];
    const silo = state.siloInfo[tid];
    const targets = state.targets[tid] || [];
    const token = state.tokens[tid] || "";

    document.getElementById(`cmp-${prefix}-title`).textContent = profile ? profile.nome : tid;
    document.getElementById(`cmp-${prefix}-meta`).innerHTML = silo
      ? `
        <div><span>Arquivo Silo</span><strong>${escapeHtml(silo.silo_filename)}</strong></div>
        <div><span>Permissão POSIX</span><strong>${escapeHtml(silo.permissions_octal)}</strong></div>
        <div><span>Cota do Plano</span><strong>${silo.targets_count} / ${silo.targets_quota} URLs</strong></div>
        <div><span>Token Bearer</span><code>${escapeHtml(token.slice(0, 18))}...</code></div>
      `
      : `<div class="muted">Carregando metadados do silo...</div>`;

    const ul = document.getElementById(`cmp-${prefix}-items`);
    ul.innerHTML =
      targets.length === 0
        ? `<li class="muted">Sem componentes cadastrados.</li>`
        : targets
            .map(
              (t) => `
          <li>
            <span><strong>${escapeHtml(t.nome_componente)}</strong></span>
            <span class="mono">Meta: <strong>${fmtBRL(t.preco_alvo)}</strong> · Atual: ${fmtBRL(t.ultimo_preco)}</span>
          </li>
        `
            )
            .join("");
  }
}

// ---------------- Ações Interativas (CRUD, Scan, Simulação, CSV, LGPD Export) ----------------

async function runScan(tenantId) {
  toast(`Executando varredura isolada no silo '${tenantId}'...`, "info");
  const res = await apiFetch(`/tenants/${tenantId}/scan`, {
    method: "POST",
    headers: authHeaders(tenantId),
  });
  if (res.ok) {
    await loadTenantData(tenantId);
    renderCurrentView();
    const s = res.data;
    toast(
      `Varredura concluída em ${s.duracao_segundos}s: ${s.cotacoes_sucesso}/${s.componentes_checados} cotações · ${s.alertas_disparados} alerta(s).`,
      s.alertas_disparados > 0 ? "success" : "info"
    );
  } else {
    toast(res.data?.detail || "Erro ao executar varredura.", "error");
  }
}

window.simulateDrop = async function simulateDrop(tenantId, targetId) {
  const list = state.targets[tenantId] || [];
  const item = list.find((t) => t.id === targetId);
  if (!item) return;

  const newMockPrice = Math.max(50, Number((item.preco_alvo * 0.92).toFixed(2)));
  const cleanBase = item.url.startsWith("mock://")
    ? item.url.split("?")[0]
    : `mock://oferta-relampago.com.br/${targetId}`;
  const updatedUrl = `${cleanBase}?price=${newMockPrice.toFixed(2)}`;

  const patchRes = await apiFetch(`/tenants/${tenantId}/targets/${targetId}`, {
    method: "PATCH",
    headers: authHeaders(tenantId),
    body: JSON.stringify({ url: updatedUrl }),
  });
  if (!patchRes.ok) {
    toast(patchRes.data?.detail || "Erro ao simular queda de preço.", "error");
    return;
  }
  await runScan(tenantId);
};

window.deleteTarget = async function deleteTarget(tenantId, targetId) {
  const res = await apiFetch(`/tenants/${tenantId}/targets/${targetId}`, {
    method: "DELETE",
    headers: authHeaders(tenantId),
  });
  if (res.ok) {
    await loadTenantData(tenantId);
    renderCurrentView();
    toast("Componente removido do silo com sucesso.", "success");
  } else {
    toast(res.data?.detail || "Erro ao remover componente.", "error");
  }
};

async function quickAddPreset(view, name, url, targetPrice) {
  const tid = activeTenantIdForView(view);
  const res = await apiFetch(`/tenants/${tid}/targets`, {
    method: "POST",
    headers: authHeaders(tid),
    body: JSON.stringify({
      nome_componente: name,
      url,
      preco_alvo: Number(targetPrice),
    }),
  });
  if (res.ok) {
    toast(`'${name}' adicionado ao silo '${tid}'.`, "success");
    await runScan(tid);
  } else {
    toast(res.data?.detail || `Erro HTTP ${res.status}`, "error");
  }
}

function exportB2BCSV() {
  const tid = activeTenantIdForView("b2b");
  const history = state.history[tid] || [];
  if (history.length === 0) {
    toast("Sem registros de histórico para exportar.", "warn");
    return;
  }
  const header = ["timestamp", "componente", "preco_coletado", "preco_alvo", "alerta_disparado", "url"];
  const rows = history.map((r) => [
    r.timestamp,
    `"${String(r.nome_componente).replace(/"/g, '""')}"`,
    r.preco_coletado,
    r.preco_alvo,
    r.alerta_disparado,
    `"${r.url}"`,
  ]);
  const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `auditoria_${tid}.csv`;
  a.click();
  toast(`CSV 'auditoria_${tid}.csv' exportado (${history.length} linhas).`, "success");
}

async function exportTenantLGPD(tenantId) {
  const res = await apiFetch(`/tenants/${tenantId}/export`, {
    headers: authHeaders(tenantId),
  });
  if (!res.ok) {
    toast(res.data?.detail || `Erro ao exportar dados LGPD (HTTP ${res.status}).`, "error");
    return;
  }
  const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: "application/json;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `portabilidade_lgpd_${tenantId}.json`;
  a.click();
  toast(`Portabilidade LGPD (Art. 18, V) exportada: portabilidade_lgpd_${tenantId}.json`, "success");
}

// ---------------- Modais ----------------

function openAddTargetModal(view) {
  const tid = activeTenantIdForView(view);
  document.getElementById("modal-title").textContent = `Novo Componente — Silo ${tid}`;
  document.getElementById("ft-mode").value = "create";
  document.getElementById("ft-id").value = "";
  document.getElementById("ft-name").value = "";
  document.getElementById("ft-url").value = "";
  document.getElementById("ft-price").value = "";
  document.getElementById("modal-target").dataset.tenantId = tid;
  document.getElementById("modal-target").classList.remove("hidden");
  document.getElementById("ft-name").focus();
}

window.openEditTargetModal = function openEditTargetModal(tenantId, targetId) {
  const item = (state.targets[tenantId] || []).find((t) => t.id === targetId);
  if (!item) return;
  document.getElementById("modal-title").textContent = `Editar Meta — ${item.nome_componente}`;
  document.getElementById("ft-mode").value = "edit";
  document.getElementById("ft-id").value = item.id;
  document.getElementById("ft-name").value = item.nome_componente;
  document.getElementById("ft-url").value = item.url;
  document.getElementById("ft-price").value = item.preco_alvo;
  document.getElementById("modal-target").dataset.tenantId = tenantId;
  document.getElementById("modal-target").classList.remove("hidden");
  document.getElementById("ft-price").focus();
};

function closeTargetModal() {
  document.getElementById("modal-target").classList.add("hidden");
}

function openPurgeModal() {
  if (!state.customTenant) return;
  document.getElementById("purge-desc").textContent =
    `Confirmar eliminação atômica do silo 'tenant_${state.customTenant.tenant_id}.json'? Todos os dados pessoais, metas e histórico de '${state.customTenant.nome}' serão removidos definitivamente (LGPD Art. 18, VI) sem afetar nenhum outro tenant.`;
  document.getElementById("modal-confirm-purge").classList.remove("hidden");
}

function closePurgeModal() {
  document.getElementById("modal-confirm-purge").classList.add("hidden");
}

// ---------------- Security Lab Probes ----------------

function logProbe(title, reqDesc, res) {
  const pre = document.getElementById("probe-log");
  const pill = document.getElementById("probe-status-pill");
  const blocked = res.status >= 400;
  const statusLabel = blocked ? "BLOQUEADO COM SEGURANÇA" : "RESPOSTA INESPERADA";
  if (pill) {
    pill.textContent = `HTTP ${res.status} · ${res.elapsed} ms`;
    pill.style.color = blocked ? "#34d399" : "#f87171";
  }
  const output = [
    `[CENÁRIO]   ${title}`,
    `[CHAMADA]   ${reqDesc}`,
    `[RESULTADO] HTTP ${res.status} (${statusLabel}) · Latência: ${res.elapsed} ms`,
    `[PAYLOAD]`,
    JSON.stringify(res.data, null, 2),
  ].join("\n");
  pre.textContent = output;
  toast(`${title} → HTTP ${res.status}`, blocked ? "success" : "error");
}

function bindSecurityProbes() {
  document.getElementById("probe-idor").addEventListener("click", async () => {
    const res = await apiFetch("/tenants/techparts_b2b/targets", {
      headers: authHeaders("joao_b2c"),
    });
    logProbe("1. Invasão Cross-Tenant (IDOR)", "GET /tenants/techparts_b2b/targets [Token: joao_b2c]", res);
  });

  document.getElementById("probe-spoof").addEventListener("click", async () => {
    const res = await apiFetch("/tenants/joao_b2c/targets", {
      headers: authHeaders("joao_b2c", { "X-Tenant-ID": "techparts_b2b" }),
    });
    logProbe("2. Header Spoofing (X-Tenant-ID)", "GET /tenants/joao_b2c/targets [Token: joao_b2c, X-Tenant-ID: techparts_b2b]", res);
  });

  document.getElementById("probe-noauth").addEventListener("click", async () => {
    const res = await apiFetch("/tenants/joao_b2c/targets");
    logProbe("3. Acesso Sem Autenticação", "GET /tenants/joao_b2c/targets [Sem header Authorization]", res);
  });

  document.getElementById("probe-ssrf").addEventListener("click", async () => {
    const res = await apiFetch("/tenants/joao_b2c/targets", {
      method: "POST",
      headers: authHeaders("joao_b2c"),
      body: JSON.stringify({
        nome_componente: "Teste SSRF AWS Metadata",
        url: "http://169.254.169.254/latest/meta-data/",
        preco_alvo: 100,
      }),
    });
    logProbe("4. Ataque SSRF (Cloud Metadata)", "POST /tenants/joao_b2c/targets [url=http://169.254.169.254/latest/meta-data/]", res);
  });

  document.getElementById("probe-traversal").addEventListener("click", async () => {
    const res = await apiFetch("/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenant_id: "../etc/passwd",
        nome: "Atacante Traversal",
        tipo: "B2C_ENTUSIASTA",
        telegram_chat_id: "0000",
      }),
    });
    logProbe("5. Path Traversal no Silo", "POST /tenants [tenant_id='../etc/passwd']", res);
  });

  document.getElementById("probe-export-idor").addEventListener("click", async () => {
    const res = await apiFetch("/tenants/techparts_b2b/export", {
      headers: authHeaders("joao_b2c"),
    });
    logProbe("6. Vazamento via Export LGPD (Art. 18, V)", "GET /tenants/techparts_b2b/export [Token: joao_b2c]", res);
  });
}

// ---------------- Navegação ----------------

window.switchView = async function switchView(view) {
  state.currentView = view;
  document.body.className = `theme-${view}`;

  document.querySelectorAll(".mode-btn").forEach((b) => {
    const isActive = b.dataset.view === view;
    b.classList.toggle("active", isActive);
    b.setAttribute("aria-selected", String(isActive));
  });
  document.getElementById("view-b2c").classList.toggle("hidden", view !== "b2c");
  document.getElementById("view-b2b").classList.toggle("hidden", view !== "b2b");
  document.getElementById("view-compare").classList.toggle("hidden", view !== "compare");

  if (view === "compare") {
    await Promise.all([
      loadTenantData(DEMO_PERSONAS.b2c.tenant_id),
      loadTenantData(DEMO_PERSONAS.b2b.tenant_id),
    ]);
  } else {
    await loadTenantData(activeTenantIdForView(view));
  }
  renderCurrentView();
};

function renderCurrentView() {
  const customBar = document.getElementById("custom-tenant-bar");
  if (state.customTenant) {
    customBar.classList.remove("hidden");
    document.getElementById("custom-tenant-label").textContent =
      `${state.customTenant.nome} (${state.customTenant.tenant_id} · ${state.customTenant.tipo})`;
  } else {
    customBar.classList.add("hidden");
  }

  if (state.currentView === "b2c") renderB2CView();
  if (state.currentView === "b2b") renderB2BView();
  if (state.currentView === "compare") renderCompareView();
}

// ---------------- Bootstrap ----------------

async function init() {
  // Restaurar preferência de tema (padrão: claro editorial)
  const savedScheme = localStorage.getItem("hardtrack_scheme") || "light";
  document.body.dataset.colorScheme = savedScheme;
  document.getElementById("icon-moon").classList.toggle("hidden", savedScheme === "dark");
  document.getElementById("icon-sun").classList.toggle("hidden", savedScheme !== "dark");

  document.getElementById("btn-theme-toggle").addEventListener("click", () => {
    const next = document.body.dataset.colorScheme === "dark" ? "light" : "dark";
    setColorScheme(next);
  });

  // Healthcheck
  const health = await apiFetch("/health");
  const healthText = document.getElementById("health-text");
  const healthDot = document.getElementById("health-dot");
  if (health.ok) {
    healthText.textContent = `API v${health.data.version}`;
    healthDot.classList.remove("offline");
  } else {
    healthText.textContent = "API Offline";
    healthDot.classList.add("offline");
  }

  // Autentica os dois perfis SaaS demo
  await Promise.all([ensureDemoPersona("b2c"), ensureDemoPersona("b2b")]);
  await Promise.all([
    loadTenantData(DEMO_PERSONAS.b2c.tenant_id),
    loadTenantData(DEMO_PERSONAS.b2b.tenant_id),
  ]);

  // Navegação
  document.querySelectorAll(".mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  // Ações B2C / B2B
  document.getElementById("btn-b2c-scan").addEventListener("click", () => runScan(activeTenantIdForView("b2c")));
  document.getElementById("btn-b2b-scan").addEventListener("click", () => runScan(activeTenantIdForView("b2b")));
  document.getElementById("btn-b2c-add").addEventListener("click", () => openAddTargetModal("b2c"));
  document.getElementById("btn-b2b-add").addEventListener("click", () => openAddTargetModal("b2b"));
  document.getElementById("btn-b2b-csv").addEventListener("click", exportB2BCSV);
  document.getElementById("btn-b2c-export").addEventListener("click", () => exportTenantLGPD(activeTenantIdForView("b2c")));
  document.getElementById("btn-b2b-export").addEventListener("click", () => exportTenantLGPD(activeTenantIdForView("b2b")));
  document.getElementById("btn-refresh-compare").addEventListener("click", () => switchView("compare"));

  document.getElementById("b2b-batch-qty").addEventListener("change", (e) => {
    state.batchQty = Number(e.target.value) || 10;
    renderB2BView();
  });

  // Presets rápidos
  document.querySelectorAll(".chip[data-preset]").forEach((chip) => {
    chip.addEventListener("click", () => {
      quickAddPreset(chip.dataset.preset, chip.dataset.name, chip.dataset.url, chip.dataset.target);
    });
  });

  // Modal Target Form
  document.getElementById("modal-close").addEventListener("click", closeTargetModal);
  document.getElementById("modal-cancel").addEventListener("click", closeTargetModal);
  document.getElementById("modal-backdrop").addEventListener("click", closeTargetModal);

  // Modal Purge Confirmation
  document.getElementById("purge-close").addEventListener("click", closePurgeModal);
  document.getElementById("purge-cancel").addEventListener("click", closePurgeModal);
  document.getElementById("purge-backdrop").addEventListener("click", closePurgeModal);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeTargetModal();
      closePurgeModal();
    }
  });

  document.getElementById("form-target").addEventListener("submit", async (e) => {
    e.preventDefault();
    const tid = document.getElementById("modal-target").dataset.tenantId;
    const mode = document.getElementById("ft-mode").value;
    const targetId = document.getElementById("ft-id").value;
    const payload = {
      nome_componente: document.getElementById("ft-name").value.trim(),
      url: document.getElementById("ft-url").value.trim(),
      preco_alvo: Number(document.getElementById("ft-price").value),
    };

    const res =
      mode === "edit"
        ? await apiFetch(`/tenants/${tid}/targets/${targetId}`, {
            method: "PATCH",
            headers: authHeaders(tid),
            body: JSON.stringify(payload),
          })
        : await apiFetch(`/tenants/${tid}/targets`, {
            method: "POST",
            headers: authHeaders(tid),
            body: JSON.stringify(payload),
          });

    if (res.ok) {
      closeTargetModal();
      await loadTenantData(tid);
      renderCurrentView();
      toast(mode === "edit" ? "Meta atualizada com sucesso." : "Componente cadastrado no silo.", "success");
    } else {
      const detail =
        typeof res.data?.detail === "string"
          ? res.data.detail
          : JSON.stringify(res.data?.detail || "Erro de validação");
      toast(`Bloqueado (HTTP ${res.status}): ${detail}`, "error");
    }
  });

  // Onboarding de Novo Tenant
  document.getElementById("form-new-tenant").addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = {
      tenant_id: document.getElementById("nt-id").value.trim(),
      nome: document.getElementById("nt-nome").value.trim(),
      tipo: document.getElementById("nt-tipo").value,
      telegram_chat_id: document.getElementById("nt-chat").value.trim(),
    };
    const res = await apiFetch("/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      state.tokens[res.data.tenant_id] = res.data.access_token;
      state.profiles[res.data.tenant_id] = res.data;
      state.customTenant = res.data;
      toast(`Silo 'tenant_${res.data.tenant_id}.json' provisionado com token HMAC-SHA256.`, "success");
      e.target.reset();
      await switchView(res.data.tipo === "B2B_OFICINA" ? "b2b" : "b2c");
    } else {
      toast(`Erro HTTP ${res.status}: ${res.data?.detail || "Falha ao criar tenant"}`, "error");
    }
  });

  // Ações do Custom Tenant Banner
  document.getElementById("btn-export-custom").addEventListener("click", () => {
    if (state.customTenant) exportTenantLGPD(state.customTenant.tenant_id);
  });

  document.getElementById("btn-purge-custom").addEventListener("click", openPurgeModal);

  document.getElementById("purge-confirm").addEventListener("click", async () => {
    if (!state.customTenant) return;
    const tid = state.customTenant.tenant_id;
    closePurgeModal();
    const res = await apiFetch(`/tenants/${tid}`, {
      method: "DELETE",
      headers: authHeaders(tid),
    });
    if (res.ok) {
      delete state.tokens[tid];
      delete state.profiles[tid];
      delete state.targets[tid];
      state.customTenant = null;
      toast(`Expurgo LGPD concluído: silo 'tenant_${tid}.json' eliminado.`, "success");
      await switchView("compare");
    } else {
      toast(res.data?.detail || "Erro ao executar expurgo LGPD.", "error");
    }
  });

  document.getElementById("btn-back-default").addEventListener("click", async () => {
    state.customTenant = null;
    await switchView("b2c");
  });

  bindSecurityProbes();
  renderCurrentView();
}

document.addEventListener("DOMContentLoaded", init);
