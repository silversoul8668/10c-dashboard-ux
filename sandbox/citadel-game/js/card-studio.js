(function (global) {
  'use strict';

  var STORAGE_KEY = 'citadel_10c_custom_cards_v1';

  function loadCards() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveCards(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (e) {}
  }

  function countWords(text) {
    var trimmed = (text || '').trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }

  function encodeCard(card) {
    var json = JSON.stringify(card);
    return btoa(unescape(encodeURIComponent(json)));
  }

  function decodeCard(b64) {
    var json = decodeURIComponent(escape(atob(b64)));
    return JSON.parse(json);
  }

  function showToast(msg) {
    var toast = document.getElementById('citadel-toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-visible');
    setTimeout(function () {
      toast.classList.remove('is-visible');
    }, 2800);
  }

  var CitadelCardStudio = {
    getCustomCards: function () {
      return loadCards();
    },

    getCardsForAct: function (actNum) {
      return loadCards().filter(function (c) { return Number(c.act) === Number(actNum); });
    },

    addCard: function (card) {
      var list = loadCards();
      list.push(card);
      saveCards(list);
      return list;
    },

    checkUrlHashImport: function () {
      try {
        var hash = global.location && global.location.hash ? global.location.hash : '';
        if (hash.indexOf('#card=') !== 0) return null;
        var b64 = hash.slice(6);
        var raw = decodeCard(b64);
        if (!raw || typeof raw.headline !== 'string' || typeof raw.dilemma !== 'string' || !raw.left || !raw.right) {
          return null;
        }
        var headline = raw.headline.trim().slice(0, 40);
        var dilemma = raw.dilemma.trim();
        var lStamp = typeof raw.left.stamp === 'string' ? raw.left.stamp.trim().slice(0, 28) : '';
        var rStamp = typeof raw.right.stamp === 'string' ? raw.right.stamp.trim().slice(0, 28) : '';
        if (!headline || !dilemma || !lStamp || !rStamp || countWords(dilemma) > 18) {
          return null;
        }
        function clampFx(fx) {
          var o = fx || {};
          return {
            vault: Math.max(-25, Math.min(25, Number(o.vault) || 0)),
            builders: Math.max(-25, Math.min(25, Number(o.builders) || 0)),
            overhead: Math.max(-25, Math.min(25, Number(o.overhead) || 0)),
            trust: Math.max(-25, Math.min(25, Number(o.trust) || 0))
          };
        }
        var actNum = Number(raw.act);
        var validAct = (actNum === 1 || actNum === 2 || actNum === 3) ? actNum : 1;
        var card = {
          id: 'custom-' + Date.now(),
          act: validAct,
          quarter: validAct === 1 ? 'Q2 2027' : validAct === 2 ? 'Q2 2028' : 'Q2 2029',
          headline: headline,
          dilemma: dilemma,
          isCustom: true,
          left: { stamp: lStamp, effects: clampFx(raw.left.effects) },
          right: { stamp: rStamp, effects: clampFx(raw.right.effects) }
        };
        this.addCard(card);
        showToast('Imported Custom Card: ' + card.headline);
        if (global.history && global.history.replaceState) {
          global.history.replaceState(null, '', global.location.pathname + global.location.search);
        }
        return card;
      } catch (e) {}
      return null;
    },

    openModal: function (hostEl) {
      if (!hostEl) return;
      hostEl.innerHTML = '';

      var box = document.createElement('div');
      box.className = 'term-box studio-box';

      box.innerHTML =
        '<div class="term-header"><h2>CRISIS CARD STUDIO</h2><span>Custom Cards Inject Into Your Next Run</span></div>' +
        '<div class="studio-grid">' +
          '<label>Headline (max 40 chars)<input id="st-headline" class="term-input" maxlength="40" placeholder="e.g. Sequencer Fee Slump"></label>' +
          '<label>Target Act<select id="st-act" class="term-input"><option value="1">Act I (2027)</option><option value="2">Act II (2028)</option><option value="3">Act III (2029–2030)</option></select></label>' +
        '</div>' +
        '<label class="studio-lbl">Dilemma (&lt;= 18 words) <span id="st-wc" class="studio-wc">0 / 18 words</span>' +
          '<textarea id="st-dilemma" class="term-input studio-textarea" rows="2" placeholder="Describe the governance dilemma concisely..."></textarea>' +
        '</label>' +
        '<div class="studio-sides">' +
          '<div class="studio-side">' +
            '<strong>Left Choice</strong>' +
            '<input id="st-left-lbl" class="term-input" maxlength="28" placeholder="2–4 words (e.g. Freeze Spend)">' +
            '<div class="studio-deltas">' +
              '<label>Vault <input id="st-lv" type="number" value="8" min="-25" max="25"></label>' +
              '<label>Build <input id="st-lb" type="number" value="-4" min="-25" max="25"></label>' +
              '<label>Overhd <input id="st-lo" type="number" value="-4" min="-25" max="25"></label>' +
              '<label>Trust <input id="st-lt" type="number" value="4" min="-25" max="25"></label>' +
            '</div>' +
          '</div>' +
          '<div class="studio-side">' +
            '<strong>Right Choice</strong>' +
            '<input id="st-right-lbl" class="term-input" maxlength="28" placeholder="2–4 words (e.g. Fund Pilot)">' +
            '<div class="studio-deltas">' +
              '<label>Vault <input id="st-rv" type="number" value="-8" min="-25" max="25"></label>' +
              '<label>Build <input id="st-rb" type="number" value="10" min="-25" max="25"></label>' +
              '<label>Overhd <input id="st-ro" type="number" value="4" min="-25" max="25"></label>' +
              '<label>Trust <input id="st-rt" type="number" value="4" min="-25" max="25"></label>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="term-footer">' +
          '<button id="st-share-btn" class="btn-ghost" type="button">Copy Shareable Card Link</button>' +
          '<button id="st-close-btn" class="btn-ghost" type="button">Cancel</button>' +
          '<button id="st-save-btn" class="btn-launch" type="button">Save Card</button>' +
        '</div>';

      hostEl.appendChild(box);
      hostEl.classList.add('is-open');

      var dilemmaEl = document.getElementById('st-dilemma');
      var wcEl = document.getElementById('st-wc');
      dilemmaEl.addEventListener('input', function () {
        var wc = countWords(dilemmaEl.value);
        wcEl.textContent = wc + ' / 18 words';
        wcEl.style.color = wc > 18 ? '#fb7185' : '#34d399';
      });

      function buildCardFromForm() {
        var headline = (document.getElementById('st-headline').value || '').trim();
        var dilemma = (dilemmaEl.value || '').trim();
        var act = Number(document.getElementById('st-act').value) || 1;
        var lLbl = (document.getElementById('st-left-lbl').value || '').trim();
        var rLbl = (document.getElementById('st-right-lbl').value || '').trim();
        if (!headline || !dilemma || !lLbl || !rLbl) {
          showToast('Please fill Headline, Dilemma, and both Choices.');
          return null;
        }
        if (countWords(dilemma) > 18) {
          showToast('Dilemma must be <= 18 words.');
          return null;
        }
        function clampDelta(id) {
          var v = Number(document.getElementById(id).value) || 0;
          return Math.max(-25, Math.min(25, v));
        }
        return {
          id: 'custom-' + Date.now(),
          act: act,
          quarter: act === 1 ? 'Q2 2027' : act === 2 ? 'Q2 2028' : 'Q2 2029',
          headline: headline,
          dilemma: dilemma,
          isCustom: true,
          left: {
            stamp: lLbl,
            effects: {
              vault: clampDelta('st-lv'),
              builders: clampDelta('st-lb'),
              overhead: clampDelta('st-lo'),
              trust: clampDelta('st-lt')
            }
          },
          right: {
            stamp: rLbl,
            effects: {
              vault: clampDelta('st-rv'),
              builders: clampDelta('st-rb'),
              overhead: clampDelta('st-ro'),
              trust: clampDelta('st-rt')
            }
          }
        };
      }

      document.getElementById('st-save-btn').addEventListener('click', function () {
        var card = buildCardFromForm();
        if (!card) return;
        CitadelCardStudio.addCard(card);
        showToast('Saved Custom Card: ' + card.headline);
        hostEl.classList.remove('is-open');
        hostEl.innerHTML = '';
      });

      document.getElementById('st-share-btn').addEventListener('click', function () {
        var card = buildCardFromForm();
        if (!card) return;
        var base = global.location.href.split('#')[0];
        var url = base + '#card=' + encodeCard(card);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(function () {
            showToast('Shareable #card= link copied!');
          });
        } else {
          showToast('Share hash ready: #card=...');
        }
      });

      document.getElementById('st-close-btn').addEventListener('click', function () {
        hostEl.classList.remove('is-open');
        hostEl.innerHTML = '';
      });
    }
  };

  global.CitadelCardStudio = CitadelCardStudio;
})(window);
