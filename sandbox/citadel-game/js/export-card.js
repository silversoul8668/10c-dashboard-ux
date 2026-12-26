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

  function buildShortXPost(data, baseUrl) {
    var hash = buildChallengeHash(data);
    var url = (baseUrl ? String(baseUrl).split('#')[0] : '') + hash;
    return 'I just tried CITADEL OF 10C \u2014 you try it too!\n' + url;
  }

  function getXIntentUrl(data, baseUrl, era2Sim) {
    var text = era2Sim ? buildShort11YearXPost(data, era2Sim, baseUrl) : buildShortXPost(data, baseUrl);
    return 'https://x.com/intent/tweet?text=' + encodeURIComponent(text);
  }

  function render11YearCanvas(verdict, era2Sim) {
    var c = document.createElement('canvas');
    c.width = 1200;
    c.height = 675;
    var ctx = c.getContext('2d');

    var bg = ctx.createLinearGradient(0, 0, 1200, 675);
    bg.addColorStop(0, '#04060e');
    bg.addColorStop(0.55, '#091128');
    bg.addColorStop(1, '#060811');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1200, 675);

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

    ctx.strokeStyle = '#00f5ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, 1152, 627);

    var s = (era2Sim && era2Sim.summary) || {};
    var status = (s.finalStatus || 'SURVIVED').toUpperCase();
    var vColor = status === 'SOVEREIGN' || status === 'SURVIVED' ? '#34d399' : status === 'CRITICAL' ? '#fbbf24' : '#fb7185';

    ctx.fillStyle = '#00f5ff';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('CITADEL OF 10C \u2022 11-YEAR (2027\u20132037) POST-MORTEM', 54, 72, 820);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 19px monospace';
    var metaLine = (verdict.chainName || 'Generic DAO') +
      (verdict.tag ? '  \u2022  ' + verdict.tag : '') +
      '  \u2022  ' + (s.archetype2037 || 'Post-Emission Survivor').toUpperCase();
    ctx.fillText(metaLine, 54, 108, 820);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.strokeStyle = vColor;
    ctx.lineWidth = 2;
    ctx.fillRect(890, 48, 256, 62);
    ctx.strokeRect(890, 48, 256, 62);
    ctx.fillStyle = vColor;
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(status, 1018, 88);
    ctx.textAlign = 'left';

    var cfg = (era2Sim && era2Sim.config) || {};
    ctx.fillStyle = 'rgba(192, 132, 252, 0.14)';
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 1.5;
    ctx.fillRect(54, 136, 1092, 52);
    ctx.strokeRect(54, 136, 1092, 52);
    ctx.fillStyle = '#c084fc';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('ERA 2 STACK:', 74, 167);
    ctx.fillStyle = '#ffffff';
    ctx.font = '15px monospace';
    ctx.fillText(
      'Futarchy: ' + (cfg.futarchyMode || 'commercial_only') +
      ' | Identity: ' + (cfg.identityMode || 'token_weighted') +
      ' | Court: ' + (cfg.highCourtMode || 'off') +
      ' | Tariff: ' + ((era2Sim && era2Sim.serviceTariffPct) || 12) + '%',
      195, 167, 935
    );

    drawBar(ctx, 54, 224, 510, '2037 VAULT RUNWAY', s.endVault || 0, '#00f5ff');
    drawBar(ctx, 636, 224, 510, '2037 BUILDER DELIVERY', s.endBuilders || 0, '#34d399');
    drawBar(ctx, 54, 304, 510, '2037 OVERHEAD', s.endOverhead || 0, '#fbbf24');
    drawBar(ctx, 636, 304, 510, '2037 CIVIC TRUST', s.endTrust || 0, '#c084fc');

    // Trajectory Sparkline Box (2031-2037)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = 'rgba(0, 245, 255, 0.35)';
    ctx.fillRect(54, 376, 1092, 130);
    ctx.strokeRect(54, 376, 1092, 130);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('2031\u20132037 VAULT & EARNED SERVICE REVENUE (Recycled Capital != Earned Revenue)', 74, 402);

    var yrs = (era2Sim && era2Sim.years) || [];
    if (yrs.length > 1) {
      var sx0 = 84;
      var sx1 = 1110;
      var sy0 = 492;
      var sy1 = 416;
      ctx.strokeStyle = '#00f5ff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (var i = 0; i < yrs.length; i++) {
        var px = sx0 + ((sx1 - sx0) * i) / (yrs.length - 1);
        var py = sy0 - ((sy0 - sy1) * yrs[i].vault) / 100;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '12px monospace';
        ctx.fillText(String(yrs[i].year), px - 14, 502);
      }
      ctx.stroke();

      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (var j = 0; j < yrs.length; j++) {
        var rx = sx0 + ((sx1 - sx0) * j) / (yrs.length - 1);
        var ry = sy0 - ((sy0 - sy1) * Math.min(100, yrs[j].earnedRevenue * 2)) / 100;
        if (j === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.stroke();
    }

    if (s.causalSummary) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = vColor;
      ctx.lineWidth = 1;
      ctx.fillRect(54, 520, 1092, 46);
      ctx.strokeRect(54, 520, 1092, 46);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 15px monospace';
      ctx.fillText(s.causalSummary, 74, 548, 1052);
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
    ctx.fillText('Illustrative Mechanism Game  \u2022  10cresearch.vercel.app  \u2022  cal.com/vaibhav-qrdvmr/30min', 54, 623);

    return c;
  }

  function buildShort11YearXPost(verdict, era2Sim, baseUrl) {
    var hash = buildChallengeHash(verdict);
    var url = (baseUrl ? String(baseUrl).split('#')[0] : '') + hash;
    var status = (era2Sim && era2Sim.summary && era2Sim.summary.finalStatus) || 'Survived';
    return 'I steered ' + (verdict.chainName || 'Generic DAO') + ' through 11 years (2027\u20132037) in CITADEL OF 10C [' + status + '] \u2014 try my seed!\n' + url;
  }

  function copyCanvasOrFallback(canvas, fallbackFn, copiedMsg, downloadedMsg, onNotify) {
    if (typeof ClipboardItem !== 'undefined' && navigator.clipboard && navigator.clipboard.write && canvas && canvas.toBlob) {
      try {
        var blobPromise = new Promise(function (resolve, reject) {
          canvas.toBlob(function (blob) {
            if (blob) resolve(blob);
            else reject(new Error('toBlob failed'));
          }, 'image/png');
        });
        navigator.clipboard.write([new ClipboardItem({ 'image/png': blobPromise })]).then(function () {
          if (onNotify) onNotify(copiedMsg);
        }).catch(function () {
          fallbackFn();
          if (onNotify) onNotify(downloadedMsg);
        });
        return;
      } catch (e) {}
    }
    fallbackFn();
    if (onNotify) onNotify(downloadedMsg);
  }

  var CitadelExport = {
    buildXSummary: buildXSummary,
    buildXGridShare: buildXGridShare,
    buildShortXPost: buildShortXPost,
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

    download11YearPng: function (verdict, era2Sim) {
      var canvas = render11YearCanvas(verdict, era2Sim);
      var url = canvas.toDataURL('image/png');
      var a = document.createElement('a');
      a.href = url;
      a.download = 'citadel-10c-' + (verdict.presetId || 'run') + '-2027-2037-postmortem.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    },

    copyOrDownloadPng: function (data, onNotify) {
      var canvas = renderPostMortemCanvas(data);
      copyCanvasOrFallback(
        canvas,
        function () { CitadelExport.downloadPng(data); },
        'PNG copied! Press Ctrl+V in X to attach your card.',
        'PNG downloaded! Attach it to your X post.',
        onNotify
      );
    },

    copyOrDownload11YearPng: function (era1Verdict, era2Result, onNotify) {
      var canvas = render11YearCanvas(era1Verdict, era2Result);
      copyCanvasOrFallback(
        canvas,
        function () { CitadelExport.download11YearPng(era1Verdict, era2Result); },
        '11-Year PNG copied! Press Ctrl+V in X to attach.',
        '11-Year PNG downloaded! Attach it to your X post.',
        onNotify
      );
    },

    share11YearOnXWithPng: function (verdict, era2Sim, baseUrl, onNotify) {
      var canvas = render11YearCanvas(verdict, era2Sim);
      var shortText = buildShort11YearXPost(verdict, era2Sim, baseUrl);
      var intentUrl = 'https://x.com/intent/tweet?text=' + encodeURIComponent(shortText);

      function openIntent() {
        global.open(intentUrl, '_blank', 'noopener,noreferrer');
      }

      function fallbackDownload() {
        CitadelExport.download11YearPng(verdict, era2Sim);
        if (onNotify) onNotify('11-Year PNG downloaded! Attach it to your X post.');
        openIntent();
      }

      if (!canvas || !canvas.toBlob) {
        fallbackDownload();
        return;
      }

      canvas.toBlob(function (blob) {
        if (!blob) {
          fallbackDownload();
          return;
        }
        if (typeof ClipboardItem !== 'undefined' && navigator.clipboard && navigator.clipboard.write) {
          try {
            var item = new ClipboardItem({ 'image/png': blob });
            navigator.clipboard.write([item]).then(function () {
              if (onNotify) onNotify('11-Year PNG copied! Press Ctrl+V in X to attach.');
              openIntent();
            }).catch(function () {
              fallbackDownload();
            });
          } catch (e) {
            fallbackDownload();
          }
        } else {
          fallbackDownload();
        }
      }, 'image/png');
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
    },

    shareOnXWithPng: function (data, baseUrl, onNotify) {
      var canvas = renderPostMortemCanvas(data);
      var shortText = buildShortXPost(data, baseUrl);
      var intentUrl = getXIntentUrl(data, baseUrl);

      function openIntent() {
        global.open(intentUrl, '_blank', 'noopener,noreferrer');
      }

      function fallbackDownload() {
        CitadelExport.downloadPng(data);
        if (onNotify) onNotify('PNG downloaded! Attach it to your X post.');
        openIntent();
      }

      if (!canvas || !canvas.toBlob) {
        fallbackDownload();
        return;
      }

      canvas.toBlob(function (blob) {
        if (!blob) {
          fallbackDownload();
          return;
        }

        var canShareFiles = false;
        var file = null;
        if (typeof File !== 'undefined' && navigator.share && navigator.canShare) {
          try {
            file = new File([blob], 'citadel-10c-verdict.png', { type: 'image/png' });
            canShareFiles = navigator.canShare({ files: [file] });
          } catch (e) {
            canShareFiles = false;
          }
        }

        if (canShareFiles && file) {
          navigator.share({ files: [file], text: shortText }).catch(function (err) {
            if (err && err.name === 'AbortError') return;
            fallbackDownload();
          });
          return;
        }

        if (typeof ClipboardItem !== 'undefined' && navigator.clipboard && navigator.clipboard.write) {
          try {
            var item = new ClipboardItem({ 'image/png': blob });
            navigator.clipboard.write([item]).then(function () {
              if (onNotify) onNotify('PNG copied! Press Ctrl+V in X to attach your card.');
              openIntent();
            }).catch(function () {
              fallbackDownload();
            });
          } catch (e) {
            fallbackDownload();
          }
        } else {
          fallbackDownload();
        }
      }, 'image/png');
    }
  };

  global.CitadelExport = CitadelExport;
})(window);
