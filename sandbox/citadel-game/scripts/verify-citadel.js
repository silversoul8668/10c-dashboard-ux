#!/usr/bin/env node
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');

function walkFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

const allFiles = walkFiles(ROOT);
const jsFiles = allFiles.filter((f) => f.endsWith('.js'));

// 1. Syntax check all .js files with node -c
for (const file of jsFiles) {
  execFileSync(process.execPath, ['-c', file], { stdio: 'pipe' });
}
console.log(`[PASS] node -c passed on ${jsFiles.length} JS files.`);

// 1b. Verify dead js/app.js is removed
assert(!fs.existsSync(path.join(ROOT, 'js', 'app.js')), 'Dead js/app.js must be deleted');

// 2. Load CITADEL_DATA, CitadelDeck, CitadelSimCore, CitadelProposalTerminal, CitadelMiniGames, and CitadelAgentAPI in VM
const sandbox = { window: {} };
sandbox.window = sandbox;

for (const rel of [
  path.join('data', 'citadel-presets.js'),
  path.join('data', 'citadel-cards.js'),
  path.join('js', 'deck.js'),
  path.join('js', 'sim-core.js'),
  path.join('js', 'export-card.js'),
  path.join('js', 'proposal-terminal.js'),
  path.join('js', 'minigames.js'),
  path.join('js', 'era2-engine.js'),
  path.join('js', 'agent-api.js')
]) {
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  vm.runInNewContext(src, sandbox);
}

const data = sandbox.window.CITADEL_DATA;
const deck = sandbox.window.CitadelDeck;
const simCore = sandbox.window.CitadelSimCore;
const terminal = sandbox.window.CitadelProposalTerminal;
const miniGames = sandbox.window.CitadelMiniGames;
const agentApi = sandbox.window.CitadelAgentAPI;

assert(simCore && typeof simCore.getNextPhase === 'function', 'CitadelSimCore must be loaded');

assert(data && Array.isArray(data.presets), 'CITADEL_DATA.presets must be an array');
assert.strictEqual(data.defaultPresetId, 'generic-dao', 'Default preset must be generic-dao');
assert.strictEqual(data.presets.length, 6, 'Expected exactly 6 presets');

const expectedIds = ['generic-dao', 'cardano', 'arbitrum', 'optimism', 'polkadot', 'aave'];
for (const id of expectedIds) {
  assert(data.presets.some((p) => p.id === id), `Missing preset: ${id}`);
}

// 3. Check all swipe cards across all 6 presets & 3 roles
const forbiddenGenericRe = /\b(cardano|arbitrum|optimism|polkadot|aave|ada|arb|dot|drep|spo)\b/i;

for (const preset of data.presets) {
  for (const role of ['holder', 'delegate', 'foundation']) {
    const cards = deck.getFullCampaignPreview(preset, role);
    assert(cards.length >= 24, `${preset.id}/${role} pool must have >= 24 cards (got ${cards.length})`);
    for (const c of cards) {
      const words = c.dilemma.trim().split(/\s+/).length;
      assert(words <= 22, `${preset.id}/${role}/${c.id} dilemma exceeds 22 words (${words})`);
    }
    if (preset.id === 'generic-dao') {
      const dump = JSON.stringify(cards);
      const match = dump.match(forbiddenGenericRe);
      assert(!match, `generic-dao deck leaked chain term: ${match && match[0]}`);
    }
  }
}
console.log('[PASS] All 24+ pool cards across 6 presets x 3 roles <= 22 words; generic-dao isolated.');

// 3b. Verify deterministic seeded draws & Daily Config
const dailyA = deck.getDailyConfig('2026-12-25', data.presets);
const dailyB = deck.getDailyConfig('2026-12-25', data.presets);
assert.strictEqual(dailyA.presetId, dailyB.presetId, 'Daily config must be deterministic');
assert.strictEqual(dailyA.roleId, dailyB.roleId, 'Daily role must be deterministic');
const drawA = deck.getActCards(2, data.presets[0], 'holder', { seedStr: dailyA.seedStr }).map((c) => c.id);
const drawB = deck.getActCards(2, data.presets[0], 'holder', { seedStr: dailyB.seedStr }).map((c) => c.id);
assert.deepStrictEqual(drawA, drawB, 'Same seed must produce identical Act 2 card sequence');
console.log('[PASS] Deterministic seeded PRNG & DAILY CITADEL draw verified.');

// 4. Verify Cardano CIP-1694 proposal vote logic (67% DRep + 5/7 CC, zero SPO vote)
const cardanoPreset = data.presets.find((p) => p.id === 'cardano');
assert.strictEqual(cardanoPreset.spoTreasuryVoting, false, 'Cardano spoTreasuryVoting must be false');
assert.strictEqual(cardanoPreset.rtiStake, '5 ADA', 'Cardano RTI stake must be 5 ADA');

const cardanoFoundation = cardanoPreset.roles.find((r) => r.id === 'foundation');
assert(cardanoFoundation, 'Cardano foundation role must exist');
assert(!/constitution/i.test(JSON.stringify(cardanoFoundation)), 'Cardano Foundation role must NOT mention constitution');

// Verify boundedCalendar + low fatigue branches away from Whale Dominance
const calmAct3 = deck.getActCards(3, cardanoPreset, 'holder', { boundedCalendar: true, fatigue: 25 });
assert(calmAct3.some((c) => c.id === 'act3-quorum-strong'), 'Bounded calendar + low fatigue must trigger Quorum Holds Strong');
assert(!calmAct3.some((c) => c.id === 'act3-whale'), 'Bounded calendar + low fatigue must NOT trigger Whale Dominance');

// Headless smoke test of CitadelAgentAPI
assert(agentApi && typeof agentApi.runStrategy === 'function', 'CitadelAgentAPI.runStrategy must be a function');
const agentVerdict = agentApi.runStrategy((st) => {
  if (st.phase === 'card') return st.currentCard.choices ? 1 : 'right';
  return { title: '1.5% LMS Core Stewardship Budget', size: 'medium', structure: 'escrow', guardrails: 'rti-clawback' };
}, { chainId: 'cardano', roleId: 'holder', tag: '[AGENT] SmokeTest' });
assert.strictEqual(agentVerdict.phase, 'verdict', 'AgentAPI must complete full campaign to verdict');
assert(typeof agentVerdict.archetype === 'string' && agentVerdict.archetype.length > 0, 'Verdict must include Ending Archetype');
assert(Array.isArray(agentVerdict.careerArc) && agentVerdict.careerArc.length >= 1, 'AgentAPI must record careerArc');
console.log('[PASS] Cardano Foundation copy, Bounded Calendar branch, and CitadelAgentAPI smoke test verified.');

const megaNoGuard = terminal.evaluateProposal(cardanoPreset, {
  title: 'Test Mega',
  size: 'mega',
  structure: 'upfront',
  guardrails: 'none'
});
assert.strictEqual(megaNoGuard.passed, false, 'Cardano Mega + None must fail');
assert.strictEqual(megaNoGuard.ccPassed, false, 'Cardano Mega + None must fail 5/7 CC check');
assert.strictEqual(megaNoGuard.spoTreasuryVoting, false, 'SPOs must not vote on treasury');

const validCardano = terminal.evaluateProposal(cardanoPreset, {
  title: 'Test Valid',
  size: 'medium',
  structure: 'escrow',
  guardrails: 'rti-clawback'
});
assert.strictEqual(validCardano.passed, true, 'Cardano Medium + Escrow + RTI+Clawback must pass');
assert(validCardano.yesPct >= 67, 'Cardano passing vote must clear >= 67% DRep YES');
assert.strictEqual(validCardano.ccPassed, true, 'Cardano passing vote must pass 5/7 CC check');
// 4b. Verify CitadelMiniGames exposes all 3 game IDs and Auto-Resolve
assert(miniGames && typeof miniGames.launch === 'function', 'CitadelMiniGames.launch must be a function');
assert(Array.isArray(miniGames.GAME_IDS), 'CitadelMiniGames.GAME_IDS must be an array');
for (const gid of ['vault_defense', 'rti_radar', 'cliff_runner']) {
  assert(miniGames.GAME_IDS.includes(gid), `Missing mini-game ID: ${gid}`);
}
const mgSrc = fs.readFileSync(path.join(ROOT, 'js', 'minigames.js'), 'utf8');
assert(mgSrc.includes('Auto-Resolve'), 'minigames.js must include Auto-Resolve button');
console.log('[PASS] CitadelMiniGames (vault_defense, rti_radar, cliff_runner, Auto-Resolve) verified.');

// 5. Zero forbidden phrases & zero UTF-8 mojibake across all files
const forbiddenJanRti = ['Jan', 'RTI'].join('-');
const forbiddenEmpirical = ['empirical', 'data'].join(' ');
const mojibakeRe = new RegExp(['\\u00e2\\u20ac', '\\u00e2\\u2013'].join('|'));
for (const file of allFiles) {
  const content = fs.readFileSync(file, 'utf8');
  assert(!content.includes(forbiddenJanRti), `Forbidden phrase found in ${file}`);
  assert(!new RegExp(forbiddenEmpirical, 'i').test(content), `Forbidden phrase found in ${file}`);
  assert(!mojibakeRe.test(content), `UTF-8 mojibake found in ${file}`);
}
console.log('[PASS] Zero forbidden phrases and zero UTF-8 mojibake across all files.');

// 6. Verify zero external CDN <script> or <link> in index.html
const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
assert(!/<script[^>]+src=["']https?:\/\//i.test(indexHtml), 'External <script> CDN forbidden');
assert(!/<link[^>]+href=["']https?:\/\//i.test(indexHtml), 'External <link> CDN forbidden');
const hrefMatches = [...indexHtml.matchAll(/href=["'](https?:\/\/[^"']+)["']/gi)].map((m) => m[1]);
assert.strictEqual(hrefMatches.length, 2, `Expected 2 outbound links, found ${hrefMatches.length}`);
console.log('[PASS] Zero external CDNs and outbound links verified.');
// 6. Automated Multi-Strategy Balance Gate & Split-Bloc Coalition Check
const sizes = ['small', 'medium', 'mega'];
const structures = ['upfront', 'escrow', 'defi-loan', 'pli'];
const guardrailsList = ['none', 'sunset', 'rti-clawback'];

console.log('\n=== SPLIT-BLOC PROPOSAL TABLE (36 combos per chain) ===');
for (const preset of data.presets) {
  let splitCount = 0;
  let passCount = 0;
  for (const size of sizes) {
    for (const structure of structures) {
      for (const guardrails of guardrailsList) {
        const res = terminal.evaluateProposal(preset, {
          title: 'Ecosystem Stewardship Proposal',
          size,
          structure,
          guardrails
        });
        if (res.passed) passCount += 1;
        const regVotes = new Set(res.blocResults.filter((r) => !r.isConstitutionalGate).map((r) => r.vote));
        if (regVotes.size > 1) splitCount += 1;
      }
    }
  }
  console.log(`  ${preset.id.padEnd(12)} | split-bloc: ${splitCount}/36 | pass: ${passCount}/36`);
  assert(splitCount >= 12, `${preset.id} has only ${splitCount}/36 split-bloc combos (need >= 12)`);
}

// Verify Cardano CIP-1694 ABSTAIN exclusion & 7-seat CC rubric (4/7 fails, 5/7 passes)
const cardanoCheckPreset = data.presets.find((p) => p.id === 'cardano');
const ccFailEval = terminal.evaluateProposal(cardanoCheckPreset, { title: 'Unrestricted Spend', size: 'medium', structure: 'upfront', guardrails: 'none' });
assert(!ccFailEval.passed && ccFailEval.ccGate && ccFailEval.ccGate.seats === 4, 'Cardano medium+upfront+none must fail CC at 4/7 seats');
const ccExact5Eval = terminal.evaluateProposal(cardanoCheckPreset, { title: '1.5% LMS Core Stewardship Budget', size: 'medium', structure: 'escrow', guardrails: 'none' });
assert(ccExact5Eval.ccGate && ccExact5Eval.ccGate.seats === 5, 'Cardano medium+escrow+none must hit exact 5/7 CC boundary');
const ccBrakeEval = terminal.evaluateProposal(cardanoCheckPreset, { title: 'Core Dev Builder Grant', size: 'mega', structure: 'escrow', guardrails: 'sunset' });
assert(ccBrakeEval.yesPct >= 67 && !ccBrakeEval.passed && ccBrakeEval.ccGate && ccBrakeEval.ccGate.seats === 4, 'Cardano mega+escrow+sunset must clear >=67% DRep YES yet fail CC at 4/7');
const ccPassEval = terminal.evaluateProposal(cardanoCheckPreset, { title: '1.5% LMS Core Stewardship Budget', size: 'medium', structure: 'escrow', guardrails: 'sunset' });
assert(ccPassEval.passed && ccPassEval.ccGate && ccPassEval.ccGate.seats >= 5, 'Cardano medium+escrow+sunset must pass CC at >= 5/7 seats');
const abstainActiveEval = terminal.evaluateProposal(cardanoCheckPreset, { title: 'Ecosystem Grant', size: 'medium', structure: 'pli', guardrails: 'sunset' });
assert(abstainActiveEval.yesPct >= abstainActiveEval.rawYesPct, 'ABSTAIN exclusion must make active yesPct >= rawYesPct');

// Verify Daily Citadel determinism, custom-card isolation, and #challenge= parser
const d1 = deck.getDailyConfig('2026-12-25', data.presets);
const d2 = deck.getDailyConfig('2026-12-25', data.presets);
assert.deepStrictEqual(d1, d2, 'Daily Citadel must be deterministic for same UTC date');
const dailyState = sandbox.window.CitadelSimCore.createRunState({
  preset: data.presets.find((p) => p.id === d1.presetId),
  roleId: d1.roleId,
  mode: 'daily',
  seedStr: d1.seedStr,
  customCards: [{ id: 'custom-1', act: 1, headline: 'Injected', dilemma: 'Test?', left: { stamp: 'A', effects: {} }, right: { stamp: 'B', effects: {} } }]
}, deck);
assert(!dailyState.actCards.some((c) => c.id === 'custom-1'), 'Daily mode must ignore custom cards');
assert(deck.parseChallengeHash('#challenge=cardano:delegate:seed_42', data.presets), 'Valid challenge hash must parse');
assert.strictEqual(deck.parseChallengeHash('#challenge=evil:holder:seed', data.presets), null, 'Invalid chain must fail challenge parser');
assert.strictEqual(deck.parseChallengeHash('#challenge=cardano:admin:seed', data.presets), null, 'Invalid role must fail challenge parser');
assert.strictEqual(deck.parseChallengeHash('#challenge=cardano:delegate:<script>', data.presets), null, 'XSS seed must fail challenge parser');

// Verify #challenge= preserves exact seedStr and deals identical cards across Acts 1-3 for Daily & Standard seeds
for (const origSeed of ['DAILY-2026-12-25', 'RUN-7K4M9P']) {
  const hash = sandbox.window.CitadelExport.buildChallengeHash({ presetId: 'cardano', roleId: 'delegate', seedStr: origSeed });
  const parsed = deck.parseChallengeHash(hash, data.presets);
  assert(parsed && parsed.seedStr === origSeed, `Challenge hash must preserve seedStr verbatim (${origSeed})`);
  const pObj = data.presets.find((p) => p.id === parsed.presetId);
  for (const actNum of [1, 2, 3]) {
    const aIds = deck.getActCards(actNum, pObj, parsed.roleId, { seedStr: origSeed, includeCustom: false }).map((c) => c.id);
    const bIds = deck.getActCards(actNum, pObj, parsed.roleId, { seedStr: parsed.seedStr, includeCustom: false }).map((c) => c.id);
    assert.deepStrictEqual(aIds, bIds, `Act ${actNum} deck mismatch for ${origSeed}`);
  }
}

// Verify X emoji grid, causal roast, and Proposal Terminal bloc memory + chain rules
const sampleVerdict = agentApi.runStrategy(() => 'right', { chainId: 'generic-dao', roleId: 'holder', seedStr: 'verdict-smoke' });
assert(sampleVerdict.emojiGrid && sampleVerdict.emojiGrid.length >= 6, 'Verdict must include emojiGrid');
assert(sampleVerdict.causalRoast && sampleVerdict.causalRoast.length > 10, 'Verdict must include causalRoast');
const shareTxt = sandbox.window.CitadelExport.buildXGridShare(sampleVerdict, 'file:///index.html');
assert(shareTxt.length <= 260 && shareTxt.includes('#challenge='), 'X share text must be <= 260 chars and include #challenge=');
assert(sandbox.window.CitadelExport.getXIntentUrl(sampleVerdict, 'file:///index.html').startsWith('https://x.com/intent/tweet?text='), 'X intent URL must target x.com/intent/tweet');

const modEval = terminal.evaluateProposal(data.presets[0], { title: '1.5% LMS Core', size: 'medium', structure: 'escrow', guardrails: 'sunset' }, { blocFlags: { lmsActive: true, rtiScandal: true }, builders: 55, seedStr: 'mod-test' });
assert(modEval.modifiers.some((m) => m.label.includes('LMS Credibility')) && modEval.modifiers.some((m) => m.label.includes('RTI Scandal')), 'Bloc memory modifiers must appear in Proposal Terminal');
assert(!modEval.modifiers.some((m) => /drep/i.test(m.label)), 'Generic DAO modifiers must not leak DReps');

const opPreset = data.presets.find((p) => p.id === 'optimism');
const opVeto = terminal.evaluateProposal(opPreset, { title: 'Growth Grant', size: 'medium', structure: 'escrow', guardrails: 'sunset' }, { builders: 40, blocFlags: {} });
assert(!opVeto.passed && opVeto.citizensVeto, "Optimism Citizens' House must veto when Builders < 45 without Full Guardrails");

const dotPreset = data.presets.find((p) => p.id === 'polkadot');
assert.strictEqual(terminal.evaluateProposal(dotPreset, { title: 'Small', size: 'small', structure: 'escrow', guardrails: 'sunset' }, { seedStr: 'd' }).thresholdPct, 50, 'Polkadot small track must be 50%');
assert.strictEqual(terminal.evaluateProposal(dotPreset, { title: 'Mega', size: 'mega', structure: 'escrow', guardrails: 'sunset' }, { seedStr: 'd' }).thresholdPct, 68, 'Polkadot mega track must be 68%');

const aavePreset = data.presets.find((p) => p.id === 'aave');
const aaveWalkout = terminal.evaluateProposal(aavePreset, { title: 'Mega Budget', size: 'mega', structure: 'escrow', guardrails: 'sunset' }, { builders: 60 });
if (aaveWalkout.passed) assert(aaveWalkout.walkoutShock && aaveWalkout.walkoutShock.builders === -16, 'Aave unguarded mega must trigger Service Provider Walkout');
console.log('[PASS] Daily Citadel, Challenge parser, X Grid/Roast, Bloc Memory & Chain Institutional Rules verified.');

function makeStrategy(name, rng) {
  const scoreChoice = (st, ch) => {
    const fx = (ch && ch.effects) || {};
    const v = st.vault + (fx.vault || 0);
    const b = st.builders + (fx.builders || 0);
    const o = st.overhead + (fx.overhead || 0);
    const t = st.trust + (fx.trust || 0);
    if (name === 'GreedyTotal') return v + b + (100 - o) + t;
    if (name === 'VaultFirst') return v * 3 + t - o;
    if (name === 'BuildersFirst') return b * 3 + v;
    if (name === 'CautiousWeakest') {
      return Math.min(v, b, 100 - o, t);
    }
    return 0;
  };

  return (st) => {
    if (st.phase === 'proposal') {
      return { title: '1.5% LMS Core Stewardship Budget', size: 'medium', structure: 'escrow', guardrails: 'rti-clawback' };
    }
    const c = st.currentCard;
    if (name === 'AlwaysRight') return Array.isArray(c.choices) ? 2 : 'right';
    if (name === 'AlwaysLeft') return Array.isArray(c.choices) ? 0 : 'left';
    if (name === 'Random') {
      if (Array.isArray(c.choices)) return Math.floor(rng() * c.choices.length);
      return rng() < 0.5 ? 'left' : 'right';
    }
    if (name === 'TrapSkipper') {
      if (Array.isArray(c.choices)) {
        const safe = c.choices.map((ch, i) => ({ ch, i })).filter((x) => !x.ch.delayedEffects);
        return safe.length ? safe[Math.floor(rng() * safe.length)].i : 0;
      }
      if (c.left && !c.left.delayedEffects && c.right && c.right.delayedEffects) return 'left';
      if (c.right && !c.right.delayedEffects && c.left && c.left.delayedEffects) return 'right';
      return rng() < 0.5 ? 'left' : 'right';
    }
    if (Array.isArray(c.choices)) {
      let bestIdx = 0;
      let bestVal = -Infinity;
      c.choices.forEach((ch, idx) => {
        const val = scoreChoice(st, ch);
        if (val > bestVal) { bestVal = val; bestIdx = idx; }
      });
      return bestIdx;
    }
    return scoreChoice(st, c.left) >= scoreChoice(st, c.right) ? 'left' : 'right';
  };
}

// Deterministic PRNG for reproducible Random runs
let seed = 1337;
function rand() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

const strategies = [
  { name: 'AlwaysRight', runsPerPair: 100, minPct: 0, maxPct: 32 },
  { name: 'AlwaysLeft', runsPerPair: 100, minPct: 0, maxPct: 32 },
  { name: 'Random', runsPerPair: 50, minPct: 25, maxPct: 45 },
  { name: 'GreedyTotal', runsPerPair: 100, minPct: 30, maxPct: 60 },
  { name: 'VaultFirst', runsPerPair: 100, minPct: 30, maxPct: 60 },
  { name: 'BuildersFirst', runsPerPair: 100, minPct: 5, maxPct: 60 },
  { name: 'TrapSkipper', runsPerPair: 100, minPct: 45, maxPct: 70 },
  { name: 'CautiousWeakest', runsPerPair: 100, minPct: 50, maxPct: 72 }
];

console.log('\n=== STRATEGY SURVIVAL TABLE (6 chains x 3 roles x 100 seeds) ===');
for (const strat of strategies) {
  let total = 0;
  let survived = 0;
  let critical = 0;
  let collapsed = 0;
  const fn = makeStrategy(strat.name, rand);
  for (const preset of data.presets) {
    for (const roleId of ['holder', 'delegate', 'foundation']) {
      for (let r = 0; r < strat.runsPerPair; r++) {
        const res = agentApi.runStrategy(fn, { chainId: preset.id, roleId, seedStr: 'verify-' + r, tag: `[BOT] ${strat.name}` });
        total += 1;
        if (res.runwayStatus === 'Survived') survived += 1;
        else if (res.runwayStatus === 'Critical') critical += 1;
        else collapsed += 1;
      }
    }
  }
  const pct = Math.round((survived / total) * 1000) / 10;
  console.log(`  ${strat.name.padEnd(16)} | Survived: ${survived}/${total} (${pct}%) | Critical: ${critical} | Collapsed: ${collapsed} | Gate ${strat.minPct}-${strat.maxPct}%`);
  assert(pct >= strat.minPct && pct <= strat.maxPct, `Balance gate failed: ${strat.name} survived ${pct}% (gate ${strat.minPct}-${strat.maxPct}%)`);
}

console.log('\nALL CITADEL STEP 2 CHECKS PASSED.');

// 7. Era 2 (2031-2037): Sovereign Governance & Futarchy Lab assertions
const era2 = sandbox.window.CitadelEra2;
assert(era2 && typeof era2.simulate === 'function', 'CitadelEra2.simulate must be loaded');
assert(typeof sandbox.window.CitadelExport.download11YearPng === 'function', 'CitadelExport.download11YearPng must be a function');
assert(typeof agentApi.runEra2 === 'function', 'CitadelAgentAPI.runEra2 must be a function');

for (const preset of data.presets) {
  const baseVerdict = { presetId: preset.id, chainName: preset.name, roleId: 'holder', seedStr: 'era2-verify', vault: 68, builders: 62, overhead: 40, trust: 64 };

  const comm = era2.simulate({
    era1Verdict: baseVerdict,
    presetId: preset.id,
    era2Config: { futarchyMode: 'commercial_only', identityMode: 'token_weighted', highCourtMode: 'off', honorsProtestMode: 'off' },
    serviceTariffPct: 12
  });
  assert.strictEqual(comm.years.length, 7, `${preset.id} Era 2 must simulate 7 years (2031-2037)`);
  assert.strictEqual(comm.years[0].year, 2031, 'Era 2 must start at 2031');
  assert.strictEqual(comm.years[6].year, 2037, 'Era 2 must end at 2037');

  const allProp = era2.simulate({
    era1Verdict: baseVerdict,
    presetId: preset.id,
    era2Config: { futarchyMode: 'all_proposals', identityMode: 'token_weighted', highCourtMode: 'off', honorsProtestMode: 'off' },
    serviceTariffPct: 12
  });
  assert(allProp.warnings.goodhartLaw, `${preset.id} all_proposals must trigger Goodhart's Law warning`);
  assert(allProp.summary.avgPublicGoodsSharePct < comm.summary.avgPublicGoodsSharePct, `${preset.id} all_proposals must lower public-goods share vs commercial_only`);
  assert(allProp.summary.endBuilders < comm.summary.endBuilders, `${preset.id} all_proposals must lower 2037 builders vs commercial_only`);

  const sbt = era2.simulate({
    era1Verdict: baseVerdict,
    presetId: preset.id,
    era2Config: { futarchyMode: 'commercial_only', identityMode: 'soulbound_citizen', highCourtMode: 'off', honorsProtestMode: 'off' },
    serviceTariffPct: 12
  });
  const tok2032 = comm.years.find((y) => y.year === 2032);
  const sbt2032 = sbt.years.find((y) => y.year === 2032);
  assert(sbt2032.vault > tok2032.vault && sbt2032.trust > tok2032.trust, `${preset.id} soulbound_citizen must reduce 2032 Whale Capture damage vs token_weighted`);
}

const agentEra2 = agentApi.runEra2({
  presetId: 'generic-dao',
  era1Verdict: { presetId: 'generic-dao', chainName: 'Generic DAO', roleId: 'holder', seedStr: 'agent-e2', vault: 70, builders: 65, overhead: 38, trust: 66 },
  era2Config: { futarchyMode: 'commercial_only', identityMode: 'soulbound_citizen', highCourtMode: 'dual_bench_court', honorsProtestMode: 'sbt_honors_protest' },
  serviceTariffPct: 22
});
assert.strictEqual(agentEra2.years.length, 7, 'CitadelAgentAPI.runEra2 must return 7 annual records');
assert.strictEqual(agentEra2.warnings.builderFlight, true, 'Service tariff > 18% must trigger builderFlight warning');
console.log('[PASS] Era 2 (2031-2037) 6 presets, Goodhart Law, Soulbound 2032 Whale shield, Builder Flight, and AgentAPI.runEra2 verified.');
