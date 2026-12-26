(function (global) {
  'use strict';

  function getDeps() {
    return {
      DATA: global.CITADEL_DATA,
      Deck: global.CitadelDeck,
      SimCore: global.CitadelSimCore,
      Terminal: global.CitadelProposalTerminal,
      Leaderboard: global.CitadelLeaderboard
    };
  }

  var sim = null;
  var currentPhase = null;

  function getPreset(DATA, chainId) {
    for (var i = 0; i < DATA.presets.length; i++) {
      if (DATA.presets[i].id === chainId) return DATA.presets[i];
    }
    return DATA.presets[0];
  }

  function refreshPhase() {
    var deps = getDeps();
    currentPhase = deps.SimCore.getNextPhase(sim);
    if (currentPhase.quarter) {
      sim.quarter = currentPhase.quarter;
    }
    return currentPhase;
  }

  var CitadelAgentAPI = {
    start: function (cfg) {
      var deps = getDeps();
      var opts = cfg || {};
      var preset = getPreset(deps.DATA, opts.chainId || deps.DATA.defaultPresetId);
      sim = deps.SimCore.createRunState({
        preset: preset,
        roleId: opts.roleId || 'holder',
        tag: opts.tag || '[AGENT] Strategist',
        mode: opts.mode || (opts.dailyLabel ? 'daily' : 'standard'),
        seedStr: opts.seedStr,
        dailyLabel: opts.dailyLabel,
        customCards: opts.customCards || []
      }, deps.Deck);
      refreshPhase();
      return this.getState();
    },

    getState: function () {
      if (!sim) return null;
      var deps = getDeps();
      if (!currentPhase) refreshPhase();
      if (currentPhase.phase === 'verdict') {
        return deps.SimCore.computeVerdict(sim, currentPhase.isCollapse, currentPhase.collapseReason);
      }
      return {
        chainId: sim.presetId,
        chainName: sim.preset.name,
        roleId: sim.roleId,
        quarter: sim.quarter,
        act: sim.act,
        phase: currentPhase.phase,
        vault: sim.vault,
        builders: sim.builders,
        overhead: sim.overhead,
        trust: sim.trust,
        fatigue: sim.fatigue,
        boundedCalendar: sim.boundedCalendar,
        careerArc: sim.careerArc.slice(),
        passedProposal: sim.passedProposal,
        currentCard: currentPhase.phase === 'card' ? currentPhase.card : null
      };
    },

    choose: function (optionIndexOrSide) {
      if (!sim || !currentPhase || currentPhase.phase !== 'card') return this.getState();
      var deps = getDeps();
      var card = currentPhase.card;
      var choice = null;
      if (Array.isArray(card.choices)) {
        var idx = typeof optionIndexOrSide === 'number'
          ? Math.max(0, Math.min(card.choices.length - 1, optionIndexOrSide))
          : 0;
        choice = card.choices[idx];
      } else {
        choice = (optionIndexOrSide === 'left' || optionIndexOrSide === 0) ? card.left : card.right;
      }
      deps.SimCore.applyCardChoice(sim, card, choice, {});
      refreshPhase();
      return this.getState();
    },

    submitProposal: function (proposalCfg) {
      if (!sim || !currentPhase || currentPhase.phase !== 'proposal') return this.getState();
      var deps = getDeps();
      var res = deps.Terminal.evaluateProposal(sim.preset, proposalCfg || {
        title: '1.5% LMS Core Stewardship Budget',
        size: 'medium',
        structure: 'escrow',
        guardrails: 'rti-clawback'
      }, sim);
      deps.SimCore.applyProposalResult(sim, res);
      refreshPhase();
      return this.getState();
    },

    autoResolveMiniGame: function () {
      if (!sim || !currentPhase || currentPhase.phase !== 'minigame') return this.getState();
      var deps = getDeps();
      var gameId = currentPhase.gameId;

      if (gameId === 'vault_defense') {
        deps.SimCore.applyMiniGameOutcome(sim, { vaultDelta: 0, buildersDelta: 0, overheadDelta: 0, trustDelta: 0 });
        deps.SimCore.loadActCards(sim, 2, deps.Deck);
      } else if (gameId === 'rti_radar') {
        deps.SimCore.applyMiniGameOutcome(sim, { vaultDelta: 0, buildersDelta: 0, overheadDelta: 0, trustDelta: 0 });
        deps.SimCore.loadActCards(sim, 3, deps.Deck);
      } else {
        deps.SimCore.applyMiniGameOutcome(sim, { vaultDelta: 0, buildersDelta: 0, overheadDelta: 0, trustDelta: 0 });
        sim.act3MiniDone = true;
      }
      refreshPhase();
      return this.getState();
    },

    runStrategy: function (strategyFn, config) {
      var deps = getDeps();
      this.start(config || {});
      var guard = 0;

      while (currentPhase.phase !== 'verdict' && guard < 40) {
        guard += 1;
        if (currentPhase.phase === 'card') {
          var choice = typeof strategyFn === 'function' ? strategyFn(this.getState()) : 'right';
          this.choose(choice);
        } else if (currentPhase.phase === 'proposal') {
          var prop = typeof strategyFn === 'function' ? strategyFn(this.getState()) : null;
          this.submitProposal(prop && prop.title ? prop : {
            title: '1.5% LMS Core Stewardship Budget',
            size: 'medium',
            structure: 'escrow',
            guardrails: 'rti-clawback'
          });
        } else if (currentPhase.phase === 'minigame') {
          this.autoResolveMiniGame();
        }
      }

      var verdict = this.getState();
      if (deps.Leaderboard) {
        deps.Leaderboard.recordRun({
          chainName: verdict.chainName,
          tag: sim.tag,
          dailyLabel: verdict.dailyLabel || '',
          archetype: verdict.archetype || '',
          careerArc: verdict.careerArc,
          proposalTitle: verdict.passedProposal ? verdict.passedProposal.title : 'None',
          proposalPassed: Boolean(verdict.passedProposal && verdict.passedProposal.passed),
          runwayStatus: verdict.runwayStatus,
          vault: verdict.vault,
          trust: verdict.trust,
          isAgent: true
        });
      }
      return verdict;
    },

    runEra2: function (opts) {
      var Era2 = global.CitadelEra2;
      if (!Era2 || typeof Era2.simulate !== 'function') {
        throw new Error('CitadelEra2 engine is not loaded');
      }
      var cfg = opts || {};
      var era1Verdict = cfg.era1Verdict;
      if (!era1Verdict) {
        era1Verdict = this.runStrategy(function (st) {
          if (st.phase === 'card') return st.currentCard && st.currentCard.choices ? 1 : 'right';
          return { title: '1.5% LMS Core Stewardship Budget', size: 'medium', structure: 'escrow', guardrails: 'rti-clawback' };
        }, { chainId: cfg.presetId || 'generic-dao', roleId: cfg.roleId || 'holder', seedStr: cfg.seedStr || 'ERA2-AGENT' });
      }
      return Era2.simulate({
        era1Verdict: era1Verdict,
        presetId: cfg.presetId || era1Verdict.presetId,
        roleId: cfg.roleId || era1Verdict.roleId,
        seedStr: cfg.seedStr || era1Verdict.seedStr,
        era2Config: cfg.era2Config,
        serviceTariffPct: cfg.serviceTariffPct
      });
    }
  };

  global.CitadelAgentAPI = CitadelAgentAPI;
})(window);
