(function (global) {
  'use strict';

  var Audio = global.CitadelAudio;
  var Canvas = global.CitadelCanvas;

  var MAX_DPR = 1.5;
  var MAX_PARTICLES = 120;
  var DURATION = 25;

  var overlayEl = null;
  var canvas = null;
  var ctx = null;
  var rafId = null;
  var lastTime = 0;
  var dpr = 1;
  var width = 1280;
  var height = 720;
  var particles = [];
  var activeSession = null;

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function spawnParticles(x, y, color, count) {
    for (var i = 0; i < count; i++) {
      if (particles.length >= MAX_PARTICLES) {
        particles.shift();
      }
      var angle = Math.random() * Math.PI * 2;
      var speed = 45 + Math.random() * 170;
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        size: 2 + Math.random() * 3,
        color: color
      });
    }
  }

  function updateAndDrawParticles(dt) {
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.save();
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
      ctx.restore();
    }
  }

  function resizeCanvas() {
    if (!canvas) return;
    dpr = Math.min(global.devicePixelRatio || 1, MAX_DPR);
    width = (overlayEl && overlayEl.clientWidth) || global.innerWidth || 1280;
    height = (overlayEl && overlayEl.clientHeight) || global.innerHeight || 720;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
  }

  function getRolePerkText(gameId, role) {
    if (gameId === 'vault_defense') {
      if (role === 'foundation') return 'Escrow Clawback (+30% fire rate, 50% leak recovery)';
      if (role === 'delegate') return 'Sunset Freeze (SPACE: 3s enemy freeze)';
      return 'Ghost Detector (2x dmg vs Ghost Grantees)';
    }
    if (gameId === 'rti_radar') {
      if (role === 'holder') return 'RTI Scanner (3s fast Shockwave recharge)';
      if (role === 'delegate') return 'Quorum Twin-Shot (Dual plasma bolts)';
      return 'Insider Shield (2 extra shield charges)';
    }
    if (role === 'delegate') return 'MTEF Warning (Early hazard lane alerts)';
    if (role === 'foundation') return 'DeFi Loan Buffer (Absorbs 1st cliff hit)';
    return 'Agile Runner (Tighter hitbox & faster snap)';
  }

  /* ============================================================================
     MINI-GAME 1: VAULT DEFENSE (25s Tower Defense)
     ============================================================================ */
  function createVaultDefense(role) {
    var pads = [
      { id: 1, xRatio: 0.22, yRatio: 0.42, turret: null },
      { id: 2, xRatio: 0.40, yRatio: 0.68, turret: null },
      { id: 3, xRatio: 0.58, yRatio: 0.42, turret: null },
      { id: 4, xRatio: 0.74, yRatio: 0.68, turret: null }
    ];
    var enemies = [];
    var bolts = [];
    var state = {
      hp: 100,
      energy: 60,
      kills: 0,
      spawnTimer: 0.45,
      freezeLeft: 0,
      freezeUsed: false,
      burst14Done: false,
      elapsed: 0
    };

    function placeOrUpgrade(padIndex) {
      var pad = pads[padIndex];
      if (!pad) return;
      if (!pad.turret) {
        if (state.energy < 50) return;
        state.energy -= 50;
        pad.turret = { type: 'escrow', level: 1, cooldown: 0 };
        if (Audio) Audio.playClick();
        spawnParticles(pad.xRatio * width, pad.yRatio * height, '#00f5ff', 10);
      } else if (pad.turret.type === 'escrow' && pad.turret.level === 1 && state.energy >= 45) {
        state.energy -= 45;
        pad.turret.type = 'sunset';
        pad.turret.level = 2;
        if (Audio) Audio.playPickup();
        spawnParticles(pad.xRatio * width, pad.yRatio * height, '#c084fc', 12);
      } else if (pad.turret.level < 3 && state.energy >= 45) {
        state.energy -= 45;
        pad.turret.level += 1;
        if (Audio) Audio.playPickup();
        spawnParticles(pad.xRatio * width, pad.yRatio * height, '#34d399', 12);
      }
    }

    function triggerFreeze() {
      if (role !== 'delegate' || state.freezeUsed) return;
      state.freezeUsed = true;
      state.freezeLeft = 3.0;
      if (Audio) Audio.playShockwave();
      spawnParticles(width * 0.5, height * 0.55, '#c084fc', 24);
    }

    return {
      title: 'ACT I: VAULT DEFENSE',
      hint: 'Click pads or press 1-4 to build Escrow/Sunset turrets' + (role === 'delegate' ? ' | SPACE: Sunset Freeze' : ''),
      actionBtnLabel: role === 'delegate' ? 'Sunset Freeze (SPACE)' : null,
      onActionBtn: triggerFreeze,
      onKeyDown: function (e) {
        if (e.key >= '1' && e.key <= '4') placeOrUpgrade(Number(e.key) - 1);
        else if (e.key === ' ') {
          e.preventDefault();
          triggerFreeze();
        }
      },
      onPointerDown: function (x, y) {
        for (var i = 0; i < pads.length; i++) {
          var px = pads[i].xRatio * width;
          var py = pads[i].yRatio * height;
          if (Math.hypot(x - px, y - py) <= 44) {
            placeOrUpgrade(i);
            return;
          }
        }
      },
      update: function (dt) {
        state.elapsed += dt;
        if (state.freezeLeft > 0) state.freezeLeft = Math.max(0, state.freezeLeft - dt);

        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
          var isArmored = state.elapsed >= 7 && Math.random() < 0.32;
          var isGhost = !isArmored && Math.random() < 0.42;
          enemies.push({
            x: 24,
            y: height * 0.55 + (Math.random() - 0.5) * 28,
            speed: isGhost ? 155 : isArmored ? 68 : 92,
            hp: isArmored ? 85 : isGhost ? 32 : 44,
            maxHp: isArmored ? 85 : isGhost ? 32 : 44,
            isGhost: isGhost,
            isArmored: isArmored,
            slowTimer: 0
          });
          state.spawnTimer = Math.max(0.45, 1.15 - state.elapsed * 0.025);
        }

        // Staggered wave burst at 14s
        if (state.elapsed >= 14 && !state.burst14Done) {
          state.burst14Done = true;
          enemies.push({ x: 18, y: height * 0.53, speed: 155, hp: 32, maxHp: 32, isGhost: true, isArmored: false, slowTimer: 0 });
          enemies.push({ x: 4, y: height * 0.57, speed: 68, hp: 85, maxHp: 85, isGhost: false, isArmored: true, slowTimer: 0 });
        }

        var vaultX = width * 0.90;
        var fireRateMult = role === 'foundation' ? 1.3 : 1.0;

        for (var t = 0; t < pads.length; t++) {
          var pad = pads[t];
          if (!pad.turret) continue;
          pad.turret.cooldown -= dt * fireRateMult;
          if (pad.turret.cooldown <= 0 && enemies.length > 0) {
            var px = pad.xRatio * width;
            var py = pad.yRatio * height;
            var best = null;
            var bestDist = 210;
            for (var e = 0; e < enemies.length; e++) {
              var dist = Math.hypot(enemies[e].x - px, enemies[e].y - py);
              if (dist < bestDist) {
                bestDist = dist;
                best = enemies[e];
              }
            }
            if (best) {
              pad.turret.cooldown = pad.turret.type === 'sunset' ? 0.78 : 0.65;
              bolts.push({
                x: px,
                y: py,
                target: best,
                speed: 520,
                dmg: 10 + pad.turret.level * 5,
                slow: pad.turret.type === 'sunset'
              });
              if (Audio) Audio.playLaser();
            }
          }
        }

        for (var b = bolts.length - 1; b >= 0; b--) {
          var bolt = bolts[b];
          if (!bolt.target || bolt.target.hp <= 0) {
            bolts.splice(b, 1);
            continue;
          }
          var dx = bolt.target.x - bolt.x;
          var dy = bolt.target.y - bolt.y;
          var d = Math.hypot(dx, dy);
          if (d < 14) {
            var dmg = bolt.dmg;
            if (role === 'holder' && bolt.target.isGhost) dmg *= 2;
            bolt.target.hp -= dmg;
            if (bolt.slow) bolt.target.slowTimer = 1.6;
            spawnParticles(bolt.x, bolt.y, bolt.slow ? '#c084fc' : '#00f5ff', 5);
            bolts.splice(b, 1);
          } else {
            bolt.x += (dx / d) * bolt.speed * dt;
            bolt.y += (dy / d) * bolt.speed * dt;
          }
        }

        for (var k = enemies.length - 1; k >= 0; k--) {
          var en = enemies[k];
          if (en.hp <= 0) {
            state.kills += 1;
            state.energy += 12;
            if (Audio) Audio.playExplosion();
            spawnParticles(en.x, en.y, en.isGhost ? '#f472b6' : '#fbbf24', 12);
            enemies.splice(k, 1);
            continue;
          }
          if (state.freezeLeft <= 0) {
            if (en.slowTimer > 0) en.slowTimer -= dt;
            var spd = en.speed * (en.slowTimer > 0 ? 0.5 : 1);
            en.x += spd * dt;
          }
          if (en.x >= vaultX) {
            var hitDmg = en.isArmored ? 18 : en.isGhost ? 10 : 14;
            if (role === 'foundation') hitDmg = Math.ceil(hitDmg * 0.5);
            state.hp = Math.max(0, state.hp - hitDmg);
            if (Audio) Audio.playHit();
            spawnParticles(vaultX, en.y, '#fb7185', 14);
            enemies.splice(k, 1);
            if (state.hp <= 0) {
              finishSession(false);
              return;
            }
          }
        }
      },
      draw: function () {
        var laneY = height * 0.55;
        ctx.fillStyle = '#050814';
        ctx.fillRect(0, 0, width, height);

        // Circuit Lane
        ctx.strokeStyle = 'rgba(0, 245, 255, 0.25)';
        ctx.lineWidth = 44;
        ctx.beginPath();
        ctx.moveTo(0, laneY);
        ctx.lineTo(width * 0.90, laneY);
        ctx.stroke();

        ctx.strokeStyle = '#00f5ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, laneY);
        ctx.lineTo(width * 0.90, laneY);
        ctx.stroke();

        // Vault Core
        var vx = width * 0.90;
        ctx.save();
        ctx.fillStyle = 'rgba(0, 245, 255, 0.16)';
        ctx.strokeStyle = '#00f5ff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(vx, laneY, 38, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('VAULT', vx, laneY - 4);
        ctx.fillText(state.hp + '%', vx, laneY + 13);
        ctx.restore();

        // Turret Pads + Level Badges + Range Ring (r = 210)
        for (var i = 0; i < pads.length; i++) {
          var p = pads[i];
          var px = p.xRatio * width;
          var py = p.yRatio * height;
          ctx.save();
          if (p.turret) {
            ctx.strokeStyle = p.turret.type === 'sunset' ? 'rgba(192, 132, 252, 0.14)' : 'rgba(0, 245, 255, 0.14)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(px, py, 210, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.strokeStyle = p.turret ? (p.turret.type === 'sunset' ? '#c084fc' : '#00f5ff') : 'rgba(148, 163, 184, 0.5)';
          ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(px, py, 24, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          if (p.turret) {
            ctx.fillText((p.turret.type === 'sunset' ? 'SUN ' : 'ESC ') + 'L' + p.turret.level, px, py + 4);
          } else {
            ctx.fillText('[' + p.id + '] 50E', px, py + 4);
          }
          ctx.restore();
        }

        // Enemies + HP bars
        for (var e = 0; e < enemies.length; e++) {
          var en = enemies[e];
          ctx.save();
          if (en.isGhost) {
            ctx.globalAlpha = 0.65 + 0.35 * Math.sin(state.elapsed * 14 + e);
            ctx.fillStyle = '#f472b6';
            ctx.save();
            ctx.translate(en.x, en.y);
            ctx.rotate(Math.PI / 4);
            ctx.fillRect(-11, -11, 22, 22);
            if (role === 'holder') {
              ctx.strokeStyle = '#00f5ff';
              ctx.lineWidth = 2;
              ctx.strokeRect(-15, -15, 30, 30);
            }
            ctx.restore();
          } else if (en.isArmored) {
            // Heavy crimson-bordered hexagon
            ctx.fillStyle = '#3b0a18';
            ctx.strokeStyle = '#fb7185';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            for (var hx = 0; hx < 6; hx++) {
              var ang = (Math.PI / 3) * hx;
              var vxHex = en.x + Math.cos(ang) * 16;
              var vyHex = en.y + Math.sin(ang) * 16;
              if (hx === 0) ctx.moveTo(vxHex, vyHex);
              else ctx.lineTo(vxHex, vyHex);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.fillStyle = '#fbbf24';
            ctx.fillRect(en.x - 12, en.y - 12, 24, 24);
          }
          // HP bar above enemy
          var hpPct = clamp(en.hp / en.maxHp, 0, 1);
          ctx.globalAlpha = 1;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
          ctx.fillRect(en.x - 14, en.y - 22, 28, 4);
          ctx.fillStyle = hpPct > 0.5 ? '#34d399' : '#fb7185';
          ctx.fillRect(en.x - 14, en.y - 22, Math.round(28 * hpPct), 4);
          ctx.restore();
        }

        // Laser bolts
        ctx.save();
        for (var b = 0; b < bolts.length; b++) {
          ctx.fillStyle = bolts[b].slow ? '#c084fc' : '#00f5ff';
          ctx.beginPath();
          ctx.arc(bolts[b].x, bolts[b].y, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      },
      getObjectiveText: function () {
        return 'Vault HP: ' + state.hp + '% • Energy: ' + state.energy + ' • Zapped: ' + state.kills;
      },
      getOutcome: function (autoResolved) {
        if (autoResolved) {
          return {
            vaultDelta: 0,
            buildersDelta: 0,
            overheadDelta: 0,
            trustDelta: 0,
            summary: 'AUTO-RESOLVED \u2022 +0 Neutral'
          };
        }
        var vaultDelta = clamp(Math.round((state.hp - 50) / 5) + Math.min(4, Math.floor(state.kills / 4)), -10, 14);
        var overheadDelta = state.hp >= 75 ? -6 : state.hp >= 40 ? -2 : 4;
        return {
          vaultDelta: vaultDelta,
          buildersDelta: 2,
          overheadDelta: overheadDelta,
          trustDelta: state.hp >= 60 ? 4 : -2,
          summary: (vaultDelta >= 0 ? 'VAULT SECURED' : 'VAULT BREACHED') +
            ' • ' + (vaultDelta >= 0 ? '+' : '') + vaultDelta + ' Vault, ' +
            (overheadDelta >= 0 ? '+' : '') + overheadDelta + ' Overhead'
        };
      }
    };
  }

  /* ============================================================================
     MINI-GAME 2: RTI RADAR & SPAM BLAST (25s Top-Down Arcade Shooter)
     ============================================================================ */
  function createRtiRadar(role, preset) {
    var drone = { x: width * 0.5, y: height * 0.78, tx: width * 0.5, ty: height * 0.78 };
    var keys = {};
    var bullets = [];
    var threats = [];
    var orbs = [];
    var shockwaves = [];
    var maxCooldown = role === 'holder' ? 3.0 : 6.0;
    var state = {
      orbs: 0,
      decloaked: 0,
      hits: 0,
      shields: role === 'foundation' ? 2 : 0,
      shockCooldown: 0,
      fireTimer: 0,
      spawnTimer: 0.4,
      elapsed: 0
    };

    function triggerShockwave() {
      if (state.shockCooldown > 0) return;
      state.shockCooldown = maxCooldown;
      shockwaves.push({ x: drone.x, y: drone.y, r: 10, maxR: Math.max(width, height) * 0.45 });
      if (Audio) Audio.playShockwave();
      for (var i = 0; i < threats.length; i++) {
        if (threats[i].isGap) {
          threats[i].decloaked = true;
        }
      }
    }

    return {
      title: 'ACT II: RTI RADAR & SPAM BLAST',
      hint: 'Steer with Mouse/Touch or WASD/Arrows | SPACE: ' + (preset ? preset.rtiStake : '$5 USDC') + ' RTI Shockwave',
      actionBtnLabel: 'RTI Shockwave (' + (preset ? preset.rtiStake : '$5 USDC') + ')',
      onActionBtn: triggerShockwave,
      onKeyDown: function (e) {
        keys[e.key.toLowerCase()] = true;
        if (e.key === ' ') {
          e.preventDefault();
          triggerShockwave();
        }
      },
      onKeyUp: function (e) {
        keys[e.key.toLowerCase()] = false;
      },
      onPointerMove: function (x, y) {
        drone.tx = x;
        drone.ty = y;
      },
      onPointerDown: function (x, y) {
        drone.tx = x;
        drone.ty = y;
      },
      update: function (dt) {
        state.elapsed += dt;
        if (state.shockCooldown > 0) state.shockCooldown = Math.max(0, state.shockCooldown - dt);

        var moveSpd = 380;
        if (keys.arrowleft || keys.a) drone.tx -= moveSpd * dt;
        if (keys.arrowright || keys.d) drone.tx += moveSpd * dt;
        if (keys.arrowup || keys.w) drone.ty -= moveSpd * dt;
        if (keys.arrowdown || keys.s) drone.ty += moveSpd * dt;

        drone.tx = clamp(drone.tx, 30, width - 30);
        drone.ty = clamp(drone.ty, 90, height - 30);
        drone.x = lerp(drone.x, drone.tx, Math.min(1, dt * 12));
        drone.y = lerp(drone.y, drone.ty, Math.min(1, dt * 12));

        // Auto-fire upward plasma bolts
        state.fireTimer -= dt;
        if (state.fireTimer <= 0) {
          state.fireTimer = 0.22;
          if (role === 'delegate') {
            bullets.push({ x: drone.x - 10, y: drone.y - 16, vy: -580 });
            bullets.push({ x: drone.x + 10, y: drone.y - 16, vy: -580 });
          } else {
            bullets.push({ x: drone.x, y: drone.y - 16, vy: -580 });
          }
          if (Audio) Audio.playLaser();
        }

        // Spawn spam proposals, [G] stealth gaps, and [F]/[M] orbs
        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
          state.spawnTimer = 0.58;
          if (Math.random() < 0.42) {
            orbs.push({
              x: 40 + Math.random() * (width - 80),
              y: 60,
              vy: 120 + Math.random() * 55,
              label: Math.random() < 0.5 ? '[F]' : '[M]'
            });
          } else {
            var isGap = Math.random() < 0.35;
            threats.push({
              x: 40 + Math.random() * (width - 80),
              y: 60,
              vy: isGap ? 135 : 165,
              isGap: isGap,
              decloaked: false
            });
          }
        }

        for (var s = shockwaves.length - 1; s >= 0; s--) {
          shockwaves[s].r += 620 * dt;
          if (shockwaves[s].r >= shockwaves[s].maxR) shockwaves.splice(s, 1);
        }

        for (var b = bullets.length - 1; b >= 0; b--) {
          bullets[b].y += bullets[b].vy * dt;
          if (bullets[b].y < 40) {
            bullets.splice(b, 1);
            continue;
          }
          for (var t = threats.length - 1; t >= 0; t--) {
            var th = threats[t];
            if (th.isGap && !th.decloaked) continue;
            if (Math.hypot(bullets[b].x - th.x, bullets[b].y - th.y) < 22) {
              if (th.isGap) state.decloaked += 1;
              if (Audio) Audio.playExplosion();
              spawnParticles(th.x, th.y, th.isGap ? '#00f5ff' : '#f472b6', 10);
              threats.splice(t, 1);
              bullets.splice(b, 1);
              break;
            }
          }
        }

        for (var o = orbs.length - 1; o >= 0; o--) {
          orbs[o].y += orbs[o].vy * dt;
          if (Math.hypot(orbs[o].x - drone.x, orbs[o].y - drone.y) < 28) {
            state.orbs += 1;
            if (Audio) Audio.playPickup();
            spawnParticles(orbs[o].x, orbs[o].y, '#34d399', 10);
            orbs.splice(o, 1);
          } else if (orbs[o].y > height) {
            orbs.splice(o, 1);
          }
        }

        for (var i = threats.length - 1; i >= 0; i--) {
          threats[i].y += threats[i].vy * dt;
          if (Math.hypot(threats[i].x - drone.x, threats[i].y - drone.y) < 24) {
            if (state.shields > 0) {
              state.shields -= 1;
              state.shieldFlash = 0.45;
              spawnParticles(drone.x, drone.y, '#fbbf24', 14);
            } else {
              state.hits += 1;
              spawnParticles(drone.x, drone.y, '#fb7185', 12);
            }
            if (Audio) Audio.playHit();
            threats.splice(i, 1);
          } else if (threats[i].y > height) {
            threats.splice(i, 1);
          }
        }
        if (state.shieldFlash > 0) state.shieldFlash = Math.max(0, state.shieldFlash - dt);
      },
      draw: function () {
        ctx.fillStyle = '#060814';
        ctx.fillRect(0, 0, width, height);

        // Subtle cyber-grid
        ctx.strokeStyle = 'rgba(0, 245, 255, 0.08)';
        ctx.lineWidth = 1;
        for (var gx = 0; gx < width; gx += 48) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, height);
          ctx.stroke();
        }

        // Shockwaves
        for (var s = 0; s < shockwaves.length; s++) {
          ctx.save();
          ctx.strokeStyle = '#00f5ff';
          ctx.lineWidth = 3;
          ctx.globalAlpha = 1 - shockwaves[s].r / shockwaves[s].maxR;
          ctx.beginPath();
          ctx.arc(shockwaves[s].x, shockwaves[s].y, shockwaves[s].r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Evidence Orbs [F] / [M]
        for (var o = 0; o < orbs.length; o++) {
          var orb = orbs[o];
          ctx.save();
          ctx.fillStyle = 'rgba(52, 211, 153, 0.25)';
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(orb.x, orb.y, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#34d399';
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(orb.label, orb.x, orb.y + 4);
          ctx.restore();
        }

        // Threats (Spam triangles & [G] stealth gaps)
        for (var t = 0; t < threats.length; t++) {
          var th = threats[t];
          ctx.save();
          if (th.isGap) {
            ctx.globalAlpha = th.decloaked ? 0.95 : 0.22 + 0.15 * Math.sin(state.elapsed * 12);
            ctx.strokeStyle = th.decloaked ? '#00f5ff' : '#fbbf24';
            ctx.lineWidth = 2;
            ctx.strokeRect(th.x - 13, th.y - 13, 26, 26);
            ctx.fillStyle = th.decloaked ? '#00f5ff' : '#fbbf24';
            ctx.font = 'bold 11px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('[G]', th.x, th.y + 4);
          } else {
            ctx.fillStyle = '#f472b6';
            ctx.beginPath();
            ctx.moveTo(th.x, th.y + 14);
            ctx.lineTo(th.x - 14, th.y - 12);
            ctx.lineTo(th.x + 14, th.y - 12);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }

        // Plasma Bolts
        ctx.fillStyle = '#00f5ff';
        for (var b = 0; b < bullets.length; b++) {
          ctx.fillRect(bullets[b].x - 2, bullets[b].y - 8, 4, 14);
        }

        // Player LMS Observer Drone
        ctx.save();
        ctx.fillStyle = '#00f5ff';
        ctx.beginPath();
        ctx.moveTo(drone.x, drone.y - 18);
        ctx.lineTo(drone.x - 16, drone.y + 14);
        ctx.lineTo(drone.x + 16, drone.y + 14);
        ctx.closePath();
        ctx.fill();
        if (state.shields > 0 || state.shieldFlash > 0) {
          ctx.strokeStyle = state.shieldFlash > 0 ? '#ffffff' : '#fbbf24';
          ctx.lineWidth = state.shieldFlash > 0 ? 4 : 2;
          ctx.beginPath();
          ctx.arc(drone.x, drone.y, state.shieldFlash > 0 ? 30 : 24, 0, Math.PI * 2);
          ctx.stroke();
          if (state.shieldFlash > 0) {
            ctx.fillStyle = '#fbbf24';
            ctx.font = 'bold 11px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('SHIELD ABSORBED!', drone.x, drone.y - 34);
          }
        }
        ctx.restore();
      },
      getObjectiveText: function () {
        var ready = state.shockCooldown <= 0 ? 'READY' : state.shockCooldown.toFixed(1) + 's';
        return '[F]/[M] Orbs: ' + state.orbs + ' • [G] Decloaked: ' + state.decloaked + ' • RTI Radar: ' + ready;
      },
      getOutcome: function (autoResolved) {
        if (autoResolved) {
          return {
            vaultDelta: 0,
            buildersDelta: 0,
            overheadDelta: 0,
            trustDelta: 0,
            summary: 'AUTO-RESOLVED \u2022 +0 Neutral'
          };
        }
        var trustDelta = clamp(state.orbs * 2 + state.decloaked * 3 - state.hits * 3, -6, 14);
        var buildersDelta = clamp(state.orbs + state.decloaked * 2 - state.hits * 2, -4, 10);
        return {
          vaultDelta: 0,
          buildersDelta: buildersDelta,
          overheadDelta: state.decloaked > 0 ? -4 : 0,
          trustDelta: trustDelta,
          summary: 'RADAR COMPLETE • ' + (trustDelta >= 0 ? '+' : '') + trustDelta + ' Trust, ' +
            (buildersDelta >= 0 ? '+' : '') + buildersDelta + ' Builders'
        };
      }
    };
  }

  /* ============================================================================
     MINI-GAME 3: MARKET CLIFF RUNNER (25s 3-Lane Cyberpunk Highway)
     ============================================================================ */
  function createCliffRunner(role) {
    var lane = 1; // 0 = left, 1 = center, 2 = right
    var laneX = 0.5;
    var items = [];
    var trail = [];
    var state = {
      recycledCount: 0,
      revenueCount: 0,
      hits: 0,
      bufferLeft: role === 'foundation' ? 1 : 0,
      spawnTimer: 0.45,
      elapsed: 0
    };

    function setLane(nextLane) {
      var clamped = clamp(nextLane, 0, 2);
      if (clamped !== lane) {
        lane = clamped;
        if (Audio) Audio.playLaneSwitch();
      }
    }

    function laneToScreenX(l, progress) {
      var center = width * 0.5;
      var spread = lerp(width * 0.08, width * 0.24, progress);
      return center + (l - 1) * spread;
    }

    return {
      title: 'ACT III: MARKET CLIFF RUNNER',
      hint: 'Snap lanes with Left/Right, A/D, or Click/Tap Lane | Catch EARNED REV & RECYCLED CAP',
      actionBtnLabel: null,
      onKeyDown: function (e) {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') setLane(lane - 1);
        else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') setLane(lane + 1);
      },
      onPointerDown: function (x) {
        if (x < width * 0.36) setLane(0);
        else if (x > width * 0.64) setLane(2);
        else setLane(1);
      },
      update: function (dt) {
        state.elapsed += dt;
        var snapSpeed = role === 'holder' ? 18 : 12;
        laneX = lerp(laneX, lane, Math.min(1, dt * snapSpeed));

        trail.push({ laneX: laneX, alpha: 0.7 });
        if (trail.length > 8) trail.shift();
        for (var tr = 0; tr < trail.length; tr++) trail[tr].alpha *= 0.85;

        var speedScale = 0.46 + state.elapsed * 0.018;
        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
          state.spawnTimer = Math.max(0.32, 0.72 - state.elapsed * 0.012);
          var isHazard = Math.random() < 0.55;
          var chosenLane = Math.floor(Math.random() * 3);
          if (isHazard) {
            // 3-lane-wall guard: ensure at least 1 lane stays passable near the same depth
            var blockedLanes = {};
            for (var hIdx = 0; hIdx < items.length; hIdx++) {
              if (items[hIdx].isHazard && items[hIdx].progress < 0.25) {
                blockedLanes[items[hIdx].lane] = true;
              }
            }
            if (Object.keys(blockedLanes).length >= 2 && !blockedLanes[chosenLane]) {
              isHazard = false;
            }
          }
          var kind = isHazard
            ? (Math.random() < 0.5 ? 'cliff' : 'whale')
            : (Math.random() < 0.45 ? 'recycled' : 'rev');
          items.push({
            lane: chosenLane,
            progress: 0,
            isHazard: isHazard,
            kind: kind
          });
        }

        var hitWindow = role === 'holder' ? 0.32 : 0.42;
        for (var i = items.length - 1; i >= 0; i--) {
          var it = items[i];
          it.progress += speedScale * dt;
          if (it.progress >= 0.86 && it.progress <= 0.96 && Math.abs(it.lane - laneX) < hitWindow) {
            var sx = laneToScreenX(it.lane, it.progress);
            var sy = lerp(height * 0.24, height * 0.86, it.progress);
            if (it.isHazard) {
              if (state.bufferLeft > 0) {
                state.bufferLeft -= 1;
                spawnParticles(sx, sy, '#fbbf24', 12);
              } else {
                state.hits += 1;
                spawnParticles(sx, sy, '#fb7185', 14);
              }
              if (Audio) Audio.playHit();
            } else {
              if (it.kind === 'recycled') state.recycledCount += 1;
              else state.revenueCount += 1;
              if (Audio) Audio.playPickup();
              spawnParticles(sx, sy, it.kind === 'recycled' ? '#00f5ff' : '#34d399', 12);
            }
            items.splice(i, 1);
          } else if (it.progress > 1.05) {
            items.splice(i, 1);
          }
        }
      },
      draw: function () {
        var horizonY = height * 0.24;
        var grad = ctx.createLinearGradient(0, 0, 0, height);
        grad.addColorStop(0, '#180510');
        grad.addColorStop(0.5, '#120718');
        grad.addColorStop(1, '#060811');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        // 3-Lane Perspective Highway
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.45)';
        ctx.lineWidth = 2;
        for (var l = -1.5; l <= 1.5; l += 1) {
          var topX = width * 0.5 + l * (width * 0.08);
          var botX = width * 0.5 + l * (width * 0.24);
          ctx.beginPath();
          ctx.moveTo(topX, horizonY);
          ctx.lineTo(botX, height);
          ctx.stroke();
        }

        // MTEF Early Lane Warning for Delegate
        if (role === 'delegate') {
          for (var w = 0; w < items.length; w++) {
            if (items[w].isHazard && items[w].progress < 0.45) {
              var wx = laneToScreenX(items[w].lane, 0.9);
              ctx.fillStyle = 'rgba(251, 113, 133, 0.16)';
              ctx.fillRect(wx - 44, height * 0.72, 88, height * 0.22);
            }
          }
        }

        // Draw Gates & Hazards
        for (var i = 0; i < items.length; i++) {
          var it = items[i];
          var x = laneToScreenX(it.lane, it.progress);
          var y = lerp(horizonY, height * 0.86, it.progress);
          var scale = 0.35 + it.progress * 0.85;
          var bw = 68 * scale;
          var bh = 28 * scale;

          ctx.save();
          if (it.isHazard) {
            ctx.fillStyle = it.kind === 'cliff' ? '#e11d48' : '#d97706';
            ctx.fillRect(x - bw * 0.5, y - bh * 0.5, bw, bh);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold ' + Math.max(9, Math.round(11 * scale)) + 'px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(it.kind === 'cliff' ? 'BEAR CLIFF' : 'WHALE', x, y + 4);
          } else {
            ctx.strokeStyle = it.kind === 'recycled' ? '#00f5ff' : '#34d399';
            ctx.fillStyle = it.kind === 'recycled' ? 'rgba(0, 245, 255, 0.22)' : 'rgba(52, 211, 153, 0.22)';
            ctx.lineWidth = 2;
            ctx.fillRect(x - bw * 0.5, y - bh * 0.5, bw, bh);
            ctx.strokeRect(x - bw * 0.5, y - bh * 0.5, bw, bh);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold ' + Math.max(9, Math.round(10 * scale)) + 'px monospace';
            ctx.textAlign = 'center';
            var lbl = it.kind === 'recycled' ? 'RECYCLED CAP' : 'EARNED REV';
            ctx.fillText(lbl, x, y + 4);
          }
          ctx.restore();
        }

        // Player Vehicle + Afterimage Trail
        var py = height * 0.88;
        for (var tr = 0; tr < trail.length; tr++) {
          var tx = laneToScreenX(trail[tr].laneX, 0.92);
          ctx.save();
          ctx.globalAlpha = trail[tr].alpha * 0.35;
          ctx.fillStyle = '#00f5ff';
          ctx.fillRect(tx - 18, py + (trail.length - tr) * 3, 36, 16);
          ctx.restore();
        }

        var px = laneToScreenX(laneX, 0.92);
        ctx.save();
        ctx.fillStyle = '#00f5ff';
        ctx.beginPath();
        ctx.moveTo(px, py - 20);
        ctx.lineTo(px - 22, py + 16);
        ctx.lineTo(px + 22, py + 16);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      },
      getObjectiveText: function () {
        return 'Recycled Cap: ' + state.recycledCount + ' \u2022 Earned Rev: ' + state.revenueCount + ' \u2022 Hits: ' + state.hits +
          (state.bufferLeft > 0 ? ' \u2022 Buffer Ready' : '');
      },
      getOutcome: function (autoResolved) {
        if (autoResolved) {
          return {
            vaultDelta: 0,
            buildersDelta: 0,
            overheadDelta: 0,
            trustDelta: 0,
            summary: 'AUTO-RESOLVED \u2022 +0 Neutral'
          };
        }
        var vaultDelta = clamp(state.recycledCount * 2 + state.revenueCount * 2 - state.hits * 4, -10, 15);
        var buildersDelta = clamp(state.recycledCount - state.hits * 2, -5, 10);
        var trustDelta = clamp(state.revenueCount * 2 - state.hits * 2, -4, 10);
        return {
          vaultDelta: vaultDelta,
          buildersDelta: buildersDelta,
          overheadDelta: 0,
          trustDelta: trustDelta,
          summary: 'CLIFF RUN COMPLETE \u2022 ' + (vaultDelta >= 0 ? '+' : '') + vaultDelta + ' Vault, ' +
            (trustDelta >= 0 ? '+' : '') + trustDelta + ' Trust'
        };
      }
    };
  }

  function finishSession(autoResolved) {
    if (!activeSession || activeSession.finishing) return;
    var finished = activeSession;
    finished.finishing = true;

    var outcome = finished.game.getOutcome(autoResolved);
    if (Audio) Audio.playSuccess();

    var banner = overlayEl.querySelector('.mg-outcome-banner');
    if (banner) {
      banner.textContent = outcome.summary;
      banner.classList.add('is-visible');
    }

    setTimeout(function () {
      if (activeSession !== finished) return;
      var cb = finished.onComplete;
      cleanup();
      if (Canvas && typeof Canvas.resume === 'function') Canvas.resume();
      if (typeof cb === 'function') cb(outcome);
    }, 1500);
  }

  function cleanup() {
    if (rafId) {
      global.cancelAnimationFrame(rafId);
      rafId = null;
    }
    global.removeEventListener('resize', resizeCanvas);
    global.removeEventListener('keydown', handleKeyDown);
    global.removeEventListener('keyup', handleKeyUp);
    if (overlayEl) {
      overlayEl.classList.remove('is-open');
      overlayEl.innerHTML = '';
    }
    particles = [];
    activeSession = null;
  }

  function getMissionBriefWhy(gameId) {
    if (gameId === 'vault_defense') {
      return 'Stop multiplying OPEX leaks & Ghost Grantees before they drain the Central Vault.';
    }
    if (gameId === 'rti_radar') {
      return 'Clear proposal spam, collect [F/M] evidence orbs, and fire RTI Shockwaves (SPACE) to expose hidden [G] gaps.';
    }
    return 'Survive the 2029–2030 Bear Storm! Dodge Bear Cliffs & Whale Harpoons while grabbing Recycled Capital & Earned Revenue.';
  }

  function handleKeyDown(e) {
    if (activeSession && !activeSession.paused && !activeSession.finishing && activeSession.game.onKeyDown) {
      activeSession.game.onKeyDown(e);
    }
  }

  function handleKeyUp(e) {
    if (activeSession && !activeSession.paused && !activeSession.finishing && activeSession.game.onKeyUp) {
      activeSession.game.onKeyUp(e);
    }
  }

  function loop(now) {
    if (!activeSession) return;
    if (!lastTime) lastTime = now;
    var rawDt = (now - lastTime) / 1000;
    lastTime = now;
    var dt = Math.min(rawDt, 0.05);

    if (!activeSession.paused && !activeSession.finishing) {
      activeSession.timeLeft = Math.max(0, activeSession.timeLeft - dt);
      activeSession.game.update(dt);
      if (activeSession.timerEl) activeSession.timerEl.textContent = activeSession.timeLeft.toFixed(1) + 's';
      if (activeSession.objEl) activeSession.objEl.textContent = activeSession.game.getObjectiveText();
      if (activeSession.timeLeft <= 0) {
        finishSession(false);
      }
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    activeSession.game.draw();
    updateAndDrawParticles(dt);
    ctx.restore();

    rafId = global.requestAnimationFrame(loop);
  }

  var CitadelMiniGames = {
    GAME_IDS: ['vault_defense', 'rti_radar', 'cliff_runner'],

    launch: function (gameId, opts) {
      if (this.GAME_IDS.indexOf(gameId) === -1) {
        throw new Error('Unknown mini-game ID: ' + gameId);
      }
      var role = (opts && opts.role) || 'holder';
      var preset = (opts && opts.preset) || null;
      var onComplete = opts && opts.onComplete;

      if (Canvas && typeof Canvas.pause === 'function') Canvas.pause();

      overlayEl = document.getElementById('minigame-overlay');
      if (!overlayEl) return;

      var game = gameId === 'vault_defense'
        ? createVaultDefense(role)
        : gameId === 'rti_radar'
          ? createRtiRadar(role, preset)
          : createCliffRunner(role);

      var perkText = getRolePerkText(gameId, role);

      overlayEl.innerHTML =
        '<canvas id="minigame-canvas"></canvas>' +
        '<div class="mg-topbar">' +
          '<div class="mg-title">' + game.title + '</div>' +
          '<div id="mg-timer" class="mg-timer">' + DURATION.toFixed(1) + 's</div>' +
          '<div id="mg-obj" class="mg-obj"></div>' +
          '<div class="mg-perk">' + perkText + '</div>' +
          '<div class="mg-actions">' +
            (game.actionBtnLabel ? '<button id="mg-action-btn" class="btn-ghost" type="button">' + game.actionBtnLabel + '</button>' : '') +
            '<button id="mg-auto-btn" class="btn-ghost" type="button">Auto-Resolve</button>' +
          '</div>' +
        '</div>' +
        '<div id="mg-brief" class="mg-brief">' +
          '<div class="mg-brief__kicker">MISSION BRIEF</div>' +
          '<h2>' + game.title + '</h2>' +
          '<p class="mg-brief__why">' + getMissionBriefWhy(gameId) + '</p>' +
          '<div class="mg-brief__meta"><strong>Controls:</strong> ' + game.hint + '</div>' +
          '<div class="mg-brief__meta"><strong>Active Role Perk:</strong> ' + perkText + '</div>' +
          '<div class="mg-brief__actions">' +
            '<button id="mg-start-btn" class="btn-launch" type="button">START MISSION (25s)</button>' +
            '<button id="mg-brief-auto-btn" class="btn-ghost" type="button">Auto-Resolve</button>' +
          '</div>' +
        '</div>' +
        '<div class="mg-hint">' + game.hint + '</div>' +
        '<div class="mg-outcome-banner"></div>';

      overlayEl.classList.add('is-open');

      canvas = document.getElementById('minigame-canvas');
      ctx = canvas.getContext('2d', { alpha: false });
      resizeCanvas();

      activeSession = {
        gameId: gameId,
        game: game,
        timeLeft: DURATION,
        paused: true,
        finishing: false,
        onComplete: onComplete,
        timerEl: document.getElementById('mg-timer'),
        objEl: document.getElementById('mg-obj')
      };

      var briefEl = document.getElementById('mg-brief');
      var startBtn = document.getElementById('mg-start-btn');
      if (startBtn) {
        startBtn.addEventListener('click', function () {
          if (Audio) Audio.playLaunch();
          if (briefEl) briefEl.classList.add('is-hidden');
          if (activeSession) activeSession.paused = false;
        });
      }

      var briefAutoBtn = document.getElementById('mg-brief-auto-btn');
      if (briefAutoBtn) {
        briefAutoBtn.addEventListener('click', function () {
          if (briefEl) briefEl.classList.add('is-hidden');
          finishSession(true);
        });
      }

      var autoBtn = document.getElementById('mg-auto-btn');
      if (autoBtn) {
        autoBtn.addEventListener('click', function () {
          if (briefEl) briefEl.classList.add('is-hidden');
          finishSession(true);
        });
      }

      var actionBtn = document.getElementById('mg-action-btn');
      if (actionBtn && game.onActionBtn) actionBtn.addEventListener('click', game.onActionBtn);

      canvas.addEventListener('pointerdown', function (e) {
        if (game.onPointerDown && activeSession && !activeSession.paused && !activeSession.finishing) {
          var rect = canvas.getBoundingClientRect();
          game.onPointerDown(e.clientX - rect.left, e.clientY - rect.top);
        }
      });
      canvas.addEventListener('pointermove', function (e) {
        if (game.onPointerMove && activeSession && !activeSession.paused && !activeSession.finishing) {
          var rect = canvas.getBoundingClientRect();
          game.onPointerMove(e.clientX - rect.left, e.clientY - rect.top);
        }
      });

      global.addEventListener('resize', resizeCanvas);
      global.addEventListener('keydown', handleKeyDown);
      global.addEventListener('keyup', handleKeyUp);

      lastTime = 0;
      rafId = global.requestAnimationFrame(loop);
    },

    abort: function () {
      cleanup();
      if (Canvas && typeof Canvas.resume === 'function') Canvas.resume();
    }
  };

  global.CitadelMiniGames = CitadelMiniGames;
})(window);
