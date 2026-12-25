(function (global) {
  'use strict';

  var STORAGE_KEY = 'citadel_10c_hof_v1';
  var MAX_ENTRIES = 25;

  function tierRank(status) {
    var s = (status || '').toLowerCase();
    if (s === 'survived') return 3;
    if (s === 'critical') return 2;
    return 1; // Collapsed / Depleted
  }

  function loadEntries() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveEntries(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (e) {}
  }

  function sortEntries(list) {
    return list.slice().sort(function (a, b) {
      var ta = tierRank(a.runwayStatus);
      var tb = tierRank(b.runwayStatus);
      if (tb !== ta) return tb - ta;
      if ((b.vault || 0) !== (a.vault || 0)) return (b.vault || 0) - (a.vault || 0);
      return (b.trust || 0) - (a.trust || 0);
    });
  }

  var CitadelLeaderboard = {
    getEntries: function () {
      return sortEntries(loadEntries());
    },

    recordRun: function (entry) {
      var list = loadEntries();
      list.push({
        chainName: entry.chainName || 'Generic DAO',
        tag: entry.tag || 'Guest Steward',
        dailyLabel: entry.dailyLabel || '',
        archetype: entry.archetype || '',
        careerArc: entry.careerArc || [],
        proposalTitle: entry.proposalTitle || 'None',
        proposalPassed: Boolean(entry.proposalPassed),
        runwayStatus: entry.runwayStatus || 'Survived',
        vault: Number(entry.vault) || 0,
        trust: Number(entry.trust) || 0,
        isAgent: Boolean(entry.isAgent),
        timestamp: new Date().toISOString().slice(0, 10)
      });
      var sorted = sortEntries(list).slice(0, MAX_ENTRIES);
      saveEntries(sorted);
      return sorted;
    },

    clear: function () {
      saveEntries([]);
    },

    openModal: function (hostEl, onRunAgent) {
      if (!hostEl) return;
      function render() {
        var entries = CitadelLeaderboard.getEntries();
        hostEl.innerHTML = '';

        var box = document.createElement('div');
        box.className = 'term-box hof-box';

        var header = document.createElement('div');
        header.className = 'term-header';
        header.innerHTML = '<h2>CITADEL HALL OF FAME</h2><span>Ranked by Outcome Tier &rarr; Vault % &rarr; Trust %</span>';
        box.appendChild(header);

        var listEl = document.createElement('div');
        listEl.className = 'hof-list';
        if (!entries.length) {
          listEl.innerHTML = '<div class="hof-empty">No completed runs recorded yet. Launch a Citadel run or test an AI Agent!</div>';
        } else {
          entries.forEach(function (e, idx) {
            var row = document.createElement('div');
            row.className = 'hof-row tier-' + String(e.runwayStatus || 'survived').toLowerCase().replace(/[^a-z]/g, '');

            var top = document.createElement('div');
            top.className = 'hof-row__top';

            var strong = document.createElement('strong');
            strong.textContent = '#' + (idx + 1) + ' ' + e.chainName + ' \u2022 ' + e.tag +
              (e.dailyLabel ? ' [' + e.dailyLabel + ']' : '');
            top.appendChild(strong);

            var statusSpan = document.createElement('span');
            statusSpan.className = 'hof-status';
            statusSpan.textContent = (e.archetype ? e.archetype + ' \u2022 ' : '') +
              String(e.runwayStatus || '').toUpperCase() + ' \u2022 Vault ' + e.vault + '% \u2022 Trust ' + e.trust + '%';
            top.appendChild(statusSpan);

            var sub = document.createElement('div');
            sub.className = 'hof-row__sub';
            sub.textContent = 'Arc: ' + (e.careerArc || []).join(' \u2192 ') +
              ' | Proposal: ' + (e.proposalPassed ? 'PASSED ' : '') + e.proposalTitle;

            row.appendChild(top);
            row.appendChild(sub);
            listEl.appendChild(row);
          });
        }
        box.appendChild(listEl);

        var footer = document.createElement('div');
        footer.className = 'term-footer';

        if (typeof onRunAgent === 'function') {
          var agentBtn = document.createElement('button');
          agentBtn.type = 'button';
          agentBtn.className = 'btn-ghost';
          agentBtn.textContent = 'RUN AI AGENT';
          agentBtn.addEventListener('click', function () {
            onRunAgent();
            render();
          });
          footer.appendChild(agentBtn);
        }

        var clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'btn-ghost';
        clearBtn.textContent = 'Clear Local History';
        clearBtn.addEventListener('click', function () {
          CitadelLeaderboard.clear();
          render();
        });
        footer.appendChild(clearBtn);

        var closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'btn-launch';
        closeBtn.textContent = 'Close';
        closeBtn.addEventListener('click', function () {
          hostEl.classList.remove('is-open');
          hostEl.innerHTML = '';
        });
        footer.appendChild(closeBtn);

        box.appendChild(footer);
        hostEl.appendChild(box);
        hostEl.classList.add('is-open');
      }

      render();
    }
  };

  global.CitadelLeaderboard = CitadelLeaderboard;
})(window);
