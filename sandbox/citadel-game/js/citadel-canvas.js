(function (global) {
  'use strict';

  var MAX_DPR = 1.5;
  var MAX_PARTICLES = 120;

  var canvas = null;
  var ctx = null;
  var width = 1280;
  var height = 720;
  var dpr = 1;
  var rafId = null;
  var lastTime = 0;
  var elapsed = 0;

  var targetState = {
    vault: 60,
    builders: 55,
    overhead: 65,
    trust: 55,
    fatigue: 35,
    boundedCalendar: false,
    role: 'holder',
    weather: 'clear',
    lmsActive: false
  };

  var liveState = {
    vault: 60,
    builders: 55,
    overhead: 65,
    trust: 55,
    fatigue: 35
  };

  var pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  var pulses = [];
  var voteBeams = [];
  var lightningAlpha = 0;
  var nextLightning = 5.5;

  // Particle pools (total <= 120)
  var stars = [];
  var packets = [];
  var rain = [];
  var drones = [];
  var skyline = [];

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function initPools() {
    stars = [];
    packets = [];
    rain = [];
    drones = [];
    skyline = [];

    for (var i = 0; i < 36; i++) {
      stars.push({
        x: Math.random(),
        y: Math.random() * 0.52,
        r: 0.7 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.8 + Math.random() * 1.6
      });
    }

    for (var j = 0; j < 26; j++) {
      packets.push({
        x: Math.random(),
        y: 0.25 + Math.random() * 0.6,
        vy: -(0.015 + Math.random() * 0.035),
        vx: (Math.random() - 0.5) * 0.008,
        size: 1.8 + Math.random() * 2.4,
        alpha: 0.35 + Math.random() * 0.55
      });
    }

    for (var k = 0; k < 52; k++) {
      rain.push({
        x: Math.random(),
        y: Math.random(),
        len: 14 + Math.random() * 22,
        speed: 0.85 + Math.random() * 0.65,
        alpha: 0.25 + Math.random() * 0.45
      });
    }

    for (var d = 0; d < 5; d++) {
      drones.push({
        x: 0.15 + d * 0.18,
        y: 0.22 + (d % 3) * 0.08,
        phase: d * 1.4,
        speed: 0.028 + (d % 2) * 0.014,
        dir: d % 2 === 0 ? 1 : -1
      });
    }

    for (var s = 0; s < 26; s++) {
      skyline.push({
        x: s / 26,
        w: 0.032 + (s % 4) * 0.011,
        h: 0.14 + ((s * 37) % 100) / 420,
        hue: s % 3 === 0 ? '#111936' : '#0b1024'
      });
    }
  }

  function resize() {
    if (!canvas) return;
    dpr = Math.min(global.devicePixelRatio || 1, MAX_DPR);
    width = global.innerWidth || 1280;
    height = global.innerHeight || 720;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
  }

  function drawIsoBlock(x, y, w, h, depth, frontColor, sideColor, topColor, glowColor) {
    ctx.save();
    if (glowColor) {
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 12;
    }

    // Front face
    ctx.fillStyle = frontColor;
    ctx.fillRect(x, y - h, w, h);

    // Side 2.5D depth face (right)
    ctx.fillStyle = sideColor;
    ctx.beginPath();
    ctx.moveTo(x + w, y - h);
    ctx.lineTo(x + w + depth, y - h - depth * 0.45);
    ctx.lineTo(x + w + depth, y - depth * 0.45);
    ctx.lineTo(x + w, y);
    ctx.closePath();
    ctx.fill();

    // Top roof face
    ctx.fillStyle = topColor;
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.lineTo(x + depth, y - h - depth * 0.45);
    ctx.lineTo(x + w + depth, y - h - depth * 0.45);
    ctx.lineTo(x + w, y - h);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawWindowGrid(x, y, w, h, cols, rows, color, density, seed) {
    var padX = w * 0.14;
    var padY = h * 0.08;
    var cellW = (w - padX * 2) / cols;
    var cellH = (h - padY * 2) / rows;
    ctx.fillStyle = color;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var hash = ((r * 13 + c * 7 + seed) % 10) / 10;
        if (hash <= density) {
          var wx = x + padX + c * cellW + 1;
          var wy = y - h + padY + r * cellH + 1;
          ctx.fillRect(wx, wy, Math.max(2, cellW - 3), Math.max(2, cellH - 3));
        }
      }
    }
  }

  function drawSkyAndHorizon(px, py) {
    var isStorm = targetState.weather === 'storm';
    var skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    if (isStorm) {
      skyGrad.addColorStop(0, '#12050d');
      skyGrad.addColorStop(0.5, '#220918');
      skyGrad.addColorStop(0.85, '#190b18');
      skyGrad.addColorStop(1, '#060811');
    } else {
      skyGrad.addColorStop(0, '#04060e');
      skyGrad.addColorStop(0.55, '#091128');
      skyGrad.addColorStop(0.82, '#0c1c36');
      skyGrad.addColorStop(1, '#060811');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // Stars (clear weather)
    if (!isStorm) {
      for (var i = 0; i < stars.length; i++) {
        var st = stars[i];
        var alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(elapsed * st.speed + st.phase));
        ctx.fillStyle = 'rgba(186, 230, 253, ' + alpha.toFixed(3) + ')';
        ctx.fillRect(st.x * width + px * 0.2, st.y * height + py * 0.2, st.r, st.r);
      }
    }

    // Lightning flash in storm
    if (isStorm && lightningAlpha > 0.01) {
      ctx.fillStyle = 'rgba(255, 190, 210, ' + (lightningAlpha * 0.22).toFixed(3) + ')';
      ctx.fillRect(0, 0, width, height);
    }

    // Distant horizon cyber-moon / grid sun
    var sunX = width * 0.5 + px * 0.35;
    var sunY = height * 0.42 + py * 0.25;
    var sunR = Math.min(width, height) * 0.14;
    var sunGrad = ctx.createRadialGradient(sunX, sunY, sunR * 0.1, sunX, sunY, sunR * 1.6);
    if (isStorm) {
      sunGrad.addColorStop(0, 'rgba(244, 63, 94, 0.26)');
      sunGrad.addColorStop(1, 'rgba(244, 63, 94, 0)');
    } else {
      sunGrad.addColorStop(0, 'rgba(0, 245, 255, 0.2)');
      sunGrad.addColorStop(1, 'rgba(0, 245, 255, 0)');
    }
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR * 1.6, 0, Math.PI * 2);
    ctx.fill();

    // Distant silhouette skyline
    var baseH = height * 0.76 + py * 0.35;
    for (var s = 0; s < skyline.length; s++) {
      var b = skyline[s];
      var bx = b.x * width + px * 0.35;
      var bw = b.w * width;
      var bh = b.h * height;
      ctx.fillStyle = isStorm ? '#180a16' : b.hue;
      ctx.fillRect(bx, baseH - bh, bw, bh);
    }

    // Neon fog horizon band
    var fogGrad = ctx.createLinearGradient(0, baseH - 70, 0, baseH + 40);
    if (isStorm) {
      fogGrad.addColorStop(0, 'rgba(244, 63, 94, 0)');
      fogGrad.addColorStop(0.6, 'rgba(244, 63, 94, 0.14)');
      fogGrad.addColorStop(1, 'rgba(6, 8, 17, 0.95)');
    } else {
      fogGrad.addColorStop(0, 'rgba(0, 245, 255, 0)');
      fogGrad.addColorStop(0.6, 'rgba(0, 245, 255, 0.12)');
      fogGrad.addColorStop(1, 'rgba(6, 8, 17, 0.95)');
    }
    ctx.fillStyle = fogGrad;
    ctx.fillRect(0, baseH - 70, width, 110);
  }

  function drawGroundGrid(px, py) {
    var horizonY = height * 0.76 + py * 0.5;
    ctx.fillStyle = '#060811';
    ctx.fillRect(0, horizonY, width, height - horizonY);

    ctx.save();
    ctx.strokeStyle = targetState.weather === 'storm' ? 'rgba(244, 63, 94, 0.2)' : 'rgba(0, 245, 255, 0.16)';
    ctx.lineWidth = 1;

    // Perspective lines
    var centerX = width * 0.5 + px * 0.5;
    for (var i = -10; i <= 10; i++) {
      ctx.beginPath();
      ctx.moveTo(centerX + i * 48, horizonY);
      ctx.lineTo(centerX + i * 190, height);
      ctx.stroke();
    }
    for (var r = 1; r <= 6; r++) {
      var t = (r / 6);
      var y = horizonY + t * t * (height - horizonY);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawConduits(groundY, px) {
    var pts = [
      width * 0.16 + px,
      width * 0.36 + px,
      width * 0.62 + px,
      width * 0.82 + px
    ];
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 245, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pts[0], groundY + 12);
    ctx.lineTo(pts[1], groundY + 12);
    ctx.lineTo(pts[2], groundY + 12);
    ctx.lineTo(pts[3], groundY + 12);
    ctx.stroke();

    // Animated energy pulse dots along conduit
    var p = (elapsed * 0.35) % 1;
    var dotX = lerp(pts[0], pts[3], p);
    ctx.fillStyle = '#00f5ff';
    ctx.shadowColor = '#00f5ff';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(dotX, groundY + 12, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBuilderQuarter(groundY, px) {
    // Left district: Builder Quarter (green synth cranes, rising data beams)
    var bNorm = liveState.builders / 100;
    var baseX = width * 0.11 + px * 0.75;
    var bw = Math.max(54, width * 0.068);
    var bh = height * (0.17 + bNorm * 0.16);

    drawIsoBlock(baseX, groundY, bw, bh, 18, '#0b2220', '#071716', '#113832', 'rgba(16, 185, 129, 0.25)');
    drawWindowGrid(baseX, groundY, bw, bh, 4, 9, 'rgba(52, 211, 153, ' + (0.3 + bNorm * 0.6).toFixed(2) + ')', 0.45 + bNorm * 0.45, 3);

    // Secondary workshop block
    var w2 = bw * 0.78;
    var h2 = bh * 0.66;
    drawIsoBlock(baseX + bw + 14, groundY + 4, w2, h2, 14, '#0c2723', '#081b18', '#14423a', null);
    drawWindowGrid(baseX + bw + 14, groundY + 4, w2, h2, 3, 6, 'rgba(16, 185, 129, 0.65)', 0.6, 7);

    // Synth Crane
    var craneX = baseX + bw * 0.45;
    var craneTop = groundY - bh - 34 - bNorm * 22;
    var swing = Math.sin(elapsed * 0.9) * 14 * (0.4 + bNorm * 0.6);
    ctx.save();
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(craneX, groundY - bh);
    ctx.lineTo(craneX, craneTop);
    ctx.lineTo(craneX + 44 + swing, craneTop + 6);
    ctx.stroke();

    // Rising builder data beam
    if (bNorm > 0.25) {
      var beamGrad = ctx.createLinearGradient(0, groundY - bh, 0, groundY - bh - 120 * bNorm);
      beamGrad.addColorStop(0, 'rgba(52, 211, 153, ' + (0.45 * bNorm).toFixed(2) + ')');
      beamGrad.addColorStop(1, 'rgba(52, 211, 153, 0)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(baseX + bw * 0.2, groundY - bh - 120 * bNorm, bw * 0.6, 120 * bNorm);
    }

    // Holographic sign above top spire
    drawDistrictLabel('BUILDER QUARTER', baseX + bw * 0.5, craneTop, '#34d399');
    ctx.restore();
  }

  function drawVaultTower(groundY, px) {
    // Left-center: Vault Tower (reacts to state.vault)
    var vNorm = liveState.vault / 100;
    var vx = width * 0.31 + px * 0.9;
    var vw = Math.max(66, width * 0.082);
    var vh = height * (0.24 + vNorm * 0.24);

    var glow = 'rgba(0, 245, 255, ' + (0.25 + vNorm * 0.5).toFixed(2) + ')';
    drawIsoBlock(vx, groundY, vw, vh, 24, '#0c1d38', '#071326', '#15345e', glow);
    drawWindowGrid(vx, groundY, vw, vh, 5, 12, 'rgba(0, 245, 255, ' + (0.35 + vNorm * 0.6).toFixed(2) + ')', 0.5 + vNorm * 0.45, 11);

    // Central Cyan Energy Core
    var coreX = vx + vw * 0.5;
    var coreTop = groundY - vh;
    ctx.save();
    ctx.strokeStyle = '#00f5ff';
    ctx.shadowColor = '#00f5ff';
    ctx.shadowBlur = 14 + vNorm * 12;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(coreX, groundY - 12);
    ctx.lineTo(coreX, coreTop - 26 - vNorm * 24);
    ctx.stroke();

    // Shield rings around spire
    var ringCount = vNorm > 0.65 ? 3 : vNorm > 0.35 ? 2 : 1;
    for (var r = 0; r < ringCount; r++) {
      var ry = coreTop - 10 - r * 16 + Math.sin(elapsed * 2.2 + r) * 3;
      ctx.strokeStyle = 'rgba(0, 245, 255, ' + (0.4 + vNorm * 0.5).toFixed(2) + ')';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(coreX, ry, vw * (0.48 - r * 0.08), 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    drawDistrictLabel('VAULT TOWER', coreX, coreTop - 26 - vNorm * 24, '#00f5ff');
    ctx.restore();
  }

  function drawParliamentHarbor(groundY, px) {
    // Right-center: Parliament Harbor (violet dome with pulsing ring beams reacting to trust)
    var tNorm = liveState.trust / 100;
    var cx = width * 0.60 + px * 0.9;
    var baseW = Math.max(82, width * 0.105);
    var baseH = height * 0.11;

    drawIsoBlock(cx - baseW * 0.5, groundY, baseW, baseH, 20, '#1e1035', '#130924', '#311a57', 'rgba(192, 132, 252, 0.35)');

    // Holographic Dome
    var domeR = baseW * 0.44;
    var domeY = groundY - baseH;
    var isCalmBounded = Boolean(targetState.boundedCalendar) && liveState.fatigue < 50;
    var isFatigued = !isCalmBounded && liveState.fatigue >= 60;
    var flicker = isFatigued ? (0.45 + 0.55 * Math.abs(Math.sin(elapsed * 13))) : 1;

    ctx.save();
    var domeGrad = ctx.createRadialGradient(cx, domeY - domeR * 0.4, 4, cx, domeY, domeR);
    if (isFatigued) {
      domeGrad.addColorStop(0, 'rgba(244, 63, 94, ' + (0.32 * flicker).toFixed(2) + ')');
      domeGrad.addColorStop(0.7, 'rgba(192, 132, 252, ' + (0.14 * flicker).toFixed(2) + ')');
      domeGrad.addColorStop(1, 'rgba(192, 132, 252, 0.03)');
    } else {
      domeGrad.addColorStop(0, 'rgba(216, 180, 254, ' + (0.4 + tNorm * 0.5).toFixed(2) + ')');
      domeGrad.addColorStop(0.7, 'rgba(192, 132, 252, ' + (0.22 + tNorm * 0.35).toFixed(2) + ')');
      domeGrad.addColorStop(1, 'rgba(192, 132, 252, 0.05)');
    }

    ctx.fillStyle = domeGrad;
    ctx.beginPath();
    ctx.arc(cx, domeY, domeR, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = isFatigued
      ? 'rgba(244, 63, 94, ' + (0.6 * flicker).toFixed(2) + ')'
      : isCalmBounded
        ? 'rgba(0, 245, 255, 0.85)'
        : 'rgba(192, 132, 252, ' + (0.5 + tNorm * 0.45).toFixed(2) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, domeY, domeR, Math.PI, 0);
    ctx.stroke();

    // Pulsing ring beams
    var pulsePhase = (elapsed * (0.8 + tNorm * 0.8)) % 1;
    var ringR = domeR * (0.5 + pulsePhase * 0.9);
    ctx.strokeStyle = isCalmBounded
      ? 'rgba(0, 245, 255, ' + ((1 - pulsePhase) * 0.72).toFixed(2) + ')'
      : 'rgba(192, 132, 252, ' + ((1 - pulsePhase) * 0.65 * (0.3 + tNorm * 0.7) * flicker).toFixed(2) + ')';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(cx, domeY - domeR * 0.55 - pulsePhase * 28, ringR, 9, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Fatigue & Whale Dominance Visuals
    if (isFatigued) {
      // Large amber Whale rings orbiting Parliament Harbor
      for (var w = 0; w < 2; w++) {
        var wa = elapsed * (1.1 + w * 0.5) + w * Math.PI;
        var wx = cx + Math.cos(wa) * (domeR * 1.15);
        var wy = domeY - domeR * 0.45 + Math.sin(wa) * 14;
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(wx, wy, 14, 6, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Red spam packets swarming toward dome
      for (var sp = 0; sp < 6; sp++) {
        var spProg = (elapsed * 0.9 + sp * 0.16) % 1;
        var spX = lerp(cx - 120 + sp * 48, cx, spProg);
        var spY = lerp(domeY - 120, domeY - 12, spProg);
        ctx.fillStyle = 'rgba(244, 63, 94, 0.85)';
        ctx.fillRect(spX - 2, spY - 2, 4, 4);
      }
      ctx.fillStyle = 'rgba(251, 113, 133, ' + (0.65 + 0.35 * Math.sin(elapsed * 5)).toFixed(2) + ')';
      ctx.font = 'bold 10px monospace';
      ctx.fillText('VOTER FATIGUE / WHALE DOMINANCE', cx - 94, domeY - domeR - 14);
    } else if (isCalmBounded) {
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 10px monospace';
      ctx.fillText('BOUNDED CALENDAR ACTIVE', cx - 72, domeY - domeR - 14);
    }

    drawDistrictLabel('PARLIAMENT HARBOR', cx, domeY - domeR - 34, '#c084fc');
    ctx.restore();
  }

  function drawInstitutionalPlaza(groundY, px) {
    // Right district: Institutional Plaza
    // Bloats when overhead is high; compresses into sleek glowing 1.5% LMS spire when low or lmsActive
    var oNorm = liveState.overhead / 100;
    var isLean = targetState.lmsActive || liveState.overhead <= 26;
    var ix = width * 0.77 + px * 0.75;

    if (isLean && liveState.overhead < 35) {
      // Sleek glowing 1.5% LMS spire
      var spireW = Math.max(36, width * 0.042);
      var spireH = height * 0.34;
      drawIsoBlock(ix + 16, groundY, spireW, spireH, 14, '#1b1729', '#120f1c', '#38bdf8', 'rgba(0, 245, 255, 0.4)');
      drawWindowGrid(ix + 16, groundY, spireW, spireH, 2, 14, 'rgba(56, 189, 248, 0.8)', 0.85, 19);

      ctx.save();
      ctx.fillStyle = '#38bdf8';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 10;
      ctx.font = 'bold 10px monospace';
      ctx.fillText('1.5% LMS SPIRE', ix + 2, groundY - spireH - 12);
      ctx.restore();
      drawDistrictLabel('INSTITUTIONAL PLAZA', ix + 16 + spireW * 0.5, groundY - spireH - 24, '#fbbf24');
    } else {
      // Heavy amber/magenta monolithic towers that bloat with overhead
      var bloatW = Math.max(60, width * (0.062 + oNorm * 0.045));
      var bloatH = height * (0.19 + oNorm * 0.16);
      var frontCol = oNorm > 0.6 ? '#3a1426' : '#2a1d12';
      var sideCol = oNorm > 0.6 ? '#260b18' : '#1b120b';
      var topCol = oNorm > 0.6 ? '#be185d' : '#b45309';
      var glowCol = oNorm > 0.6 ? 'rgba(244, 63, 94, 0.35)' : 'rgba(251, 191, 36, 0.28)';

      drawIsoBlock(ix, groundY, bloatW, bloatH, 22, frontCol, sideCol, topCol, glowCol);
      drawWindowGrid(ix, groundY, bloatW, bloatH, 5, 8, oNorm > 0.6 ? 'rgba(244, 114, 182, 0.75)' : 'rgba(251, 191, 36, 0.75)', 0.6, 23);

      // Annex monolith
      var aW = bloatW * 0.62;
      var aH = bloatH * 0.72;
      drawIsoBlock(ix + bloatW + 10, groundY + 4, aW, aH, 14, frontCol, sideCol, topCol, null);

      drawDistrictLabel('INSTITUTIONAL PLAZA', ix + bloatW * 0.5, groundY - bloatH, oNorm > 0.6 ? '#f472b6' : '#fbbf24');
    }
  }

  function drawDistrictLabel(text, cx, spireTopY, color) {
    var ly = clamp(spireTopY - 22, height * 0.16, height * 0.24);
    ctx.save();
    ctx.font = 'bold 10px monospace';
    var tw = ctx.measureText(text).width;
    var pw = tw + 14;
    var ph = 18;
    ctx.fillStyle = 'rgba(6, 8, 17, 0.78)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.fillRect(cx - pw * 0.5, ly - ph * 0.5, pw, ph);
    ctx.strokeRect(cx - pw * 0.5, ly - ph * 0.5, pw, ph);

    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, ly + 0.5);
    ctx.restore();
  }

  function drawAtmosphereParticles(dt) {
    var isStorm = targetState.weather === 'storm';

    if (isStorm) {
      // Slanted neon rain streaks
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.55)';
      ctx.lineWidth = 1.2;
      for (var r = 0; r < rain.length; r++) {
        var drop = rain[r];
        drop.y += drop.speed * dt;
        drop.x -= drop.speed * 0.22 * dt;
        if (drop.y > 1) {
          drop.y = -0.05;
          drop.x = Math.random() * 1.15;
        }
        var rx = drop.x * width;
        var ry = drop.y * height;
        ctx.globalAlpha = drop.alpha;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - drop.len * 0.25, ry + drop.len);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      // Floating cyan data packets
      ctx.save();
      for (var p = 0; p < packets.length; p++) {
        var pk = packets[p];
        pk.y += pk.vy * dt;
        pk.x += pk.vx * dt;
        if (pk.y < 0.12) {
          pk.y = 0.85;
          pk.x = Math.random();
        }
        ctx.fillStyle = 'rgba(0, 245, 255, ' + pk.alpha.toFixed(2) + ')';
        ctx.fillRect(pk.x * width, pk.y * height, pk.size, pk.size);
      }
      ctx.restore();
    }

    // Patrolling Observer Drones (<= 5)
    ctx.save();
    for (var d = 0; d < drones.length; d++) {
      var dr = drones[d];
      dr.x += dr.speed * dr.dir * dt;
      if (dr.x > 0.92) dr.dir = -1;
      if (dr.x < 0.08) dr.dir = 1;
      var dx = dr.x * width;
      var dy = dr.y * height + Math.sin(elapsed * 2 + dr.phase) * 8;

      ctx.fillStyle = isStorm ? '#fb7185' : '#00f5ff';
      ctx.beginPath();
      ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Tiny scan cone
      ctx.fillStyle = isStorm ? 'rgba(251, 113, 133, 0.08)' : 'rgba(0, 245, 255, 0.08)';
      ctx.beginPath();
      ctx.moveTo(dx, dy);
      ctx.lineTo(dx - 12, dy + 32);
      ctx.lineTo(dx + 12, dy + 32);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPulses(dt) {
    for (var i = pulses.length - 1; i >= 0; i--) {
      var p = pulses[i];
      p.progress += dt * 1.4;
      if (p.progress >= 1) {
        pulses.splice(i, 1);
        continue;
      }
      var radius = p.progress * Math.max(width, height) * 0.55;
      var alpha = (1 - p.progress) * 0.55;
      ctx.save();
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 3 * (1 - p.progress) + 1;
      ctx.beginPath();
      ctx.ellipse(width * 0.5, height * 0.62, radius, radius * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function render(now) {
    if (!lastTime) lastTime = now;
    var rawDt = (now - lastTime) / 1000;
    lastTime = now;
    var dt = Math.min(rawDt, 0.05); // Strict delta-time clamping
    elapsed += dt;

    // Smooth state interpolation
    var ease = Math.min(1, dt * 4.5);
    liveState.vault = lerp(liveState.vault, targetState.vault, ease);
    liveState.builders = lerp(liveState.builders, targetState.builders, ease);
    liveState.overhead = lerp(liveState.overhead, targetState.overhead, ease);
    liveState.trust = lerp(liveState.trust, targetState.trust, ease);
    liveState.fatigue = lerp(liveState.fatigue, targetState.fatigue, ease);

    pointer.x = lerp(pointer.x, pointer.tx, Math.min(1, dt * 5));
    pointer.y = lerp(pointer.y, pointer.ty, Math.min(1, dt * 5));

    // Storm lightning timer
    if (targetState.weather === 'storm') {
      nextLightning -= dt;
      if (nextLightning <= 0) {
        lightningAlpha = 1;
        nextLightning = 3.5 + Math.random() * 5;
      }
      lightningAlpha = Math.max(0, lightningAlpha - dt * 3.2);
    } else {
      lightningAlpha = 0;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    var px = pointer.x * 18;
    var py = pointer.y * 8;
    var groundY = height * 0.76 + py * 0.5;

    drawSkyAndHorizon(px, py);
    drawGroundGrid(px, py);
    drawConduits(groundY, px * 0.8);

    // 4 architectural neon districts
    drawBuilderQuarter(groundY, px);
    drawVaultTower(groundY, px);
    drawParliamentHarbor(groundY, px);
    drawInstitutionalPlaza(groundY, px);

    drawAtmosphereParticles(dt);
    drawVoteBeams(dt, groundY, px);
    drawPulses(dt);

    ctx.restore();
    rafId = global.requestAnimationFrame(render);
  }

  function onPointerMove(e) {
    var nx = (e.clientX / Math.max(1, width)) * 2 - 1;
    var ny = (e.clientY / Math.max(1, height)) * 2 - 1;
    pointer.tx = clamp(nx, -1, 1);
    pointer.ty = clamp(ny, -1, 1);
  }

  var CitadelCanvas = {
    init: function (canvasEl) {
      canvas = canvasEl;
      if (!canvas) return;
      ctx = canvas.getContext('2d', { alpha: false });
      initPools();
      resize();
      global.addEventListener('resize', resize);
      global.addEventListener('pointermove', onPointerMove, { passive: true });
      if (rafId) global.cancelAnimationFrame(rafId);
      lastTime = 0;
      rafId = global.requestAnimationFrame(render);
    },

    setState: function (next) {
      if (!next || typeof next !== 'object') return;
      if (typeof next.vault === 'number') targetState.vault = clamp(next.vault, 0, 100);
      if (typeof next.builders === 'number') targetState.builders = clamp(next.builders, 0, 100);
      if (typeof next.overhead === 'number') targetState.overhead = clamp(next.overhead, 0, 100);
      if (typeof next.trust === 'number') targetState.trust = clamp(next.trust, 0, 100);
      if (typeof next.fatigue === 'number') targetState.fatigue = clamp(next.fatigue, 0, 100);
      if (typeof next.boundedCalendar === 'boolean') targetState.boundedCalendar = next.boundedCalendar;
      if (typeof next.role === 'string') targetState.role = next.role;
      if (next.weather === 'clear' || next.weather === 'storm') targetState.weather = next.weather;
      if (typeof next.lmsActive === 'boolean') targetState.lmsActive = next.lmsActive;
    },

    triggerPulse: function (colorHex) {
      pulses.push({
        color: colorHex || '#00f5ff',
        progress: 0
      });
    },

    getParticleLimit: function () {
      return MAX_PARTICLES;
    },

    pause: function () {
      if (rafId) {
        global.cancelAnimationFrame(rafId);
        rafId = null;
      }
    },

    resume: function () {
      if (!rafId && canvas) {
        lastTime = 0;
        rafId = global.requestAnimationFrame(render);
      }
    },

    playVoteAnimation: function (blocResults) {
      if (!Array.isArray(blocResults)) return;
      voteBeams = [];
      for (var i = 0; i < blocResults.length; i++) {
        var r = blocResults[i];
        var vote = (r.vote || 'ABSTAIN').toUpperCase();
        var color = vote === 'YES' ? '#00f5ff' : vote === 'NO' ? '#f472b6' : '#fbbf24';
        voteBeams.push({
          delay: i * 0.75,
          progress: 0,
          duration: 2.2,
          startXRatio: 0.14 + (i / Math.max(1, blocResults.length - 1)) * 0.72,
          color: color,
          label: (r.name || 'Bloc') + ': ' + vote
        });
      }
    }
  };

  function drawVoteBeams(dt, groundY, px) {
    if (!voteBeams.length) return;
    var targetX = width * 0.60 + px * 0.9;
    var targetY = groundY - height * 0.15;

    for (var i = voteBeams.length - 1; i >= 0; i--) {
      var b = voteBeams[i];
      if (b.delay > 0) {
        b.delay -= dt;
        continue;
      }
      b.progress += dt / b.duration;
      if (b.progress >= 1) {
        pulses.push({ color: b.color, progress: 0 });
        voteBeams.splice(i, 1);
        continue;
      }
      var sx = width * b.startXRatio + px * 0.5;
      var sy = height * 0.18;
      var headT = Math.min(1, b.progress * 1.35);
      var hx = lerp(sx, targetX, headT);
      var hy = lerp(sy, targetY, headT);
      var alpha = b.progress < 0.75 ? 0.9 : (1 - b.progress) / 0.25;

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.strokeStyle = b.color;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(hx, hy);
      ctx.stroke();

      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(hx, hy, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = 'bold 11px monospace';
      ctx.fillText(b.label, sx - 28, sy - 8);
      ctx.restore();
    }
  }

  global.CitadelCanvas = CitadelCanvas;
})(window);
