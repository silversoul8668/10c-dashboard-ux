/**
 * /ask: guided conversation prototype. Role, then ecosystem, then questions.
 * Findings come unchanged from data/navigator.json; the conversation wording
 * comes from data/ask-conversation.json and the
 * illustrations from data/ask-figures.json. The whole conversation lives in the URL
 * (?t=cardano.power-quorum,aave.power-quorum) so it can be shared, and the
 * browser's Back button undoes one step.
 */
(function () {
  const EVIDENCE = {
    F: ['Verified fact', 'established through reliable, verifiable evidence'],
    M: ['Measurement', 'quantified or systematically recorded information'],
    P: ['Stakeholder perception', 'views, experiences or assessments of stakeholders'],
    O: ['Researcher observation', 'observations recorded by the researcher'],
    I: ['Interpretation', 'meaning assigned to available evidence'],
    H: ['Hypothesis', 'a proposed explanation requiring examination'],
    X: ['Counterfactual', 'an alternative condition or outcome that did not occur'],
    G: ['Evidence gap', 'missing, inaccessible or insufficient information']
  };

  const turnsEl = document.getElementById('ask-turns');
  const nextEl = document.getElementById('ask-next');
  const trailEl = document.getElementById('ask-trail');

  let questions = {}; // id -> question from navigator.json
  let copy = {};      // id -> wording from ask-conversation.json
  let roles = [];     // roles from ask-conversation.json, each with its question ids in order
  let figures = {};   // 'chain.question' -> illustrations from ask-figures.json
  let chains = [];    // { slug, name }
  let role = '';      // chosen role; follows the last question unless the visitor switches
  let chain = '';     // chosen ecosystem
  let turns = [];     // { chain, q }
  let shown = '';     // the query string currently rendered

  function el(tag, props, ...children) {
    const node = document.createElement(tag);
    Object.entries(props || {}).forEach(([key, value]) => {
      if (key === 'class') node.className = value;
      else if (key === 'onclick') node.addEventListener('click', value);
      else node.setAttribute(key, value);
    });
    children.forEach((child) => { if (child != null) node.append(child); });
    return node;
  }

  const chainName = (slug) => (chains.find((c) => c.slug === slug) || {}).name || slug;
  const askText = (q, slug) => copy[q].ask.replace('{chain}', chainName(slug));
  const itemFor = (turn) => questions[turn.q].items.find((i) => i.chain_slug === turn.chain);
  const asked = (slug, q) => turns.some((t) => t.chain === slug && t.q === q);
  const roleById = (id) => roles.find((r) => r.id === id);
  const lastTurn = () => turns[turns.length - 1];
  const cleanCode = (raw) => String(raw || '').replace(/[[\]]/g, '').toUpperCase();

  /* State and URL */
  function readUrl() {
    const params = new URLSearchParams(window.location.search);
    turns = [];
    (params.get('t') || '').split(',').forEach((part) => {
      const [slug, q] = part.split('.');
      if (questions[q] && copy[q] && itemFor({ chain: slug, q }) && !asked(slug, q)) turns.push({ chain: slug, q });
    });
    const wantedChain = params.get('chain');
    const wantedRole = params.get('role');
    chain = turns.length ? lastTurn().chain : chains.some((c) => c.slug === wantedChain) ? wantedChain : '';
    role = roleById(wantedRole) ? wantedRole : turns.length ? copy[lastTurn().q].role : '';
  }

  function go(change) {
    change();
    const query = [];
    if (turns.length) query.push('t=' + turns.map((t) => `${t.chain}.${t.q}`).join(','));
    if (role && (!turns.length || role !== copy[lastTurn().q].role)) query.push('role=' + role);
    if (chain && !turns.length) query.push('chain=' + chain);
    window.history.pushState(null, '', window.location.pathname + (query.length ? '?' + query.join('&') : ''));
    shown = window.location.search;
    render();
    moveToLatest();
  }

  const pickRole = (id) => go(() => { role = id; });
  const pickChain = (slug) => go(() => { chain = slug; });
  const ask = (slug, q) => go(() => { chain = slug; role = copy[q].role; turns.push({ chain: slug, q }); });
  const restart = () => go(() => { role = ''; chain = ''; turns = []; });
  const switching = () => turns.length > 0 && role !== copy[lastTurn().q].role;

  function moveToLatest() {
    if (!role && !turns.length) {
      window.scrollTo(0, 0);
      document.getElementById('ask-main').focus({ preventScroll: true });
      return;
    }
    const target = turns.length && !switching() ? turnsEl.lastElementChild.querySelector('h2') : nextEl.querySelector('h2');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  }

  /* Answers */
  function renderFinding(text) {
    const p = el('p', { class: 'ask-finding' });
    let last = 0;
    for (const match of text.matchAll(/(not established )?\[([FMPOIHXG])\]/gi)) {
      p.append(text.slice(last, match.index));
      p.append(el('span', { class: match[1] ? 'ask-gap' : 'ask-code' }, match[0]));
      last = match.index + match[0].length;
    }
    p.append(text.slice(last));
    return p;
  }

  function renderEvidence(item) {
    const main = cleanCode(item.evidence_code);
    const inline = [...item.finding.matchAll(/\[([FMPOIHXG])\]/g)].map((m) => m[1]);
    const box = el('div', { class: 'ask-evidence' });
    [...new Set([main, ...inline])].forEach((code) => {
      const meta = EVIDENCE[code];
      if (!meta) return;
      const lead = code === main ? 'This answer is marked ' : 'Parts marked ';
      box.append(el('p', {}, lead, el('strong', {}, `[${code}] ${meta[0]}`), `: ${meta[1]}.`));
    });
    return box;
  }

  /* Illustrations */
  function svg(tag, attrs, ...children) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    node.append(...children);
    return node;
  }

  function swatch(tone) {
    return el('span', { class: `ask-swatch ask-tone-${tone}`, 'aria-hidden': 'true' });
  }

  function renderPie(fig) {
    const total = fig.slices.reduce((sum, s) => sum + s.value, 0);
    const point = (r, share) => {
      const angle = share * 2 * Math.PI - Math.PI / 2;
      return `${(100 + r * Math.cos(angle)).toFixed(2)} ${(100 + r * Math.sin(angle)).toFixed(2)}`;
    };
    const big = svg('text', { x: 100, y: 101, class: 'ask-pie-big' }, fig.centre[0]);
    if (fig.centre[0].length > 7) big.classList.add('is-long');
    const small = svg('text', { x: 100, y: 121, class: 'ask-pie-small' }, fig.centre[1]);
    const alt = `${fig.title}. ${fig.slices.map((s) => `${s.label}: ${s.amount}, ${s.share}`).join('; ')}.`;
    const chart = svg('svg', { viewBox: '0 0 200 200', class: 'ask-pie', role: 'img', 'aria-label': alt });
    const legend = el('ul', { class: 'ask-legend' });

    let start = 0;
    const parts = fig.slices.map((slice) => {
      const end = start + slice.value / total;
      const large = end - start > 0.5 ? 1 : 0;
      const path = svg('path', {
        class: `ask-slice ask-tone-${slice.tone}`,
        d: `M ${point(96, start)} A 96 96 0 ${large} 1 ${point(96, end)} L ${point(58, end)} A 58 58 0 ${large} 0 ${point(58, start)} Z`
      });
      const row = el('li', {}, swatch(slice.tone), el('span', {}, slice.label), el('strong', {}, slice.share), el('small', {}, slice.amount));
      start = end;
      return { slice, path, row };
    });

    // Pointing at a slice or its legend row shows that part in the middle.
    const show = (picked) => {
      big.textContent = picked ? picked.slice.share : fig.centre[0];
      small.textContent = picked ? (picked.slice.label.length < 18 ? picked.slice.label : '') : fig.centre[1];
      parts.forEach((p) => {
        p.path.classList.toggle('is-dimmed', Boolean(picked) && p !== picked);
        p.row.classList.toggle('is-picked', p === picked);
      });
    };
    parts.forEach((part) => {
      [part.path, part.row].forEach((node) => {
        node.addEventListener('pointerenter', () => show(part));
        node.addEventListener('pointerleave', () => show(null));
      });
      chart.append(part.path);
      legend.append(part.row);
    });
    chart.append(big, small);
    return [chart, legend];
  }

  function renderCrowd(fig) {
    const columns = 32;
    const rows = Math.ceil(fig.total / columns);
    const chart = svg('svg', { viewBox: `0 0 ${columns * 10} ${rows * 10}`, class: 'ask-crowd', role: 'img', 'aria-label': fig.alt });
    for (let i = 0; i < fig.total; i += 1) {
      const tone = i < fig.from ? 'strong' : i < fig.to ? 'ring' : 'rest';
      chart.append(svg('circle', { cx: (i % columns) * 10 + 5, cy: Math.floor(i / columns) * 10 + 5, r: 3.6, class: `ask-tone-${tone}` }));
    }
    const legend = el('ul', { class: 'ask-legend ask-legend-row' }, ...fig.legend.map((l) => el('li', {}, swatch(l.tone), el('span', {}, l.label))));
    return [chart, legend];
  }

  const percent = (value, max) => `${Math.min(100, (value / max) * 100).toFixed(2)}%`;

  function renderBars(fig) {
    const max = fig.max || Math.max(...fig.rows.map((r) => r.value), fig.mark ? fig.mark.value : 0);
    const list = el('ul', { class: 'ask-bars' }, ...fig.rows.map((r) =>
      el('li', {}, el('span', {}, r.label), el('strong', {}, r.amount),
        el('div', { class: 'ask-track', 'aria-hidden': 'true' },
          el('i', { class: `ask-tone-${r.tone}`, style: `width:${percent(r.value, max)}` }),
          fig.mark ? el('b', { style: `left:${percent(fig.mark.value, max)}` }) : null))
    ));
    return fig.mark ? [list, el('p', { class: 'ask-mark' }, fig.mark.label)] : [list];
  }

  // Stages laid end to end: each bar starts where the previous one stopped.
  function renderSteps(fig) {
    const total = fig.rows.reduce((sum, r) => sum + r.days, 0);
    let start = 0;
    return [el('ol', { class: 'ask-bars ask-steps' }, ...fig.rows.map((r) => {
      const bar = el('i', { class: `ask-tone-${r.tone || 'strong'}`, style: `left:${percent(start, total)};width:${percent(r.days, total)}` });
      start += r.days;
      return el('li', {}, el('span', {}, r.label), el('strong', {}, r.amount), el('div', { class: 'ask-track', 'aria-hidden': 'true' }, bar));
    }))];
  }

  function renderFacts(fig) {
    return [el('dl', { class: 'ask-facts' }, ...fig.items.map((f) => el('div', {}, el('dt', {}, f.value), el('dd', {}, f.label))))];
  }

  function renderList(fig) {
    return [el('ul', { class: `ask-list ask-list-${fig.type}` }, ...fig.items.map((text) => el('li', {}, text)))];
  }

  function renderSplit(fig) {
    return [el('div', { class: 'ask-split' }, ...fig.columns.map((c) =>
      el('section', {}, el('h4', {}, swatch(c.tone), c.title), el('ul', {}, ...c.items.map((text) => el('li', {}, text))))
    ))];
  }

  function placeName(name, linked) {
    if (linked && name.startsWith('/')) return el('a', { href: name }, name);
    if (linked && /^[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/.test(name)) return el('a', { href: `https://${name}`, target: '_blank', rel: 'noopener noreferrer' }, name);
    return name;
  }

  function renderPlaces(fig) {
    return [el('dl', { class: 'ask-places' }, ...fig.items.map((p) => el('div', {}, el('dt', {}, placeName(p.name, fig.link)), el('dd', {}, p.what))))];
  }

  const DRAW = {
    pie: renderPie, crowd: renderCrowd, bars: renderBars, steps: renderSteps, facts: renderFacts,
    checklist: renderList, gaps: renderList, split: renderSplit, places: renderPlaces
  };
  const HALF = ['pie', 'bars', 'gaps', 'places'];

  function renderFigures(set) {
    // Two half-width figures in a row share a line; one on its own takes the full width.
    const wide = [];
    for (let i = 0; i < set.items.length; i += 1) {
      const pair = HALF.includes(set.items[i].type) && set.items[i + 1] && HALF.includes(set.items[i + 1].type);
      wide[i] = !pair;
      if (pair) wide[i += 1] = false;
    }
    return el('div', { class: 'ask-figures' }, ...set.items.map((fig, i) =>
      el('figure', { class: `ask-figure ask-figure-${fig.type}${wide[i] ? ' is-wide' : ''}` },
        el('h3', {}, fig.title),
        el('div', { class: 'ask-drawing' }, ...DRAW[fig.type](fig)),
        fig.caption ? el('figcaption', {}, fig.caption) : null
      )
    ));
  }

  // Figures appear only while they match the published finding word for word.
  function renderAnswer(turn, item) {
    const set = figures[`${turn.chain}.${turn.q}`];
    if (!set || set.finding !== item.finding) return [renderFinding(item.finding)];
    return [
      renderFigures(set),
      el('details', { class: 'ask-original' },
        el('summary', {}, 'Read the finding in full'),
        renderFinding(item.finding),
        set.derived ? el('p', { class: 'ask-derived' }, set.derived) : null
      )
    ];
  }

  function renderTurn(turn, index) {
    const item = itemFor(turn);
    return el('article', { class: 'ask-turn' },
      el('h2', { id: `turn-${index + 1}`, tabindex: '-1' }, askText(turn.q, turn.chain)),
      ...renderAnswer(turn, item),
      renderEvidence(item),
      el('div', { class: 'ask-evidence' },
        el('p', { class: 'ask-source' }, 'Source: ',
          el('a', { href: item.source_url, target: '_blank', rel: 'noopener noreferrer' }, item.source_label),
          ', as of ', el('time', { datetime: item.snapshot_date }, item.snapshot_date)),
        el('p', {}, el('a', { href: item.page_url }, item.page_url === '/framework' ? 'Read the 10C framework' : `Read the full ${item.chain} diagnostic`))
      )
    );
  }

  /* Choices */
  function choice(label, why, onclick) {
    return el('li', {}, el('button', { type: 'button', class: 'ask-choice', onclick }, label, why ? el('span', {}, why) : null));
  }

  const questionList = (ids) => el('ul', { class: 'ask-choices' }, ...ids.map((q) => choice(askText(q, chain), '', () => ask(chain, q))));

  function renderNext() {
    nextEl.replaceChildren();

    if (!role) {
      nextEl.append(
        el('h2', { tabindex: '-1' }, 'Who’s asking?'),
        el('ul', { class: 'ask-choices' }, ...roles.map((r) => choice(r.label, r.hint, () => pickRole(r.id))))
      );
      return;
    }

    const current = roleById(role);

    if (!chain) {
      nextEl.append(
        el('h2', { tabindex: '-1' }, 'Which ecosystem?'),
        el('ul', { class: 'ask-choices ask-chains' }, ...chains.map((c) => choice(c.name, '', () => pickChain(c.slug)))),
        el('div', { class: 'ask-tools' }, el('button', { type: 'button', class: 'ask-text-btn', onclick: restart }, 'Choose another role'))
      );
      return;
    }

    if (!turns.length) {
      nextEl.append(
        el('h2', { tabindex: '-1' }, current.prompt.replace('{chain}', chainName(chain))),
        questionList(current.order),
        el('div', { class: 'ask-tools' },
          el('button', { type: 'button', class: 'ask-text-btn', onclick: () => pickChain('') }, 'Choose another ecosystem'),
          el('button', { type: 'button', class: 'ask-text-btn', onclick: restart }, 'Choose another role'))
      );
      return;
    }

    const last = lastTurn();
    const left = current.order.filter((q) => !asked(chain, q));

    if (!left.length) {
      nextEl.append(el('h2', { tabindex: '-1' }, `That’s everything ${current.as} can ask about ${chainName(chain)} here.`));
    } else if (switching()) {
      nextEl.append(el('h2', { tabindex: '-1' }, current.prompt.replace('{chain}', chainName(chain))), questionList(left));
    } else {
      const followUps = copy[last.q].next.filter((n) => left.includes(n.id));
      nextEl.append(
        el('h2', { tabindex: '-1' }, 'What next?'),
        el('ul', { class: 'ask-choices' }, ...followUps.map((n) => choice(askText(n.id, chain), n.why, () => ask(chain, n.id))))
      );
    }

    const elsewhere = switching() ? [] : chains.filter((c) => !asked(c.slug, last.q) && itemFor({ chain: c.slug, q: last.q }));
    if (elsewhere.length) {
      nextEl.append(
        el('h3', {}, 'Ask the same question about'),
        el('ul', { class: 'ask-others' }, ...elsewhere.map((c) => choice(c.name, '', () => ask(c.slug, last.q))))
      );
    }

    nextEl.append(
      el('h3', {}, `Ask about ${chainName(chain)} as`),
      el('ul', { class: 'ask-others' }, ...roles.filter((r) => r.id !== role).map((r) => choice(r.label, '', () => pickRole(r.id))))
    );

    const status = el('div', { class: 'ask-status', role: 'status' });
    nextEl.append(
      el('div', { class: 'ask-tools' },
        el('button', { type: 'button', class: 'ask-text-btn', onclick: () => copyOut(notes(), 'Notes copied, with sources.', status) }, 'Copy notes'),
        el('button', { type: 'button', class: 'ask-text-btn', onclick: () => copyOut(window.location.href, 'Link copied. It opens this same conversation.', status) }, 'Copy link'),
        el('button', { type: 'button', class: 'ask-text-btn', onclick: restart }, 'Start over')
      ),
      status
    );
  }

  function notes() {
    const parts = turns.map((turn) => {
      const item = itemFor(turn);
      return `${askText(turn.q, turn.chain)}\n${item.evidence_code} ${item.finding}\nSource: ${item.source_url} (as of ${item.snapshot_date})`;
    });
    return `${parts.join('\n\n')}\n\nFrom 10C Research: ${window.location.href}`;
  }

  async function copyOut(text, done, status) {
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = done;
    } catch (err) {
      const box = el('textarea', { readonly: '', 'aria-label': 'Text to copy' });
      box.value = text;
      status.replaceChildren('Your browser blocked copying. Select the text and copy it:', box);
      box.focus();
      box.select();
    }
  }

  function renderTrail() {
    trailEl.hidden = turns.length < 2;
    trailEl.replaceChildren(
      el('h2', {}, 'Your questions so far'),
      el('ol', {}, ...turns.map((t, i) => el('li', {}, el('a', { href: `#turn-${i + 1}` }, copy[t.q].short, el('small', {}, chainName(t.chain))))))
    );
  }

  function render() {
    document.body.classList.toggle('ask-started', Boolean(role));
    turnsEl.replaceChildren(...turns.map(renderTurn));
    renderNext();
    renderTrail();
  }

  /* Theme, shared with the rest of the site */
  function initTheme() {
    const btn = document.getElementById('ask-theme');
    const root = document.documentElement;
    const sync = () => { btn.textContent = root.getAttribute('data-theme') === 'dark' ? 'Light mode' : 'Dark mode'; };
    sync();
    btn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('10c-theme', next); } catch (e) { /* storage blocked: theme lasts for this visit */ }
      sync();
    });
  }

  async function getJson(path) {
    const res = await fetch(path, { cache: 'no-store' });
    if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
    return res.json();
  }

  async function start() {
    initTheme();
    try {
      const [nav, wording, drawn] = await Promise.all([
        getJson('/data/navigator.json'),
        getJson('/data/ask-conversation.json'),
        getJson('/data/ask-figures.json').catch(() => ({ figures: {} })) // without figures, answers stay as text
      ]);
      figures = drawn.figures;
      wording.roles.forEach((entry) => {
        const source = nav.roles.find((r) => r.id === entry.id);
        if (!source) return;
        const known = source.questions.filter((q) => entry.questions[q.id]);
        roles.push({ ...entry, order: known.map((q) => q.id) });
        known.forEach((q) => {
          questions[q.id] = q;
          copy[q.id] = { ...entry.questions[q.id], role: entry.id };
          q.items.forEach((i) => {
            if (!chains.some((c) => c.slug === i.chain_slug)) chains.push({ slug: i.chain_slug, name: i.chain });
          });
        });
      });
    } catch (err) {
      console.error(err);
      nextEl.replaceChildren(el('p', {}, 'The questions could not be loaded. Reload the page, or ', el('a', { href: '/#navigator' }, 'find them on the main dashboard'), '.'));
      return;
    }
    readUrl();
    render();
    shown = window.location.search;
    window.addEventListener('popstate', () => {
      // Jumping to an earlier question only changes the hash; leave the page as it is.
      if (window.location.search === shown && window.location.hash) return;
      shown = window.location.search;
      readUrl();
      render();
      moveToLatest();
    });
  }

  start();
})();
