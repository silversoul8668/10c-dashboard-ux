(function (global) {
  'use strict';

  var YEARS = [2031, 2032, 2033, 2034, 2035, 2036, 2037];

  var SHOCKS = {
    2031: {
      id: 'emission_cliff',
      year: 2031,
      name: 'Emission Cliff',
      desc: 'Native token emissions drop sharply; protocol must fund operations from Earned Service Revenue (not Recycled Capital).'
    },
    2032: {
      id: 'whale_capture',
      year: 2032,
      name: 'Whale / Flash-Loan Capture',
      desc: 'Concentrated capital attempts governance capture via borrowed voting power.'
    },
    2033: {
      id: 'thin_liquidity_spoofing',
      year: 2033,
      name: 'Thin-Liquidity Spoofing',
      desc: 'Adversaries manipulate low-liquidity prediction markets to distort proposal pricing.'
    },
    2035: {
      id: 'bridge_cartel_drain',
      year: 2035,
      name: 'Bridge / Cartel Drain',
      desc: 'Coordinated cross-domain exploit and cartel extraction hits treasury reserves.'
    },
    2037: {
      id: 'prolonged_sabotage',
      year: 2037,
      name: 'Prolonged Sabotage Stress',
      desc: 'Sustained governance griefing and civic legitimacy attack tests constitutional resilience.'
    }
  };

  var DEFAULT_CONFIG = {
    futarchyMode: 'commercial_only',
    identityMode: 'token_weighted',
    highCourtMode: 'off',
    honorsProtestMode: 'off'
  };

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, Math.round(val)));
  }

  function hashSeed(str) {
    var s = String(str || 'citadel-era2');
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function createRng(seedStr) {
    var state = hashSeed(seedStr) || 1;
    return function () {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function normalizeConfig(cfg) {
    var c = cfg || {};
    var futarchy = (c.futarchyMode === 'off' || c.futarchyMode === 'commercial_only' || c.futarchyMode === 'all_proposals')
      ? c.futarchyMode
      : DEFAULT_CONFIG.futarchyMode;
    var identity = (c.identityMode === 'token_weighted' || c.identityMode === 'soulbound_citizen')
      ? c.identityMode
      : DEFAULT_CONFIG.identityMode;
    var highCourt = (c.highCourtMode === 'off' || c.highCourtMode === 'dual_bench_court')
      ? c.highCourtMode
      : DEFAULT_CONFIG.highCourtMode;
    var honorsProtest = (c.honorsProtestMode === 'off' || c.honorsProtestMode === 'sbt_honors_protest')
      ? c.honorsProtestMode
      : DEFAULT_CONFIG.honorsProtestMode;
    return {
      futarchyMode: futarchy,
      identityMode: identity,
      highCourtMode: highCourt,
      honorsProtestMode: honorsProtest
    };
  }

  function getPresetModifier(presetId) {
    if (presetId === 'cardano') return { emissionBase: 21, feeMult: 0.96, overheadBias: 0 };
    if (presetId === 'arbitrum') return { emissionBase: 19, feeMult: 1.08, overheadBias: 1 };
    if (presetId === 'optimism') return { emissionBase: 20, feeMult: 1.04, overheadBias: 1 };
    if (presetId === 'polkadot') return { emissionBase: 23, feeMult: 0.94, overheadBias: 1 };
    if (presetId === 'aave') return { emissionBase: 17, feeMult: 1.14, overheadBias: -1 };
    return { emissionBase: 20, feeMult: 1.0, overheadBias: 0 };
  }

  function simulate(params) {
    var opts = params || {};
    var v1 = opts.era1Verdict || {};
    var presetId = opts.presetId || v1.presetId || 'generic-dao';
    var roleId = opts.roleId || v1.roleId || 'holder';
    var seedStr = opts.seedStr || v1.seedStr || 'ERA2-DEFAULT';
    var config = normalizeConfig(opts.era2Config);
    var tariff = typeof opts.serviceTariffPct === 'number'
      ? Math.max(0, Math.min(30, Math.round(opts.serviceTariffPct)))
      : 12;

    var rng = createRng(seedStr + ':' + presetId + ':' + roleId);
    var pMod = getPresetModifier(presetId);

    var vault = clamp(typeof v1.vault === 'number' ? v1.vault : 60, 10, 100);
    var builders = clamp(typeof v1.builders === 'number' ? v1.builders : 56, 10, 100);
    var overhead = clamp(typeof v1.overhead === 'number' ? v1.overhead : 42, 5, 95);
    var trust = clamp(typeof v1.trust === 'number' ? v1.trust : 58, 10, 100);

    var startVault = vault;
    var builderFlight = tariff > 18;
    var goodhartLaw = config.futarchyMode === 'all_proposals';

    // One-time institutional overhead adjustments for active Era 2 modules
    if (config.identityMode === 'soulbound_citizen') overhead = clamp(overhead + 2, 0, 100);
    if (config.highCourtMode === 'dual_bench_court') overhead = clamp(overhead + 3, 0, 100);
    if (config.honorsProtestMode === 'sbt_honors_protest') overhead = clamp(overhead + 1, 0, 100);

    var years = [];
    var shocksLog = [];
    var totalEmission = 0;
    var totalEarned = 0;
    var totalPubGoodsShare = 0;
    var collapsedYear = null;

    for (var i = 0; i < YEARS.length; i++) {
      var year = YEARS[i];
      var jitter = Math.round((rng() - 0.5) * 2);

      // Decaying native emissions (exponential decay after 2031 cliff)
      var emissionInflow = Math.max(3, Math.round(pMod.emissionBase * Math.pow(0.74, i)));

      // Earned Service & Fee Revenue (distinct from Recycled Capital)
      var futarchyFeeBoost = config.futarchyMode === 'commercial_only'
        ? 1.22
        : (config.futarchyMode === 'all_proposals' ? 1.18 : 1.0);
      var rawEarned = (builders * 0.24) * (0.45 + tariff / 22) * pMod.feeMult * futarchyFeeBoost;
      var earnedRevenue = Math.max(2, Math.round(rawEarned));

      // Public-goods / builders allocation share (%)
      var publicGoodsSharePct = 36;
      if (config.futarchyMode === 'commercial_only') {
        publicGoodsSharePct = 44;
      } else if (config.futarchyMode === 'all_proposals') {
        // Goodhart's Law: metric-chasing crowds out non-commercial public goods
        publicGoodsSharePct = 24;
      }
      if (config.honorsProtestMode === 'sbt_honors_protest') {
        publicGoodsSharePct += 4;
      }
      publicGoodsSharePct = clamp(publicGoodsSharePct + jitter, 10, 65);

      // Baseline annual drift: revenue vs overhead burn
      var burnPressure = Math.round(overhead * 0.22) + pMod.overheadBias;
      var netVaultDrift = Math.round((emissionInflow + earnedRevenue) * 0.36) - burnPressure;
      var buildersDrift = config.futarchyMode === 'commercial_only' ? 2 : (config.futarchyMode === 'all_proposals' ? -3 : 0);
      var trustDrift = config.honorsProtestMode === 'sbt_honors_protest' ? 2 : 0;

      // Builder Flight above 18% service tariff
      if (builderFlight) {
        var flightDrain = Math.max(2, Math.round((tariff - 18) * 0.65));
        buildersDrift -= flightDrain;
        earnedRevenue = Math.max(2, Math.round(earnedRevenue * 0.88));
      }

      vault += netVaultDrift;
      builders += buildersDrift;
      trust += trustDrift;

      // Apply 5 annual macro shocks
      var shock = SHOCKS[year] || null;
      var shockMitigated = false;
      var shockSummary = 'Steady-state governance & revenue consolidation.';

      if (year === 2031) {
        // 2031 Emission Cliff
        var cliffHit = earnedRevenue >= 14 ? -4 : -10;
        vault += cliffHit;
        if (config.futarchyMode === 'commercial_only') {
          trust += 2;
          shockMitigated = true;
          shockSummary = 'Commercial-only Futarchy cushioned Emission Cliff via fee routing (' + cliffHit + ' Vault).';
        } else {
          shockSummary = 'Emission Cliff compressed runway (' + cliffHit + ' Vault); Earned Service Revenue must scale.';
        }
      } else if (year === 2032) {
        // 2032 Whale / Flash-Loan Capture
        if (config.identityMode === 'soulbound_citizen') {
          vault -= 2;
          trust -= 1;
          shockMitigated = true;
          shockSummary = '25-month Residency + 90-day Lazy Whale Penalty neutralized Whale/Flash-Loan Capture (-2 Vault, -1 Trust).';
        } else {
          vault -= 18;
          trust -= 15;
          shockSummary = 'Token-weighted voting suffered Whale/Flash-Loan Capture (-18 Vault, -15 Trust).';
        }
      } else if (year === 2033) {
        // 2033 Thin-Liquidity Spoofing
        if (config.futarchyMode === 'all_proposals') {
          vault -= 12;
          trust -= 10;
          builders -= 4;
          shockSummary = "All-proposals Futarchy suffered Thin-Liquidity Spoofing & Goodhart's Law (-12 Vault, -10 Trust, -4 Builders).";
        } else if (config.futarchyMode === 'commercial_only') {
          vault -= 4;
          trust -= 3;
          shockMitigated = true;
          shockSummary = 'Commercial-only market scope contained Thin-Liquidity Spoofing (-4 Vault, -3 Trust).';
        } else {
          shockMitigated = true;
          shockSummary = 'Futarchy off: no prediction-market spoofing surface (-0 Vault).';
        }
      } else if (year === 2035) {
        // 2035 Bridge / Cartel Drain
        var grossDrain = 24;
        if (config.highCourtMode === 'dual_bench_court') {
          var recovered = Math.round(grossDrain * 0.85); // 85% recovered within 7-day redressal deadline
          var netLoss = grossDrain - recovered; // 4
          vault -= netLoss;
          trust -= 3;
          shockMitigated = true;
          shockSummary = 'Dual-Bench High Court + 60d cool-down recovered 85% within 7d redressal (-' + netLoss + ' net Vault, -3 Trust).';
        } else {
          vault -= grossDrain;
          trust -= 14;
          shockSummary = 'No High Court redressal: Bridge/Cartel Drain hit reserves (-24 Vault, -14 Trust).';
        }
      } else if (year === 2037) {
        // 2037 Prolonged Sabotage Stress
        if (config.honorsProtestMode === 'sbt_honors_protest') {
          vault -= 3;
          builders -= 3;
          trust -= 4;
          shockMitigated = true;
          shockSummary = 'Civilian Honors SBTs + Sacrifice-Based Protest absorbed Prolonged Sabotage (-3 Vault, -3 Builders, -4 Trust).';
        } else {
          vault -= 10;
          builders -= 12;
          trust -= 16;
          shockSummary = 'Prolonged Sabotage Stress eroded civic legitimacy (-10 Vault, -12 Builders, -16 Trust).';
        }
      }

      vault = clamp(vault, 0, 100);
      builders = clamp(builders, 0, 100);
      overhead = clamp(overhead, 0, 100);
      trust = clamp(trust, 0, 100);

      totalEmission += emissionInflow;
      totalEarned += earnedRevenue;
      totalPubGoodsShare += publicGoodsSharePct;

      if (!collapsedYear && (vault <= 0 || builders <= 0 || trust <= 0 || overhead >= 100)) {
        collapsedYear = year;
      }

      var rec = {
        year: year,
        vault: vault,
        builders: builders,
        overhead: overhead,
        trust: trust,
        emissionInflow: emissionInflow,
        earnedRevenue: earnedRevenue,
        publicGoodsSharePct: publicGoodsSharePct,
        shockId: shock ? shock.id : null,
        shockName: shock ? shock.name : null,
        shockMitigated: shockMitigated,
        shockSummary: shockSummary,
        builderFlight: builderFlight
      };
      years.push(rec);

      if (shock) {
        shocksLog.push({
          year: year,
          id: shock.id,
          name: shock.name,
          desc: shock.desc,
          mitigated: shockMitigated,
          summary: shockSummary
        });
      }
    }

    var finalStatus = 'Survived';
    if (collapsedYear) {
      finalStatus = 'Collapsed';
    } else if (vault < 25 || builders < 25 || trust < 25 || overhead > 80) {
      finalStatus = 'Critical';
    } else if (vault >= 50 && builders >= 48 && trust >= 48 && overhead <= 62) {
      finalStatus = 'Sovereign';
    }

    var archetype2037 = 'Post-Emission Survivor';
    if (finalStatus === 'Collapsed') {
      archetype2037 = 'Era 2 Institutional Breakdown (' + collapsedYear + ')';
    } else if (finalStatus === 'Sovereign' && config.identityMode === 'soulbound_citizen' && config.highCourtMode === 'dual_bench_court') {
      archetype2037 = 'Constitutional Sovereign';
    } else if (goodhartLaw) {
      archetype2037 = "Goodhart's Law Technocracy";
    } else if (builderFlight) {
      archetype2037 = 'Over-Taxed Treasury';
    } else if (finalStatus === 'Sovereign') {
      archetype2037 = 'Self-Sustaining Citadel';
    }

    var causalParts = [];
    if (builderFlight) causalParts.push('Tariff >18% triggered Builder Flight.');
    if (goodhartLaw) causalParts.push("All-proposals Futarchy triggered Goodhart's Law & spoofing exposure.");
    if (config.identityMode === 'soulbound_citizen') causalParts.push('Soulbound residency neutralized 2032 Whale Capture.');
    if (config.highCourtMode === 'dual_bench_court') causalParts.push('Dual-Bench High Court recovered 85% of 2035 drain.');
    if (config.honorsProtestMode === 'sbt_honors_protest') causalParts.push('Honors SBTs & Sacrifice Protest buffered 2037 sabotage.');
    if (!causalParts.length) causalParts.push('Baseline post-emission transition completed without sovereign shields.');

    return {
      presetId: presetId,
      chainName: v1.chainName || presetId,
      roleId: roleId,
      seedStr: seedStr,
      config: config,
      serviceTariffPct: tariff,
      warnings: {
        builderFlight: builderFlight,
        goodhartLaw: goodhartLaw
      },
      years: years,
      shocks: shocksLog,
      summary: {
        startVault: startVault,
        endVault: vault,
        endBuilders: builders,
        endOverhead: overhead,
        endTrust: trust,
        avgPublicGoodsSharePct: Math.round(totalPubGoodsShare / YEARS.length),
        totalEmissionInflow: totalEmission,
        totalEarnedRevenue: totalEarned,
        finalStatus: finalStatus,
        archetype2037: archetype2037,
        causalSummary: causalParts.join(' ')
      },
      era1Verdict: {
        vault: startVault,
        builders: clamp(typeof v1.builders === 'number' ? v1.builders : 56, 0, 100),
        overhead: clamp(typeof v1.overhead === 'number' ? v1.overhead : 42, 0, 100),
        trust: clamp(typeof v1.trust === 'number' ? v1.trust : 58, 0, 100),
        runwayStatus: v1.runwayStatus || 'Survived',
        archetype: v1.archetype || 'Citadel Survivor',
        careerArc: Array.isArray(v1.careerArc) ? v1.careerArc.slice() : [],
        passedProposal: v1.passedProposal || null,
        dailyLabel: v1.dailyLabel || '',
        tag: v1.tag || ''
      }
    };
  }

  global.CitadelEra2 = {
    YEARS: YEARS,
    SHOCKS: SHOCKS,
    DEFAULT_CONFIG: DEFAULT_CONFIG,
    simulate: simulate
  };
})(window);
