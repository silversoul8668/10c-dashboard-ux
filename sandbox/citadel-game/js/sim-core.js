(function (global) {
  'use strict';

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function hashString(str) {
    var h = 2166136261;
    var s = String(str || 'citadel-10c');
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function rollRisk(seedStr, cardId, stamp, chance) {
    if (typeof chance !== 'number' || chance >= 1) return true;
    if (chance <= 0) return false;
    var h = hashString(String(seedStr || '') + ':' + String(cardId || '') + ':' + String(stamp || ''));
    var unit = (h % 10000) / 10000;
    return unit < chance;
  }

  function getRoleTitle(preset, roleId) {
    if (!preset || !Array.isArray(preset.roles)) return roleId;
    for (var i = 0; i < preset.roles.length; i++) {
      if (preset.roles[i].id === roleId) return preset.roles[i].title;
    }
    return preset.roles[0] ? preset.roles[0].title : roleId;
  }

  function loadActCards(state, actNum, deckModule) {
    state.act = actNum;
    state.cardIndex = 0;
    state.weather = actNum === 3 ? 'storm' : 'clear';
    if (actNum === 3 && !state.act3MacroApplied) {
      state.act3MacroApplied = true;
      var stormRoll = (hashString(String(state.seedStr || '') + ':act3-storm') % 100) / 100;
      var stormSeverity = 'Mild';
      var stormDeltas;
      if (stormRoll < 0.34) {
        stormSeverity = 'Severe';
        // Severe Bear Storm tail shock (~34% of seeds) so even 2-step planning faces real macro risk
        stormDeltas = applyEffectsRaw(state, { vault: -56, builders: -26, trust: -26, overhead: 24 }, {});
      } else if (stormRoll < 0.53) {
        stormSeverity = 'Standard';
        // Standard Bear Storm headwind
        stormDeltas = applyEffectsRaw(state, { vault: -28, builders: -12, trust: -12, overhead: 10 }, {});
      } else {
        stormDeltas = applyEffectsRaw(state, { vault: -10, builders: -4, trust: -4, overhead: 4 }, {});
      }
      state.lastStorm = { severity: stormSeverity, deltas: stormDeltas };
    }
    var cards = deckModule.getActCards(actNum, state.preset, state.roleId, {
      boundedCalendar: state.boundedCalendar,
      fatigue: state.fatigue,
      seedStr: state.seedStr
    });
    if (state.mode !== 'daily' && state.mode !== 'challenge' && Array.isArray(state.customCards) && state.customCards.length) {
      var actCustom = state.customCards.filter(function (c) {
        return Number(c.act) === Number(actNum);
      });
      if (actCustom.length) {
        cards = [cards[0]].concat(actCustom).concat(cards.slice(1));
      }
    }
    state.actCards = cards;
    return state.actCards;
  }

  function makeFallbackSeed() {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var out = 'RUN-';
    for (var i = 0; i < 6; i++) {
      out += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return out;
  }

  function createRunState(cfg, deckModule) {
    var opts = cfg || {};
    var preset = opts.preset;
    var roleId = opts.roleId || 'holder';
    var s0 = (preset && preset.startState) || {
      vault: 60,
      builders: 56,
      overhead: 52,
      trust: 56,
      fatigue: 40
    };
    var state = {
      preset: preset,
      presetId: preset ? preset.id : 'generic-dao',
      roleId: roleId,
      tag: opts.tag || 'Guest Steward',
      mode: opts.mode || (opts.dailyLabel ? 'daily' : 'standard'),
      seedStr: opts.seedStr || (deckModule && deckModule.generateRunSeed ? deckModule.generateRunSeed() : makeFallbackSeed()),
      dailyLabel: opts.dailyLabel || '',
      careerArc: [getRoleTitle(preset, roleId)],
      act: 1,
      cardIndex: 0,
      actCards: [],
      quarter: 'Q1 2027',
      vault: s0.vault,
      builders: s0.builders,
      overhead: s0.overhead,
      trust: s0.trust,
      fatigue: s0.fatigue,
      boundedCalendar: false,
      weather: 'clear',
      lmsActive: false,
      escrowShieldActive: false,
      securityOverrideUsed: false,
      terminalDone: false,
      passedProposal: null,
      act3MiniDone: false,
      delayedQueue: [],
      boomerangsFired: {},
      lastBoomerangs: [],
      lastDeltas: { vault: 0, builders: 0, overhead: 0, trust: 0 },
      emojiHistory: [],
      forensics: { bestPositive: null, worstShock: null },
      blocFlags: { lmsActive: false, rtiScandal: false, escrowLocked: false, builderBacklash: false },
      customCards: Array.isArray(opts.customCards) ? opts.customCards : []
    };
    if (deckModule) {
      loadActCards(state, 1, deckModule);
    }
    return state;
  }

  function applyEffectsRaw(state, effects, opts) {
    var prev = { vault: state.vault, builders: state.builders, overhead: state.overhead, trust: state.trust };
    var vaultDelta = Number(effects.vault) || 0;
    var useShield = Boolean((opts && opts.shieldActive) || state.escrowShieldActive);
    if (useShield && vaultDelta < 0) {
      vaultDelta = Math.ceil(vaultDelta / 2);
      state.escrowShieldActive = false;
    }
    state.vault = clamp(state.vault + vaultDelta, 0, 100);
    state.builders = clamp(state.builders + (Number(effects.builders) || 0), 0, 100);
    state.overhead = clamp(state.overhead + (Number(effects.overhead) || 0), 0, 100);
    state.trust = clamp(state.trust + (Number(effects.trust) || 0), 0, 100);
    if (typeof effects.fatigue === 'number') {
      state.fatigue = clamp(state.fatigue + effects.fatigue, 0, 100);
    }
    return {
      vault: state.vault - prev.vault,
      builders: state.builders - prev.builders,
      overhead: state.overhead - prev.overhead,
      trust: state.trust - prev.trust
    };
  }

  function mergeDeltas(acc, d) {
    acc.vault += d.vault;
    acc.builders += d.builders;
    acc.overhead += d.overhead;
    acc.trust += d.trust;
  }

  function applyEffects(state, effects, opts) {
    if (!state || !effects) return state;
    state.lastDeltas = applyEffectsRaw(state, effects, opts);
    return state;
  }

  function processDelayedAndBoomerangs(state, deltaAcc) {
    state.lastBoomerangs = [];

    for (var i = state.delayedQueue.length - 1; i >= 0; i--) {
      var item = state.delayedQueue[i];
      item.turnsLeft -= 1;
      if (item.turnsLeft <= 0) {
        var dd = applyEffectsRaw(state, item.effects, {});
        if (deltaAcc) mergeDeltas(deltaAcc, dd);
        state.lastBoomerangs.push(item.reason);
        recordWorstShock(state, item.sourceQuarter || state.quarter, item.reason, dd);
        if (String(item.reason || '').indexOf('RTI') !== -1) {
          state.blocFlags.rtiScandal = true;
        }
        state.delayedQueue.splice(i, 1);
      }
    }

    if (state.builders < 35 && !state.boomerangsFired.devExodus) {
      state.boomerangsFired.devExodus = true;
      var d1 = applyEffectsRaw(state, { builders: -10, trust: -10 }, {});
      if (deltaAcc) mergeDeltas(deltaAcc, d1);
      state.lastBoomerangs.push('Core Dev Exodus (Builders < 35%)');
      recordWorstShock(state, state.quarter, 'Core Dev Exodus', d1);
    }
    if (state.overhead > 72 && !state.boomerangsFired.whistleLeak) {
      state.boomerangsFired.whistleLeak = true;
      var d2 = applyEffectsRaw(state, { trust: -12, overhead: 6 }, {});
      if (deltaAcc) mergeDeltas(deltaAcc, d2);
      state.lastBoomerangs.push('Whistleblower Leak (Overhead > 72%)');
      recordWorstShock(state, state.quarter, 'Whistleblower Leak', d2);
    }
    if (state.fatigue >= 62 && !state.boomerangsFired.whaleSnipe) {
      state.boomerangsFired.whaleSnipe = true;
      var d3 = applyEffectsRaw(state, { vault: -12, trust: -10 }, {});
      if (deltaAcc) mergeDeltas(deltaAcc, d3);
      state.lastBoomerangs.push('Whale Quorum Snipe (Fatigue >= 62%)');
      recordWorstShock(state, state.quarter, 'Whale Quorum Snipe', d3);
    }
  }

  function recordWorstShock(state, quarter, reason, d) {
    if (!state || !state.forensics || !d) return;
    var sev = Math.min(0, d.vault || 0) + Math.min(0, d.builders || 0) + Math.min(0, d.trust || 0) - Math.max(0, d.overhead || 0);
    if (sev >= 0) return;
    if (!state.forensics.worstShock || sev < state.forensics.worstShock.severity) {
      var parts = [];
      if (d.vault < 0) parts.push(d.vault + ' Vault');
      if (d.builders < 0) parts.push(d.builders + ' Builders');
      if (d.trust < 0) parts.push(d.trust + ' Trust');
      if (d.overhead > 0) parts.push('+' + d.overhead + ' Overhead');
      state.forensics.worstShock = {
        quarter: quarter || state.quarter,
        reason: reason,
        severity: sev,
        deltaLabel: parts.slice(0, 2).join(', ')
      };
    }
  }

  function recordBestPositive(state, quarter, headline, stamp, d, hasTrap) {
    if (!state || !state.forensics || !d || hasTrap) return;
    var net = (d.vault || 0) + (d.builders || 0) + (d.trust || 0) - (d.overhead || 0);
    if (net <= 0) return;
    if (!state.forensics.bestPositive || net > state.forensics.bestPositive.net) {
      state.forensics.bestPositive = {
        quarter: quarter || state.quarter,
        headline: headline || '',
        stamp: stamp || '',
        net: net
      };
    }
  }

  function previewCardRisk(state, card) {
    if (!state || !card) return { hasRisk: false, willTrigger: false, summary: 'No delayed risk detected.' };
    if (Array.isArray(state.delayedQueue)) {
      for (var q = 0; q < state.delayedQueue.length; q++) {
        state.delayedQueue[q].known = true;
      }
    }
    var choices = Array.isArray(card.choices) ? card.choices : [card.left, card.right];
    var risky = [];
    for (var i = 0; i < choices.length; i++) {
      var ch = choices[i];
      if (ch && ch.delayedEffects && ch.delayedEffects.effects) {
        var triggers = rollRisk(state.seedStr, card.id, ch.stamp, ch.delayedEffects.riskChance);
        risky.push({
          stamp: ch.stamp,
          reason: ch.delayedEffects.reason,
          willTrigger: triggers
        });
      }
    }
    if (!risky.length) {
      return {
        hasRisk: false,
        willTrigger: false,
        summary: card.hasGap ? (card.gapNote || '[G] Missing primary delivery proof.') : 'RTI Ping: No delayed shock on this card.'
      };
    }
    var trig = risky.filter(function (r) { return r.willTrigger; });
    if (trig.length) {
      card._rtiRevealed = true;
      return {
        hasRisk: true,
        willTrigger: true,
        summary: 'RTI Ping: ' + trig[0].stamp + ' WILL trigger ' + trig[0].reason + '!'
      };
    }
    card._rtiRevealed = true;
    return {
      hasRisk: true,
      willTrigger: false,
      summary: 'RTI Ping: ' + risky[0].stamp + ' risk dodged on this seed.'
    };
  }

  function applyCardChoice(state, card, choice, opts) {
    if (!state || !choice) return state;
    if (card && card.quarter) state.quarter = card.quarter;
    if (choice.lmsActive) {
      state.lmsActive = true;
      state.blocFlags.lmsActive = true;
    }
    if (card && card.id === 'act2-rti' && choice.stamp === 'Seal Records') {
      state.blocFlags.rtiScandal = true;
    }
    if (card && (card.id === 'act1-escrow' || card.id === 'act2-hackathon') && (choice.stamp === '25/50/25 Escrow' || choice.stamp === 'Require PLI Proof')) {
      state.blocFlags.escrowLocked = true;
    }
    if (typeof choice.boundedCalendar === 'boolean') {
      state.boundedCalendar = choice.boundedCalendar;
    }
    if (choice.nextRole) {
      state.roleId = choice.nextRole;
      var nextTitle = getRoleTitle(state.preset, choice.nextRole);
      if (state.careerArc[state.careerArc.length - 1] !== nextTitle) {
        state.careerArc.push(nextTitle);
      }
    }

    var acc = { vault: 0, builders: 0, overhead: 0, trust: 0 };
    var imm = applyEffectsRaw(state, choice.effects || {}, opts);
    mergeDeltas(acc, imm);
    var hasNegativeTrap = Boolean(choice.delayedEffects && choice.delayedEffects.effects);
    recordBestPositive(state, card ? card.quarter : state.quarter, card ? card.headline : '', choice.stamp, imm, hasNegativeTrap);
    if (state.act <= 2 && (imm.builders <= -8 || state.builders < 40)) {
      state.blocFlags.builderBacklash = true;
    }

    if (choice.delayedEffects && choice.delayedEffects.effects) {
      var willTrigger = rollRisk(state.seedStr, card ? card.id : '', choice.stamp, choice.delayedEffects.riskChance);
      if (willTrigger) {
        state.delayedQueue.push({
          turnsLeft: Number(choice.delayedEffects.delayTurns) || 2,
          reason: choice.delayedEffects.reason || 'Delayed Governance Shock',
          effects: choice.delayedEffects.effects,
          known: Boolean(card && card._rtiRevealed),
          sourceQuarter: card ? card.quarter : state.quarter
        });
      }
    }

    processDelayedAndBoomerangs(state, acc);
    if (acc.vault <= -10 || acc.trust <= -10 || acc.builders <= -10) {
      recordWorstShock(state, card ? card.quarter : state.quarter, (card ? card.headline : 'Decision') + ' (' + choice.stamp + ')', acc);
    }

    var tier = '🟨';
    if (state.lastBoomerangs.length > 0 || acc.vault <= -10 || acc.trust <= -10 || acc.builders <= -10) {
      tier = '🟥';
    } else if ((acc.vault + acc.builders + acc.trust - acc.overhead) >= 4 && acc.vault >= -2 && acc.trust >= -2 && acc.builders >= -2) {
      tier = '🟩';
    }
    state.emojiHistory.push(tier);

    state.lastDeltas = acc;
    state.cardIndex += 1;
    return state;
  }

  function applySecurityOverride(state) {
    if (!state || state.presetId !== 'arbitrum' || state.act < 2 || state.securityOverrideUsed) return false;
    var card = state.actCards[state.cardIndex];
    if (!card || card.isCrossroads || card.id === 'act3-boss') return false;
    state.securityOverrideUsed = true;
    var acc = { vault: 0, builders: 0, overhead: 0, trust: 0 };
    mergeDeltas(acc, applyEffectsRaw(state, { trust: -10 }, {}));
    processDelayedAndBoomerangs(state, acc);
    state.emojiHistory.push('🟨');
    state.lastDeltas = acc;
    state.cardIndex += 1;
    return true;
  }

  function applySunsetVeto(state) {
    if (!state) return false;
    var card = state.actCards[state.cardIndex];
    if (!card || card.isCrossroads || Array.isArray(card.choices) || card.id === 'act3-boss') {
      return false;
    }
    var acc = { vault: 0, builders: 0, overhead: 0, trust: 0 };
    mergeDeltas(acc, applyEffectsRaw(state, { vault: 10 }, {}));
    // Advance delayed queue by 1 turn so Sunset Veto cannot freeze pending shocks
    processDelayedAndBoomerangs(state, acc);
    state.emojiHistory.push('🟩');
    state.lastDeltas = acc;
    state.cardIndex += 1;
    return true;
  }

  function applyProposalResult(state, result) {
    if (!state || !result) return state;
    state.passedProposal = result;
    state.terminalDone = true;
    var acc = { vault: 0, builders: 0, overhead: 0, trust: 0 };
    mergeDeltas(acc, applyEffectsRaw(state, result.effects || {}, {}));
    if (result.walkoutShock) {
      var wk = applyEffectsRaw(state, result.walkoutShock, {});
      mergeDeltas(acc, wk);
      recordWorstShock(state, result.quarter || 'Q3 2028', 'Service Provider Walkout', wk);
    }
    if (result.delayedEffects && result.delayedEffects.effects) {
      state.delayedQueue.push({
        turnsLeft: Number(result.delayedEffects.delayTurns) || 2,
        reason: result.delayedEffects.reason || 'Proposal Return',
        effects: result.delayedEffects.effects,
        known: true,
        sourceQuarter: result.quarter || 'Q3 2028'
      });
    }
    state.lastDeltas = acc;
    return state;
  }

  function applyMiniGameOutcome(state, outcome) {
    if (!state || !outcome) return state;
    state.lastDeltas = applyEffectsRaw(state, {
      vault: outcome.vaultDelta || 0,
      builders: outcome.buildersDelta || 0,
      overhead: outcome.overheadDelta || 0,
      trust: outcome.trustDelta || 0
    }, {});
    return state;
  }

  function checkCollapse(state) {
    if (!state) return null;
    if (state.vault <= 0) return { collapsed: true, reason: 'Vault Runway Depleted' };
    if (state.trust <= 0) return { collapsed: true, reason: 'Civic Abandonment' };
    if (state.builders <= 0) return { collapsed: true, reason: 'Ghost Chain: Builder Exodus' };
    if (state.overhead >= 95) return { collapsed: true, reason: 'Bureaucratic Capture' };
    return null;
  }

  function getNextPhase(state) {
    var collapse = checkCollapse(state);
    if (collapse) {
      return { phase: 'verdict', isCollapse: true, collapseReason: collapse.reason };
    }

    var currentCard = state.actCards[state.cardIndex];

    if (state.act === 2 && currentCard && currentCard.id === 'crossroads-2' && !state.terminalDone) {
      return { phase: 'proposal', quarter: 'Q3 2028' };
    }

    if (state.act === 3 && currentCard && currentCard.id === 'act3-boss' && !state.act3MiniDone) {
      return { phase: 'minigame', gameId: 'cliff_runner', nextAct: 3 };
    }

    if (state.cardIndex >= state.actCards.length) {
      if (state.act === 1) return { phase: 'minigame', gameId: 'vault_defense', nextAct: 2 };
      if (state.act === 2) return { phase: 'minigame', gameId: 'rti_radar', nextAct: 3 };
      return { phase: 'verdict', isCollapse: false, collapseReason: '' };
    }

    return {
      phase: 'card',
      card: currentCard,
      quarter: currentCard.quarter
    };
  }

  function computeArchetype(state, collapsed) {
    if (collapsed) {
      if (state.vault <= 0) return 'Vault Exhausted';
      if (state.builders <= 0) return 'Ghost Chain';
      if (state.overhead >= 95) return 'Captured Bureaucracy';
      return 'Civic Collapse';
    }
    var foundationTitle = getRoleTitle(state.preset, 'foundation');
    var arc = state.careerArc || [];
    var hadFoundation = arc.indexOf(foundationTitle) !== -1;
    if (hadFoundation && state.roleId === 'holder') {
      return 'The Whistleblower';
    }
    if (state.overhead <= 30 && state.vault >= 65) return 'The Lean Architect';
    if (state.vault >= 75 && state.builders < 45) return 'The Iron Hawk';
    if (state.builders >= 75 && state.vault < 45) return 'The Builder Patron';
    if (state.passedProposal && state.passedProposal.passed && state.trust >= 70) return 'The Consensus Broker';
    return 'Citadel Survivor';
  }

  function buildCausalRoast(state, collapsed, collapseReason, archetype) {
    var f = state.forensics || {};
    if (collapsed) {
      if (f.worstShock) {
        return 'Collapsed ' + state.quarter + ': ' + f.worstShock.reason + ' (' + f.worstShock.deltaLabel + ') broke the Citadel.';
      }
      return 'Collapsed ' + state.quarter + ': ' + (collapseReason || 'Treasury discipline failed.');
    }
    if (f.bestPositive && f.bestPositive.stamp) {
      return 'Survived as ' + archetype + ': ' + f.bestPositive.stamp + ' in ' + f.bestPositive.quarter + ' anchored the 2029 cliff.';
    }
    return 'Survived as ' + archetype + ' through the 2029\u20132030 bear storm.';
  }

  function computeVerdict(state, isCollapse, collapseReason) {
    var collapsed = Boolean(isCollapse || checkCollapse(state));
    var runwayStatus = collapsed
      ? 'Collapsed'
      : (state.vault < 35 || state.trust < 35 || state.builders < 30 || state.overhead > 75)
        ? 'Critical'
        : 'Survived';
    var archetype = computeArchetype(state, collapsed);

    return {
      presetId: state.presetId,
      chainId: state.presetId,
      chainName: state.preset ? state.preset.name : 'Generic DAO',
      roleId: state.roleId,
      tag: state.tag,
      mode: state.mode,
      seedStr: state.seedStr,
      dailyLabel: state.dailyLabel || '',
      archetype: archetype,
      causalRoast: buildCausalRoast(state, collapsed, collapseReason, archetype),
      emojiGrid: (state.emojiHistory || []).join(''),
      forensics: state.forensics,
      blocFlags: state.blocFlags,
      careerArc: state.careerArc.slice(),
      passedProposal: state.passedProposal,
      runwayStatus: runwayStatus,
      isCollapse: collapsed,
      collapseReason: collapseReason || '',
      vault: state.vault,
      builders: state.builders,
      overhead: state.overhead,
      trust: state.trust,
      fatigue: state.fatigue,
      boundedCalendar: state.boundedCalendar,
      phase: 'verdict'
    };
  }

  global.CitadelSimCore = {
    createRunState: createRunState,
    loadActCards: loadActCards,
    applyEffects: applyEffects,
    applyCardChoice: applyCardChoice,
    applySunsetVeto: applySunsetVeto,
    applySecurityOverride: applySecurityOverride,
    applyProposalResult: applyProposalResult,
    applyMiniGameOutcome: applyMiniGameOutcome,
    previewCardRisk: previewCardRisk,
    checkCollapse: checkCollapse,
    getNextPhase: getNextPhase,
    computeVerdict: computeVerdict
  };
})(window);
