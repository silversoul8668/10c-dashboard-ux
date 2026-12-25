(function (global) {
  'use strict';

  function hashString(str) {
    var h = 2166136261;
    var s = String(str || 'citadel-10c');
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pickSeeded(pool, count, rng) {
    var copy = pool.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy.slice(0, count);
  }

  var CitadelDeck = {
    hashString: hashString,
    mulberry32: mulberry32,

    generateRunSeed: function () {
      var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      var out = 'RUN-';
      for (var i = 0; i < 6; i++) {
        out += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      return out;
    },

    getDailyConfig: function (dateStr, presets) {
      var d = dateStr || new Date().toISOString().slice(0, 10);
      var rng = mulberry32(hashString('DAILY:' + d));
      var list = presets || [];
      var preset = list[Math.floor(rng() * list.length)] || list[0];
      var roles = ['holder', 'delegate', 'foundation'];
      var roleId = roles[Math.floor(rng() * roles.length)];
      return {
        dateStr: d,
        seedStr: 'DAILY-' + d,
        presetId: preset ? preset.id : 'generic-dao',
        roleId: roleId
      };
    },

    parseChallengeHash: function (hashStr, presets) {
      var raw = String(hashStr || '');
      if (raw.indexOf('#challenge=') !== 0) return null;
      var payload = raw.slice('#challenge='.length).split('&')[0];
      var parts = payload.split(':');
      if (parts.length < 3) return null;
      var chainId = parts[0];
      var roleId = parts[1];
      var seed = parts.slice(2).join(':');
      var validChain = (presets || []).some(function (p) { return p.id === chainId; });
      var validRole = roleId === 'holder' || roleId === 'delegate' || roleId === 'foundation';
      if (!validChain || !validRole || !/^[a-zA-Z0-9_-]{1,32}$/.test(seed)) {
        return null;
      }
      return { presetId: chainId, roleId: roleId, seedStr: seed };
    },

    getActCards: function (actNumber, preset, role, options) {
      var bank = global.CITADEL_CARDS;
      if (!bank) return [];
      var opts = options || {};
      var seedStr = (opts.seedStr || 'default') + ':act' + actNumber;
      var rng = mulberry32(hashString(seedStr));

      if (actNumber === 1) {
        var pool1 = bank.getAct1Pool(preset);
        var fiscal = pool1[0];
        var rest1 = pickSeeded(pool1.slice(1), 2, rng);
        return [fiscal].concat(rest1).concat([bank.buildCrossroads1(preset, role)]);
      }

      if (actNumber === 2) {
        var pool2 = bank.getAct2Pool(preset);
        var drawn2 = pickSeeded(pool2, 3, rng);
        return drawn2.concat([bank.buildCrossroads2(preset, role)]);
      }

      var pool3 = bank.getAct3Pool(preset);
      var drawn3 = pickSeeded(pool3, 2, rng);
      return drawn3.concat(bank.buildAct3EndCards(preset, opts));
    },

    getFullCampaignPreview: function (preset, role, options) {
      var bank = global.CITADEL_CARDS;
      if (!bank) return [];
      return []
        .concat(bank.getAct1Pool(preset))
        .concat([bank.buildCrossroads1(preset, role)])
        .concat(bank.getAct2Pool(preset))
        .concat([bank.buildCrossroads2(preset, role)])
        .concat(bank.getAct3Pool(preset))
        .concat(bank.buildAct3EndCards(preset, options));
    }
  };

  global.CitadelDeck = CitadelDeck;
})(window);
