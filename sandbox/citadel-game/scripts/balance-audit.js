#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const useTrain = process.argv.includes('--train');
const seedPrefix = useTrain ? 'train-' : 'test-';
const SEEDS_PER_PAIR = 500;

const sandbox = { window: {} };
sandbox.window = sandbox;

for (const rel of [
  path.join('data', 'citadel-presets.js'),
  path.join('data', 'citadel-cards.js'),
  path.join('js', 'deck.js'),
  path.join('js', 'sim-core.js'),
  path.join('js', 'proposal-terminal.js')
]) {
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  vm.runInNewContext(src, sandbox);
}

const DATA = sandbox.window.CITADEL_DATA;
const Deck = sandbox.window.CitadelDeck;
const SimCore = sandbox.window.CitadelSimCore;
const Terminal = sandbox.window.CitadelProposalTerminal;

const PROPOSAL_COMBOS = [];
for (const size of ['small', 'medium', 'mega']) {
  for (const structure of ['upfront', 'escrow', 'defi-loan', 'pli']) {
    for (const guardrails of ['none', 'sunset', 'rti-clawback']) {
      PROPOSAL_COMBOS.push({ title: '1.5% LMS Core Stewardship Budget', size, structure, guardrails });
    }
  }
}

function cloneState(st) {
  return {
    preset: st.preset,
    presetId: st.presetId,
    roleId: st.roleId,
    tag: st.tag,
    mode: st.mode,
    seedStr: st.seedStr,
    dailyLabel: st.dailyLabel,
    careerArc: st.careerArc.slice(),
    act: st.act,
    cardIndex: st.cardIndex,
    actCards: st.actCards,
    quarter: st.quarter,
    vault: st.vault,
    builders: st.builders,
    overhead: st.overhead,
    trust: st.trust,
    fatigue: st.fatigue,
    boundedCalendar: st.boundedCalendar,
    weather: st.weather,
    lmsActive: st.lmsActive,
    escrowShieldActive: st.escrowShieldActive,
    terminalDone: st.terminalDone,
    passedProposal: st.passedProposal,
    act3MiniDone: st.act3MiniDone,
    delayedQueue: st.delayedQueue.map((d) => ({ turnsLeft: d.turnsLeft, reason: d.reason, effects: d.effects })),
    boomerangsFired: Object.assign({}, st.boomerangsFired),
    lastBoomerangs: [],
    lastDeltas: { vault: 0, builders: 0, overhead: 0, trust: 0 },
    emojiHistory: (st.emojiHistory || []).slice(),
    forensics: { bestPositive: null, worstShock: null },
    blocFlags: Object.assign({}, st.blocFlags || {}),
    customCards: []
  };
}

function minMargin(st) {
  if (SimCore.checkCollapse(st)) return -1000;
  return Math.min(
    st.vault - 35,
    st.builders - 30,
    st.trust - 35,
    75 - st.overhead
  );
}

function getChoiceList(card) {
  if (Array.isArray(card.choices)) return card.choices;
  return [card.left, card.right];
}

function pickBestProposal(preset, st) {
  let best = PROPOSAL_COMBOS[0];
  let bestScore = -Infinity;
  for (const cfg of PROPOSAL_COMBOS) {
    const st = SimCore.createRunState({ preset, roleId: 'delegate', seedStr: 'audit-' + preset.id }, Deck);
    const res = Terminal.evaluateProposal(preset, cfg, st);
    if (!res.passed) continue;
    const sim = cloneState(st);
    SimCore.applyProposalResult(sim, res);
    for (const d of sim.delayedQueue) {
      SimCore.applyEffects(sim, d.effects, {});
    }
    const sc = minMargin(sim) * 3 + sim.vault + sim.builders + sim.trust - sim.overhead;
    if (sc > bestScore) {
      bestScore = sc;
      best = cfg;
    }
  }
  return best;
}

function applyChoiceExpectedValue(sim, card, ch) {
  if (ch.lmsActive) { sim.lmsActive = true; sim.blocFlags.lmsActive = true; }
  if (typeof ch.boundedCalendar === 'boolean') sim.boundedCalendar = ch.boundedCalendar;
  if (ch.nextRole) sim.roleId = ch.nextRole;
  SimCore.applyEffects(sim, ch.effects || {}, {});
  if (ch.delayedEffects && ch.delayedEffects.effects) {
    const p = typeof ch.delayedEffects.riskChance === 'number' ? ch.delayedEffects.riskChance : 1;
    const evFx = {};
    for (const k of Object.keys(ch.delayedEffects.effects)) {
      evFx[k] = Math.round(ch.delayedEffects.effects[k] * p);
    }
    sim.delayedQueue.push({
      turnsLeft: Number(ch.delayedEffects.delayTurns) || 2,
      reason: ch.delayedEffects.reason || 'EV Risk',
      effects: evFx
    });
  }
  sim.cardIndex += 1;
}

function evalLookahead(st, depth) {
  if (SimCore.checkCollapse(st)) return -1000;
  const next = SimCore.getNextPhase(st);
  if (next.phase !== 'card' || depth <= 0) {
    const sim = cloneState(st);
    for (const d of sim.delayedQueue) {
      SimCore.applyEffects(sim, d.effects, {});
    }
    if (SimCore.checkCollapse(sim)) return -500;
    return minMargin(sim) * 4 + (sim.vault + sim.builders + sim.trust - sim.overhead) * 0.25;
  }
  const choices = getChoiceList(next.card);
  let best = -Infinity;
  for (const ch of choices) {
    const sim = cloneState(st);
    applyChoiceExpectedValue(sim, next.card, ch);
    const v = evalLookahead(sim, depth - 1);
    if (v > best) best = v;
  }
  return best;
}

function scoreSingleChoice(st, ch, name) {
  const fx = (ch && ch.effects) || {};
  const v = st.vault + (fx.vault || 0);
  const b = st.builders + (fx.builders || 0);
  const o = st.overhead + (fx.overhead || 0);
  const t = st.trust + (fx.trust || 0);
  if (name === 'GreedyTotal') return v + b + (100 - o) + t;
  if (name === 'VaultFirst') return v * 3 + t - o;
  if (name === 'BuildersFirst') return b * 3 + v;
  if (name === 'CautiousWeakest') return Math.min(v, b, 100 - o, t);
  return 0;
}

function runSingleGame(preset, roleId, seedStr, strategyName, rng) {
  const st = SimCore.createRunState({ preset, roleId, seedStr }, Deck);
  let guard = 0;
  while (guard < 40) {
    guard += 1;
    const next = SimCore.getNextPhase(st);
    if (next.phase === 'verdict') {
      return SimCore.computeVerdict(st, next.isCollapse, next.collapseReason);
    }
    if (next.phase === 'proposal') {
      let propCfg;
      if (strategyName === 'Random' || strategyName === 'TrapSkipper') {
        propCfg = PROPOSAL_COMBOS[Math.floor(rng() * PROPOSAL_COMBOS.length)];
      } else if (strategyName === 'Planner') {
        propCfg = pickBestProposal(preset, st);
      } else {
        propCfg = { title: '1.5% LMS Core Stewardship Budget', size: 'medium', structure: 'escrow', guardrails: 'rti-clawback' };
      }
      const res = Terminal.evaluateProposal(preset, propCfg, st);
      SimCore.applyProposalResult(st, res);
    } else if (next.phase === 'minigame') {
      SimCore.applyMiniGameOutcome(st, { vaultDelta: 0, buildersDelta: 0, overheadDelta: 0, trustDelta: 0 });
      if (next.gameId === 'vault_defense') SimCore.loadActCards(st, 2, Deck);
      else if (next.gameId === 'rti_radar') SimCore.loadActCards(st, 3, Deck);
      else st.act3MiniDone = true;
    } else if (next.phase === 'card') {
      const card = next.card;
      const choices = getChoiceList(card);
      let chosen = choices[0];
      if (strategyName === 'AlwaysLeft') {
        chosen = choices[0];
      } else if (strategyName === 'AlwaysRight') {
        chosen = choices[choices.length - 1];
      } else if (strategyName === 'Random') {
        chosen = choices[Math.floor(rng() * choices.length)];
      } else if (strategyName === 'TrapSkipper') {
        const safe = choices.filter((c) => !c.delayedEffects);
        const pool = safe.length ? safe : choices;
        chosen = pool[Math.floor(rng() * pool.length)];
      } else if (strategyName === 'Planner') {
        let bestVal = -Infinity;
        for (const ch of choices) {
          const sim = cloneState(st);
          applyChoiceExpectedValue(sim, card, ch);
          const val = evalLookahead(sim, 1);
          if (val > bestVal) {
            bestVal = val;
            chosen = ch;
          }
        }
      } else {
        let bestVal = -Infinity;
        for (const ch of choices) {
          const val = scoreSingleChoice(st, ch, strategyName);
          if (val > bestVal) {
            bestVal = val;
            chosen = ch;
          }
        }
      }
      SimCore.applyCardChoice(st, card, chosen, {});
    }
  }
  return SimCore.computeVerdict(st, false, '');
}

console.log('\n=== PROPOSAL TERMINAL BREAKDOWN (36 combos per chain) ===');
for (const preset of DATA.presets) {
  let passCount = 0;
  let yesNoSplit = 0;
  let yesAbstainSplit = 0;
  for (const cfg of PROPOSAL_COMBOS) {
    const st = SimCore.createRunState({ preset, roleId: 'delegate', seedStr: 'audit-' + preset.id }, Deck);
    const res = Terminal.evaluateProposal(preset, cfg, st);
    if (res.passed) passCount += 1;
    const reg = res.blocResults.filter((r) => !r.isConstitutionalGate);
    const hasYes = reg.some((r) => r.vote === 'YES');
    const hasNo = reg.some((r) => r.vote === 'NO');
    const hasAbs = reg.some((r) => r.vote === 'ABSTAIN');
    if (hasYes && hasNo) yesNoSplit += 1;
    if (hasYes && hasAbs) yesAbstainSplit += 1;
  }
  console.log(
    `  ${preset.id.padEnd(12)} | Pass: ${String(passCount).padStart(2)}/36 | YES vs NO: ${String(yesNoSplit).padStart(2)}/36 | YES vs ABSTAIN: ${String(yesAbstainSplit).padStart(2)}/36`
  );
}

const GATES = [
  { name: 'AlwaysLeft', min: 0, max: 32, maxChain: 50 },
  { name: 'AlwaysRight', min: 0, max: 32, maxChain: 50 },
  { name: 'Random', min: 25, max: 45 },
  { name: 'GreedyTotal', min: 30, max: 60 },
  { name: 'VaultFirst', min: 30, max: 60 },
  { name: 'BuildersFirst', min: 20, max: 60 },
  { name: 'TrapSkipper', min: 45, max: 70 },
  { name: 'CautiousWeakest', min: 50, max: 72 },
  { name: 'Planner', min: 75, max: 95 }
];

let prngSeed = useTrain ? 424242 : 987654;
function rng() {
  prngSeed = (prngSeed * 1664525 + 1013904223) % 4294967296;
  return prngSeed / 4294967296;
}

console.log(`\n=== BALANCE AUDIT (${useTrain ? 'TRAIN' : 'HELD-OUT TEST'} SEEDS: ${seedPrefix}0..${seedPrefix}${SEEDS_PER_PAIR - 1}, 9,000 runs/bot) ===`);
let allPass = true;

for (const g of GATES) {
  let total = 0;
  let survived = 0;
  let critical = 0;
  let collapsed = 0;
  const byChain = {};
  const byRole = {};

  for (const preset of DATA.presets) {
    byChain[preset.id] = { total: 0, survived: 0 };
    for (const roleId of ['holder', 'delegate', 'foundation']) {
      if (!byRole[roleId]) byRole[roleId] = { total: 0, survived: 0 };
      for (let i = 0; i < SEEDS_PER_PAIR; i++) {
        const res = runSingleGame(preset, roleId, seedPrefix + i, g.name, rng);
        total += 1;
        byChain[preset.id].total += 1;
        byRole[roleId].total += 1;
        if (res.runwayStatus === 'Survived') {
          survived += 1;
          byChain[preset.id].survived += 1;
          byRole[roleId].survived += 1;
        } else if (res.runwayStatus === 'Critical') {
          critical += 1;
        } else {
          collapsed += 1;
        }
      }
    }
  }

  const sPct = ((survived / total) * 100).toFixed(1);
  const cPct = ((critical / total) * 100).toFixed(1);
  const xPct = ((collapsed / total) * 100).toFixed(1);
  let pass = Number(sPct) >= g.min && Number(sPct) <= g.max;

  const chainSummary = Object.keys(byChain).map((cid) => {
    const cp = ((byChain[cid].survived / byChain[cid].total) * 100).toFixed(0);
    if (g.maxChain && Number(cp) > g.maxChain) pass = false;
    return `${cid}:${cp}%`;
  }).join(' ');

  const roleSummary = Object.keys(byRole).map((rid) => {
    return `${rid}:${((byRole[rid].survived / byRole[rid].total) * 100).toFixed(0)}%`;
  }).join(' ');

  if (!pass) allPass = false;

  console.log(
    `  ${g.name.padEnd(16)} | Survived: ${sPct.padStart(5)}% | Crit: ${cPct.padStart(5)}% | Coll: ${xPct.padStart(5)}% | Target: ${g.min}-${g.max}% | ${pass ? 'PASS' : 'FAIL'}`
  );
  console.log(`    Chains: ${chainSummary} | Roles: ${roleSummary}`);
}

process.exit(allPass ? 0 : 1);
