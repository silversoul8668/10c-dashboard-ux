(function (global) {
  'use strict';

  var Audio = global.CitadelAudio;

  var container = null;
  var currentCard = null;
  var currentRole = 'holder';
  var powerCharged = true;
  var shieldActive = false;
  var activeHandlers = null;
  var isAnimatingOut = false;
  var flyTimer = null;

  var drag = {
    active: false,
    startX: 0,
    dx: 0,
    pointerId: null
  };

  function getPowerMeta(role) {
    if (role === 'holder') {
      return { name: 'RTI Ping', desc: 'Inspect hidden delayed risks & [G] gaps' };
    }
    if (role === 'delegate') {
      return { name: 'Sunset Veto', desc: 'Skip card & +10 Vault' };
    }
    return { name: 'Escrow Shield', desc: 'Halve next Vault drain' };
  }

  function formatDelta(label, val) {
    if (!val) return '';
    var sign = val > 0 ? '+' : '';
    return label + ' ' + sign + val;
  }

  function formatDeltasLine(effects) {
    if (!effects) return '';
    var parts = [
      formatDelta('Vault', effects.vault),
      formatDelta('Build', effects.builders),
      formatDelta('Overhd', effects.overhead),
      formatDelta('Trust', effects.trust)
    ].filter(Boolean);
    return parts.join(' • ');
  }

  function clearPreview() {
    if (activeHandlers && typeof activeHandlers.onPreview === 'function') {
      activeHandlers.onPreview(null);
    }
  }

  function emitPreview(side) {
    if (!currentCard || !activeHandlers || typeof activeHandlers.onPreview !== 'function') return;
    var choice = side === 'left' ? currentCard.left : currentCard.right;
    activeHandlers.onPreview(choice ? choice.effects : null);
  }

  function commitChoice(side, explicitChoice) {
    if (!currentCard || isAnimatingOut) return;
    isAnimatingOut = true;
    clearPreview();

    var cardEl = container.querySelector('.swipe-card');
    if (cardEl) {
      cardEl.classList.add(side === 'left' ? 'fly-left' : 'fly-right');
    }

    if (Audio) Audio.playSwipe(side);

    var choice = explicitChoice || (side === 'left' ? currentCard.left : currentCard.right);
    var cardSnapshot = currentCard;
    var shieldWasActive = shieldActive;
    shieldActive = false;

    if (flyTimer) clearTimeout(flyTimer);
    flyTimer = setTimeout(function () {
      flyTimer = null;
      isAnimatingOut = false;
      if (activeHandlers && typeof activeHandlers.onChoose === 'function') {
        activeHandlers.onChoose(side, choice, cardSnapshot, { shieldActive: shieldWasActive });
      }
    }, 240);
  }

  function isPowerDisabledForCard(card, role) {
    if (!powerCharged) return true;
    if (role === 'delegate' && card && (card.isCrossroads || Array.isArray(card.choices) || card.id === 'act3-boss')) {
      return true;
    }
    return false;
  }

  function triggerPower() {
    if (!currentCard || isPowerDisabledForCard(currentCard, currentRole) || isAnimatingOut) return;
    powerCharged = false;
    if (Audio) Audio.playSuccess();

    if (currentRole === 'holder') {
      currentCard._gapRevealed = true;
      if (activeHandlers && typeof activeHandlers.onInspectRisk === 'function') {
        var riskInfo = activeHandlers.onInspectRisk(currentCard);
        currentCard._pingResult = riskInfo && riskInfo.summary ? riskInfo.summary : 'RTI Ping complete.';
      } else {
        currentCard._pingResult = currentCard.gapNote || 'RTI Ping: Inspected current card.';
      }
      if (activeHandlers && typeof activeHandlers.onPower === 'function') {
        activeHandlers.onPower('holder', { trust: 0 });
      }
      renderCard();
    } else if (currentRole === 'delegate') {
      isAnimatingOut = true;
      clearPreview();
      var cardEl = container.querySelector('.swipe-card');
      if (cardEl) cardEl.classList.add('fly-left');
      if (flyTimer) clearTimeout(flyTimer);
      flyTimer = setTimeout(function () {
        flyTimer = null;
        isAnimatingOut = false;
        if (activeHandlers && typeof activeHandlers.onPower === 'function') {
          activeHandlers.onPower('delegate', { vault: 10, vetoed: true });
        }
      }, 240);
    } else {
      shieldActive = true;
      if (activeHandlers && typeof activeHandlers.onPower === 'function') {
        activeHandlers.onPower('foundation', { shield: true });
      }
      renderCard();
    }
  }

  function renderCard() {
    if (!container || !currentCard) return;
    container.innerHTML = '';

    var wrap = document.createElement('div');
    wrap.className = 'swipe-stage';

    var cardEl = document.createElement('div');
    cardEl.className = 'swipe-card' + (currentCard.isCrossroads ? ' swipe-card--crossroads' : '');

    // Top meta row
    var metaRow = document.createElement('div');
    metaRow.className = 'swipe-card__meta';
    var qBadge = document.createElement('span');
    qBadge.className = 'swipe-card__quarter';
    qBadge.textContent = currentCard.quarter + (currentCard.isCrossroads ? ' • CROSSROADS' : '');
    metaRow.appendChild(qBadge);

    if (currentRole === 'delegate') {
      var vetoBadge = document.createElement('span');
      vetoBadge.className = 'role-perk-badge role-perk-badge--delegate';
      vetoBadge.textContent = powerCharged ? 'SUNSET / VETO READY' : 'VETO USED';
      metaRow.appendChild(vetoBadge);
    } else if (shieldActive) {
      var shieldBadge = document.createElement('span');
      shieldBadge.className = 'role-perk-badge role-perk-badge--foundation';
      shieldBadge.textContent = '25/50/25 ESCROW SHIELD ACTIVE';
      metaRow.appendChild(shieldBadge);
    }
    cardEl.appendChild(metaRow);

    // Role-specific [G] Evidence Gap Warning for Holder or RTI Ping reveal
    if (currentCard.hasGap || currentCard._gapRevealed) {
      var gapEl = document.createElement('div');
      var revealed = currentRole === 'holder' || Boolean(currentCard._gapRevealed);
      gapEl.className = 'card-gap-warning' + (revealed ? ' is-revealed' : '');
      gapEl.textContent = currentCard._gapRevealed
        ? (currentCard._pingResult || currentCard.gapNote || 'RTI Ping: Inspected current card.')
        : (currentRole === 'holder' ? '[G] EVIDENCE GAP DETECTED' : 'Evidence status unverified');
      cardEl.appendChild(gapEl);
    }

    // Headline + Dilemma
    var titleEl = document.createElement('h2');
    titleEl.className = 'swipe-card__headline';
    titleEl.textContent = currentCard.headline;
    cardEl.appendChild(titleEl);

    var bodyEl = document.createElement('p');
    bodyEl.className = 'swipe-card__dilemma';
    bodyEl.textContent = currentCard.dilemma;
    cardEl.appendChild(bodyEl);

    // Clickable underlined governance term badges
    var matchedTerms = [];
    var txt = (currentCard.headline + ' ' + currentCard.dilemma).toLowerCase();
    if (/\brti\b/.test(txt)) matchedTerms.push('RTI');
    if (/1\.5%\s*lms|\blms\b/.test(txt)) matchedTerms.push('1.5% LMS');
    if (/\bpli\b/.test(txt)) matchedTerms.push('PLI');
    if (/25\/50\/25/.test(txt)) matchedTerms.push('25/50/25 Escrow');
    if (/recycled capital/.test(txt)) matchedTerms.push('Recycled Capital');
    if (currentCard.hasGap) matchedTerms.push('[F]/[M]/[G]');
    if (matchedTerms.length && activeHandlers && typeof activeHandlers.onOpenGlossary === 'function') {
      var termRow = document.createElement('div');
      termRow.className = 'card-term-links';
      matchedTerms.forEach(function (term) {
        var tBtn = document.createElement('button');
        tBtn.type = 'button';
        tBtn.className = 'card-term-pill';
        tBtn.textContent = '? ' + term;
        tBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          activeHandlers.onOpenGlossary(term);
        });
        termRow.appendChild(tBtn);
      });
      cardEl.appendChild(termRow);
    }

    // Swipe stamps (shown dynamically while dragging on 2-option cards)
    var leftStamp = null;
    var rightStamp = null;
    if (!Array.isArray(currentCard.choices)) {
      leftStamp = document.createElement('div');
      leftStamp.className = 'swipe-stamp swipe-stamp--left';
      leftStamp.textContent = currentCard.left.stamp;
      cardEl.appendChild(leftStamp);

      rightStamp = document.createElement('div');
      rightStamp.className = 'swipe-stamp swipe-stamp--right';
      rightStamp.textContent = currentCard.right.stamp;
      cardEl.appendChild(rightStamp);
    }

    // Foundation role perk: exact delta arrows before swiping
    if (currentRole === 'foundation') {
      var deltaPreview = document.createElement('div');
      deltaPreview.className = 'foundation-deltas';
      if (Array.isArray(currentCard.choices)) {
        currentCard.choices.forEach(function (ch) {
          var line = document.createElement('span');
          line.textContent = ch.stamp + ': ' + formatDeltasLine(ch.effects);
          deltaPreview.appendChild(line);
        });
      } else {
        var lSpan = document.createElement('span');
        lSpan.textContent = 'L: ' + formatDeltasLine(currentCard.left.effects);
        var rSpan = document.createElement('span');
        rSpan.textContent = 'R: ' + formatDeltasLine(currentCard.right.effects);
        deltaPreview.appendChild(lSpan);
        deltaPreview.appendChild(rSpan);
      }
      cardEl.appendChild(deltaPreview);
    }

    // Drag pointer events (enabled for 2-choice swipe cards)
    if (!Array.isArray(currentCard.choices)) {
      cardEl.addEventListener('pointerdown', function (e) {
        if (isAnimatingOut) return;
        drag.active = true;
        drag.startX = e.clientX;
        drag.dx = 0;
        drag.pointerId = e.pointerId;
        cardEl.style.transition = 'none';
        try { cardEl.setPointerCapture(e.pointerId); } catch (err) {}
      });

      cardEl.addEventListener('pointermove', function (e) {
        if (!drag.active || isAnimatingOut) return;
        drag.dx = e.clientX - drag.startX;
        var rot = Math.max(-14, Math.min(14, drag.dx * 0.065));
        cardEl.style.transform = 'translateX(' + drag.dx + 'px) rotate(' + rot + 'deg)';

        var ratio = Math.min(1, Math.abs(drag.dx) / 90);
        if (drag.dx < -18) {
          leftStamp.style.opacity = String(ratio);
          rightStamp.style.opacity = '0';
          emitPreview('left');
        } else if (drag.dx > 18) {
          rightStamp.style.opacity = String(ratio);
          leftStamp.style.opacity = '0';
          emitPreview('right');
        } else {
          leftStamp.style.opacity = '0';
          rightStamp.style.opacity = '0';
          clearPreview();
        }
      });

      function onDragEnd() {
        if (!drag.active) return;
        drag.active = false;
        if (drag.dx <= -95) {
          commitChoice('left');
        } else if (drag.dx >= 95) {
          commitChoice('right');
        } else {
          cardEl.style.transition = 'transform 0.34s cubic-bezier(0.22, 1.25, 0.36, 1)';
          cardEl.style.transform = 'translateX(0px) rotate(0deg)';
          leftStamp.style.opacity = '0';
          rightStamp.style.opacity = '0';
          clearPreview();
        }
      }

      cardEl.addEventListener('pointerup', onDragEnd);
      cardEl.addEventListener('pointercancel', onDragEnd);
    }

    wrap.appendChild(cardEl);

    // Accessible Choice Buttons + Role Power beneath card
    var powerMeta = getPowerMeta(currentRole);
    var powerDisabled = isPowerDisabledForCard(currentCard, currentRole);
    var lockedByCard = powerCharged && powerDisabled;
    var powerBtn = document.createElement('button');
    powerBtn.type = 'button';
    powerBtn.className = 'power-btn' + (powerDisabled ? ' is-spent' : '');
    powerBtn.disabled = powerDisabled;
    powerBtn.title = powerMeta.desc + ' (Space)';
    var pName = document.createElement('span');
    pName.className = 'power-btn__name';
    pName.textContent = powerMeta.name;
    var pSub = document.createElement('span');
    pSub.className = 'power-btn__sub';
    var lockReason = Array.isArray(currentCard.choices)
      ? 'Locked on Stance'
      : currentCard.id === 'act3-boss'
        ? 'Locked on Charter'
        : 'Locked on Crossroads';
    pSub.textContent = lockedByCard
      ? lockReason
      : (powerCharged ? 'SPACE \u2022 Ready' : 'Used this Act');
    powerBtn.appendChild(pName);
    powerBtn.appendChild(pSub);
    powerBtn.addEventListener('click', triggerPower);

    if (Array.isArray(currentCard.choices)) {
      var multiRow = document.createElement('div');
      multiRow.className = 'swipe-choices-multi';
      currentCard.choices.forEach(function (ch, idx) {
        var cBtn = document.createElement('button');
        cBtn.type = 'button';
        cBtn.className = 'choice-pill-btn';
        cBtn.textContent = ch.stamp;
        cBtn.addEventListener('mouseenter', function () {
          if (activeHandlers && typeof activeHandlers.onPreview === 'function') {
            activeHandlers.onPreview(ch.effects);
          }
        });
        cBtn.addEventListener('mouseleave', clearPreview);
        cBtn.addEventListener('click', function () {
          commitChoice(idx === 0 ? 'right' : 'left', ch);
        });
        multiRow.appendChild(cBtn);
      });
      wrap.appendChild(multiRow);
      wrap.appendChild(powerBtn);
    } else {
      var actionsRow = document.createElement('div');
      actionsRow.className = 'swipe-actions';

      var leftBtn = document.createElement('button');
      leftBtn.type = 'button';
      leftBtn.className = 'choice-btn choice-btn--left';
      var lKey = document.createElement('span');
      lKey.className = 'choice-btn__key';
      lKey.textContent = '\u2190 A ';
      leftBtn.appendChild(lKey);
      leftBtn.appendChild(document.createTextNode(currentCard.left.stamp));
      leftBtn.addEventListener('mouseenter', function () { emitPreview('left'); });
      leftBtn.addEventListener('mouseleave', clearPreview);
      leftBtn.addEventListener('click', function () { commitChoice('left'); });

      var rightBtn = document.createElement('button');
      rightBtn.type = 'button';
      rightBtn.className = 'choice-btn choice-btn--right';
      rightBtn.appendChild(document.createTextNode(currentCard.right.stamp + ' '));
      var rKey = document.createElement('span');
      rKey.className = 'choice-btn__key';
      rKey.textContent = 'D \u2192';
      rightBtn.appendChild(rKey);
      rightBtn.addEventListener('mouseenter', function () { emitPreview('right'); });
      rightBtn.addEventListener('mouseleave', clearPreview);
      rightBtn.addEventListener('click', function () { commitChoice('right'); });

      actionsRow.appendChild(leftBtn);
      actionsRow.appendChild(powerBtn);
      actionsRow.appendChild(rightBtn);
      wrap.appendChild(actionsRow);
    }

    if (activeHandlers && activeHandlers.canSecurityOverride && !currentCard.isCrossroads && currentCard.id !== 'act3-boss') {
      var overrideBtn = document.createElement('button');
      overrideBtn.type = 'button';
      overrideBtn.className = 'btn-override';
      overrideBtn.textContent = 'SECURITY OVERRIDE (1\u00d7 \u2022 Skip Card, -10 Trust)';
      overrideBtn.addEventListener('click', function () {
        if (isAnimatingOut || !activeHandlers.onSecurityOverride) return;
        activeHandlers.onSecurityOverride();
      });
      wrap.appendChild(overrideBtn);
    }

    container.appendChild(wrap);
  }

  function onKeyDown(e) {
    if (!currentCard || isAnimatingOut) return;
    var tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (e.key === ' ') {
      e.preventDefault();
      triggerPower();
      return;
    }
    if (Array.isArray(currentCard.choices)) {
      if (e.key === '1' || e.key === '2' || e.key === '3') {
        var idx = Number(e.key) - 1;
        if (currentCard.choices[idx]) {
          e.preventDefault();
          commitChoice(idx === 0 ? 'right' : 'left', currentCard.choices[idx]);
        }
      }
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      commitChoice('left');
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      commitChoice('right');
    }
  }

  var CitadelCards = {
    init: function (hostEl, handlers) {
      container = hostEl;
      activeHandlers = handlers || {};
      global.removeEventListener('keydown', onKeyDown);
      global.addEventListener('keydown', onKeyDown);
    },

    showCard: function (card, role, extra) {
      currentCard = card;
      currentRole = role || 'holder';
      if (extra && activeHandlers) {
        activeHandlers.canSecurityOverride = Boolean(extra.canSecurityOverride);
        activeHandlers.onSecurityOverride = extra.onSecurityOverride || null;
      } else if (activeHandlers) {
        activeHandlers.canSecurityOverride = false;
        activeHandlers.onSecurityOverride = null;
      }
      isAnimatingOut = false;
      renderCard();
    },

    hide: function () {
      if (flyTimer) {
        clearTimeout(flyTimer);
        flyTimer = null;
      }
      isAnimatingOut = false;
      currentCard = null;
      clearPreview();
      if (container) container.innerHTML = '';
    },

    refillPower: function () {
      powerCharged = true;
      shieldActive = false;
    },

    isPowerCharged: function () {
      return powerCharged;
    }
  };

  global.CitadelCards = CitadelCards;
})(window);
