/**
 * 10C Role Navigator — Standalone Module
 * Reads strictly from ./data/navigator.json and renders inside #navigator.
 * Leaves app.js and protocols.json completely untouched.
 */
(function () {
  const EVIDENCE_META = {
    F: { label: 'Verified fact', def: 'established through reliable, verifiable evidence', group: 'Hard variable' },
    M: { label: 'Measurement', def: 'quantified or systematically recorded information', group: 'Hard variable' },
    P: { label: 'Stakeholder perception', def: 'views, experiences or assessments of stakeholders', group: 'Human variable' },
    O: { label: 'Researcher observation', def: 'observations recorded by the researcher', group: 'Human variable' },
    I: { label: 'Interpretation', def: 'meaning assigned to available evidence', group: 'Human variable' },
    H: { label: 'Hypothesis', def: 'a proposed explanation requiring examination', group: 'Human variable' },
    X: { label: 'Counterfactual', def: 'an alternative condition or outcome that did not occur', group: 'Human variable' },
    G: { label: 'Evidence gap', def: 'missing, inaccessible or insufficient information', group: 'Missing data, not a variable' }
  };

  let navRoles = [];
  let allChains = [];
  let defaultChainId = 'all';
  const state = {
    role: 'ops',
    question: 'stalled-delivery',
    chain: 'all'
  };
  let feedbackTimer = null;

  function toSlug(name) {
    return String(name || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  function buildChainDirectory(roles, protocols) {
    const map = new Map();
    if (Array.isArray(protocols)) {
      protocols.forEach((p) => {
        const label = p && p.protocol ? String(p.protocol).trim() : '';
        const id = toSlug(label);
        if (id && !map.has(id)) map.set(id, { id, label });
      });
    }
    if (Array.isArray(roles)) {
      roles.forEach((r) => {
        (r.questions || []).forEach((q) => {
          (q.items || []).forEach((item) => {
            const id = toSlug(item.chain_slug || item.chain);
            const label = item.chain || id;
            if (id && !map.has(id)) map.set(id, { id, label });
          });
        });
      });
    }
    return Array.from(map.values());
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderEvidenceBadge(rawCode) {
    const clean = String(rawCode || 'F').replace(/[\[\]]/g, '').toUpperCase();
    const code = EVIDENCE_META[clean] ? clean : 'F';
    const meta = EVIDENCE_META[code];
    const aria = `[${code}] ${meta.label}: ${meta.def} (${meta.group})`;
    return `<button type="button" class="taxonomy-badge tag-${code.toLowerCase()} has-tooltip" data-evidence-code="${code}" aria-label="${escapeHtml(aria)}">[${code}] ${escapeHtml(meta.label)}</button>`;
  }

  function getRoleObj(roleId) {
    return navRoles.find((r) => r.id === roleId) || navRoles[0] || null;
  }

  function applyParamsFromUrl(urlParams) {
    if (!navRoles.length) return;
    const roleParam = (urlParams.get('role') || '').toLowerCase();
    const qParam = (urlParams.get('q') || '').toLowerCase();
    const chainParam = (urlParams.get('chain') || '').toLowerCase();

    if (roleParam) {
      const matchedRole = navRoles.find((r) => r.id === roleParam);
      state.role = matchedRole ? matchedRole.id : 'ops';
    } else if (qParam) {
      const owner = navRoles.find((r) =>
        (r.questions || []).some((q) => q.id === qParam)
      );
      state.role = owner ? owner.id : 'ops';
    } else {
      state.role = 'ops';
    }

    const roleObj = getRoleObj(state.role);
    if (roleObj) {
      state.role = roleObj.id;
      const qs = Array.isArray(roleObj.questions) ? roleObj.questions : [];
      const matchedQ = qs.find((q) => q.id === qParam);
      state.question = matchedQ ? matchedQ.id : qs[0] ? qs[0].id : '';
    }

    const validIds = ['all', ...allChains.map((c) => c.id)];
    state.chain = validIds.includes(chainParam) ? chainParam : defaultChainId;
  }

  function buildShareSearchAndHash() {
    const params = new URLSearchParams(window.location.search);
    params.set('role', state.role);
    params.set('q', state.question);
    if (state.chain && state.chain !== 'all') {
      params.set('chain', state.chain);
    } else {
      params.delete('chain');
    }
    return `?${params.toString()}#navigator`;
  }

  function syncUrl() {
    if (!window.history || !window.history.replaceState) return;
    const nextUrl = `${window.location.pathname}${buildShareSearchAndHash()}`;
    window.history.replaceState(null, '', nextUrl);
  }

  function getActiveContext() {
    const roleObj = getRoleObj(state.role);
    if (!roleObj) return null;
    const questions = Array.isArray(roleObj.questions) ? roleObj.questions : [];
    const qObj = questions.find((q) => q.id === state.question) || questions[0];
    if (!qObj) return null;
    const items = Array.isArray(qObj.items) ? qObj.items : [];
    const visibleItems =
      state.chain === 'all'
        ? items
        : items.filter((item) => (item.chain_slug || '').toLowerCase() === state.chain);
    return { roleObj, qObj, questions, visibleItems };
  }

  function render(mount) {
    const ctx = getActiveContext();
    if (!ctx) return;

    const roleButtons = navRoles
      .map((r) => {
        const active = r.id === state.role;
        return `<button type="button" class="nav-role-btn${active ? ' active' : ''}" data-role="${escapeHtml(r.id)}" aria-pressed="${String(active)}">${escapeHtml(r.label)}</button>`;
      })
      .join('');

    const qButtons = ctx.questions
      .map((q) => {
        const active = q.id === ctx.qObj.id;
        return `<button type="button" class="nav-q-btn${active ? ' active' : ''}" data-question="${escapeHtml(q.id)}" aria-pressed="${String(active)}">${escapeHtml(q.label)}</button>`;
      })
      .join('');

    const chainChoices = [
      { id: 'all', label: `All Ecosystems (${allChains.length})` },
      ...allChains
    ];
    const chainOptions = chainChoices
      .map((c) => {
        const selected = c.id === state.chain ? ' selected' : '';
        return `<option value="${escapeHtml(c.id)}"${selected}>${escapeHtml(c.label)}</option>`;
      })
      .join('');

    const lensesHtml = (ctx.qObj.lenses || [])
      .map((lens) => `<span class="meta-pill">${escapeHtml(lens)}</span>`)
      .join('');

    const selectedChainObj = allChains.find((c) => c.id === state.chain);
    const emptyFallbackHtml =
      state.chain !== 'all' && selectedChainObj
        ? `<div class="nav-result-card">
            <div>
              <div class="nav-result-head">
                <h4 class="nav-result-chain">${escapeHtml(selectedChainObj.label)}</h4>
              </div>
              <p class="nav-result-finding">No custom role-navigator summary for this question yet. Inspect the full verified ${escapeHtml(selectedChainObj.label)} 10C diagnostics directly.</p>
            </div>
            <div class="nav-result-meta">
              <a class="highlight-chain-link" href="?chain=${escapeHtml(selectedChainObj.id)}#diagnostics-${escapeHtml(selectedChainObj.id)}">Open ${escapeHtml(selectedChainObj.label)} Interactive Diagnostics &rarr;</a>
            </div>
          </div>`
        : '<div class="timeline-empty">No matching ecosystem entries for this filter [G].</div>';

    const cardsHtml =
      ctx.visibleItems.length === 0
        ? emptyFallbackHtml
        : ctx.visibleItems
            .map((item) => {
              const pageLabel =
                item.page_url === '/framework'
                  ? 'Open 10C Framework →'
                  : `Full ${item.chain} Diagnostic →`;
              return `
                <article class="nav-result-card">
                  <div>
                    <div class="nav-result-head">
                      <h4 class="nav-result-chain">${escapeHtml(item.chain)}</h4>
                      ${renderEvidenceBadge(item.evidence_code)}
                    </div>
                    <p class="nav-result-finding">${escapeHtml(item.finding)}</p>
                  </div>
                  <div class="nav-result-meta">
                    <div class="nav-result-source">
                      <span>Snapshot <time datetime="${escapeHtml(item.snapshot_date)}">${escapeHtml(item.snapshot_date)}</time> &middot;</span>
                      <a href="${escapeHtml(item.source_url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.source_label)}</a>
                    </div>
                    <a class="highlight-chain-link" href="${escapeHtml(item.page_url)}">${escapeHtml(pageLabel)}</a>
                  </div>
                </article>
              `;
            })
            .join('');

    mount.innerHTML = `
      <div class="section-header">
        <div>
          <span class="section-eyebrow">Role-Based Diagnostic Explorer &middot; Public Evidence</span>
          <h2 id="navigator-heading" class="section-title">Find What You Need by Role</h2>
          <p class="section-subtitle">
            Select your mandate and question to inspect verified [F], [M], and [G] findings across blockchains and ecosystems—with primary-source citations and zero arbitrary scores.
          </p>
        </div>
        <a class="btn-link-tertiary" href="/framework">10C Lenses Reference &rarr;</a>
      </div>

      <div class="panel-card navigator-card">
        <div class="nav-step-block">
          <span class="nav-step-label">1. Select Your Role</span>
          <div id="navigator-role-bar" class="nav-pill-bar" role="group" aria-label="Stakeholder Roles">${roleButtons}</div>
        </div>

        <div class="nav-step-row">
          <div class="nav-step-block nav-step-questions">
            <span class="nav-step-label">2. Pick a Mandate Question</span>
            <div id="navigator-question-bar" class="nav-question-bar" role="group" aria-label="Mandate Questions">${qButtons}</div>
          </div>

          <div class="nav-step-block nav-step-chains">
            <label for="navigator-chain-select" class="nav-step-label">Ecosystem Filter</label>
            <div class="select-wrap">
              <select id="navigator-chain-select" class="protocol-select" aria-label="Filter by Blockchain Ecosystem">${chainOptions}</select>
            </div>
          </div>
        </div>

        <div id="navigator-results" class="navigator-results" aria-live="polite">
          <div id="navigator-framing" class="navigator-framing">
            <div class="navigator-framing-top">
              <h3 id="navigator-active-question" class="navigator-active-question">${escapeHtml(ctx.qObj.label)}</h3>
              <div id="navigator-lenses" class="navigator-lenses">${lensesHtml}</div>
            </div>
            <p id="navigator-active-summary" class="navigator-active-summary">${escapeHtml(ctx.qObj.summary || '')}</p>
          </div>

          <div id="navigator-cards-grid" class="navigator-cards-grid${ctx.visibleItems.length <= 1 ? ' is-single' : ''}">${cardsHtml}</div>

          <div class="navigator-actions">
            <div class="navigator-action-buttons">
              <button id="nav-copy-brief-btn" type="button" class="btn-secondary">Copy Evidence Brief</button>
              <button id="nav-copy-link-btn" type="button" class="btn-secondary">Copy Direct Link</button>
              <button id="nav-copy-ai-btn" type="button" class="btn-primary">Query With Your Own AI</button>
            </div>
            <span id="navigator-copy-feedback" class="navigator-copy-feedback" role="status" aria-live="polite"></span>
          </div>
        </div>
      </div>
    `;
  }

  function showCopyFeedback(msg) {
    const el = document.getElementById('navigator-copy-feedback');
    if (!el) return;
    el.textContent = msg;
    if (feedbackTimer) clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => {
      const current = document.getElementById('navigator-copy-feedback');
      if (current) current.textContent = '';
    }, 3500);
  }

  function copyText(text, feedbackMsg) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard
        .writeText(text)
        .then(() => showCopyFeedback(feedbackMsg))
        .catch(() => fallbackCopy(text, feedbackMsg));
    } else {
      fallbackCopy(text, feedbackMsg);
    }
  }

  function fallbackCopy(text, feedbackMsg) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showCopyFeedback(feedbackMsg);
    } catch (_err) {
      showCopyFeedback('Copy blocked by browser — copy from address bar');
    }
  }

  function bindEvents(mount) {
    mount.addEventListener('change', (e) => {
      if (e.target && e.target.id === 'navigator-chain-select') {
        state.chain = e.target.value || 'all';
        render(mount);
        syncUrl();
      }
    });

    mount.addEventListener('click', (e) => {
      const roleBtn = e.target.closest('.nav-role-btn[data-role]');
      if (roleBtn) {
        const nextRole = getRoleObj(roleBtn.dataset.role);
        if (!nextRole) return;
        state.role = nextRole.id;
        state.question = (nextRole.questions[0] && nextRole.questions[0].id) || '';
        render(mount);
        syncUrl();
        return;
      }

      const qBtn = e.target.closest('.nav-q-btn[data-question]');
      if (qBtn) {
        state.question = qBtn.dataset.question;
        render(mount);
        syncUrl();
        return;
      }

      const chainBtn = e.target.closest('.nav-chain-btn[data-chain]');
      if (chainBtn) {
        state.chain = chainBtn.dataset.chain || 'all';
        render(mount);
        syncUrl();
        return;
      }

      if (e.target.closest('#nav-copy-brief-btn')) {
        const ctx = getActiveContext();
        if (!ctx) return;
        const scopeLabel =
          state.chain === 'all'
            ? 'All Covered Ecosystems'
            : (ctx.visibleItems[0] && ctx.visibleItems[0].chain) || state.chain;
        const lines = [
          `10C Research — Evidence Brief (${ctx.roleObj.label})`,
          `Question: ${ctx.qObj.label}`,
          `10C Lenses: ${(ctx.qObj.lenses || []).join(', ')} | Scope: ${scopeLabel}`,
          '',
          ...ctx.visibleItems.map(
            (item) =>
              `- ${item.chain} ${item.evidence_code}: ${item.finding} (Snapshot: ${item.snapshot_date} | Source: ${item.source_url} | Diagnostic: https://10cresearch.vercel.app${item.page_url})`
          ),
          '',
          'Attribution: 10C Research (https://10cresearch.vercel.app)'
        ];
        copyText(lines.join('\n'), 'Evidence brief copied');
        return;
      }

      if (e.target.closest('#nav-copy-link-btn')) {
        syncUrl();
        const origin =
          window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost'
            ? window.location.origin
            : 'https://10cresearch.vercel.app';
        copyText(`${origin}/${buildShareSearchAndHash()}`, 'Direct link copied');
        return;
      }

      if (e.target.closest('#nav-copy-ai-btn')) {
        const ctx = getActiveContext();
        if (!ctx) return;
        const scopeLabel =
          state.chain === 'all'
            ? allChains.map((c) => c.label).join(', ')
            : (ctx.visibleItems[0] && ctx.visibleItems[0].chain) || state.chain;
        const promptText = [
          `I am acting in the role of "${ctx.roleObj.label}" and researching "${ctx.qObj.label}" across ${scopeLabel} (10C Lenses: ${(ctx.qObj.lenses || []).join(', ')}).`,
          '',
          'Instructions:',
          '1. Read the methodology and rules at https://10cresearch.vercel.app/llms.txt, the role index at https://10cresearch.vercel.app/data/navigator.json, and the verified dataset at https://10cresearch.vercel.app/data/protocols.json.',
          '2. Answer strictly using verified data from those records—never invent numbers, dates, or arbitrary scores.',
          '3. Preserve exact Evidence Taxonomy codes ([F], [M], [P], [O], [I], [H], [X], [G]) on every factual claim and cite exact primary-source URLs plus snapshot dates.',
          '4. Explicitly flag any missing, inaccessible, or unestablished metric as [G] Evidence gap.'
        ].join('\n');
        copyText(promptText, 'Copied — paste into ChatGPT, Claude, or Gemini');
      }
    });
  }

  /**
   * Keeps Tab 1 (overview) active on initial load when deep-linking directly to
   * #navigator with ?role= / ?q= (prevents app.js ?chain= fallback from auto-switching
   * away to Tab 3 during async loadProtocols), without modifying app.js.
   */
  function preserveOverviewTabForNavigatorDeepLink() {
    const urlParams = new URLSearchParams(window.location.search);
    const hashStr = (window.location.hash || '').toLowerCase();
    const isNavDeepLink = urlParams.has('role') || urlParams.has('q') || hashStr === '#navigator';
    if (!isNavDeepLink || hashStr === '#diagnostics' || hashStr.startsWith('#diagnostics-')) {
      return;
    }

    const overviewBtn = document.getElementById('tab-btn-overview');
    const overviewPanel = document.getElementById('tab-overview');
    if (!overviewBtn || !overviewPanel) return;

    let userSwitchedTab = false;
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        if (e.isTrusted && btn.dataset.tab !== 'overview') {
          userSwitchedTab = true;
        }
      });
    });

    const restoreOverview = () => {
      if (userSwitchedTab) return;
      if (!overviewPanel.classList.contains('active')) {
        overviewBtn.click();
      }
    };

    const observer = new MutationObserver(() => {
      restoreOverview();
    });
    observer.observe(overviewPanel, { attributes: true, attributeFilter: ['class', 'hidden'] });

    setTimeout(() => {
      observer.disconnect();
      if (!userSwitchedTab && hashStr === '#navigator') {
        const navEl = document.getElementById('navigator');
        if (navEl) navEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 2500);
  }

  async function init() {
    const mount = document.getElementById('navigator');
    if (!mount) return;

    preserveOverviewTabForNavigatorDeepLink();

    try {
      const [navRes, protoRes] = await Promise.all([
        fetch('./data/navigator.json', { cache: 'no-store' }),
        fetch('./data/protocols.json', { cache: 'no-store' }).catch(() => null)
      ]);
      if (!navRes.ok) throw new Error(`HTTP ${navRes.status}`);
      const json = await navRes.json();
      if (!json || !Array.isArray(json.roles) || json.roles.length === 0) {
        throw new Error('navigator.json missing roles array');
      }
      let protocols = [];
      if (protoRes && protoRes.ok) {
        try {
          const parsedProto = await protoRes.json();
          if (Array.isArray(parsedProto)) protocols = parsedProto;
        } catch (_e) {
          protocols = [];
        }
      }
      navRoles = json.roles;
      allChains = buildChainDirectory(navRoles, protocols);
      if (protocols.length > 0) {
        const latest = [...protocols].sort((a, b) =>
          String(b.last_updated || '').localeCompare(String(a.last_updated || ''))
        )[0];
        const latestId = toSlug(latest && latest.protocol);
        defaultChainId = latestId || (allChains[0] ? allChains[0].id : 'all');
      } else {
        defaultChainId = allChains[0] ? allChains[0].id : 'all';
      }
      applyParamsFromUrl(new URLSearchParams(window.location.search));
      render(mount);
      bindEvents(mount);

      window.addEventListener('hashchange', () => {
        applyParamsFromUrl(new URLSearchParams(window.location.search));
        render(mount);
      });
    } catch (err) {
      mount.innerHTML = `<div class="panel-card"><p class="section-subtitle">Role Navigator data unavailable (${escapeHtml(err.message)}).</p></div>`;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
