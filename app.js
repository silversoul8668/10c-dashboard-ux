/**
 * 10C Governance Diagnostics — Static Client Application
 * Zero backend, zero build step. Reads live from ./data/protocols.json.
 */

// Swap this placeholder with your Cal.com, Tally, or booking URL.
const CONSULTING_BOOKING_URL = 'https://cal.com/vaibhav-qrdvmr/30min';

// Feature flag: toggle to true to re-enable Tab 4 ("Applied Work & Frameworks").
const SHOW_APPLIED_WORK = false;

const CANONICAL_10C = {
  C1: {
    code: 'C1',
    name: 'C1 — Calendar',
    shortName: 'Calendar',
    layer: 'Temporal',
    scope: 'Time and temporal coordination of ecosystem activity.',
    leavesTo: 'Who participates (2C); whether notice reached people (8C).',
    connections: [
      { code: 'C2', note: '1C owns time patterns of activity; 2C owns who participates.' },
      { code: 'C3', note: '1C owns opportunity timing; 3C owns who can access the opportunity.' },
      { code: 'C5', note: '1C owns general timing; 5C reconstructs commitment dates only for its lifecycle.' },
      { code: 'C6', note: '1C owns decision-period timing and overlap; 6C owns validity and legitimacy.' },
      { code: 'C7', note: '1C owns timing; 7C records start, continuation and end of a collaboration only as needed.' },
      { code: 'C8', note: '1C owns schedule and cadence; 8C owns notice and ability to respond.' },
      { code: 'C9', note: '1C owns time patterns of payment; 9C owns whether arrangements are recurring or temporary.' },
      { code: 'C10', note: '1C owns patterns at a time; 10C owns change over long periods and its causes.' }
    ],
    blindSpots: [
      'Overlapping proposal or grant windows that silently exhaust reviewer and delegate attention.',
      'Urgent/emergency pathways used routinely without post-hoc schedule reconciliation.',
      'Misaligned budget cycles that force renewals before prior-cycle outcomes are verified.'
    ]
  },
  C2: {
    code: 'C2',
    name: 'C2 — Community',
    shortName: 'Community',
    layer: 'Domain',
    scope: 'People, membership, participation and inclusion.',
    leavesTo: 'Information discoverability (8C); access to contested opportunities (3C).',
    connections: [
      { code: 'C1', note: '1C owns time patterns of activity; 2C owns who participates.' },
      { code: 'C3', note: '2C owns who is in and how they take part; 3C owns competition and access.' },
      { code: 'C5', note: '2C owns the community; 5C owns fulfilment of commitments by whoever holds them.' },
      { code: 'C6', note: '2C owns representation and inclusion; 6C owns only formal participation rights in a decision.' },
      { code: 'C7', note: '2C owns membership; 7C owns the participants of one joint activity.' },
      { code: 'C8', note: '2C owns participation routes; 8C owns discoverability and communication conduct.' },
      { code: 'C9', note: '2C owns contribution and participation; 9C owns what is received for it.' },
      { code: 'C10', note: '2C owns the current community; 10C owns how it changed.' }
    ],
    blindSpots: [
      'Headline member counts masking steep drop-off between passive holders and active contributors.',
      'Unmeasured onboarding friction that excludes non-insider or regional participants.',
      'Conflating community sentiment with formal governance representation.'
    ]
  },
  C3: {
    code: 'C3',
    name: 'C3 — Compete',
    shortName: 'Compete',
    layer: 'Domain',
    scope: 'Internal competition, and access to any contested opportunity.',
    leavesTo: 'What people receive (9C); commitment lifecycle (5C).',
    connections: [
      { code: 'C1', note: '1C owns opportunity timing; 3C owns who can access the opportunity.' },
      { code: 'C2', note: '2C owns who is in and how they take part; 3C owns competition and access.' },
      { code: 'C5', note: '3C owns access to a contested opportunity; 5C owns what follows once resources are committed.' },
      { code: 'C6', note: '3C owns competitive conditions; 6C owns whether the selecting decision was valid.' },
      { code: 'C7', note: '3C owns rivalry; 7C owns cooperation; both may hold at once.' },
      { code: 'C8', note: '3C owns competition itself; 8C owns how information about it is communicated.' },
      { code: 'C9', note: '3C owns access to opportunity; 9C owns what is received.' },
      { code: 'C10', note: '3C owns current conditions and capability; 10C owns their change over time.' }
    ],
    blindSpots: [
      'Incumbent advantage where repeat recipients capture grant or service-provider pipelines.',
      'Opaque eligibility thresholds that restrict competition before evaluation even begins.',
      'Missing technical capability audits prior to awarding high-stakes mandates.'
    ]
  },
  C4: {
    code: 'C4',
    name: 'C4 — Compare',
    shortName: 'Compare',
    layer: 'Method',
    scope: 'Comparative method only.',
    leavesTo: 'Any subject matter; identity and trajectory (10C).',
    connections: [],
    blindSpots: [
      'Comparing headline treasury USD figures when some ecosystems count locked native tokens and others count liquid stables.',
      'Benchmarking turnout against total supply instead of active circulating or delegated supply.',
      'Claiming superiority from cherry-picked indicators without functional equivalence.'
    ]
  },
  C5: {
    code: 'C5',
    name: 'C5 — Contract',
    shortName: 'Contract',
    layer: 'Domain',
    scope: 'Public-resource commitments and their fulfilment.',
    leavesTo: 'The approval decision (6C); what individuals receive (9C).',
    connections: [
      { code: 'C1', note: '1C owns general timing; 5C reconstructs commitment dates only for its lifecycle.' },
      { code: 'C2', note: '2C owns the community; 5C owns fulfilment of commitments by whoever holds them.' },
      { code: 'C3', note: '3C owns access to a contested opportunity; 5C owns what follows once resources are committed.' },
      { code: 'C6', note: '6C owns the approval decision; 5C owns the commitment that results.' },
      { code: 'C7', note: '5C owns the commitment; 7C owns the joint work done under it.' },
      { code: 'C8', note: '5C owns fulfilment; 8C owns how status is communicated.' },
      { code: 'C9', note: '5C owns traceability of public funds; 9C owns the compensation structure and recipients\' returns.' },
      { code: 'C10', note: '5C owns one commitment\'s lifecycle; 10C owns patterns of change across commitments.' }
    ],
    blindSpots: [
      'Capital disbursed upfront without enforceable milestone verification or clawback hooks.',
      'Fragmented ledgers where treasury, grant, and operational commitments cannot be reconciled.',
      'Silent non-fulfilment where missed deliverables carry no formal amendment or remedy.'
    ]
  },
  C6: {
    code: 'C6',
    name: 'C6 — Consensus',
    shortName: 'Consensus',
    layer: 'Domain',
    scope: 'Formal governance decisions and their legitimacy.',
    leavesTo: 'Technical consensus (excluded); general dialogue (8C).',
    connections: [
      { code: 'C1', note: '1C owns decision-period timing and overlap; 6C owns validity and legitimacy.' },
      { code: 'C2', note: '2C owns representation and inclusion; 6C owns only formal participation rights in a decision.' },
      { code: 'C3', note: '3C owns competitive conditions; 6C owns whether the selecting decision was valid.' },
      { code: 'C5', note: '6C owns the approval decision; 5C owns the commitment that results.' },
      { code: 'C7', note: '6C owns formal approval of an activity; 7C owns the activity.' },
      { code: 'C8', note: '6C owns reasoning tied to a decision; 8C owns general dialogue, feedback and discoverability.' },
      { code: 'C9', note: '6C owns authority; 9C owns the compensation arrangements; conflicts of interest are context only.' },
      { code: 'C10', note: '6C owns one decision; 10C owns institutional evolution.' }
    ],
    blindSpots: [
      'High delegate turnout masking extreme voting-power concentration among top coalitions.',
      'Low delegated supply leaving constitutional quorums vulnerable to small-coalition blocks.',
      'Procedural validity gaps when off-chain temperature checks diverge from on-chain execution.'
    ]
  },
  C7: {
    code: 'C7',
    name: 'C7 — Collaborate',
    shortName: 'Collaborate',
    layer: 'Domain',
    scope: 'Joint work between participants inside one ecosystem.',
    leavesTo: 'Rewards (9C); competition (3C); cross-chain work (V2).',
    connections: [
      { code: 'C1', note: '1C owns timing; 7C records start, continuation and end of a collaboration only as needed.' },
      { code: 'C2', note: '2C owns membership; 7C owns the participants of one joint activity.' },
      { code: 'C3', note: '3C owns rivalry; 7C owns cooperation; both may hold at once.' },
      { code: 'C5', note: '5C owns the commitment; 7C owns the joint work done under it.' },
      { code: 'C6', note: '6C owns formal approval of an activity; 7C owns the activity.' },
      { code: 'C8', note: '7C owns joint work; 8C owns communication quality.' },
      { code: 'C9', note: '7C owns contributions made; 9C owns rewards for them.' },
      { code: 'C10', note: '7C owns one collaboration; 10C owns wider evolution.' }
    ],
    blindSpots: [
      'Funding redundant dashboards or portals when existing funded tools could be extended.',
      'Working groups operating in silos with no handoff or shared infrastructure maintenance.',
      'Key-person dependency in critical operational tooling.'
    ]
  },
  C8: {
    code: 'C8',
    name: 'C8 — Communication',
    shortName: 'Communication',
    layer: 'Domain',
    scope: 'Information pathways and dialogue.',
    leavesTo: 'Schedule and cadence (1C); validity of decisions (6C).',
    connections: [
      { code: 'C1', note: '1C owns schedule and cadence; 8C owns notice and ability to respond.' },
      { code: 'C2', note: '2C owns participation routes; 8C owns discoverability and communication conduct.' },
      { code: 'C3', note: '3C owns competition itself; 8C owns how information about it is communicated.' },
      { code: 'C5', note: '5C owns fulfilment; 8C owns how status is communicated.' },
      { code: 'C6', note: '6C owns reasoning tied to a decision; 8C owns general dialogue, feedback and discoverability.' },
      { code: 'C7', note: '7C owns joint work; 8C owns communication quality.' },
      { code: 'C9', note: '8C owns how arrangements are communicated; 9C owns their substance.' },
      { code: 'C10', note: '8C owns current communication practice; 10C owns its evolution.' }
    ],
    blindSpots: [
      'Critical governance changes buried in long forum threads without structured summaries.',
      'Deprecated analytics links left live in official docs, breaking public traceability.',
      'High notification volume causing delegate fatigue and missed votes.'
    ]
  },
  C9: {
    code: 'C9',
    name: 'C9 — Compensate',
    shortName: 'Compensate',
    layer: 'Domain',
    scope: 'Returns, rewards, incentives and sustainability of what people receive.',
    leavesTo: 'Access to contested opportunities (3C); fulfilment (5C).',
    connections: [
      { code: 'C1', note: '1C owns time patterns of payment; 9C owns whether arrangements are recurring or temporary.' },
      { code: 'C2', note: '2C owns contribution and participation; 9C owns what is received for it.' },
      { code: 'C3', note: '3C owns access to opportunity; 9C owns what is received.' },
      { code: 'C5', note: '5C owns traceability of public funds; 9C owns the compensation structure and recipients\' returns.' },
      { code: 'C6', note: '6C owns authority; 9C owns the compensation arrangements; conflicts of interest are context only.' },
      { code: 'C7', note: '7C owns contributions made; 9C owns rewards for them.' },
      { code: 'C8', note: '8C owns how arrangements are communicated; 9C owns their substance.' },
      { code: 'C10', note: '9C owns current arrangements; 10C owns how they evolved.' }
    ],
    blindSpots: [
      'Compensation tiers that reward vote-clicking over early-stage proposal scrutiny.',
      'Dropping incentives for temperature checks without replacing them with non-monetary recognition.',
      'Unsustainable token-denominated payouts disconnected from treasury runway.'
    ]
  },
  C10: {
    code: 'C10',
    name: 'C10 — Change',
    shortName: 'Change',
    layer: 'Integrative',
    scope: 'Historical evolution, identity, trajectory and learning.',
    leavesTo: 'Findings only: no options or recommendations in V1.',
    connections: [
      { code: 'C1', note: '1C owns patterns at a time; 10C owns change over long periods and its causes.' },
      { code: 'C2', note: '2C owns the current community; 10C owns how it changed.' },
      { code: 'C3', note: '3C owns current conditions and capability; 10C owns their change over time.' },
      { code: 'C5', note: '5C owns one commitment\'s lifecycle; 10C owns patterns of change across commitments.' },
      { code: 'C6', note: '6C owns one decision; 10C owns institutional evolution.' },
      { code: 'C7', note: '7C owns one collaboration; 10C owns wider evolution.' },
      { code: 'C8', note: '8C owns current communication practice; 10C owns its evolution.' },
      { code: 'C9', note: '9C owns current arrangements; 10C owns how they evolved.' }
    ],
    blindSpots: [
      'Repeating failed grant or incentive designs because past retrospectives are not indexed.',
      'Treating a structural reorganization as solved before post-transition outcomes are measured.',
      'Loss of institutional memory around proposals that did not proceed.'
    ]
  }
};

// Coordinates for SVG Interconnection Map (640 x 520)
const MAP_COORDS = {
  C1:  { x: 320, y: 68 },
  C2:  { x: 470, y: 105 },
  C3:  { x: 552, y: 205 },
  C4:  { x: 552, y: 335 },
  C5:  { x: 455, y: 440 },
  C6:  { x: 320, y: 462 },
  C7:  { x: 185, y: 440 },
  C8:  { x: 88,  y: 335 },
  C9:  { x: 88,  y: 205 },
  C10: { x: 170, y: 105 }
};

const DEFILLAMA_PRICE_URL =
  'https://coins.llama.fi/prices/current/coingecko:arbitrum,coingecko:optimism,coingecko:polkadot,coingecko:cardano,coingecko:aave';

const COINGECKO_KEY_BY_PROTOCOL = {
  arbitrum: 'coingecko:arbitrum',
  optimism: 'coingecko:optimism',
  polkadot: 'coingecko:polkadot',
  cardano: 'coingecko:cardano',
  aave: 'coingecko:aave'
};

let protocolsData = [];
let activeProtocol = null;
let activeHorizon = 'ALL';
let activeDimensionFilter = 'ALL';
let activeUnit = 'both';
let selectedC = 'C5';
let livePrices = {};
let priceFeedLive = false;

const EVIDENCE_TAXONOMY = {
  F: { label: 'Verified fact', def: 'established through reliable, verifiable evidence', group: 'Hard variable' },
  M: { label: 'Measurement', def: 'quantified or systematically recorded information', group: 'Hard variable' },
  P: { label: 'Stakeholder perception', def: 'views, experiences or assessments of stakeholders', group: 'Human variable' },
  O: { label: 'Researcher observation', def: 'observations recorded by the researcher', group: 'Human variable' },
  I: { label: 'Interpretation', def: 'meaning assigned to available evidence', group: 'Human variable' },
  H: { label: 'Hypothesis', def: 'a proposed explanation requiring examination', group: 'Human variable' },
  X: { label: 'Counterfactual', def: 'an alternative condition or outcome that did not occur', group: 'Human variable' },
  G: { label: 'Evidence gap', def: 'missing, inaccessible or insufficient information', group: 'Missing data, not a variable' }
};

function renderEvidenceBadge(rawCode, displayLabel) {
  const clean = String(rawCode || 'F').replace(/[\[\]]/g, '').toUpperCase();
  const code = EVIDENCE_TAXONOMY[clean] ? clean : 'F';
  const meta = EVIDENCE_TAXONOMY[code];
  const text = displayLabel != null ? displayLabel : `[${code}] ${meta.label}`;
  const aria = `[${code}] ${meta.label}: ${meta.def} (${meta.group})`;
  return `<button type="button" class="taxonomy-badge tag-${code.toLowerCase()} has-tooltip" data-evidence-code="${code}" aria-label="${escapeHtml(aria)}">${escapeHtml(text)}</button>`;
}

function initEvidenceTooltips() {
  const tooltip = document.getElementById('evidence-tooltip');
  if (!tooltip) return;

  // Decorate static taxonomy badges in HTML (e.g., Tab 2 legend, Tab 3 drawer)
  document.querySelectorAll('.taxonomy-badge').forEach((el) => {
    if (!el.dataset.evidenceCode) {
      const m = /\[([FMPOIHXG])\]/i.exec(el.textContent || '');
      if (m) el.dataset.evidenceCode = m[1].toUpperCase();
    }
    if (el.dataset.evidenceCode) {
      el.classList.add('has-tooltip');
      if (el.tagName !== 'BUTTON' && !el.hasAttribute('tabindex')) {
        el.setAttribute('tabindex', '0');
      }
    }
  });

  let pinnedBadge = null;

  function showTooltip(badge) {
    const code = (badge.dataset.evidenceCode || '').toUpperCase();
    const meta = EVIDENCE_TAXONOMY[code];
    if (!meta) return;

    tooltip.innerHTML = `
      <strong>[${escapeHtml(code)}] ${escapeHtml(meta.label)}</strong>
      <span>${escapeHtml(meta.def)}</span>
      <span class="tooltip-group">${escapeHtml(meta.group)}</span>
    `;
    tooltip.classList.remove('hidden');

    const rect = badge.getBoundingClientRect();
    const ttRect = tooltip.getBoundingClientRect();
    const margin = 10;
    let top = rect.bottom + 8;
    if (top + ttRect.height > window.innerHeight - margin) {
      top = Math.max(margin, rect.top - ttRect.height - 8);
    }
    let left = rect.left + rect.width / 2 - ttRect.width / 2;
    left = Math.max(margin, Math.min(left, window.innerWidth - ttRect.width - margin));

    tooltip.style.top = `${Math.round(top)}px`;
    tooltip.style.left = `${Math.round(left)}px`;
  }

  function hideTooltip() {
    pinnedBadge = null;
    tooltip.classList.add('hidden');
  }

  document.addEventListener('mouseover', (e) => {
    const badge = e.target.closest('.taxonomy-badge[data-evidence-code]');
    if (badge && !pinnedBadge) showTooltip(badge);
  });

  document.addEventListener('mouseout', (e) => {
    const badge = e.target.closest('.taxonomy-badge[data-evidence-code]');
    if (badge && !pinnedBadge) {
      if (!e.relatedTarget || !badge.contains(e.relatedTarget)) {
        tooltip.classList.add('hidden');
      }
    }
  });

  document.addEventListener('focusin', (e) => {
    const badge = e.target.closest('.taxonomy-badge[data-evidence-code]');
    if (badge) showTooltip(badge);
  });

  document.addEventListener('focusout', (e) => {
    const badge = e.target.closest('.taxonomy-badge[data-evidence-code]');
    if (badge && !pinnedBadge) tooltip.classList.add('hidden');
  });

  document.addEventListener('click', (e) => {
    const badge = e.target.closest('.taxonomy-badge[data-evidence-code]');
    if (badge) {
      e.stopPropagation();
      if (pinnedBadge === badge) {
        hideTooltip();
      } else {
        pinnedBadge = badge;
        showTooltip(badge);
      }
    } else if (pinnedBadge) {
      hideTooltip();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hideTooltip();
  });

  window.addEventListener('scroll', () => {
    if (pinnedBadge || !tooltip.classList.contains('hidden')) hideTooltip();
  }, { passive: true });
}

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initTabs();
  initUnitToggle();
  initHorizonFilter();
  initDimensionFilter();
  initEvidenceTooltips();
  wireConsultingLinks();
  initFrameworkMap();
  loadProtocols();
  fetchLivePrices();
});

function initTheme() {
  const saved = localStorage.getItem('10c-theme');
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const initial = saved === 'dark' || saved === 'light' ? saved : prefersDark ? 'dark' : 'light';
  applyTheme(initial);

  const btn = document.getElementById('theme-toggle-btn');
  if (btn) {
    btn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      localStorage.setItem('10c-theme', next);
    });
  }
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('theme-toggle-btn');
  if (!btn) return;
  const icon = btn.querySelector('.theme-icon');
  const label = btn.querySelector('.theme-label');
  if (theme === 'dark') {
    if (icon) icon.textContent = '☀️';
    if (label) label.textContent = 'Light';
    btn.setAttribute('aria-pressed', 'true');
  } else {
    if (icon) icon.textContent = '🌙';
    if (label) label.textContent = 'Dark';
    btn.setAttribute('aria-pressed', 'false');
  }
}

function initUnitToggle() {
  const group = document.getElementById('unit-toggle-group');
  if (!group) return;
  group.querySelectorAll('.unit-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeUnit = btn.dataset.unit || 'both';
      group.querySelectorAll('.unit-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.unit === activeUnit);
      });
      if (activeProtocol) {
        renderBaselineMetrics(getEffectiveMetrics(activeProtocol));
      }
    });
  });
}

function wireConsultingLinks() {
  const links = ['consulting-cta-overview', 'consulting-cta-diagnostics', 'consulting-cta-framework', 'consulting-cta-applied'];
  links.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.href = CONSULTING_BOOKING_URL;
  });
}

function syncAppliedWorkVisibility() {
  const tabBtn = document.getElementById('tab-btn-applied');
  const tabPanel = document.getElementById('tab-applied');
  const extraLinks = document.querySelectorAll('[data-tab-link="applied"], a[href="#tab-applied"]');

  if (!SHOW_APPLIED_WORK) {
    if (tabBtn) {
      tabBtn.classList.add('hidden');
      tabBtn.hidden = true;
      tabBtn.setAttribute('aria-hidden', 'true');
    }
    if (tabPanel) {
      tabPanel.classList.add('hidden');
      tabPanel.classList.remove('active');
      tabPanel.hidden = true;
      tabPanel.setAttribute('aria-hidden', 'true');
    }
    extraLinks.forEach((el) => {
      el.classList.add('hidden');
      el.hidden = true;
      el.setAttribute('aria-hidden', 'true');
    });
    return;
  }

  if (tabBtn) {
    tabBtn.classList.remove('hidden');
    tabBtn.hidden = false;
    tabBtn.removeAttribute('aria-hidden');
  }
  if (tabPanel) {
    tabPanel.classList.remove('hidden');
    tabPanel.removeAttribute('aria-hidden');
  }
  extraLinks.forEach((el) => {
    el.classList.remove('hidden');
    el.hidden = false;
    el.removeAttribute('aria-hidden');
  });
}

function switchTab(target, { updateUrl = false } = {}) {
  if (target === 'applied' && !SHOW_APPLIED_WORK) {
    target = 'overview';
  }
  const buttons = document.querySelectorAll('.tab-btn');
  const panels = document.querySelectorAll('.tab-panel');

  buttons.forEach((b) => {
    const isActive = b.dataset.tab === target;
    b.classList.toggle('active', isActive);
    b.setAttribute('aria-selected', String(isActive));
  });
  panels.forEach((p) => {
    const isMatch = p.id === `tab-${target}`;
    p.classList.toggle('active', isMatch);
    p.hidden = !isMatch;
  });

  if (updateUrl && window.history && window.history.replaceState) {
    const url = new URL(window.location.href);
    if (target === 'overview') {
      if (url.hash && url.hash !== '#navigator') url.hash = '';
      if (!url.searchParams.has('role') && !url.searchParams.has('q')) {
        url.searchParams.delete('chain');
      }
    } else if (target === 'framework') {
      if (url.hash !== '#framework-map') url.hash = '#framework';
    } else if (target === 'diagnostics') {
      const slug = activeProtocol && activeProtocol.protocol
        ? activeProtocol.protocol.toLowerCase().replace(/[^a-z0-9]+/g, '-')
        : '';
      url.hash = slug ? `#diagnostics-${slug}` : '#diagnostics';
    }
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  }

  window.scrollTo({ top: 0, behavior: 'auto' });
}

function initTabs() {
  syncAppliedWorkVisibility();
  const buttons = document.querySelectorAll('.tab-btn');
  buttons.forEach((btn) => {
    if (btn.dataset.tab === 'applied' && !SHOW_APPLIED_WORK) return;
    btn.addEventListener('click', (e) => {
      switchTab(btn.dataset.tab, { updateUrl: Boolean(e.isTrusted) });
    });
  });

  const exploreBtn = document.getElementById('hero-explore-diagnostics-btn');
  if (exploreBtn) {
    exploreBtn.addEventListener('click', () => {
      switchTab('diagnostics', { updateUrl: true });
    });
  }

  const methodBtn = document.getElementById('hero-method-btn');
  if (methodBtn) {
    methodBtn.addEventListener('click', (e) => {
      e.preventDefault();
      switchTab('framework');
      window.location.hash = 'framework-map';
      const mapEl = document.getElementById('framework-map');
      if (mapEl) {
        mapEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }
}

function initDimensionFilter() {
  const bar = document.getElementById('c-dimension-filter-bar');
  if (!bar) return;
  bar.querySelectorAll('.c-filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeDimensionFilter = btn.dataset.c || 'ALL';
      bar.querySelectorAll('.c-filter-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.c === activeDimensionFilter);
      });
      if (activeProtocol) {
        renderTenCExplorer(activeProtocol);
      }
    });
  });
}

function renderLiveHighlights(protocols) {
  const tbody = document.getElementById('live-highlights-grid');
  if (!tbody || !Array.isArray(protocols)) return;

  const totalSources = protocols.reduce(
    (sum, p) => sum + (Array.isArray(p.primary_sources) ? p.primary_sources.length : 0),
    0
  );
  let treasurySum = 0;
  let pricedCount = 0;
  let fragmentedCount = 0;

  const sorted = [...protocols].sort((a, b) =>
    String(b.last_updated || '').localeCompare(String(a.last_updated || ''))
  );

  tbody.innerHTML = sorted
    .map((p) => {
      const bm = p.baseline_metrics || {};
      const slug = (p.protocol || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const hasUsd = bm.treasury_usd_value != null && Number.isFinite(Number(bm.treasury_usd_value)) && Number(bm.treasury_usd_value) > 0;
      const hasNative = bm.treasury_native_amount != null && Number.isFinite(Number(bm.treasury_native_amount)) && Number(bm.treasury_native_amount) > 0;

      let treasuryCell = '';
      if (hasUsd) {
        const usdVal = Number(bm.treasury_usd_value);
        treasurySum += usdVal;
        pricedCount += 1;
        treasuryCell = `<code>${escapeHtml(formatUsdCompact(usdVal))}</code>`;
      } else if (hasNative) {
        const nativeStr = formatTokenCompact(bm.treasury_native_amount, bm.native_token_symbol);
        const key = COINGECKO_KEY_BY_PROTOCOL[(p.protocol || '').toLowerCase()];
        const coin = key && livePrices[key] ? livePrices[key] : null;
        if (priceFeedLive && coin && coin.price != null) {
          const liveUsd = Number(bm.treasury_native_amount) * Number(coin.price) + Number(bm.treasury_stablecoins_usd || 0);
          treasurySum += liveUsd;
          pricedCount += 1;
          treasuryCell = `<code>${escapeHtml(nativeStr)}</code> <span class="proof-subtext">(~${escapeHtml(formatUsdCompact(liveUsd))})</span>`;
        } else {
          treasuryCell = `<code>${escapeHtml(nativeStr)}</code>`;
        }
      } else {
        fragmentedCount += 1;
        treasuryCell = `<span class="is-unverified" title="~19.3K ETH + OP pools">Fragmented [G]</span> <span class="proof-subtext">(~19.3K ETH + OP pools)</span>`;
      }

      return `
        <tr>
          <td><strong>${escapeHtml(p.protocol)}</strong></td>
          <td>${treasuryCell}</td>
          <td><time datetime="${escapeHtml(p.last_updated || '')}">${escapeHtml(p.last_updated || '—')}</time></td>
          <td class="coverage-actions">
            <div class="coverage-actions-row">
              <a class="highlight-chain-link" href="/chains/${escapeHtml(slug)}">Open Report</a>
              <button type="button" class="coverage-interactive-btn" data-protocol="${escapeHtml(p.protocol)}">Interactive</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  const countEl = document.getElementById('proof-ecosystems-count');
  if (countEl) countEl.textContent = String(protocols.length);

  const treasuryEl = document.getElementById('proof-treasury-sum');
  if (treasuryEl) {
    treasuryEl.textContent = treasurySum > 0 ? `${formatUsdCompact(treasurySum)}+` : '—';
  }

  const treasuryNoteEl = document.getElementById('proof-treasury-note');
  if (treasuryNoteEl) {
    const parts = [`${pricedCount} chains priced`];
    if (fragmentedCount > 0) parts.push('OP fragmented [G]');
    treasuryNoteEl.textContent = parts.join(' · ');
  }

  const eyebrowEl = document.getElementById('highlights-eyebrow');
  if (eyebrowEl) {
    eyebrowEl.textContent = `Empirical Snapshots · Public Evidence (${totalSources} Sources Across ${protocols.length} Chains)`;
  }
  const subtitleEl = document.getElementById('highlights-subtitle');
  if (subtitleEl) {
    subtitleEl.textContent = `Verified baselines and primary-source reports across ${protocols.length} covered ecosystems.`;
  }

  tbody.querySelectorAll('.coverage-interactive-btn[data-protocol]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const name = btn.dataset.protocol;
      if (!name) return;
      const select = document.getElementById('protocol-select');
      if (select) select.value = name;
      selectProtocol(name, { updateUrl: true });
      switchTab('diagnostics', { updateUrl: true });
    });
  });

  const oldToggle = document.getElementById('highlights-toggle-wrap');
  if (oldToggle) oldToggle.remove();
}

function renderTenCExplorer(protocol) {
  const grid = document.getElementById('ten-c-explorer-grid');
  if (!grid) return;
  const dims = protocol && protocol.dimensions ? protocol.dimensions : {};
  const allCodes = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9', 'C10'];
  const isAllView = activeDimensionFilter === 'ALL';
  const visibleCodes = isAllView ? allCodes : allCodes.filter((c) => c === activeDimensionFilter);

  const cards = visibleCodes
    .map((code) => {
      const dim = dims[code];
      const meta = CANONICAL_10C[code] || { name: code, layer: 'Dimension' };
      if (!dim) {
        return `
          <article class="panel-card c-explorer-card">
            <div class="c-explorer-head">
              <span class="c-badge">${escapeHtml(meta.name)}</span>
              ${renderEvidenceBadge('G')}
            </div>
            <p class="c-explorer-summary">No structured ${escapeHtml(code)} data recorded yet.</p>
          </article>
        `;
      }

      const items = Array.isArray(dim.items) ? dim.items : [];
      const itemsHtml = items
        .map((item) => {
          const rawTag = String(item.tag || 'F').replace(/[\[\]]/g, '').toUpperCase();
          const tag = /^[FMPOIHXG]$/.test(rawTag) ? rawTag : 'F';
          const srcHost = item.source_url ? item.source_url.replace(/^https?:\/\//, '').split('/')[0] : '';
          return `
            <div class="c-explorer-item">
              <div class="c-item-head">
                <span class="c-item-label">${escapeHtml(item.label || '')}</span> ${renderEvidenceBadge(tag)}
              </div>
              <p class="c-item-text">${escapeHtml(item.text || '')}</p>
              ${
                item.source_url
                  ? `<div class="timeline-source" style="margin-top:6px;">Source: <a href="${escapeHtml(item.source_url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(srcHost)}</a></div>`
                  : ''
              }
            </div>
          `;
        })
        .join('');

      const hasItems = items.length > 0;
      const collapsedByDefault = isAllView && hasItems;

      return `
        <article class="panel-card c-explorer-card">
          <div class="c-explorer-head">
            <span class="c-badge">${escapeHtml(dim.name || meta.name)}</span>
            <span class="meta-pill">${escapeHtml(meta.layer)}</span>
          </div>
          <p class="c-explorer-summary">${escapeHtml(dim.summary || '')}</p>
          ${
            hasItems
              ? `<div class="c-explorer-items${collapsedByDefault ? ' hidden' : ''}" id="c-items-${code}">${itemsHtml}</div>`
              : ''
          }
          ${
            collapsedByDefault
              ? `<button type="button" class="c-expand-btn" data-target="c-items-${code}" aria-expanded="false">Read more</button>`
              : ''
          }
        </article>
      `;
    })
    .join('');

  grid.innerHTML = cards;

  grid.querySelectorAll('.c-expand-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.target);
      if (!target) return;
      const isHidden = target.classList.toggle('hidden');
      btn.setAttribute('aria-expanded', String(!isHidden));
      btn.textContent = isHidden ? 'Read more' : 'Hide details';
    });
  });
}

function initHorizonFilter() {
  const bar = document.getElementById('horizon-filter-bar');
  if (!bar) return;
  bar.querySelectorAll('.horizon-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeHorizon = btn.dataset.horizon;
      bar.querySelectorAll('.horizon-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.horizon === activeHorizon);
      });
      if (activeProtocol) {
        renderVerifiedChart(activeProtocol);
        renderTimeline(activeProtocol.timeline || [], TODAY_ISO_DATE);
      }
    });
  });
}

async function loadProtocols() {
  const banner = document.getElementById('data-error-banner');
  try {
    const res = await fetch('data/protocols.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('protocols.json is empty or not an array.');
    }
    protocolsData = data;
    renderLiveHighlights(protocolsData);
    populateProtocolSelector(protocolsData);

    const resolveInitialNavigation = () => {
      const urlParams = new URLSearchParams(window.location.search);
      const chainParam = (urlParams.get('chain') || '').toLowerCase();
      const hashStr = (window.location.hash || '').toLowerCase();
      const hashMatch = /^#diagnostics-([a-z0-9-]+)$/.exec(hashStr);
      const targetSlug = chainParam || (hashMatch ? hashMatch[1] : '');
      let targetProtocol = protocolsData[0];
      if (targetSlug) {
        const matched = protocolsData.find(
          (p) => (p.protocol || '').toLowerCase().replace(/[^a-z0-9]+/g, '-') === targetSlug
        );
        if (matched) targetProtocol = matched;
      }
      const select = document.getElementById('protocol-select');
      if (select && targetProtocol) select.value = targetProtocol.protocol;
      if (targetProtocol) selectProtocol(targetProtocol.protocol);
      if (targetSlug || hashStr === '#diagnostics') {
        switchTab('diagnostics');
        if (hashStr === '#diagnostics' || hashMatch) {
          const diagEl = document.getElementById('diagnostics') || document.getElementById('tab-diagnostics');
          if (diagEl) diagEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      } else if (hashStr === '#framework' || hashStr === '#framework-map') {
        switchTab('framework');
        if (hashStr === '#framework-map') {
          const mapEl = document.getElementById('framework-map');
          if (mapEl) mapEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    };

    resolveInitialNavigation();
    window.addEventListener('hashchange', resolveInitialNavigation);
  } catch (err) {
    banner.classList.remove('hidden');
    const isFileProto = window.location.protocol === 'file:';
    banner.innerHTML = isFileProto
      ? `<strong>Local File Mode Detected:</strong> Browsers block <code>fetch('data/protocols.json')</code> over <code>file://</code>. Serve <code>dashboard/</code> over a local HTTP server (e.g., <code>npx serve dashboard</code>) or deploy to GitHub Pages / Vercel.`
      : `<strong>Data Load Error:</strong> Could not load <code>data/protocols.json</code> (${escapeHtml(err.message)}).`;
  }
}

function populateProtocolSelector(protocols) {
  const select = document.getElementById('protocol-select');
  select.innerHTML = '';
  protocols.forEach((p) => {
    const opt = document.createElement('option');
    opt.value = p.protocol;
    opt.textContent = p.protocol;
    select.appendChild(opt);
  });

  select.addEventListener('change', (e) => {
    selectProtocol(e.target.value, { updateUrl: true });
  });

  const sourcesBtn = document.getElementById('toggle-sources-btn');
  const drawer = document.getElementById('primary-sources-drawer');
  sourcesBtn.addEventListener('click', () => {
    const isHidden = drawer.classList.toggle('hidden');
    sourcesBtn.setAttribute('aria-expanded', String(!isHidden));
  });
}

async function fetchLivePrices() {
  try {
    const res = await fetch(DEFILLAMA_PRICE_URL, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (json && json.coins) {
      livePrices = json.coins;
      priceFeedLive = true;
      if (protocolsData.length > 0) {
        renderLiveHighlights(protocolsData);
      }
      if (activeProtocol) {
        renderBaselineMetrics(activeProtocol.baseline_metrics || {});
        initStressTest(activeProtocol);
      }
    }
  } catch (_err) {
    priceFeedLive = false;
    updatePriceFeedPill(activeProtocol ? activeProtocol.baseline_metrics : null);
  }
}

function getEffectiveMetrics(protocol) {
  const m = { ...(protocol.baseline_metrics || {}) };
  const key = COINGECKO_KEY_BY_PROTOCOL[(protocol.protocol || '').toLowerCase()];
  const coin = key && livePrices[key] ? livePrices[key] : null;
  m._livePriceUsd = coin && coin.price != null ? Number(coin.price) : null;
  m._isLivePrice = Boolean(priceFeedLive && m._livePriceUsd != null);

  if (m._isLivePrice && m.treasury_native_amount != null) {
    m.treasury_usd_value =
      Number(m.treasury_native_amount) * m._livePriceUsd + Number(m.treasury_stablecoins_usd || 0);
  }
  if (m._isLivePrice && m.annual_burn_native != null) {
    m.annual_burn_usd = Number(m.annual_burn_native) * m._livePriceUsd;
  }
  return m;
}

function updatePriceFeedPill(m) {
  const pill = document.getElementById('price-feed-pill');
  if (!pill) return;
  if (m && m._isLivePrice) {
    const sym = m.native_token_symbol || '';
    pill.textContent = `Live Price · ${sym} $${m._livePriceUsd.toFixed(m._livePriceUsd < 1 ? 4 : 2)}`;
    pill.classList.add('is-live');
  } else {
    pill.textContent = m && m.valuation_date ? `Snapshot Price (${m.valuation_date})` : 'Snapshot Price';
    pill.classList.remove('is-live');
  }
}

function selectProtocol(protocolName, options = {}) {
  const found = protocolsData.find((p) => p.protocol === protocolName);
  if (!found) return;
  activeProtocol = found;

  if (options.updateUrl) {
    const slug = (found.protocol || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const url = new URL(window.location.href);
    url.searchParams.set('chain', slug);
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  }

  document.getElementById('protocol-title').textContent = `${found.protocol} — 10C Diagnostics`;
  document.getElementById('protocol-updated').textContent = `Last updated: ${found.last_updated || 'Not established [G]'}`;

  const metrics = getEffectiveMetrics(found);
  document.getElementById('treasury-scope-note').textContent =
    metrics.treasury_scope_note || 'Primary-source baseline metrics loaded from protocols.json.';

  const horizonPill = document.getElementById('protocol-horizon-pill');
  if (horizonPill) {
    horizonPill.textContent =
      found.period_start && found.period_end
        ? `Period: ${found.period_start} → ${found.period_end}`
        : 'Period: —';
  }

  renderPrimarySources(found.primary_sources || []);
  renderBaselineMetrics(metrics);
  initStressTest(found);
  renderBottlenecks(found.bottlenecks || [], found.primary_sources || []);
  renderTenCExplorer(found);
  renderVerifiedChart(found);
  renderTimeline(found.timeline || [], TODAY_ISO_DATE);
}

function renderPrimarySources(sources) {
  document.getElementById('sources-count').textContent = String(sources.length);
  const list = document.getElementById('primary-sources-list');
  list.innerHTML = '';
  if (sources.length === 0) {
    list.innerHTML = '<li>No primary sources recorded [G].</li>';
    return;
  }
  sources.forEach((url) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = url.replace(/^https?:\/\//, '');
    li.appendChild(a);
    list.appendChild(li);
  });
}

function formatDualMetric(nativeAmt, usdAmt, symbol, unitMode) {
  const hasNative = nativeAmt != null;
  const hasUsd = usdAmt != null;
  const nativeStr = hasNative ? formatTokenCompact(nativeAmt, symbol) : null;
  const usdStr = hasUsd ? formatUsdCompact(usdAmt) : null;

  if (unitMode === 'native') {
    return nativeStr;
  }
  if (unitMode === 'usd') {
    return usdStr;
  }
  // 'both'
  if (hasNative && hasUsd) {
    return `${nativeStr} (${usdStr})`;
  }
  if (hasNative) {
    return `${nativeStr} · USD: Not established [G]`;
  }
  if (hasUsd) {
    return `${symbol ? `${symbol}: Not established [G] · ` : ''}${usdStr}`;
  }
  return null;
}

function renderBaselineMetrics(rawMetrics) {
  const m = activeProtocol ? getEffectiveMetrics(activeProtocol) : rawMetrics;
  updatePriceFeedPill(m);
  const grid = document.getElementById('baseline-grid');
  const sym = m.native_token_symbol || '';
  const treasuryUsd = m.treasury_usd_value != null ? m.treasury_usd_value : m.treasury_size_usd;
  const treasuryVal = formatDualMetric(m.treasury_native_amount, treasuryUsd, sym, activeUnit);
  const burnVal = formatDualMetric(m.annual_burn_native, m.annual_burn_usd, sym, activeUnit);
  const valDateNote =
    m._isLivePrice && m.treasury_native_amount != null
      ? `Live DeFiLlama USD (${sym} $${m._livePriceUsd.toFixed(m._livePriceUsd < 1 ? 4 : 2)}${m.treasury_stablecoins_usd ? ' + stablecoins' : ''})`
      : m.valuation_date
        ? `Valuation: ${m.valuation_date}`
        : 'Valuation date Not established [G]';

  const cards = [
    {
      label: 'Treasury / Active AUM',
      value: treasuryVal,
      tag: treasuryVal != null ? 'M' : 'G',
      note: treasuryVal != null ? valDateNote : 'Not established [G]'
    },
    {
      label: 'Delegate Turnout',
      value: m.delegate_turnout_pct != null ? `${Number(m.delegate_turnout_pct).toFixed(2)}%` : null,
      tag: m.delegate_turnout_pct != null ? 'M' : 'G',
      note: m.delegate_turnout_note || (m.delegate_turnout_pct != null ? 'Active delegate participation' : 'Not established [G]')
    },
    {
      label: 'Budget Cycle',
      value: m.budget_cycle_months != null ? `${m.budget_cycle_months} mo` : null,
      tag: m.budget_cycle_months != null ? 'F' : 'G',
      note: 'Formal allocation cadence'
    },
    {
      label: 'Annual Burn Rate',
      value: burnVal,
      tag: burnVal != null ? 'M' : 'G',
      note: burnVal != null ? `Annualized outflow (${valDateNote})` : 'No unified live ledger'
    },
    {
      label: 'Milestone Verification',
      value: m.milestone_verification_rate_pct != null ? `${Number(m.milestone_verification_rate_pct).toFixed(1)}%` : null,
      tag: m.milestone_verification_rate_pct != null ? 'M' : 'G',
      note: m.milestone_verification_rate_pct != null ? 'Verified deliverables' : 'Verification coverage Not established [G]'
    }
  ];

  grid.innerHTML = cards
    .map((c) => {
      const isGap = c.value === null;
      return `
        <div class="metric-card">
          <div class="metric-top">
            <span class="metric-label">${escapeHtml(c.label)}</span>
            ${renderEvidenceBadge(c.tag, `[${c.tag}]`)}
          </div>
          <div class="metric-value ${isGap ? 'is-unverified' : ''}">
            ${isGap ? 'Not established [G]' : escapeHtml(c.value)}
          </div>
          <div class="metric-note">${escapeHtml(c.note)}</div>
        </div>
      `;
    })
    .join('');
}

function initStressTest(protocol) {
  const m = getEffectiveMetrics(protocol);
  const slug = (protocol.protocol || '').toLowerCase();
  const chainBaselines = {
    arbitrum: {
      delegatedSupply: 3.0,
      delegatedNote: '[M] Baseline: 3.00% (299.71M / 10B ARB)',
      top10Concentration: 48.2,
      top10Note: '[M] Baseline: 48.2% of DVP (~1.45% of supply)'
    },
    optimism: {
      delegatedSupply: 1.32,
      delegatedNote: '[M] Baseline: 1.32% Delegated OP (56.80M / 4.295B OP; ~55.13M OP votable)',
      top10Concentration: 57.85,
      top10Note: '[M] Baseline: 57.85% of Delegated OP (32.86M / 56.80M OP)'
    },
    polkadot: {
      delegatedSupply: 19.0,
      delegatedNote: '[M] Baseline: ~19% locked (319.45M / ~1.68B DOT)',
      top10Concentration: 35.0,
      top10Note: 'Illustrative slider default (35.0% — actual: not established [G])'
    },
    cardano: {
      delegatedSupply: 10.41,
      delegatedNote: '[M] Baseline: 4.686B ADA delegated (~10.4% of 45B max)',
      top10Concentration: 58.31,
      top10Note: '[M] Baseline: 58.31% of delegated ADA (2.733B / 4.686B)',
      turnoutNote: 'Illustrative slider default (actual: not established [G]; 24.47% DReps active)'
    },
    aave: {
      delegatedSupply: 10.0,
      delegatedNote: 'Illustrative slider default (global delegation: not established [G]; vote.onaave.com NXDOMAIN / /delegates 404)',
      top10Concentration: 45.0,
      top10Note: 'Illustrative slider default (global Top-10: not established [G]; Top 5 on AIP #562 = 88.48% of votes)',
      turnoutNote: 'Illustrative slider default (global turnout %: not established [G]; 396.88K AAVE [2.48% of 16M] on AIP #562)'
    }
  };
  const cb = chainBaselines[slug] || {};

  const sym = m.native_token_symbol || 'Token';
  const top10Val = m.top_10_delegate_concentration_pct ?? m.top10_concentration_pct;
  const defaults = {
    turnout: m.delegate_turnout_pct != null ? Number(m.delegate_turnout_pct) : 55,
    delegatedSupply:
      m.delegated_supply_pct != null ? Number(m.delegated_supply_pct) : (cb.delegatedSupply ?? 10.0),
    top10Concentration:
      top10Val != null ? Number(top10Val) : (cb.top10Concentration ?? 45.0),
    annualBurnM: m.annual_burn_usd != null ? Math.round((Number(m.annual_burn_usd) / 1e6) * 10) / 10 : 18.0,
    tokenPriceChange: 0,
    milestoneRate: m.milestone_verification_rate_pct != null ? Number(m.milestone_verification_rate_pct) : 50
  };
  const burnMax = Math.max(80, Math.ceil(defaults.annualBurnM / 20) * 20);

  const sliderConfigs = [
    {
      id: 'turnout',
      label: 'Delegate Turnout (%)',
      min: 10,
      max: 100,
      step: 0.01,
      unit: '%',
      baselineNote:
        m.delegate_turnout_pct != null
          ? `[M] Baseline: ${m.delegate_turnout_pct}%`
          : cb.turnoutNote || 'Illustrative slider default (55% — actual: not established [G])'
    },
    {
      id: 'delegatedSupply',
      label: 'Delegated Token Supply (%)',
      min: 0.5,
      max: 30,
      step: 0.01,
      unit: '%',
      baselineNote:
        m.delegated_supply_pct != null
          ? `[M] Baseline: ${m.delegated_supply_pct}%`
          : cb.delegatedNote || 'Illustrative slider default (10.0% — actual: not established [G])'
    },
    {
      id: 'top10Concentration',
      label: 'Top-10 Delegate Concentration (%)',
      min: 15,
      max: 85,
      step: 0.01,
      unit: '%',
      baselineNote:
        top10Val != null
          ? `[M] Baseline: ${top10Val}% of DVP`
          : cb.top10Note || 'Illustrative slider default (45.0% — actual: not established [G])'
    },
    {
      id: 'annualBurnM',
      label: 'Annual Treasury Burn ($M / yr)',
      min: 2,
      max: burnMax,
      step: 1,
      unit: 'M',
      prefix: '$',
      baselineNote:
        m.annual_burn_usd != null
          ? `[M] Baseline: ${formatUsdCompact(m.annual_burn_usd)}`
          : 'Illustrative slider default ($18.0M/yr — actual: not established [G])'
    },
    {
      id: 'tokenPriceChange',
      label: `${sym} Price Stress Shock (%)`,
      min: -50,
      max: 100,
      step: 5,
      unit: '%',
      signed: true,
      baselineNote: 'Live DeFiLlama spot / active snapshot'
    },
    {
      id: 'milestoneRate',
      label: 'Milestone Verification Rate (%)',
      min: 0,
      max: 100,
      step: 5,
      unit: '%',
      baselineNote:
        m.milestone_verification_rate_pct != null
          ? `[M] Baseline: ${m.milestone_verification_rate_pct}%`
          : 'Illustrative assumption (actual: Not established [G])'
    }
  ];

  const formatSliderVal = (cfg, val) => {
    const sign = cfg.signed && val > 0 ? '+' : '';
    return `${cfg.prefix || ''}${sign}${val}${cfg.unit}`;
  };

  const container = document.getElementById('stress-sliders');
  container.innerHTML = sliderConfigs
    .map((cfg) => {
      const val = defaults[cfg.id];
      const display = formatSliderVal(cfg, val);
      return `
        <div class="slider-row">
          <div class="slider-header">
            <label class="slider-label" for="slider-${cfg.id}">${escapeHtml(cfg.label)}</label>
            <span class="slider-val" id="val-${cfg.id}">${escapeHtml(display)}</span>
          </div>
          <input
            id="slider-${cfg.id}"
            class="slider-input"
            type="range"
            min="${cfg.min}"
            max="${cfg.max}"
            step="${cfg.step}"
            value="${val}"
          />
          <div class="slider-meta">
            <span>${escapeHtml(cfg.baselineNote)}</span>
            <span>${cfg.prefix || ''}${cfg.min}${cfg.unit} – ${cfg.signed ? '+' : ''}${cfg.prefix || ''}${cfg.max}${cfg.unit}</span>
          </div>
        </div>
      `;
    })
    .join('');

  const state = { ...defaults };

  sliderConfigs.forEach((cfg) => {
    const input = document.getElementById(`slider-${cfg.id}`);
    const valEl = document.getElementById(`val-${cfg.id}`);
    input.addEventListener('input', () => {
      state[cfg.id] = Number(input.value);
      valEl.textContent = formatSliderVal(cfg, state[cfg.id]);
      updateStressReadouts(state, m);
    });
  });

  document.getElementById('reset-stress-btn').onclick = () => {
    sliderConfigs.forEach((cfg) => {
      state[cfg.id] = defaults[cfg.id];
      const input = document.getElementById(`slider-${cfg.id}`);
      const valEl = document.getElementById(`val-${cfg.id}`);
      input.value = defaults[cfg.id];
      valEl.textContent = formatSliderVal(cfg, defaults[cfg.id]);
    });
    updateStressReadouts(state, m);
  };

  updateStressReadouts(state, m);
}

function updateStressReadouts(state, metrics) {
  const rawTreasuryUsd = metrics.treasury_usd_value != null ? Number(metrics.treasury_usd_value) : (metrics.treasury_size_usd != null ? Number(metrics.treasury_size_usd) : null);
  const hasNativeTreasury = metrics.treasury_native_amount != null;
  const sym = metrics.native_token_symbol || 'Token';
  const priceFactor = 1 + (state.tokenPriceChange || 0) / 100;
  const effectiveTreasuryUsd = rawTreasuryUsd != null
    ? (hasNativeTreasury ? rawTreasuryUsd * priceFactor : rawTreasuryUsd)
    : null;
  const cycleMonths = metrics.budget_cycle_months != null ? Number(metrics.budget_cycle_months) : 3;

  // 1. Effective Participating Supply & Coalition Gate
  const effectiveSupplyPct = (state.delegatedSupply * state.turnout) / 100;
  let coalitionStatus = 'ok';
  let coalitionLabel = 'Balanced';
  if (state.top10Concentration >= 45 || effectiveSupplyPct < 2.0) {
    coalitionStatus = 'risk';
    coalitionLabel = 'Threshold Breach';
  } else if (state.top10Concentration >= 35 || effectiveSupplyPct < 3.5) {
    coalitionStatus = 'warn';
    coalitionLabel = 'Elevated';
  }

  // 2. Treasury Runway (with Native Token Price Shock)
  let runwayText = 'Not established [G]';
  let runwayStatus = 'warn';
  let runwayLabel = 'Gap';
  const shockLabel = `${state.tokenPriceChange >= 0 ? '+' : ''}${state.tokenPriceChange}% ${sym}`;
  let runwayDetail = hasNativeTreasury
    ? `USD valuation Not established [G] (${formatTokenCompact(metrics.treasury_native_amount, sym)} native balance; ${shockLabel} shock).`
    : 'Treasury USD baseline Not established [G]; cannot compute runway.';
  if (effectiveTreasuryUsd != null && state.annualBurnM > 0) {
    const runwayMonths = (effectiveTreasuryUsd / (state.annualBurnM * 1e6)) * 12;
    runwayText = `${runwayMonths.toFixed(1)} mo`;
    if (runwayMonths < 18) {
      runwayStatus = 'risk';
      runwayLabel = 'Runway < 18m';
    } else if (runwayMonths < 36) {
      runwayStatus = 'warn';
      runwayLabel = 'Watch';
    } else {
      runwayStatus = 'ok';
      runwayLabel = 'Buffer OK';
    }
    if (hasNativeTreasury) {
      if (sym === 'ADA') {
        const grossYrs = (runwayMonths / 12).toFixed(1);
        runwayText = `~${grossYrs} yrs / ${runwayMonths.toFixed(1)} mo`;
        runwayDetail = `Gross Static Runway (~${grossYrs} yrs / ${runwayMonths.toFixed(1)} mo) at $${state.annualBurnM}M/yr vs ${formatUsdCompact(effectiveTreasuryUsd)} (${shockLabel}); Net-of-Inflow Runway ~7.2 yrs after ~256.9M ADA/yr inflow.`;
      } else {
        runwayDetail = `At $${state.annualBurnM}M/yr burn vs ${formatUsdCompact(effectiveTreasuryUsd)} stressed AUM (${shockLabel}; ${(runwayMonths / cycleMonths).toFixed(1)} cycles).`;
      }
    } else {
      const burnMult = priceFactor > 0 ? (1 / priceFactor).toFixed(2) : '—';
      runwayDetail = `Non-${sym} AUM ${formatUsdCompact(effectiveTreasuryUsd)} (${(runwayMonths / cycleMonths).toFixed(1)} cycles). At ${shockLabel}, USD-pegged ${sym} payouts burn ${burnMult}x tokens.`;
    }
  }

  // 3. Unverified Commitment Exposure
  const unverifiedShare = 100 - state.milestoneRate;
  const unverifiedUsdM = (state.annualBurnM * unverifiedShare) / 100;
  let verifyStatus = 'ok';
  let verifyLabel = 'Contained';
  if (unverifiedShare > 35) {
    verifyStatus = 'risk';
    verifyLabel = 'High Leakage';
  } else if (unverifiedShare > 15) {
    verifyStatus = 'warn';
    verifyLabel = 'Moderate';
  }

  // 4. Per-Cycle Oversight Load
  const cyclesPerYear = 12 / cycleMonths;
  const perCycleBurnM = state.annualBurnM / cyclesPerYear;
  let cadenceStatus = 'ok';
  let cadenceLabel = 'Manageable';
  if (cycleMonths <= 3 && perCycleBurnM >= 5) {
    cadenceStatus = 'warn';
    cadenceLabel = 'High Cadence';
  }
  if (perCycleBurnM >= 12) {
    cadenceStatus = 'risk';
    cadenceLabel = 'Review Strain';
  }

  const top10SupplyPct = (state.delegatedSupply * state.top10Concentration) / 100;
  const cycleTradeoffCopy =
    cycleMonths >= 12
      ? `Trade-off: ${cycleMonths}-month annual cycles reduce governance overhead (C1) but concentrate large capital commitments into single-cycle approvals, raising C5 milestone-drift risk.`
      : cycleMonths <= 1
      ? `Trade-off: ~${cycleMonths}-month continuous OpenGov tracks accelerate capital deployment (C1) but fragment C5 milestone oversight across concurrent proposals.`
      : `Trade-off: ${cycleMonths}-month cycles accelerate feedback (C1) but compress C5 milestone verification windows.`;

  const cards = [
    {
      title: 'Coalition Gate & Turnout',
      status: coalitionStatus,
      pill: coalitionLabel,
      figure: `${effectiveSupplyPct.toFixed(2)}% supply`,
      detail: `Active Participating Supply (${state.turnout.toFixed(2)}% turnout × ${state.delegatedSupply.toFixed(2)}% delegated). Top-10 hold ${state.top10Concentration.toFixed(1)}% of DVP (~${top10SupplyPct.toFixed(2)}% of supply). ${
        state.top10Concentration >= 45
          ? 'Breaches 45% coalition-gate threshold: a small bloc can swing or stall quorum.'
          : 'Below 45% coalition-gate threshold under current scenario.'
      }`
    },
    {
      title: 'Treasury Runway (AUM)',
      status: runwayStatus,
      pill: runwayLabel,
      figure: runwayText,
      detail: runwayDetail
    },
    {
      title: 'Unverified Outflow Exposure',
      status: verifyStatus,
      pill: verifyLabel,
      figure: `$${unverifiedUsdM.toFixed(1)}M / yr`,
      detail: `${unverifiedShare.toFixed(0)}% of annual burn lacks verified milestone completion, increasing clawback & C5 verification load.`
    },
    {
      title: 'Per-Cycle Allocation Load',
      status: cadenceStatus,
      pill: cadenceLabel,
      figure: `$${perCycleBurnM.toFixed(1)}M / ${cycleMonths}mo`,
      detail: cycleTradeoffCopy
    }
  ];

  const container = document.getElementById('stress-readout-cards');
  container.innerHTML = cards
    .map(
      (c) => `
      <div class="readout-card status-${c.status}">
        <div class="readout-title-row">
          <span class="readout-title">${escapeHtml(c.title)}</span>
          <span class="status-pill">${escapeHtml(c.pill)}</span>
        </div>
        <div class="readout-figure">${escapeHtml(c.figure)}</div>
        <div class="readout-detail">${escapeHtml(c.detail)}</div>
      </div>
    `
    )
    .join('');
}

function renderBottlenecks(bottlenecks, primarySources) {
  const grid = document.getElementById('bottlenecks-grid');
  if (!bottlenecks.length) {
    grid.innerHTML = '<div class="panel-card">No bottlenecks recorded yet [G].</div>';
    return;
  }

  grid.innerHTML = bottlenecks
    .map((b) => {
      const cMeta = CANONICAL_10C[b.c_code] || { name: b.c_code };
      const tag = inferEvidenceTag(b);
      const sourceUrl = b.source_url || pickMatchingSource(b.c_code, primarySources);
      const sourceHost = sourceUrl ? sourceUrl.replace(/^https?:\/\//, '').split('/')[0] : 'Primary Sources';
      const failureBadge = b.failure_code ? `<span class="meta-pill">${escapeHtml(b.failure_code)}</span>` : '';

      return `
        <article class="bottleneck-card">
          <div class="bottleneck-head">
            <span class="c-badge">${escapeHtml(cMeta.name)}</span>
            <div class="unit-header-pills">
              ${failureBadge}
              ${renderEvidenceBadge(tag)}
            </div>
          </div>
          <p class="bottleneck-problem">${escapeHtml(b.problem)}</p>
          <div class="bottleneck-source">
            <span>Source:</span>
            ${
              sourceUrl
                ? `<a href="${escapeHtml(sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(sourceHost)}</a>`
                : '<span>See Primary Sources</span>'
            }
          </div>
        </article>
      `;
    })
    .join('');
}

const TODAY_ISO_DATE = new Date().toISOString().slice(0, 10);

function parseIsoDateUtc(isoStr) {
  if (typeof isoStr !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const ts = Date.UTC(year, month - 1, day);
  const dt = new Date(ts);
  if (dt.getUTCFullYear() !== year || dt.getUTCMonth() !== month - 1 || dt.getUTCDate() !== day) {
    return null;
  }
  return dt;
}

function getHorizonCutoffDate(horizon, refDateStr) {
  const ref = parseIsoDateUtc(refDateStr) || parseIsoDateUtc(TODAY_ISO_DATE);
  if (horizon === 'ALL' || horizon === 'Since Genesis') return null;
  if (horizon === 'YTD') return new Date(Date.UTC(ref.getUTCFullYear(), 0, 1));
  const d = new Date(ref.getTime());
  if (horizon === 'QoQ') {
    d.setUTCMonth(d.getUTCMonth() - 4);
    return d;
  }
  const yearsMap = { '1Y': 1, '2Y': 2, '3Y': 3, '5Y': 5 };
  if (yearsMap[horizon]) {
    d.setUTCFullYear(d.getUTCFullYear() - yearsMap[horizon]);
    return d;
  }
  return null;
}

function filterByHorizon(items, dateField, horizon, refDateStr) {
  const ref = parseIsoDateUtc(refDateStr) || parseIsoDateUtc(TODAY_ISO_DATE);
  const cutoff = getHorizonCutoffDate(horizon, refDateStr);
  return items.filter((item) => {
    const dt = parseIsoDateUtc(item[dateField]);
    if (!dt) return false;
    if (dt > ref) return false;
    if (!cutoff) return true;
    return dt >= cutoff;
  });
}

function renderVerifiedChart(protocol) {
  const panel = document.getElementById('verified-chart-panel');
  if (!panel) return;

  const useQoq = activeHorizon === 'QoQ' || activeHorizon === 'YTD';
  const series = useQoq ? protocol.qoq_series : protocol.yearly_series;
  const fallbackSeries = series || protocol.qoq_series || protocol.yearly_series;

  if (!fallbackSeries || !Array.isArray(fallbackSeries.points)) {
    panel.innerHTML = `<div class="timeline-empty">[G] Evidence Gap — No verified time-series data recorded for ${escapeHtml(protocol.protocol)}.</div>`;
    return;
  }

  const pointsInHorizon = filterByHorizon(fallbackSeries.points, 'date', activeHorizon, TODAY_ISO_DATE);
  const validPoints = pointsInHorizon.filter((p) => p.value != null && !Number.isNaN(Number(p.value)));

  if (validPoints.length < 2) {
    const gapNotes = pointsInHorizon
      .filter((p) => p.value == null)
      .map((p) => `<li><strong>${escapeHtml(p.quarter || p.label || p.date)} [G]</strong>: ${escapeHtml(p.note || 'Not established [G]')}</li>`)
      .join('');
    panel.innerHTML = `
      <div class="chart-header">
        <h3 class="chart-title">${escapeHtml(fallbackSeries.metric_label || 'Verified Time-Series')}</h3>
        ${renderEvidenceBadge('G')}
      </div>
      <div class="timeline-empty">
        <strong>[G] Evidence Gap:</strong> Fewer than 2 verified data points exist for the <strong>${escapeHtml(activeHorizon)}</strong> horizon (${validPoints.length} verified). Chart omitted to avoid interpolation.
      </div>
      ${gapNotes ? `<ul class="chart-notes-list">${gapNotes}</ul>` : ''}
    `;
    return;
  }

  const width = 680;
  const height = 220;
  const padL = 86;
  const padR = 58;
  const padT = 28;
  const padB = 40;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxVal = Math.max(...validPoints.map((p) => Number(p.value))) * 1.15 || 1;
  const unit = fallbackSeries.unit || 'USD';

  const formatAxis = (v) => (unit === 'USD' ? formatUsdCompact(v) : formatTokenCompact(v, unit));

  const stepX = pointsInHorizon.length > 1 ? plotW / (pointsInHorizon.length - 1) : plotW / 2;
  const coords = pointsInHorizon.map((p, idx) => {
    const x = pointsInHorizon.length === 1 ? padL + plotW / 2 : padL + idx * stepX;
    const val = p.value != null ? Number(p.value) : null;
    const y = val != null ? padT + plotH - (val / maxVal) * plotH : null;
    return { x, y, val, label: p.quarter || p.label || p.date, note: p.note, tag: p.tag || (val != null ? 'M' : 'G') };
  });

  // Connect consecutive verified points only (never interpolate across [G] gaps)
  let pathSegments = [];
  let currentSeg = [];
  coords.forEach((pt) => {
    if (pt.y != null) {
      currentSeg.push(`${pt.x.toFixed(1)},${pt.y.toFixed(1)}`);
    } else {
      if (currentSeg.length >= 2) pathSegments.push(currentSeg);
      currentSeg = [];
    }
  });
  if (currentSeg.length >= 2) pathSegments.push(currentSeg);

  const linesSvg = pathSegments
    .map((seg) => `<polyline fill="none" stroke="var(--accent)" stroke-width="2.5" points="${seg.join(' ')}" />`)
    .join('');

  const pointsSvg = coords
    .map((pt) => {
      const labelSvg = `<text x="${pt.x}" y="${height - 12}" text-anchor="middle" font-size="10.5" font-family="var(--font-mono)" fill="var(--ink-muted)">${escapeHtml(pt.label)}</text>`;
      if (pt.y == null) {
        return `
          ${labelSvg}
          <text x="${pt.x}" y="${padT + plotH / 2}" text-anchor="middle" font-size="11" font-family="var(--font-mono)" font-weight="700" fill="var(--gap)">[G]</text>
        `;
      }
      return `
        ${labelSvg}
        <circle cx="${pt.x}" cy="${pt.y}" r="5" fill="var(--accent)" stroke="var(--surface)" stroke-width="2" />
        <text x="${pt.x}" y="${pt.y - 10}" text-anchor="middle" font-size="10.5" font-family="var(--font-mono)" font-weight="600" fill="var(--ink)">${escapeHtml(formatAxis(pt.val))}</text>
      `;
    })
    .join('');

  const notesHtml = coords
    .map((pt) => `<li><strong>${escapeHtml(pt.label)} [${escapeHtml(pt.tag)}]:</strong> ${escapeHtml(pt.note || '')}</li>`)
    .join('');

  panel.innerHTML = `
    <div class="chart-header">
      <h3 class="chart-title">${escapeHtml(fallbackSeries.metric_label || 'Verified Time-Series')} (${escapeHtml(activeHorizon)})</h3>
      ${renderEvidenceBadge('M', `[M] Verified points only (${validPoints.length}/${pointsInHorizon.length})`)}
    </div>
    <svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(fallbackSeries.metric_label || 'Verified Time-Series')}">
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="var(--border-strong)" stroke-width="1" />
      <line x1="${padL}" y1="${padT + plotH}" x2="${width - padR}" y2="${padT + plotH}" stroke="var(--border-strong)" stroke-width="1" />
      <text x="${padL - 8}" y="${padT + 4}" text-anchor="end" font-size="10" font-family="var(--font-mono)" fill="var(--ink-muted)">${escapeHtml(formatAxis(maxVal))}</text>
      <text x="${padL - 8}" y="${padT + plotH}" text-anchor="end" font-size="10" font-family="var(--font-mono)" fill="var(--ink-muted)">0</text>
      ${linesSvg}
      ${pointsSvg}
    </svg>
    <ul class="chart-notes-list">${notesHtml}</ul>
  `;
}

function renderTimeline(timeline, periodEnd) {
  const container = document.getElementById('timeline-list');
  if (!container) return;

  const items = Array.isArray(timeline) ? timeline : [];
  const filtered = filterByHorizon(items, 'event_date', activeHorizon, periodEnd || TODAY_ISO_DATE);

  if (items.length === 0) {
    container.innerHTML =
      '<div class="timeline-empty">No historical evolution timeline entries recorded for this protocol yet [G].</div>';
    return;
  }

  if (filtered.length === 0) {
    container.innerHTML = `<div class="timeline-empty">No timeline entries recorded within the <strong>${escapeHtml(activeHorizon)}</strong> date range. Select "All Horizons" to view the full trajectory.</div>`;
    return;
  }

  container.innerHTML = filtered
    .map((item) => {
      const rawCode = (item.evidence_code || '[F]').replace(/[\[\]]/g, '').toUpperCase();
      const tag = /^[FMPOIHXG]$/.test(rawCode) ? rawCode : 'F';
      const sourceUrl = item.source_url || '';
      const sourceHost = sourceUrl ? sourceUrl.replace(/^https?:\/\//, '').split('/')[0] : '';

      return `
        <article class="timeline-item">
          <div class="timeline-rail">
            <span class="timeline-dot" aria-hidden="true"></span>
          </div>
          <div class="timeline-body">
            <div class="timeline-head">
              <span class="timeline-date">${escapeHtml(item.date_or_quarter || '—')}</span>
              <span class="meta-pill">${escapeHtml(item.horizon_bucket || 'Since Genesis')}</span>
              ${renderEvidenceBadge(tag)}
            </div>
            <div class="timeline-grid">
              <div class="timeline-cell">
                <span class="timeline-cell-label">What Was Tried</span>
                <p>${escapeHtml(item.what_was_tried || '')}</p>
              </div>
              <div class="timeline-cell">
                <span class="timeline-cell-label">Outcome / Failure</span>
                <p>${escapeHtml(item.outcome_or_failure || '')}</p>
              </div>
              <div class="timeline-cell">
                <span class="timeline-cell-label">Structural Change</span>
                <p>${escapeHtml(item.structural_change || '')}</p>
              </div>
            </div>
            ${
              sourceUrl
                ? `<div class="timeline-source">Source: <a href="${escapeHtml(sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(sourceHost)}</a></div>`
                : ''
            }
          </div>
        </article>
      `;
    })
    .join('');
}

function inferEvidenceTag(b) {
  if (b.evidence_tag && /^[FMPOIHXG]$/i.test(b.evidence_tag)) {
    return b.evidence_tag.toUpperCase();
  }
  const text = (b.problem || '').toLowerCase();
  if (text.includes('missing') || text.includes('unverified') || text.includes('deprecation')) {
    return 'G';
  }
  if (/\d+%|\$\d+|\d+m\b|\d+,\d+/.test(text)) {
    return 'M';
  }
  return 'F';
}

function pickMatchingSource(cCode, sources) {
  if (!sources || !sources.length) return null;
  if (cCode === 'C6') {
    return (
      sources.find((s) => s.includes('delegates') || s.includes('network/metrics') || s.includes('governance')) ||
      sources[0]
    );
  }
  if (cCode === 'C5') {
    return (
      sources.find(
        (s) =>
          s.includes('watchdog') ||
          s.includes('treasury-report') ||
          s.includes('subsquare.io/treasury') ||
          s.includes('sundae.fi/budgets/') ||
          s.includes('year-4-budget') ||
          s.includes('portfolio')
      ) || sources[0]
    );
  }
  if (cCode === 'C3') {
    return sources.find((s) => s.includes('catalyst') || s.includes('sundae.fi')) || sources[0];
  }
  if (cCode === 'C9') {
    return sources.find((s) => s.includes('rad') || s.includes('rewarding') || s.includes('fellowship-salaries')) || sources[0];
  }
  if (cCode === 'C10') {
    return sources.find((s) => s.includes('base-the-superchain') || s.includes('governance-update')) || sources[0];
  }
  return sources[0];
}

/* ============================================================================
 * TAB 2: INTERACTIVE 10C INTERCONNECTION MAP
 * ========================================================================== */

function initFrameworkMap() {
  renderSvgMap();
  renderPillGrid();
  selectFrameworkC('C5');
}

function renderSvgMap() {
  const svg = document.getElementById('ten-c-svg');
  const codes = Object.keys(CANONICAL_10C);

  // Deduplicated undirected edges
  const edgeSet = new Set();
  const edges = [];
  codes.forEach((a) => {
    CANONICAL_10C[a].connections.forEach((conn) => {
      const b = conn.code;
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      if (!edgeSet.has(key)) {
        edgeSet.add(key);
        edges.push([a, b]);
      }
    });
  });

  const edgesSvg = edges
    .map(([a, b]) => {
      const p1 = MAP_COORDS[a];
      const p2 = MAP_COORDS[b];
      return `<line class="svg-edge" data-a="${a}" data-b="${b}" x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" />`;
    })
    .join('');

  const nodesSvg = codes
    .map((code) => {
      const c = CANONICAL_10C[code];
      const pt = MAP_COORDS[code];
      return `
        <g class="svg-node" data-code="${code}" tabindex="0" role="button" aria-label="${escapeHtml(c.name)}">
          <circle cx="${pt.x}" cy="${pt.y}" r="28" />
          <text class="node-code" x="${pt.x}" y="${pt.y + 4}">${code}</text>
          <text class="node-name" x="${pt.x}" y="${pt.y + 43}">${escapeHtml(c.shortName)}</text>
        </g>
      `;
    })
    .join('');

  svg.innerHTML = `<g class="edges-layer">${edgesSvg}</g><g class="nodes-layer">${nodesSvg}</g>`;

  svg.querySelectorAll('.svg-node').forEach((node) => {
    node.addEventListener('click', () => selectFrameworkC(node.dataset.code));
    node.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectFrameworkC(node.dataset.code);
      }
    });
  });
}

function renderPillGrid() {
  const grid = document.getElementById('ten-c-pill-grid');
  grid.innerHTML = Object.keys(CANONICAL_10C)
    .map((code) => {
      const c = CANONICAL_10C[code];
      return `<button type="button" class="c-pill-btn" data-code="${code}">${escapeHtml(c.name)}</button>`;
    })
    .join('');

  grid.querySelectorAll('.c-pill-btn').forEach((btn) => {
    btn.addEventListener('click', () => selectFrameworkC(btn.dataset.code));
  });
}

function selectFrameworkC(code) {
  const meta = CANONICAL_10C[code];
  if (!meta) return;
  selectedC = code;

  const connectedCodes = new Set(meta.connections.map((c) => c.code));
  Object.keys(CANONICAL_10C).forEach((otherCode) => {
    if (CANONICAL_10C[otherCode].connections.some((c) => c.code === code)) {
      connectedCodes.add(otherCode);
    }
  });

  // Update SVG highlights
  document.querySelectorAll('#ten-c-svg .svg-edge').forEach((edge) => {
    const { a, b } = edge.dataset;
    const touchesSelected = a === code || b === code;
    edge.classList.toggle('is-highlighted', touchesSelected);
    edge.classList.toggle('is-dimmed', !touchesSelected);
  });

  document.querySelectorAll('#ten-c-svg .svg-node').forEach((node) => {
    const nCode = node.dataset.code;
    const isSel = nCode === code;
    const isConn = connectedCodes.has(nCode);
    node.classList.toggle('is-selected', isSel);
    node.classList.toggle('is-connected', !isSel && isConn);
    node.classList.toggle('is-dimmed', !isSel && !isConn);
  });

  // Update pill buttons
  document.querySelectorAll('#ten-c-pill-grid .c-pill-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.code === code);
  });

  // Render detail panel
  const panel = document.getElementById('c-detail-panel');
  const interactionsHtml =
    code === 'C4'
      ? `
        <div class="c4-summary-rule">
          <strong>Cross-Framework Rule (Applies to all 9 other Cs):</strong> 4C owns the comparison method; each other C owns its subject; 10C owns identity and trajectory.
        </div>
      `
      : `
        <div class="connected-list">
          ${meta.connections
            .map((conn) => {
              const target = CANONICAL_10C[conn.code];
              return `
                <div class="connected-item">
                  <button type="button" class="connected-jump" data-jump="${conn.code}">
                    ${escapeHtml(target ? target.name : conn.code)}
                  </button>
                  <span>${escapeHtml(conn.note)}</span>
                </div>
              `;
            })
            .join('')}
        </div>
      `;

  panel.innerHTML = `
    <div class="detail-header">
      <h3 class="detail-title">${escapeHtml(meta.name)}</h3>
      <span class="meta-pill">${escapeHtml(meta.layer)}</span>
    </div>

    <div class="detail-block">
      <h4>Primary Responsibility</h4>
      <p>${escapeHtml(meta.scope)}</p>
    </div>

    <div class="detail-block">
      <h4>Leaves to Others</h4>
      <p>${escapeHtml(meta.leavesTo)}</p>
    </div>

    <div class="detail-block">
      <h4>Interactions with Connected Cs</h4>
      ${interactionsHtml}
    </div>

    <div class="detail-block">
      <h4>Diagnostic Blind Spots Uncovered</h4>
      <ul class="blindspots-list">
        ${meta.blindSpots.map((bs) => `<li>${escapeHtml(bs)}</li>`).join('')}
      </ul>
    </div>
  `;

  panel.querySelectorAll('.connected-jump').forEach((btn) => {
    btn.addEventListener('click', () => selectFrameworkC(btn.dataset.jump));
  });
}

/* ============================================================================
 * UTILITIES
 * ========================================================================== */

function formatUsdCompact(num) {
  const n = Number(num);
  if (Number.isNaN(n)) return 'Not established [G]';
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(1)}K`;
  return `$${n.toFixed(0)}`;
}

function formatTokenCompact(num, symbol) {
  const n = Number(num);
  if (Number.isNaN(n)) return 'Not established [G]';
  const suffix = symbol ? ` ${symbol}` : '';
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B${suffix}`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M${suffix}`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K${suffix}`;
  return `${n.toFixed(0)}${suffix}`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
