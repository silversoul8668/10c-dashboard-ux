(function (global) {
  'use strict';

  function drawBar(ctx, x, y, w, label, pct, color) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(label, x, y);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'right';
    ctx.fillText(pct + '%', x + w, y);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x, y + 12, w, 16);

    ctx.fillStyle = color;
    ctx.fillRect(x, y + 12, Math.max(4, Math.round((w * pct) / 100)), 16);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y + 12, w, 16);
  }

  function renderPostMortemCanvas(data) {
    var c = document.createElement('canvas');
    c.width = 1200;
    c.height = 675;
    var ctx = c.getContext('2d');

    // Dark Cyberpunk Void Background
    var bg = ctx.createLinearGradient(0, 0, 1200, 675);
    bg.addColorStop(0, '#04060e');
    bg.addColorStop(0.55, '#091128');
    bg.addColorStop(1, '#060811');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1200, 675);

    // Subtle Grid
    ctx.strokeStyle = 'rgba(0, 245, 255, 0.06)';
    ctx.lineWidth = 1;
    for (var gx = 0; gx < 1200; gx += 48) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, 675);
      ctx.stroke();
    }
    for (var gy = 0; gy < 675; gy += 48) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(1200, gy);
      ctx.stroke();
    }

    // Outer Neon Frame
    ctx.strokeStyle = '#00f5ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, 1152, 627);

    // Top Header
    ctx.fillStyle = '#00f5ff';
    ctx.font = 'bold 24px monospace';
    var headerText = 'CITADEL OF 10C \u2022 2027\u20132030 POST-MORTEM' + (data.dailyLabel ? '  \u2022  ' + data.dailyLabel : '');
    ctx.fillText(headerText, 54, 72, 820);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 20px monospace';
    var metaLine = (data.chainName || 'Generic DAO') +
      (data.tag ? '  \u2022  ' + data.tag : '') +
      (data.archetype ? '  \u2022  ' + data.archetype.toUpperCase() : '');
    ctx.fillText(metaLine, 54, 108, 820);

    // Runway Verdict Badge (Top Right)
    var verdict = (data.runwayStatus || 'SURVIVED').toUpperCase();
    var vColor = verdict === 'SURVIVED' ? '#34d399' : verdict === 'CRITICAL' ? '#fbbf24' : '#fb7185';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.strokeStyle = vColor;
    ctx.lineWidth = 2;
    ctx.fillRect(890, 48, 256, 62);
    ctx.strokeRect(890, 48, 256, 62);
    ctx.fillStyle = vColor;
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(verdict, 1018, 88);
    ctx.textAlign = 'left';

    // Career Arc Badge
    ctx.fillStyle = 'rgba(192, 132, 252, 0.14)';
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 1.5;
    ctx.fillRect(54, 140, 1092, 58);
    ctx.strokeRect(54, 140, 1092, 58);
    ctx.fillStyle = '#c084fc';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('CAREER ARC:', 74, 175);
    ctx.fillStyle = '#ffffff';
    ctx.font = '18px monospace';
    ctx.fillText((data.careerArc || []).join(' -> '), 210, 175, 920);

    // On-Chain Proposal Stamp
    var prop = data.passedProposal;
    var propPassed = prop && prop.passed;
    var propColor = propPassed ? '#00f5ff' : '#f472b6';
    var propText = prop
      ? (propPassed ? 'PASSED: "' + prop.title + '"' : 'REJECTED: "' + prop.title + '"')
      : 'NO ON-CHAIN PROPOSAL ENACTED';

    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = propColor;
    ctx.fillRect(54, 218, 1092, 58);
    ctx.strokeRect(54, 218, 1092, 58);
    ctx.fillStyle = propColor;
    ctx.font = 'bold 18px monospace';
    ctx.fillText('ON-CHAIN PROPOSAL  \u2022  ' + propText, 74, 253, 1052);

    // Final 4-District Status Bars
    drawBar(ctx, 54, 322, 510, 'VAULT RUNWAY', data.vault, '#00f5ff');
    drawBar(ctx, 636, 322, 510, 'BUILDER DELIVERY', data.builders, '#34d399');
    drawBar(ctx, 54, 412, 510, 'INSTITUTIONAL OVERHEAD', data.overhead, '#fbbf24');
    drawBar(ctx, 636, 412, 510, 'CIVIC TRUST', data.trust, '#c084fc');

    // Causal Forensics Roast
    if (data.causalRoast) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = vColor;
      ctx.lineWidth = 1;
      ctx.fillRect(54, 488, 1092, 46);
      ctx.strokeRect(54, 488, 1092, 46);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 16px monospace';
      ctx.fillText(data.causalRoast, 74, 517, 1052);
    }

    // Bottom Research Firewall Strip
    ctx.fillStyle = 'rgba(6, 8, 17, 0.92)';
    ctx.fillRect(26, 585, 1148, 64);
    ctx.strokeStyle = 'rgba(0, 245, 255, 0.3)';
    ctx.beginPath();
    ctx.moveTo(26, 585);
    ctx.lineTo(1174, 585);
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '16px monospace';
    ctx.fillText('Illustrative Mechanism Game  •  10cresearch.vercel.app  •  cal.com/vaibhav-qrdvmr/30min', 54, 623);

    return c;
  }

  function buildXSummary(data) {
    var verdict = (data.runwayStatus || 'SURVIVED').toUpperCase();
    var arc = (data.careerArc || []).join(' -> ');
    var prop = data.passedProposal
      ? (data.passedProposal.passed ? 'Passed "' + data.passedProposal.title + '"' : 'Rejected "' + data.passedProposal.title + '"')
      : 'No proposal enacted';
    return [
      'CITADEL OF 10C (2027\u20132030) \u2014 ' + (data.chainName || 'Generic DAO') + ' [' + verdict + ']' + (data.dailyLabel ? ' (' + data.dailyLabel + ')' : ''),
      'Archetype: ' + (data.archetype || 'Citadel Survivor'),
      'Career Arc: ' + arc,
      'On-Chain Proposal: ' + prop,
      'Vault ' + data.vault + '% | Builders ' + data.builders + '% | Overhead ' + data.overhead + '% | Trust ' + data.trust + '%',
      '10cresearch.vercel.app'
    ].join('\n');
  }

  function sanitizeChallengeSeed(seedStr) {
    var raw = String(seedStr || '');
    if (/^[a-zA-Z0-9_-]{1,32}$/.test(raw)) return raw;
    var clean = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 32);
    return clean || 'RUN-CITADEL';
  }

  function buildChallengeHash(data) {
    var chainId = data.presetId || data.chainId || 'generic-dao';
    var roleId = data.roleId || 'holder';
    var seed = sanitizeChallengeSeed(data.seedStr || data.dailyLabel || 'seed');
    return '#challenge=' + chainId + ':' + roleId + ':' + seed;
  }

  function buildXGridShare(data, baseUrl) {
    var verdict = (data.runwayStatus || 'SURVIVED').toUpperCase();
    var header = (data.dailyLabel ? data.dailyLabel + ' ' : '') +
      (data.chainName || 'Generic DAO') + ' (' + (data.roleId || 'holder') + ') [' + verdict + ']';
    var arch = data.archetype || 'Citadel Survivor';
    var grid = data.emojiGrid || '';
    var roast = (data.causalRoast || '').slice(0, 92);
    var hash = buildChallengeHash(data);
    var url = (baseUrl ? String(baseUrl).split('#')[0] : '') + hash;
    var lines = [header + ' \u2022 ' + arch, grid, roast, url].filter(Boolean);
    var out = lines.join('\n');
    if (out.length > 258 && roast.length > 40) {
      roast = roast.slice(0, Math.max(20, roast.length - (out.length - 255))) + '...';
      out = [header + ' \u2022 ' + arch, grid, roast, url].filter(Boolean).join('\n');
    }
    return out;
  }

  function getXIntentUrl(data, baseUrl) {
    return 'https://x.com/intent/tweet?text=' + encodeURIComponent(buildXGridShare(data, baseUrl));
  }

  var CitadelExport = {
    buildXSummary: buildXSummary,
    buildXGridShare: buildXGridShare,
    getXIntentUrl: getXIntentUrl,
    buildChallengeHash: buildChallengeHash,

    downloadPng: function (data) {
      var canvas = renderPostMortemCanvas(data);
      var url = canvas.toDataURL('image/png');
      var a = document.createElement('a');
      a.href = url;
      a.download = 'citadel-10c-' + (data.presetId || 'run') + '-postmortem.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    },

    copyXGrid: function (data, baseUrl, onDone) {
      var text = buildXGridShare(data, baseUrl);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          if (onDone) onDone(true);
        }).catch(function () {
          if (onDone) onDone(false);
        });
      } else {
        if (onDone) onDone(false);
      }
      return text;
    },

    copyXSummary: function (data, onDone) {
      var text = buildXSummary(data);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          if (onDone) onDone(true);
        }).catch(function () {
          if (onDone) onDone(false);
        });
      } else {
        if (onDone) onDone(false);
      }
      return text;
    }
  };

  global.CitadelExport = CitadelExport;
})(window);
