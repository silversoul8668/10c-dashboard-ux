(function (global) {
  'use strict';

  var DATA = global.CITADEL_DATA;
  var Audio = global.CitadelAudio;
  var Identity = global.CitadelIdentity;
  var Canvas = global.CitadelCanvas;
  var Deck = global.CitadelDeck;
  var SimCore = global.CitadelSimCore;
  var Cards = global.CitadelCards;
  var Terminal = global.CitadelProposalTerminal;
  var MiniGames = global.CitadelMiniGames;
  var Exporter = global.CitadelExport;
  var Leaderboard = global.CitadelLeaderboard;
  var CardStudio = global.CitadelCardStudio;
  var Era2 = global.CitadelEra2;
  var AgentAPI = global.CitadelAgentAPI;

  if (!DATA || !DATA.presets || !DATA.presets.length || !SimCore) return;

  var setupState = {
    presetId: DATA.defaultPresetId || 'generic-dao',
    roleId: 'holder',
    launched: false
  };

  var run = null;
  var runNonce = 0;
  var els = {};

  function getPreset(id) {
    for (var i = 0; i < DATA.presets.length; i++) {
      if (DATA.presets[i].id === id) return DATA.presets[i];
    }
    return DATA.presets[0];
  }

  function getRole(preset, roleId) {
    for (var i = 0; i < preset.roles.length; i++) {
      if (preset.roles[i].id === roleId) return preset.roles[i];
    }
    return preset.roles[0];
  }

  function syncCanvas() {
    if (!Canvas) return;
    if (!setupState.launched || !run) {
      Canvas.setState({
        vault: 60,
        builders: 55,
        overhead: 65,
        trust: 55,
        fatigue: 35,
        boundedCalendar: false,
        role: setupState.roleId,
        weather: 'clear',
        lmsActive: false
      });
      return;
    }
    Canvas.setState({
      vault: run.vault,
      builders: run.builders,
      overhead: run.overhead,
      trust: run.trust,
      fatigue: run.fatigue,
      boundedCalendar: run.boundedCalendar,
      role: run.roleId,
      weather: run.weather,
      lmsActive: run.lmsActive
    });
  }

  function renderStartScreen() {
    els.chainPills.innerHTML = '';
    DATA.presets.forEach(function (preset) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chain-pill' + (preset.id === setupState.presetId ? ' is-active' : '');
      btn.textContent = preset.name;
      btn.addEventListener('click', function () {
        if (Audio) Audio.playClick();
        setupState.presetId = preset.id;
        renderStartScreen();
      });
      els.chainPills.appendChild(btn);
    });

    var activePreset = getPreset(setupState.presetId);
    var metaParts = [
      'Treasury: ' + activePreset.treasuryLabel,
      'RTI Stake: ' + activePreset.rtiStake
    ];
    if (activePreset.id === 'cardano') {
      metaParts.push('CIP-1694: 67% DRep + 5/7 CC (SPOs do not vote on treasury)');
    }
    els.presetMeta.textContent = metaParts.join('  \u2022  ');

    if (els.chainRuleBadge) {
      if (activePreset.chainRule) {
        els.chainRuleBadge.style.display = 'block';
        els.chainRuleBadge.textContent = activePreset.chainRule;
      } else {
        els.chainRuleBadge.style.display = 'none';
        els.chainRuleBadge.textContent = '';
      }
    }

    if (els.dailyBanner && Deck) {
      var utcDate = new Date().toISOString().slice(0, 10);
      var dCfg = Deck.getDailyConfig(utcDate, DATA.presets);
      var dPreset = getPreset(dCfg.presetId);
      var dRole = getRole(dPreset, dCfg.roleId);
      els.dailyBanner.textContent = "TODAY'S CRISIS (" + utcDate + ' UTC): ' + dPreset.name + ' \u2022 ' + dRole.title;
    }

    els.roleGrid.innerHTML = '';
    activePreset.roles.forEach(function (role) {
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'role-card' + (role.id === setupState.roleId ? ' is-active' : '');
      card.style.setProperty('--role-accent', role.accentHex);

      var title = document.createElement('div');
      title.className = 'role-card__title';
      title.textContent = role.title;

      var sub = document.createElement('div');
      sub.className = 'role-card__sub';
      sub.textContent = role.subtitle;

      var power = document.createElement('div');
      power.className = 'role-card__power';
      var pSpan = document.createElement('span');
      pSpan.textContent = role.powerName + ': ';
      power.appendChild(pSpan);
      power.appendChild(document.createTextNode(role.powerDesc));

      card.appendChild(title);
      card.appendChild(sub);
      card.appendChild(power);

      card.addEventListener('click', function () {
        if (Audio) Audio.playClick();
        setupState.roleId = role.id;
        renderStartScreen();
        syncCanvas();
      });
      els.roleGrid.appendChild(card);
    });
  }

  function updateMuteButtons() {
    var isMuted = Audio ? Audio.isMuted() : false;
    var label = isMuted ? 'Audio: Muted' : 'Audio: On';
    if (els.startMuteBtn) els.startMuteBtn.textContent = label;
    if (els.hudMuteBtn) els.hudMuteBtn.textContent = isMuted ? 'Unmute' : 'Mute';
  }

  function renderHud() {
    var s = run || {
      presetId: setupState.presetId,
      roleId: setupState.roleId,
      quarter: 'Q1 2027',
      act: 1,
      vault: 72,
      builders: 68,
      overhead: 42,
      trust: 70,
      fatigue: 35,
      terminalDone: false
    };
    var preset = getPreset(s.presetId);
    var role = getRole(preset, s.roleId);

    els.valVault.textContent = s.vault + '%';
    els.fillVault.style.width = s.vault + '%';

    els.valBuilders.textContent = s.builders + '%';
    els.fillBuilders.style.width = s.builders + '%';

    els.valOverhead.textContent = s.overhead + '%';
    els.fillOverhead.style.width = s.overhead + '%';

    els.valTrust.textContent = s.trust + '%';
    els.fillTrust.style.width = s.trust + '%';

    els.hudQuarter.textContent = s.quarter + ' \u2022 Act ' + s.act;
    els.hudChain.textContent = preset.name + ' \u2022 ' + preset.treasuryLabel;
    els.hudRole.textContent = role.title;
    els.hudRole.style.setProperty('--role-accent', role.accentHex);

    if (els.hudDaily) {
      if (s.dailyLabel) {
        els.hudDaily.style.display = 'inline-block';
        els.hudDaily.textContent = s.dailyLabel;
      } else {
        els.hudDaily.style.display = 'none';
      }
    }
    if (els.hudFatigue) {
      var fLevel = s.fatigue >= 60 ? 'HIGH' : s.fatigue >= 40 ? 'MED' : 'LOW';
      els.hudFatigue.textContent = 'FATIGUE: ' + fLevel;
      els.hudFatigue.className = 'hud-pill hud-pill--fatigue is-' + fLevel.toLowerCase();
    }
    if (els.hudIdentity) {
      els.hudIdentity.textContent = Identity ? Identity.getDisplayLabel() : 'Guest Steward';
    }
    if (els.proposeBtn) {
      els.proposeBtn.style.display = (s.act >= 2 && !s.terminalDone) ? 'inline-block' : 'none';
    }
    if (els.debtStrip) {
      els.debtStrip.innerHTML = '';
      var pending = (run && Array.isArray(run.delayedQueue)) ? run.delayedQueue.slice(0, 3) : [];
      pending.forEach(function (d) {
        var pill = document.createElement('span');
        pill.className = 'debt-pill' + (d.known ? '' : ' is-redacted');
        pill.textContent = d.known
          ? ('\u23F3 ' + d.reason + ' \u2022 ' + d.turnsLeft + 'T')
          : ('\u26A0 UNVERIFIED EXPOSURE \u2022 ' + d.turnsLeft + 'T \u2014 RTI Ping to inspect');
        els.debtStrip.appendChild(pill);
      });
    }
  }

  function spawnDeltaPopups(deltas) {
    if (!deltas) return;
    var items = [
      { el: els.meterVault, val: deltas.vault, isVault: true },
      { el: els.meterBuilders, val: deltas.builders },
      { el: els.meterOverhead, val: deltas.overhead },
      { el: els.meterTrust, val: deltas.trust }
    ];
    items.forEach(function (item) {
      if (!item.el || !item.val) return;
      var pop = document.createElement('span');
      pop.className = 'meter-delta-pop ' + (item.val > 0 ? 'is-pos' : 'is-neg');
      pop.textContent = (item.val > 0 ? '+' : '') + item.val;
      item.el.appendChild(pop);
      setTimeout(function () {
        if (pop.parentNode) pop.parentNode.removeChild(pop);
      }, 900);
      if (item.isVault && item.val <= -12) {
        item.el.classList.add('is-drain-pulse');
        setTimeout(function () {
          item.el.classList.remove('is-drain-pulse');
        }, 700);
      }
    });
  }
  function setPreviewDots(effects) {
    var map = [
      { el: els.meterVault, key: 'vault' },
      { el: els.meterBuilders, key: 'builders' },
      { el: els.meterOverhead, key: 'overhead' },
      { el: els.meterTrust, key: 'trust' }
    ];
    map.forEach(function (item) {
      if (!item.el) return;
      item.el.classList.remove('is-preview-up', 'is-preview-down');
      if (!effects || !effects[item.key]) return;
      item.el.classList.add(effects[item.key] > 0 ? 'is-preview-up' : 'is-preview-down');
    });
  }

  function showVerdict(isCollapse, collapseReason) {
    if (Cards) Cards.hide();
    if (Audio) {
      if (isCollapse) Audio.playAlarm();
      else Audio.playSuccess();
    }

    var verdict = SimCore.computeVerdict(run, isCollapse, collapseReason);
    if (verdict.mode === 'daily') {
      try {
        var utcKey = 'citadel_daily_done_' + new Date().toISOString().slice(0, 10);
        global.localStorage.setItem(utcKey, JSON.stringify({
          presetId: verdict.presetId,
          roleId: verdict.roleId,
          seedStr: verdict.seedStr,
          verdict: verdict,
          grid: verdict.emojiGrid,
          roast: verdict.causalRoast
        }));
      } catch (err) {}
    }
    if (Leaderboard) {
      Leaderboard.recordRun({
        chainName: verdict.chainName,
        tag: verdict.tag,
        dailyLabel: verdict.dailyLabel,
        archetype: verdict.archetype,
        careerArc: verdict.careerArc,
        proposalTitle: verdict.passedProposal ? verdict.passedProposal.title : 'None',
        proposalPassed: Boolean(verdict.passedProposal && verdict.passedProposal.passed),
        runwayStatus: verdict.runwayStatus,
        vault: verdict.vault,
        trust: verdict.trust,
        isAgent: false
      });
    }

    var propSummary = verdict.passedProposal
      ? (verdict.passedProposal.passed
          ? 'Passed: ' + verdict.passedProposal.title + ' (' + verdict.passedProposal.yesPct + '% YES)'
          : 'Rejected: ' + verdict.passedProposal.title)
      : 'No On-Chain Proposal Enacted';

    els.verdictOverlay.innerHTML = '';
    var box = document.createElement('div');
    box.className = 'verdict-card' + (isCollapse ? ' is-collapse' : '');

    var kicker = document.createElement('div');
    kicker.className = 'verdict-kicker';
    kicker.textContent = (isCollapse ? 'CITADEL COLLAPSE' : '2030 CITADEL VERDICT') +
      (verdict.dailyLabel ? ' \u2022 ' + verdict.dailyLabel : '');
    box.appendChild(kicker);

    var h2 = document.createElement('h2');
    h2.textContent = isCollapse ? 'Governance Breakdown' : verdict.chainName + ' \u2022 ' + verdict.runwayStatus;
    box.appendChild(h2);

    var archEl = document.createElement('div');
    archEl.className = 'verdict-archetype';
    archEl.textContent = 'Archetype: ' + (verdict.archetype || 'Citadel Survivor');
    box.appendChild(archEl);

    if (verdict.causalRoast) {
      var roastEl = document.createElement('div');
      roastEl.className = 'verdict-roast';
      roastEl.textContent = verdict.causalRoast;
      box.appendChild(roastEl);
    }

    if (verdict.emojiGrid) {
      var gridEl = document.createElement('div');
      gridEl.className = 'verdict-emoji-grid';
      gridEl.textContent = verdict.emojiGrid;
      box.appendChild(gridEl);
    }

    if (isCollapse && collapseReason) {
      var reasonEl = document.createElement('p');
      reasonEl.className = 'verdict-reason';
      reasonEl.textContent = collapseReason;
      box.appendChild(reasonEl);
    }

    var arcEl = document.createElement('div');
    arcEl.className = 'verdict-arc';
    var arcLbl = document.createElement('span');
    arcLbl.textContent = 'Career Arc: ';
    arcEl.appendChild(arcLbl);
    arcEl.appendChild(document.createTextNode(verdict.careerArc.join(' \u2192 ')));
    box.appendChild(arcEl);

    var propEl = document.createElement('div');
    propEl.className = 'verdict-proposal';
    var propLbl = document.createElement('span');
    var propQuarter = (verdict.passedProposal && verdict.passedProposal.quarter) || 'Q3 2028';
    propLbl.textContent = propQuarter + ' Proposal: ';
    propEl.appendChild(propLbl);
    propEl.appendChild(document.createTextNode(propSummary));
    box.appendChild(propEl);

    var grid = document.createElement('div');
    grid.className = 'verdict-grid';
    [
      ['Vault Runway', verdict.vault + '% (' + verdict.runwayStatus + ')'],
      ['Builder Delivery', verdict.builders + '%'],
      ['Institutional Overhead', verdict.overhead + '%'],
      ['Civic Trust', verdict.trust + '%']
    ].forEach(function (pair) {
      var cell = document.createElement('div');
      var st = document.createElement('strong');
      st.textContent = pair[0];
      var sp = document.createElement('span');
      sp.textContent = pair[1];
      cell.appendChild(st);
      cell.appendChild(sp);
      grid.appendChild(cell);
    });
    box.appendChild(grid);

    var actions = document.createElement('div');
    actions.className = 'verdict-actions';

    if (Exporter) {
      var pngBtn = document.createElement('button');
      pngBtn.type = 'button';
      pngBtn.className = 'btn-ghost';
      pngBtn.textContent = 'Download PNG';
      pngBtn.addEventListener('click', function () { Exporter.downloadPng(verdict); });
      actions.appendChild(pngBtn);

      var xBtn = document.createElement('button');
      xBtn.type = 'button';
      xBtn.className = 'btn-ghost';
      xBtn.textContent = 'Copy X Grid';
      xBtn.addEventListener('click', function () {
        Exporter.copyXGrid(verdict, global.location.href, function () {
          xBtn.textContent = 'Copied!';
          setTimeout(function () { xBtn.textContent = 'Copy X Grid'; }, 1500);
        });
      });
      actions.appendChild(xBtn);

      var shareLink = document.createElement('a');
      shareLink.className = 'btn-ghost';
      shareLink.href = Exporter.getXIntentUrl(verdict, global.location.href);
      shareLink.target = '_blank';
      shareLink.rel = 'noopener noreferrer';
      shareLink.textContent = 'Share on X';
      shareLink.addEventListener('click', function () {
        Exporter.copyOrDownloadPng(verdict, showToast);
      });
      actions.appendChild(shareLink);
    }

    if (Leaderboard) {
      var hofBtn = document.createElement('button');
      hofBtn.type = 'button';
      hofBtn.className = 'btn-ghost';
      hofBtn.textContent = 'HALL OF FAME';
      hofBtn.addEventListener('click', openHallOfFame);
      actions.appendChild(hofBtn);
    }

    if (CardStudio) {
      var studioBtn = document.createElement('button');
      studioBtn.type = 'button';
      studioBtn.className = 'btn-ghost';
      studioBtn.textContent = '+ CREATE CARD';
      studioBtn.addEventListener('click', function () { CardStudio.openModal(els.terminalModal); });
      actions.appendChild(studioBtn);
    }

    if (Era2) {
      var era2Btn = document.createElement('button');
      era2Btn.type = 'button';
      era2Btn.className = 'btn-era2';
      era2Btn.textContent = 'Continue to Era 2 (2031\u20132037): Sovereign & Futarchy Lab \u2192';
      era2Btn.addEventListener('click', function () { openEra2Lab(verdict); });
      actions.appendChild(era2Btn);
    }

    var replayBtn = document.createElement('button');
    replayBtn.type = 'button';
    replayBtn.className = 'btn-launch';
    replayBtn.textContent = isCollapse ? 'Replay' : 'Play Again';
    replayBtn.addEventListener('click', restartToSetup);
    actions.appendChild(replayBtn);

    box.appendChild(actions);
    els.verdictOverlay.appendChild(box);
    els.verdictOverlay.classList.add('is-open');
  }

  function buildEra2SvgChart(years) {
    var w = 760;
    var h = 210;
    var padL = 38;
    var padR = 18;
    var padT = 16;
    var padB = 28;
    var plotW = w - padL - padR;
    var plotH = h - padT - padB;
    var n = years.length;

    function xPos(idx) {
      return padL + Math.round((idx / Math.max(1, n - 1)) * plotW);
    }
    function yPos(val) {
      var clamped = Math.max(0, Math.min(100, val));
      return padT + Math.round(plotH - (clamped / 100) * plotH);
    }
    function poly(key, scale) {
      return years.map(function (yr, idx) {
        return xPos(idx) + ',' + yPos((yr[key] || 0) * scale);
      }).join(' ');
    }

    var gridLines = [0, 25, 50, 75, 100].map(function (v) {
      var y = yPos(v);
      return '<line x1="' + padL + '" y1="' + y + '" x2="' + (w - padR) + '" y2="' + y + '" stroke="rgba(148,163,184,0.16)" stroke-dasharray="3 3" />' +
        '<text x="' + (padL - 6) + '" y="' + (y + 4) + '" fill="#64748b" font-size="10" font-family="monospace" text-anchor="end">' + v + '</text>';
    }).join('');

    var yearLabels = years.map(function (yr, idx) {
      return '<text x="' + xPos(idx) + '" y="' + (h - 8) + '" fill="#94a3b8" font-size="11" font-family="monospace" text-anchor="middle">' + yr.year + '</text>';
    }).join('');

    var vaultDots = years.map(function (yr, idx) {
      return '<circle cx="' + xPos(idx) + '" cy="' + yPos(yr.vault) + '" r="3.5" fill="#00f5ff" />';
    }).join('');
    var emisDots = years.map(function (yr, idx) {
      return '<circle cx="' + xPos(idx) + '" cy="' + yPos(yr.emissionInflow * 2) + '" r="3" fill="#fbbf24" />';
    }).join('');
    var revDots = years.map(function (yr, idx) {
      return '<circle cx="' + xPos(idx) + '" cy="' + yPos(yr.earnedRevenue * 2) + '" r="3" fill="#34d399" />';
    }).join('');

    return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="190" role="img" aria-label="Era 2 Treasury, Emission Inflow, and Earned Service Revenue Chart">' +
      gridLines + yearLabels +
      '<polyline fill="none" stroke="#00f5ff" stroke-width="2.5" points="' + poly('vault', 1) + '" />' +
      '<polyline fill="none" stroke="#fbbf24" stroke-width="2" stroke-dasharray="5 3" points="' + poly('emissionInflow', 2) + '" />' +
      '<polyline fill="none" stroke="#34d399" stroke-width="2.5" points="' + poly('earnedRevenue', 2) + '" />' +
      vaultDots + emisDots + revDots +
      '</svg>';
  }

  function openEra2Lab(verdict) {
    if (!Era2 || !els.era2Modal) return;
    var state = {
      futarchyMode: 'commercial_only',
      identityMode: 'token_weighted',
      highCourtMode: 'off',
      honorsProtestMode: 'off',
      serviceTariffPct: 12
    };
    var latestSim = null;

    function runSim() {
      latestSim = Era2.simulate({
        era1Verdict: verdict,
        presetId: verdict.presetId,
        roleId: verdict.roleId,
        seedStr: verdict.seedStr,
        era2Config: {
          futarchyMode: state.futarchyMode,
          identityMode: state.identityMode,
          highCourtMode: state.highCourtMode,
          honorsProtestMode: state.honorsProtestMode
        },
        serviceTariffPct: state.serviceTariffPct
      });
      return latestSim;
    }

    els.era2Modal.innerHTML = '';
    var card = document.createElement('div');
    card.className = 'era2-card';

    var head = document.createElement('div');
    head.className = 'era2-head';
    var headLeft = document.createElement('div');
    var kicker = document.createElement('div');
    kicker.className = 'era2-kicker';
    kicker.textContent = 'ERA 2 (2031\u20132037) \u2022 SOVEREIGN GOVERNANCE & FUTARCHY LAB';
    var h2 = document.createElement('h2');
    h2.textContent = (verdict.chainName || 'Generic DAO') + ' \u2022 Post-Emission Transition';
    var sub = document.createElement('div');
    sub.className = 'era2-sub';
    headLeft.appendChild(kicker);
    headLeft.appendChild(h2);
    headLeft.appendChild(sub);

    var statusPill = document.createElement('div');
    statusPill.className = 'era2-status-pill';
    head.appendChild(headLeft);
    head.appendChild(statusPill);
    card.appendChild(head);

    var controls = document.createElement('div');
    controls.className = 'era2-controls';

    function makeSelect(labelText, key, options) {
      var wrap = document.createElement('div');
      wrap.className = 'era2-field';
      var lbl = document.createElement('label');
      lbl.textContent = labelText;
      var sel = document.createElement('select');
      options.forEach(function (opt) {
        var o = document.createElement('option');
        o.value = opt.value;
        o.textContent = opt.label;
        if (state[key] === opt.value) o.selected = true;
        sel.appendChild(o);
      });
      sel.addEventListener('change', function () {
        state[key] = sel.value;
        updateView();
      });
      wrap.appendChild(lbl);
      wrap.appendChild(sel);
      controls.appendChild(wrap);
    }

    makeSelect('Futarchy Market Scope', 'futarchyMode', [
      { value: 'off', label: 'Off (Standard Governance)' },
      { value: 'commercial_only', label: 'Commercial Only (Protects Public Goods)' },
      { value: 'all_proposals', label: "All Proposals (Goodhart's Law Risk)" }
    ]);
    makeSelect('Civic Identity Layer', 'identityMode', [
      { value: 'token_weighted', label: 'Token-Weighted Voting' },
      { value: 'soulbound_citizen', label: 'Soulbound Citizen (25m + 90d Penalty)' }
    ]);
    makeSelect('Redressal & High Court', 'highCourtMode', [
      { value: 'off', label: 'Off (No Redressal Cool-Down)' },
      { value: 'dual_bench_court', label: 'Dual-Bench Court (60d Exit, 7d 85% Recov)' }
    ]);
    makeSelect('Civilian Honors & Protest', 'honorsProtestMode', [
      { value: 'off', label: 'Off (Baseline Protest)' },
      { value: 'sbt_honors_protest', label: 'Honors SBTs + Sacrifice-Based Protest' }
    ]);
    card.appendChild(controls);

    var tariffRow = document.createElement('div');
    tariffRow.className = 'era2-tariff-row';
    var tariffHead = document.createElement('div');
    tariffHead.className = 'era2-tariff-head';
    var tariffLbl = document.createElement('span');
    tariffLbl.textContent = 'Post-Emission Service Revenue Tariff (0%\u201330%) \u2022 Recycled Capital != Earned Revenue';
    var tariffVal = document.createElement('strong');
    tariffHead.appendChild(tariffLbl);
    tariffHead.appendChild(tariffVal);
    var tariffInput = document.createElement('input');
    tariffInput.type = 'range';
    tariffInput.min = '0';
    tariffInput.max = '30';
    tariffInput.step = '1';
    tariffInput.value = String(state.serviceTariffPct);
    tariffInput.setAttribute('aria-label', 'Service Revenue Tariff Percentage');
    tariffInput.addEventListener('input', function () {
      state.serviceTariffPct = Number(tariffInput.value);
      updateView();
    });
    tariffRow.appendChild(tariffHead);
    tariffRow.appendChild(tariffInput);
    card.appendChild(tariffRow);

    var warningsEl = document.createElement('div');
    warningsEl.className = 'era2-warnings';
    card.appendChild(warningsEl);

    var chartWrap = document.createElement('div');
    chartWrap.className = 'era2-chart-wrap';
    var chartHead = document.createElement('div');
    chartHead.className = 'era2-chart-head';
    chartHead.innerHTML = '<span>2031\u20132037 RUNWAY &amp; REVENUE TRAJECTORY (Recycled Capital != Earned Revenue)</span>' +
      '<div class="era2-legend">' +
      '<span><i class="era2-dot" style="background:#00f5ff"></i>Treasury / Vault</span>' +
      '<span><i class="era2-dot" style="background:#fbbf24"></i>Emission Inflow (x2)</span>' +
      '<span><i class="era2-dot" style="background:#34d399"></i>Earned Service Revenue (x2)</span>' +
      '</div>';
    var chartBody = document.createElement('div');
    chartWrap.appendChild(chartHead);
    chartWrap.appendChild(chartBody);
    card.appendChild(chartWrap);

    var metricsEl = document.createElement('div');
    metricsEl.className = 'era2-metrics';
    card.appendChild(metricsEl);

    var shocksEl = document.createElement('div');
    shocksEl.className = 'era2-shocks';
    card.appendChild(shocksEl);

    var actions = document.createElement('div');
    actions.className = 'verdict-actions';

    if (Exporter && Exporter.download11YearPng) {
      var png11Btn = document.createElement('button');
      png11Btn.type = 'button';
      png11Btn.className = 'btn-era2';
      png11Btn.textContent = 'Download 11-Year PNG';
      png11Btn.addEventListener('click', function () {
        Exporter.download11YearPng(verdict, latestSim);
      });
      actions.appendChild(png11Btn);

      var share11Link = document.createElement('a');
      share11Link.className = 'btn-ghost';
      share11Link.href = Exporter.getXIntentUrl(verdict, global.location.href, latestSim);
      share11Link.target = '_blank';
      share11Link.rel = 'noopener noreferrer';
      share11Link.textContent = 'Share 11-Year on X';
      share11Link.addEventListener('click', function () {
        Exporter.copyOrDownload11YearPng(verdict, latestSim, showToast);
      });
      actions.appendChild(share11Link);
    }

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'btn-launch';
    closeBtn.textContent = 'Back to 2030 Verdict';
    closeBtn.addEventListener('click', function () {
      els.era2Modal.classList.remove('is-open');
    });
    actions.appendChild(closeBtn);
    card.appendChild(actions);

    function updateView() {
      var res = runSim();
      if (share11Link && Exporter) {
        share11Link.href = Exporter.getXIntentUrl(verdict, global.location.href, res);
      }
      tariffVal.textContent = state.serviceTariffPct + '%';
      sub.textContent = '2037 Archetype: ' + res.summary.archetype2037 + ' \u2022 ' + res.summary.causalSummary;

      statusPill.textContent = res.summary.finalStatus.toUpperCase();
      statusPill.className = 'era2-status-pill' +
        (res.summary.finalStatus === 'Critical' ? ' is-critical' : '') +
        (res.summary.finalStatus === 'Collapsed' ? ' is-collapsed' : '');

      warningsEl.innerHTML = '';
      if (res.warnings.builderFlight) {
        var bw = document.createElement('div');
        bw.className = 'era2-warning-banner is-danger';
        bw.textContent = 'BUILDER FLIGHT WARNING: Service Tariff (' + state.serviceTariffPct + '%) exceeds 18% threshold \u2014 builders are migrating off-protocol.';
        warningsEl.appendChild(bw);
      }
      if (res.warnings.goodhartLaw) {
        var gw = document.createElement('div');
        gw.className = 'era2-warning-banner';
        gw.textContent = "GOODHART'S LAW ACTIVE: All-proposals Futarchy crowds out public-goods/builders share and exposes Thin-Liquidity Spoofing.";
        warningsEl.appendChild(gw);
      }

      chartBody.innerHTML = buildEra2SvgChart(res.years);

      metricsEl.innerHTML = '';
      [
        ['2037 Vault', res.summary.endVault + '%'],
        ['2037 Builders', res.summary.endBuilders + '%'],
        ['2037 Trust', res.summary.endTrust + '%'],
        ['Public-Goods Share', res.summary.avgPublicGoodsSharePct + '%'],
        ['7-Yr Earned Revenue', res.summary.totalEarnedRevenue + ' idx'],
        ['7-Yr Emissions', res.summary.totalEmissionInflow + ' idx']
      ].forEach(function (pair) {
        var box = document.createElement('div');
        box.className = 'era2-metric-box';
        var sp = document.createElement('span');
        sp.textContent = pair[0];
        var st = document.createElement('strong');
        st.textContent = pair[1];
        box.appendChild(sp);
        box.appendChild(st);
        metricsEl.appendChild(box);
      });

      shocksEl.innerHTML = '';
      res.shocks.forEach(function (sh) {
        var badge = document.createElement('div');
        badge.className = 'era2-shock-badge' + (sh.mitigated ? ' is-mitigated' : '');
        var shHead = document.createElement('div');
        shHead.className = 'era2-shock-badge__head';
        shHead.textContent = sh.year + ' \u2022 ' + sh.name + (sh.mitigated ? ' [SHIELDED]' : ' [HIT]');
        var shBody = document.createElement('div');
        shBody.textContent = sh.summary;
        badge.appendChild(shHead);
        badge.appendChild(shBody);
        shocksEl.appendChild(badge);
      });
    }

    updateView();
    els.era2Modal.appendChild(card);
    els.era2Modal.classList.add('is-open');
  }

  function openHallOfFame() {
    if (!Leaderboard) return;
    Leaderboard.openModal(els.terminalModal, function () {
      if (!AgentAPI) return;
      AgentAPI.runStrategy(function (st) {
        if (st.phase === 'card') {
          var c = st.currentCard;
          var scoreWeakest = function (ch) {
            var fx = (ch && ch.effects) || {};
            return Math.min(
              st.vault + (fx.vault || 0),
              st.builders + (fx.builders || 0),
              100 - (st.overhead + (fx.overhead || 0)),
              st.trust + (fx.trust || 0)
            );
          };
          if (Array.isArray(c.choices)) {
            var bestIdx = 0;
            var bestVal = -Infinity;
            c.choices.forEach(function (ch, idx) {
              var val = scoreWeakest(ch);
              if (val > bestVal) { bestVal = val; bestIdx = idx; }
            });
            return bestIdx;
          }
          return scoreWeakest(c.left) >= scoreWeakest(c.right) ? 'left' : 'right';
        }
        return { title: '1.5% LMS Core Stewardship Budget', size: 'medium', structure: 'escrow', guardrails: 'rti-clawback' };
      }, { chainId: setupState.presetId, roleId: setupState.roleId, tag: '[AGENT] CautiousWeakest' });
    });
  }

  function startAct(actNum) {
    SimCore.loadActCards(run, actNum, Deck);
    if (Cards) Cards.refillPower();
    if (actNum === 3) {
      if (Audio) Audio.playAlarm();
      if (run.lastStorm && run.lastStorm.deltas) {
        var sd = run.lastStorm.deltas;
        spawnDeltaPopups(sd);
        var fmt = function (v) { return (v > 0 ? '+' : '') + v; };
        showToast('2029 Bear Storm (' + run.lastStorm.severity + '): Vault ' + fmt(sd.vault) +
          ', Builders ' + fmt(sd.builders) + ', Trust ' + fmt(sd.trust) + ', Overhead ' + fmt(sd.overhead));
      }
    }
    renderHud();
    syncCanvas();
    advanceLoop();
  }

  function openProposalTerminal(allowCancel) {
    if (Cards) Cards.hide();
    var myNonce = runNonce;
    Terminal.open(els.terminalModal, run.preset, function (result) {
      if (myNonce !== runNonce || !run) return;
      SimCore.applyProposalResult(run, result);
      spawnDeltaPopups(run.lastDeltas);
      renderHud();
      syncCanvas();
      advanceLoop();
    }, {
      quarter: run.quarter,
      state: run,
      allowCancel: Boolean(allowCancel),
      onCancel: function () {
        if (myNonce !== runNonce || !run) return;
        advanceLoop();
      }
    });
  }

  function advanceLoop() {
    var next = SimCore.getNextPhase(run);
    if (next.quarter) run.quarter = next.quarter;

    if (next.phase === 'verdict') {
      showVerdict(next.isCollapse, next.collapseReason);
      return;
    }

    if (next.phase === 'proposal') {
      renderHud();
      openProposalTerminal(false);
      return;
    }

    if (next.phase === 'minigame') {
      if (Cards) Cards.hide();
      var myNonce = runNonce;
      var pulseColor = next.gameId === 'vault_defense' ? '#00f5ff' : next.gameId === 'rti_radar' ? '#34d399' : '#f43f5e';
      MiniGames.launch(next.gameId, {
        role: run.roleId,
        preset: run.preset,
        onComplete: function (outcome) {
          if (myNonce !== runNonce || !run) return;
          SimCore.applyMiniGameOutcome(run, outcome);
          spawnDeltaPopups(run.lastDeltas);
          if (Canvas) Canvas.triggerPulse(pulseColor);
          if (SimCore.checkCollapse(run)) {
            advanceLoop();
            return;
          }
          if (next.gameId === 'cliff_runner') {
            run.act3MiniDone = true;
            renderHud();
            syncCanvas();
            advanceLoop();
          } else {
            startAct(next.nextAct);
          }
        }
      });
      return;
    }

    renderHud();
    syncCanvas();
    Cards.showCard(next.card, run.roleId, {
      canSecurityOverride: run.presetId === 'arbitrum' && run.act >= 2 && !run.securityOverrideUsed,
      onSecurityOverride: function () {
        if (!run || !SimCore.applySecurityOverride(run)) return;
        spawnDeltaPopups(run.lastDeltas);
        if (Audio) Audio.playAlarm();
        showToast('Arbitrum Security Override: Crisis bypassed (-10 Trust)');
        renderHud();
        syncCanvas();
        advanceLoop();
      }
    });
  }

  function showToast(msg) {
    var toast = document.getElementById('citadel-toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-visible');
    setTimeout(function () {
      toast.classList.remove('is-visible');
    }, 3200);
  }

  function handleCardChoose(side, choice, card, meta) {
    if (!run) return;
    SimCore.applyCardChoice(run, card, choice, meta);
    spawnDeltaPopups(run.lastDeltas);
    if (run.lastBoomerangs && run.lastBoomerangs.length) {
      if (Audio) Audio.playAlarm();
      showToast('SHOCK: ' + run.lastBoomerangs.join(' | '));
    }
    if (Canvas) {
      var role = getRole(run.preset, run.roleId);
      Canvas.triggerPulse(role.accentHex);
    }
    renderHud();
    syncCanvas();
    advanceLoop();
  }

  function handleRolePower(roleId, outcome) {
    if (!run) return;
    if (roleId === 'holder') {
      if (outcome && outcome.trust) {
        SimCore.applyEffects(run, { trust: outcome.trust }, {});
        spawnDeltaPopups(run.lastDeltas);
      }
      if (Canvas) Canvas.triggerPulse('#00f5ff');
      renderHud();
      syncCanvas();
    } else if (roleId === 'delegate') {
      if (!SimCore.applySunsetVeto(run)) return;
      spawnDeltaPopups(run.lastDeltas);
      if (run.lastBoomerangs && run.lastBoomerangs.length) {
        if (Audio) Audio.playAlarm();
        showToast('SHOCK: ' + run.lastBoomerangs.join(' | '));
      }
      if (Canvas) Canvas.triggerPulse('#c084fc');
      renderHud();
      syncCanvas();
      advanceLoop();
    } else if (roleId === 'foundation') {
      run.escrowShieldActive = true;
      if (Canvas) Canvas.triggerPulse('#fbbf24');
    }
  }

  function startRunWithConfig(cfg) {
    if (Identity && els.handleInput) {
      Identity.setHandle(els.handleInput.value);
    }
    runNonce += 1;
    setupState.launched = true;
    var preset = getPreset(cfg.presetId || setupState.presetId);
    var roleId = cfg.roleId || setupState.roleId;
    var mode = cfg.mode || (cfg.dailyLabel ? 'daily' : 'standard');
    var customCards = (mode === 'daily' || mode === 'challenge' || !CardStudio) ? [] : CardStudio.getCustomCards();
    run = SimCore.createRunState({
      preset: preset,
      roleId: roleId,
      tag: Identity ? Identity.getDisplayLabel() : 'Guest Steward',
      mode: mode,
      seedStr: cfg.seedStr || (Deck && Deck.generateRunSeed ? Deck.generateRunSeed() : 'RUN-CITADEL'),
      dailyLabel: cfg.dailyLabel || '',
      customCards: customCards
    }, Deck);

    if (Audio) {
      Audio.playLaunch();
      Audio.toggleAmbient(true);
    }
    if (Canvas) {
      var role = getRole(preset, roleId);
      Canvas.triggerPulse(role.accentHex);
    }

    els.verdictOverlay.classList.remove('is-open');
    els.startOverlay.classList.add('is-hidden');
    els.hudRoot.classList.add('is-visible');

    if (Cards) Cards.refillPower();
    showToast('2029 Forecast: A Bear Storm of unknown severity hits in Act III.');
    advanceLoop();
  }

  function launchCitadel() {
    startRunWithConfig({ presetId: setupState.presetId, roleId: setupState.roleId });
  }

  function renderStoredDailyVerdict(saved) {
    var v = saved && saved.verdict;
    if (!v) return false;
    els.startOverlay.classList.add('is-hidden');
    els.hudRoot.classList.add('is-visible');
    els.verdictOverlay.innerHTML = '';
    var box = document.createElement('div');
    box.className = 'verdict-card' + (v.isCollapse ? ' is-collapse' : '');

    var notice = document.createElement('div');
    notice.className = 'daily-banner';
    notice.textContent = "Today's UTC Daily Citadel is complete \u2014 share your card or play Standard / Challenge mode.";
    box.appendChild(notice);

    var h2 = document.createElement('h2');
    h2.textContent = v.chainName + ' \u2022 ' + v.runwayStatus;
    box.appendChild(h2);

    var archEl = document.createElement('div');
    archEl.className = 'verdict-archetype';
    archEl.textContent = 'Archetype: ' + (v.archetype || 'Citadel Survivor');
    box.appendChild(archEl);

    if (v.causalRoast) {
      var roastEl = document.createElement('div');
      roastEl.className = 'verdict-roast';
      roastEl.textContent = v.causalRoast;
      box.appendChild(roastEl);
    }
    if (v.emojiGrid) {
      var gridEl = document.createElement('div');
      gridEl.className = 'verdict-emoji-grid';
      gridEl.textContent = v.emojiGrid;
      box.appendChild(gridEl);
    }

    var actions = document.createElement('div');
    actions.className = 'verdict-actions';
    if (Exporter) {
      var pngBtn = document.createElement('button');
      pngBtn.type = 'button';
      pngBtn.className = 'btn-ghost';
      pngBtn.textContent = 'Download PNG';
      pngBtn.addEventListener('click', function () { Exporter.downloadPng(v); });
      actions.appendChild(pngBtn);

      var xBtn = document.createElement('button');
      xBtn.type = 'button';
      xBtn.className = 'btn-ghost';
      xBtn.textContent = 'Copy X Grid';
      xBtn.addEventListener('click', function () {
        Exporter.copyXGrid(v, global.location.href, function () {
          xBtn.textContent = 'Copied!';
          setTimeout(function () { xBtn.textContent = 'Copy X Grid'; }, 1500);
        });
      });
      actions.appendChild(xBtn);

      var shareLink = document.createElement('a');
      shareLink.className = 'btn-ghost';
      shareLink.href = Exporter.getXIntentUrl(v, global.location.href);
      shareLink.target = '_blank';
      shareLink.rel = 'noopener noreferrer';
      shareLink.textContent = 'Share on X';
      shareLink.addEventListener('click', function () {
        Exporter.copyOrDownloadPng(v, showToast);
      });
      actions.appendChild(shareLink);
    }
    if (Era2) {
      var era2DailyBtn = document.createElement('button');
      era2DailyBtn.type = 'button';
      era2DailyBtn.className = 'btn-era2';
      era2DailyBtn.textContent = 'Continue to Era 2 (2031\u20132037): Sovereign & Futarchy Lab \u2192';
      era2DailyBtn.addEventListener('click', function () { openEra2Lab(v); });
      actions.appendChild(era2DailyBtn);
    }
    var backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'btn-launch';
    backBtn.textContent = 'Back to Setup';
    backBtn.addEventListener('click', restartToSetup);
    actions.appendChild(backBtn);

    box.appendChild(actions);
    els.verdictOverlay.appendChild(box);
    els.verdictOverlay.classList.add('is-open');
    return true;
  }

  function launchDailyCitadel() {
    var dateStr = new Date().toISOString().slice(0, 10);
    var utcKey = 'citadel_daily_done_' + dateStr;
    try {
      var raw = global.localStorage.getItem(utcKey);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.verdict && renderStoredDailyVerdict(parsed)) return;
        if (parsed && parsed.started) {
          showToast("Today's UTC Daily Citadel was already started \u2014 play Standard or Challenge mode.");
          return;
        }
      }
    } catch (err) {}
    var dailyCfg = Deck.getDailyConfig(dateStr, DATA.presets);
    var dailyDisplay = 'DAILY #' + dateStr;
    try {
      global.localStorage.setItem(utcKey, JSON.stringify({
        started: true,
        presetId: dailyCfg.presetId,
        roleId: dailyCfg.roleId,
        seedStr: dailyCfg.seedStr,
        dailyLabel: dailyDisplay
      }));
    } catch (err) {}
    setupState.presetId = dailyCfg.presetId;
    setupState.roleId = dailyCfg.roleId;
    startRunWithConfig({
      presetId: dailyCfg.presetId,
      roleId: dailyCfg.roleId,
      mode: 'daily',
      seedStr: dailyCfg.seedStr,
      dailyLabel: dailyDisplay
    });
  }

  function restartToSetup() {
    if (Audio) Audio.playClick();
    runNonce += 1;
    if (MiniGames && typeof MiniGames.abort === 'function') MiniGames.abort();
    if (Cards) Cards.hide();
    if (els.glossaryPopover) els.glossaryPopover.classList.remove('is-open');
    if (els.terminalModal) {
      els.terminalModal.classList.remove('is-open');
      els.terminalModal.innerHTML = '';
    }
    if (els.era2Modal) {
      els.era2Modal.classList.remove('is-open');
      els.era2Modal.innerHTML = '';
    }
    setupState.launched = false;
    run = null;
    els.verdictOverlay.classList.remove('is-open');
    els.hudRoot.classList.remove('is-visible');
    els.startOverlay.classList.remove('is-hidden');
    renderStartScreen();
    syncCanvas();
  }

  function init() {
    els = {
      canvas: document.getElementById('citadel-canvas'),
      startOverlay: document.getElementById('start-overlay'),
      chainPills: document.getElementById('chain-pills'),
      presetMeta: document.getElementById('preset-meta'),
      chainRuleBadge: document.getElementById('chain-rule-badge'),
      dailyBanner: document.getElementById('daily-banner'),
      debtStrip: document.getElementById('debt-strip'),
      roleGrid: document.getElementById('role-grid'),
      handleInput: document.getElementById('handle-input'),
      startMuteBtn: document.getElementById('start-mute-btn'),
      launchBtn: document.getElementById('launch-btn'),
      hudRoot: document.getElementById('hud-root'),
      meterVault: document.querySelector('.meter--vault'),
      meterBuilders: document.querySelector('.meter--builders'),
      meterOverhead: document.querySelector('.meter--overhead'),
      meterTrust: document.querySelector('.meter--trust'),
      valVault: document.getElementById('val-vault'),
      fillVault: document.getElementById('fill-vault'),
      valBuilders: document.getElementById('val-builders'),
      fillBuilders: document.getElementById('fill-builders'),
      valOverhead: document.getElementById('val-overhead'),
      fillOverhead: document.getElementById('fill-overhead'),
      valTrust: document.getElementById('val-trust'),
      fillTrust: document.getElementById('fill-trust'),
      hudQuarter: document.getElementById('hud-quarter'),
      hudDaily: document.getElementById('hud-daily'),
      hudChain: document.getElementById('hud-chain'),
      hudRole: document.getElementById('hud-role'),
      hudFatigue: document.getElementById('hud-fatigue'),
      hudIdentity: document.getElementById('hud-identity'),
      proposeBtn: document.getElementById('propose-btn'),
      glossaryBtn: document.getElementById('glossary-btn'),
      glossaryPopover: document.getElementById('glossary-popover'),
      glossaryCloseBtn: document.getElementById('glossary-close-btn'),
      hudMuteBtn: document.getElementById('hud-mute-btn'),
      restartBtn: document.getElementById('restart-btn'),
      cardHost: document.getElementById('card-host'),
      terminalModal: document.getElementById('terminal-modal'),
      era2Modal: document.getElementById('era2-modal'),
      verdictOverlay: document.getElementById('verdict-overlay')
    };

    if (Canvas && els.canvas) Canvas.init(els.canvas);
    if (Cards && els.cardHost) {
      Cards.init(els.cardHost, {
        onChoose: handleCardChoose,
        onPreview: setPreviewDots,
        onPower: handleRolePower,
        onInspectRisk: function (card) {
          return run ? SimCore.previewCardRisk(run, card) : null;
        },
        onOpenGlossary: function () {
          if (els.glossaryPopover) els.glossaryPopover.classList.toggle('is-open');
        }
      });
    }

    if (els.handleInput && Identity) {
      els.handleInput.value = Identity.getHandle();
    }

    els.startMuteBtn.addEventListener('click', function () {
      if (!Audio) return;
      Audio.setMuted(!Audio.isMuted());
      updateMuteButtons();
    });
    els.hudMuteBtn.addEventListener('click', function () {
      if (!Audio) return;
      Audio.setMuted(!Audio.isMuted());
      updateMuteButtons();
    });
    els.launchBtn.addEventListener('click', launchCitadel);
    var dailyBtn = document.getElementById('daily-btn');
    if (dailyBtn) dailyBtn.addEventListener('click', launchDailyCitadel);
    if (els.glossaryBtn && els.glossaryPopover) {
      els.glossaryBtn.addEventListener('click', function () {
        if (Audio) Audio.playClick();
        els.glossaryPopover.classList.toggle('is-open');
      });
    }
    if (els.glossaryCloseBtn && els.glossaryPopover) {
      els.glossaryCloseBtn.addEventListener('click', function () {
        els.glossaryPopover.classList.remove('is-open');
      });
    }
    els.restartBtn.addEventListener('click', restartToSetup);
    if (els.proposeBtn) {
      els.proposeBtn.addEventListener('click', function () {
        if (Audio) Audio.playClick();
        openProposalTerminal(true);
      });
    }

    [
      { id: 'arcade-vault-btn', gameId: 'vault_defense' },
      { id: 'arcade-rti-btn', gameId: 'rti_radar' },
      { id: 'arcade-cliff-btn', gameId: 'cliff_runner' }
    ].forEach(function (cfg) {
      var btn = document.getElementById(cfg.id);
      if (!btn || !MiniGames) return;
      btn.addEventListener('click', function () {
        if (Audio) Audio.playClick();
        MiniGames.launch(cfg.gameId, {
          role: setupState.roleId,
          preset: getPreset(setupState.presetId),
          onComplete: function () {
            if (Canvas) Canvas.triggerPulse('#00f5ff');
          }
        });
      });
    });

    var hofStartBtn = document.getElementById('start-hof-btn');
    if (hofStartBtn) {
      hofStartBtn.addEventListener('click', function () {
        if (Audio) Audio.playClick();
        openHallOfFame();
      });
    }
    var studioStartBtn = document.getElementById('start-studio-btn');
    if (studioStartBtn && CardStudio) {
      studioStartBtn.addEventListener('click', function () {
        if (Audio) Audio.playClick();
        CardStudio.openModal(els.terminalModal);
      });
    }

    if (CardStudio) {
      CardStudio.checkUrlHashImport();
    }

    renderStartScreen();
    updateMuteButtons();
    renderHud();
    syncCanvas();

    if (Deck && global.location && global.location.hash) {
      var ch = Deck.parseChallengeHash(global.location.hash, DATA.presets);
      if (ch) {
        setupState.presetId = ch.presetId;
        setupState.roleId = ch.roleId;
        startRunWithConfig({
          presetId: ch.presetId,
          roleId: ch.roleId,
          mode: 'challenge',
          seedStr: ch.seedStr,
          dailyLabel: 'CHALLENGE'
        });
      }
    }
  }

  global.CitadelGame = {
    restart: restartToSetup
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
