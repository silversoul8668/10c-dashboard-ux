(function (global) {
  'use strict';

  var Audio = global.CitadelAudio;
  var Canvas = global.CitadelCanvas;

  var TITLE_PRESETS = [
    '1.5% LMS Core Stewardship Budget',
    '25% DeFi-Guaranteed Builder Pilot',
    'PLI Build-First Ecosystem Fund'
  ];

  var SIZES = [
    { id: 'small', label: 'Small (5%)' },
    { id: 'medium', label: 'Medium (15%)' },
    { id: 'mega', label: 'Mega (35%)' }
  ];

  var STRUCTURES = [
    { id: 'upfront', label: 'Upfront Grant' },
    { id: 'escrow', label: '25/50/25 Escrow' },
    { id: 'defi-loan', label: 'DeFi-Guaranteed Loan' },
    { id: 'pli', label: 'PLI (Build First)' }
  ];

  var GUARDRAILS = [
    { id: 'none', label: 'None' },
    { id: 'sunset', label: 'Mandatory Sunset' },
    { id: 'rti-clawback', label: 'Full RTI + Clawback' }
  ];

  function detectTitleCategory(title) {
    var t = (title || '').toLowerCase();
    if (/\b(marketing|ads|event|conference|meme|influencer)\b/.test(t)) return 'marketing';
    if (/\b(stipend|pay)\b/.test(t)) return 'stipend';
    if (/\b(security|audit)\b/.test(t)) return 'security';
    if (/\b(dev|builder|grant)\b/.test(t)) return 'builder';
    if (/\b(loan|defi)\b/.test(t)) return 'loan';
    if (/\b(overhead|cut|lms|calendar|rti)\b/.test(t)) return 'reform';
    return 'general';
  }

  function buildKeywordQuote(bloc, vote, cfg, cat) {
    var nameLower = (bloc.name || '').toLowerCase();
    var isBuilder = /builder|fellowship|collective|orbit|provider/.test(nameLower);
    var isFiscal = /hawk|fiscal|risk|surplus|quorum|steward/.test(nameLower);

    if (cat === 'marketing') {
      if (vote === 'NO') return 'NAY — Unmeasured marketing spend without ROI milestones or sunset!';
      if (vote === 'ABSTAIN') return 'ABSTAIN — Marketing burns treasury without shipping product.';
      return 'AYE — Marketing budget backed by strict ' + (cfg.guardrails === 'rti-clawback' ? 'RTI & clawback' : 'sunset') + ' accountability.';
    }
    if (cat === 'stipend') {
      if (vote === 'NO') return 'NAY — Open-ended stipends without verifiable attendance or KPIs.';
      if (vote === 'ABSTAIN') return 'ABSTAIN — Tie stipends to measurable participation before scaling.';
      return 'AYE — Structured compensation with clear performance guardrails.';
    }
    if (cat === 'security') {
      if (vote === 'NO') return 'NAY — Security budget lacks scope limits or competitive bidding.';
      return vote === 'YES' ? 'AYE — Protocol security and audits protect long-term treasury solvency.' : 'ABSTAIN — Clarify audit scope and milestone delivery.';
    }
    if (cat === 'builder') {
      if (isBuilder && vote === 'YES') return 'AYE — Milestone-gated builder grants grow real ecosystem utility.';
      if (vote === 'NO') return 'NAY — Upfront grants without 25/50/25 escrow risk ghost grantees.';
      return vote === 'YES' ? bloc.yesQuote : 'ABSTAIN — Require verifiable shipping milestones.';
    }
    if (cat === 'loan') {
      if (vote === 'NO') return 'NAY — Unsecured loans risk permanent principal loss.';
      return vote === 'YES' ? 'AYE — DeFi-guaranteed buffer protects principal as Recycled Capital.' : 'ABSTAIN — Specify collateral buffer and repayment terms.';
    }
    if (cat === 'reform') {
      if (isFiscal || /watchdog|citizen/.test(nameLower)) {
        return vote === 'YES' ? 'AYE — Lean 1.5% LMS, bounded calendar, and RTI discipline protect runway.' : bloc.noQuote;
      }
      return vote === 'YES' ? bloc.yesQuote : vote === 'NO' ? bloc.noQuote : 'ABSTAIN — Ensure core engineering cadence stays intact.';
    }
    return vote === 'YES' ? bloc.yesQuote : vote === 'NO' ? bloc.noQuote : 'Abstaining pending stronger milestone terms.';
  }

  function scoreBloc(bloc, cfg) {
    if (bloc.isConstitutionalGate) {
      // Real 7-seat Constitutional Committee rubric (produces 3/7..7/7; >= 5/7 passes)
      var seats = 4;
      if (cfg.guardrails === 'sunset') seats += 1;
      else if (cfg.guardrails === 'rti-clawback') seats += 2;
      if (cfg.structure === 'escrow' || cfg.structure === 'defi-loan' || cfg.structure === 'pli') seats += 1;
      if (cfg.size === 'mega') seats -= 2;
      else if (cfg.size === 'small') seats += 1;
      seats = Math.max(1, Math.min(7, seats));
      var ccPassed = seats >= 5;
      return {
        name: bloc.name,
        isConstitutionalGate: true,
        weightPct: bloc.weightPct,
        seats: seats,
        vote: ccPassed ? 'YES' : 'NO',
        tally: seats + '/7',
        quote: ccPassed ? bloc.yesQuote : bloc.noQuote
      };
    }

    var cat = detectTitleCategory(cfg.title);
    var nameLower = (bloc.name || '').toLowerCase();
    var favorsText = (bloc.favors || []).join(' ').toLowerCase();
    var opposesText = (bloc.opposes || []).join(' ').toLowerCase();
    var s = 0;

    var isFiscal = /hawk|fiscal|risk|surplus/.test(nameLower);
    var isBuilder = /builder|fellowship|collective|orbit|provider/.test(nameLower);
    var isWatchdog = /watchdog|citizen|accountability|rad/.test(nameLower);

    if (isFiscal) {
      if (cfg.size === 'small') s += 2;
      else if (cfg.size === 'medium') s += 1;
      else s -= 2;

      if (cfg.structure === 'defi-loan' || cfg.structure === 'escrow' || cfg.structure === 'pli') s += 2;
      else s -= 2;

      if (cfg.guardrails === 'rti-clawback') s += 2;
      else if (cfg.guardrails === 'sunset') s += 1;
      else s -= 2;
    } else if (isBuilder) {
      if (cfg.size === 'small') s -= 2;
      else if (cfg.size === 'medium') s += 2;
      else s += 2;

      if (cfg.structure === 'pli' || cfg.structure === 'escrow') s += 2;
      else if (cfg.structure === 'upfront') s += 1;
      else s -= 1;

      if (cfg.guardrails === 'sunset') s += 1;
      else if (cfg.guardrails === 'none') s -= 1;
      else if (cfg.size === 'small') s -= 1;
    } else if (isWatchdog) {
      if (cfg.guardrails === 'rti-clawback') s += 3;
      else if (cfg.guardrails === 'sunset') s += 1;
      else s -= 3;

      if (cfg.structure === 'escrow' || cfg.structure === 'pli' || cfg.structure === 'defi-loan') s += 1;
      else s -= 1;

      if (cfg.size === 'mega' && cfg.guardrails === 'none') s -= 1;
    } else {
      // Steward / Core / Quorum / Validator / DV blocs
      if (cfg.size === 'medium') s += 2;
      else if (cfg.size === 'small') s += 0;
      else s -= 1;

      if (cfg.structure === 'escrow' || cfg.structure === 'defi-loan') s += 2;
      else if (cfg.structure === 'pli') s += 1;
      else s -= 1;

      if (cfg.guardrails === 'sunset') s += 2;
      else if (cfg.guardrails === 'rti-clawback') s += 1;
      else s -= 1;
    }

    // Wire preset favors / opposes tags
    if (favorsText.indexOf('rti') !== -1 && cfg.guardrails === 'rti-clawback') s += 1;
    if (favorsText.indexOf('escrow') !== -1 && cfg.structure === 'escrow') s += 1;
    if (opposesText.indexOf('gridlock') !== -1 && cfg.size === 'small') s -= 1;
    if (cat === 'marketing' && isBuilder && cfg.guardrails === 'none') s -= 1;
    if (cat === 'security' && cfg.guardrails !== 'none') s += 1;

    var blocFlags = (arguments[2] && arguments[2].blocFlags) || {};
    var isInst = /steward|council|core|foundation/i.test(nameLower);
    var isCivicWatchdog = isWatchdog || /watchdog|citizen|accountability|rad|oversight|civic/i.test(nameLower);
    if (blocFlags.lmsActive && (isFiscal || isInst)) s += 1;
    if (blocFlags.rtiScandal && isCivicWatchdog) s -= 1;
    if (blocFlags.escrowLocked && isBuilder) s += 1;
    if (blocFlags.builderBacklash && isBuilder) s -= 1;

    var vote = s >= 2 ? 'YES' : s >= 0 ? 'ABSTAIN' : 'NO';
    return {
      name: bloc.name,
      isConstitutionalGate: false,
      weightPct: bloc.weightPct,
      vote: vote,
      quote: buildKeywordQuote(bloc, vote, cfg, cat)
    };
  }

  function hashSeedUnit(str) {
    var h = 2166136261;
    var s = String(str || 'citadel');
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ((h >>> 0) % 2);
  }

  function evaluateProposal(preset, cfg, stateCtx) {
    var ctx = stateCtx || {};
    var blocFlags = ctx.blocFlags || {};
    var modifiers = [];
    if (blocFlags.lmsActive) modifiers.push({ label: 'LMS Credibility (Hawks +1)', tone: 'good' });
    if (blocFlags.rtiScandal) modifiers.push({ label: 'RTI Scandal (Watchdogs -1)', tone: 'bad' });
    if (blocFlags.escrowLocked) modifiers.push({ label: 'Escrow Locked (Builders +1)', tone: 'good' });
    if (blocFlags.builderBacklash) modifiers.push({ label: 'Builder Backlash (Builders -1)', tone: 'bad' });

    var blocs = preset && Array.isArray(preset.votingBlocs) ? preset.votingBlocs : [];
    var blocResults = blocs.map(function (b) { return scoreBloc(b, cfg, ctx); });

    var regular = blocResults.filter(function (r) { return !r.isConstitutionalGate; });
    var totalWeight = regular.reduce(function (acc, r) { return acc + (r.weightPct || 0); }, 0) || 100;
    var activeWeight = regular.reduce(function (acc, r) {
      return acc + (r.vote !== 'ABSTAIN' ? (r.weightPct || 0) : 0);
    }, 0);
    var yesWeight = regular.reduce(function (acc, r) {
      return acc + (r.vote === 'YES' ? (r.weightPct || 0) : 0);
    }, 0);

    var rawYesPct = Math.round((yesWeight / totalWeight) * 100);
    // Exclude ABSTAIN from active voting denominator (per CIP-1694 & standard active-stake rules)
    var yesPct = activeWeight > 0 ? Math.round((yesWeight / activeWeight) * 100) : 0;

    if (preset && preset.id === 'arbitrum' && cfg.routeViaOpCo) {
      yesPct = Math.min(100, yesPct + 10);
      modifiers.push({ label: 'OpCo Routing: +10% Support, +6 Overhead', tone: 'warn' });
    }
    if (preset && preset.id === 'polkadot') {
      var swing = hashSeedUnit((ctx.seedStr || '') + ':dot-whale') === 0 ? 8 : -8;
      yesPct = Math.max(0, Math.min(100, yesPct + swing));
      modifiers.push({ label: 'Conviction Whale Swing: ' + (swing > 0 ? '+8%' : '-8%'), tone: swing > 0 ? 'good' : 'bad' });
    }

    var ccGate = blocResults.find(function (r) { return r.isConstitutionalGate; });
    var ccPassed = ccGate ? ccGate.vote === 'YES' : true;

    var thresholdPct = 55;
    if (preset && preset.id === 'cardano') thresholdPct = 67;
    else if (preset && preset.id === 'polkadot') {
      thresholdPct = cfg.size === 'small' ? 50 : cfg.size === 'mega' ? 68 : 60;
    }

    var passed = yesPct >= thresholdPct && ccPassed;
    var citizensVeto = false;
    if (preset && preset.id === 'optimism' && typeof ctx.builders === 'number' && ctx.builders < 45 && cfg.guardrails !== 'rti-clawback') {
      passed = false;
      citizensVeto = true;
      modifiers.push({ label: "CITIZENS' HOUSE VETO (Builders < 45)", tone: 'bad' });
    }

    var walkoutShock = null;
    if (preset && preset.id === 'aave' && passed && cfg.size === 'mega' && cfg.guardrails !== 'rti-clawback') {
      walkoutShock = { builders: -16, trust: -12 };
      modifiers.push({ label: 'Service Provider Walkout (-16 Builders, -12 Trust)', tone: 'bad' });
    }

    var effects;
    var delayedEffects = null;
    if (passed) {
      if (cfg.structure === 'defi-loan') {
        var lentAmt = cfg.size === 'mega' ? 12 : cfg.size === 'medium' ? 8 : 4;
        effects = {
          vault: -lentAmt,
          builders: cfg.size === 'small' ? 4 : 8,
          overhead: cfg.guardrails === 'rti-clawback' ? -6 : -2,
          trust: cfg.guardrails === 'none' ? 0 : 6
        };
        var repayRatio = cfg.guardrails === 'rti-clawback' ? 1.0 : cfg.guardrails === 'sunset' ? 0.85 : 0.65;
        var retAmt = Math.min(lentAmt, Math.max(2, Math.floor(lentAmt * repayRatio)));
        if (cfg.guardrails === 'rti-clawback' && lentAmt >= 8) retAmt = lentAmt - 1;
        delayedEffects = {
          delayTurns: 2,
          reason: cfg.guardrails === 'none' ? 'Partial Loan Default (Recycled Capital)' : 'Recycled Capital Loan Return',
          effects: cfg.guardrails === 'none' ? { vault: retAmt, trust: -6 } : { vault: retAmt }
        };
      } else if (cfg.structure === 'pli') {
        effects = {
          vault: 0,
          builders: cfg.size === 'small' ? 6 : 10,
          overhead: cfg.guardrails === 'rti-clawback' ? -6 : -2,
          trust: cfg.guardrails === 'none' ? 2 : 8
        };
        delayedEffects = {
          delayTurns: 2,
          reason: 'PLI Milestone Payout',
          effects: { vault: cfg.size === 'mega' ? -10 : cfg.size === 'medium' ? -6 : -4 }
        };
      } else if (cfg.structure === 'upfront') {
        effects = {
          vault: cfg.size === 'mega' ? -12 : cfg.size === 'medium' ? -6 : -2,
          builders: cfg.size === 'small' ? 4 : 8,
          overhead: cfg.guardrails === 'rti-clawback' ? -4 : 2,
          trust: cfg.guardrails === 'none' ? -4 : 4
        };
      } else {
        // 25/50/25 Escrow
        effects = {
          vault: cfg.size === 'mega' ? -6 : -2,
          builders: cfg.size === 'small' ? 4 : 6,
          overhead: cfg.guardrails === 'rti-clawback' ? -4 : -2,
          trust: cfg.guardrails === 'none' ? 0 : 4
        };
      }
    } else {
      effects = { vault: 0, builders: -4, overhead: 2, trust: -4 };
    }
    if (preset && preset.id === 'arbitrum' && cfg.routeViaOpCo && effects) {
      effects.overhead = (effects.overhead || 0) + 6;
    }

    return {
      title: cfg.title || TITLE_PRESETS[0],
      config: cfg,
      blocResults: blocResults,
      yesPct: yesPct,
      rawYesPct: rawYesPct,
      thresholdPct: thresholdPct,
      ccGate: ccGate || null,
      ccPassed: ccPassed,
      citizensVeto: citizensVeto,
      walkoutShock: walkoutShock,
      modifiers: modifiers,
      spoTreasuryVoting: false,
      passed: passed,
      effects: effects,
      delayedEffects: delayedEffects
    };
  }

  var modalEl = null;
  var amendsLeft = 1;
  var activeCallback = null;
  var activeCancelCallback = null;
  var activePreset = null;
  var activeQuarter = 'Q3 2028';
  var activeStateCtx = null;
  var allowCancel = false;
  var tallyTimer = null;

  var formState = {
    title: TITLE_PRESETS[0],
    size: null,
    structure: null,
    guardrails: null,
    routeViaOpCo: false
  };

  function closeModal() {
    if (tallyTimer) {
      clearTimeout(tallyTimer);
      tallyTimer = null;
    }
    if (modalEl) {
      modalEl.classList.remove('is-open');
      modalEl.innerHTML = '';
    }
  }

  function renderChipRow(label, items, selectedId, onSelect) {
    var row = document.createElement('div');
    row.className = 'term-row';

    var lbl = document.createElement('div');
    lbl.className = 'term-row__label';
    lbl.textContent = label;
    row.appendChild(lbl);

    var chips = document.createElement('div');
    chips.className = 'term-chips';
    items.forEach(function (item) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'term-chip' + (item.id === selectedId ? ' is-active' : '');
      btn.textContent = item.label;
      btn.addEventListener('click', function () {
        if (Audio) Audio.playClick();
        onSelect(item.id);
      });
      chips.appendChild(btn);
    });
    row.appendChild(chips);
    return row;
  }

  function renderForm() {
    if (!modalEl) return;
    modalEl.innerHTML = '';

    var box = document.createElement('div');
    box.className = 'term-box';

    var header = document.createElement('div');
    header.className = 'term-header';
    var h2 = document.createElement('h2');
    h2.textContent = 'ON-CHAIN PROPOSAL TERMINAL';
    var hMeta = document.createElement('span');
    hMeta.textContent = activePreset.name + ' \u2022 ' + activeQuarter;
    header.appendChild(h2);
    header.appendChild(hMeta);
    box.appendChild(header);

    // Title presets + input
    var presetRow = document.createElement('div');
    presetRow.className = 'term-presets';
    TITLE_PRESETS.forEach(function (t) {
      var pBtn = document.createElement('button');
      pBtn.type = 'button';
      pBtn.className = 'btn-ghost';
      pBtn.textContent = t;
      pBtn.addEventListener('click', function () {
        if (Audio) Audio.playClick();
        formState.title = t;
        var inp = box.querySelector('#term-title-input');
        if (inp) inp.value = t;
      });
      presetRow.appendChild(pBtn);
    });
    box.appendChild(presetRow);

    var titleInput = document.createElement('input');
    titleInput.id = 'term-title-input';
    titleInput.type = 'text';
    titleInput.className = 'term-input';
    titleInput.maxLength = 72;
    titleInput.value = formState.title;
    titleInput.placeholder = 'Enter governance proposal title...';
    titleInput.addEventListener('input', function () {
      formState.title = titleInput.value;
    });
    box.appendChild(titleInput);

    box.appendChild(renderChipRow('Size', SIZES, formState.size, function (id) {
      formState.size = id;
      renderForm();
    }));
    box.appendChild(renderChipRow('Structure', STRUCTURES, formState.structure, function (id) {
      formState.structure = id;
      renderForm();
    }));
    box.appendChild(renderChipRow('Guardrails', GUARDRAILS, formState.guardrails, function (id) {
      formState.guardrails = id;
      renderForm();
    }));

    if (activePreset && activePreset.chainRule) {
      var ruleNote = document.createElement('div');
      ruleNote.className = 'term-rule-note';
      ruleNote.textContent = activePreset.chainRule;
      box.appendChild(ruleNote);
    }

    if (activePreset && activePreset.id === 'arbitrum') {
      var opcoRow = document.createElement('label');
      opcoRow.className = 'term-opco-row';
      var opcoChk = document.createElement('input');
      opcoChk.type = 'checkbox';
      opcoChk.checked = Boolean(formState.routeViaOpCo);
      opcoChk.addEventListener('change', function () {
        formState.routeViaOpCo = opcoChk.checked;
      });
      opcoRow.appendChild(opcoChk);
      opcoRow.appendChild(document.createTextNode(' Route via OpCo (+10% Delegate support, +6 Overhead)'));
      box.appendChild(opcoRow);
    }

    var footer = document.createElement('div');
    footer.className = 'term-footer';
    if (allowCancel) {
      var cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'btn-ghost';
      cancelBtn.textContent = 'Cancel';
      cancelBtn.addEventListener('click', function () {
        closeModal();
        if (activeCancelCallback) activeCancelCallback();
      });
      footer.appendChild(cancelBtn);
    }
    var submitBtn = document.createElement('button');
    submitBtn.type = 'button';
    submitBtn.className = 'btn-launch';
    var readyToSubmit = Boolean(formState.size && formState.structure && formState.guardrails);
    submitBtn.disabled = !readyToSubmit;
    submitBtn.textContent = readyToSubmit ? 'SUBMIT ON-CHAIN' : 'SELECT ALL 3 OPTIONS';
    submitBtn.addEventListener('click', function () {
      if (!formState.size || !formState.structure || !formState.guardrails) return;
      runVoteTally();
    });
    footer.appendChild(submitBtn);
    box.appendChild(footer);

    modalEl.appendChild(box);
  }

  function runVoteTally() {
    if (Audio) Audio.playLaunch();
    var result = evaluateProposal(activePreset, Object.assign({}, formState), activeStateCtx);
    result.quarter = activeQuarter;

    if (Canvas && typeof Canvas.playVoteAnimation === 'function') {
      Canvas.playVoteAnimation(result.blocResults);
    }

    modalEl.innerHTML = '';
    var box = document.createElement('div');
    box.className = 'term-box';

    var header = document.createElement('div');
    header.className = 'term-header';
    var h2 = document.createElement('h2');
    h2.textContent = 'LIVE ON-CHAIN VOTE TALLY';
    var hTitle = document.createElement('span');
    hTitle.textContent = result.title;
    header.appendChild(h2);
    header.appendChild(hTitle);
    box.appendChild(header);

    var statusLine = document.createElement('div');
    statusLine.className = 'term-tally-status';
    statusLine.textContent = 'Broadcasting vote beams to Parliament Harbor...';
    box.appendChild(statusLine);

    if (result.modifiers && result.modifiers.length) {
      var modRow = document.createElement('div');
      modRow.className = 'term-mod-row';
      result.modifiers.forEach(function (m) {
        var b = document.createElement('span');
        b.className = 'term-mod-badge is-' + (m.tone || 'warn');
        b.textContent = m.label;
        modRow.appendChild(b);
      });
      box.appendChild(modRow);
    }

    var list = document.createElement('div');
    list.className = 'term-bloc-list';
    box.appendChild(list);

    var actions = document.createElement('div');
    actions.className = 'term-footer';
    box.appendChild(actions);

    modalEl.appendChild(box);

    // Reveal blocs sequentially over ~4.2s, resolve at 5.0s
    result.blocResults.forEach(function (bloc, idx) {
      setTimeout(function () {
        if (!modalEl.classList.contains('is-open')) return;
        var row = document.createElement('div');
        row.className = 'term-bloc-item vote-' + bloc.vote.toLowerCase();
        var weightText = bloc.isConstitutionalGate ? bloc.tally : bloc.weightPct + '%';

        var top = document.createElement('div');
        top.className = 'term-bloc-item__top';
        var bName = document.createElement('strong');
        bName.textContent = bloc.name;
        var bVote = document.createElement('span');
        bVote.textContent = weightText + ' \u2022 ' + bloc.vote;
        top.appendChild(bName);
        top.appendChild(bVote);

        var qEl = document.createElement('div');
        qEl.className = 'term-bloc-item__quote';
        qEl.textContent = '"' + bloc.quote + '"';

        row.appendChild(top);
        row.appendChild(qEl);
        list.appendChild(row);
        if (Audio) Audio.playClick();
      }, 750 * (idx + 1));
    });

    tallyTimer = setTimeout(function () {
      if (!modalEl.classList.contains('is-open')) return;
      if (result.passed) {
        if (Audio) Audio.playSuccess();
        statusLine.className = 'term-tally-status is-pass';
        statusLine.textContent = 'PROPOSAL PASSED (' + result.yesPct + '% active YES, ' + result.rawYesPct + '% raw' +
          (result.ccGate ? ', CC ' + result.ccGate.tally : '') + ')';

        var contBtn = document.createElement('button');
        contBtn.type = 'button';
        contBtn.className = 'btn-launch';
        contBtn.textContent = 'ENACT & CONTINUE';
        contBtn.addEventListener('click', function () {
          closeModal();
          if (activeCallback) activeCallback(result);
        });
        actions.appendChild(contBtn);
      } else {
        if (Audio) Audio.playAlarm();
        var killer = result.blocResults.find(function (r) { return r.vote === 'NO'; });
        statusLine.className = 'term-tally-status is-fail';
        statusLine.textContent = result.citizensVeto
          ? "PROPOSAL VETOED BY CITIZENS' HOUSE (Builders < 45 without Full Guardrails)"
          : ('PROPOSAL REJECTED (' + result.yesPct + '% active YES / ' + result.rawYesPct + '% raw, needed ' +
            result.thresholdPct + '%)' + (killer ? ' \u2014 Blocked by ' + killer.name : ''));

        if (amendsLeft > 0) {
          var amendBtn = document.createElement('button');
          amendBtn.type = 'button';
          amendBtn.className = 'btn-launch';
          amendBtn.textContent = 'AMEND & RE-SUBMIT (1 FREE)';
          amendBtn.addEventListener('click', function () {
            amendsLeft -= 1;
            renderForm();
          });
          actions.appendChild(amendBtn);
        }

        var skipBtn = document.createElement('button');
        skipBtn.type = 'button';
        skipBtn.className = 'btn-ghost';
        skipBtn.textContent = 'Continue Without Passing';
        skipBtn.addEventListener('click', function () {
          closeModal();
          if (activeCallback) activeCallback(result);
        });
        actions.appendChild(skipBtn);
      }
    }, 5000);
  }

  var CitadelProposalTerminal = {
    open: function (hostEl, preset, onComplete, opts) {
      modalEl = hostEl;
      activePreset = preset;
      activeCallback = onComplete;
      activeCancelCallback = (opts && opts.onCancel) || null;
      activeQuarter = (opts && opts.quarter) || 'Q3 2028';
      activeStateCtx = (opts && opts.state) || null;
      allowCancel = Boolean(opts && opts.allowCancel);
      amendsLeft = 1;
      formState = {
        title: TITLE_PRESETS[0],
        size: null,
        structure: null,
        guardrails: null,
        routeViaOpCo: false
      };
      modalEl.classList.add('is-open');
      renderForm();
    },

    evaluateProposal: evaluateProposal
  };

  global.CitadelProposalTerminal = CitadelProposalTerminal;
})(window);
