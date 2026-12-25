(function (global) {
  'use strict';

  var STORAGE_KEY_HANDLE = 'citadel_10c_handle';
  var MAX_HANDLE_LEN = 24;

  function sanitizeHandle(raw) {
    if (typeof raw !== 'string') return '';
    return raw.trim().slice(0, MAX_HANDLE_LEN);
  }

  function loadStoredHandle() {
    try {
      return sanitizeHandle(localStorage.getItem(STORAGE_KEY_HANDLE) || '');
    } catch (e) {
      return '';
    }
  }

  var currentHandle = loadStoredHandle();

  var CitadelIdentity = {
    getHandle: function () {
      return currentHandle;
    },

    getDisplayLabel: function () {
      return currentHandle || 'Guest Steward';
    },

    setHandle: function (raw) {
      currentHandle = sanitizeHandle(raw);
      try {
        if (currentHandle) {
          localStorage.setItem(STORAGE_KEY_HANDLE, currentHandle);
        } else {
          localStorage.removeItem(STORAGE_KEY_HANDLE);
        }
      } catch (e) {}
      return currentHandle;
    },

    clearHandle: function () {
      return this.setHandle('');
    },

    isGuest: function () {
      return !currentHandle;
    },

    connectWalletV2: function () {
      return {
        supported: false,
        message: 'Read-only multi-chain verification unlocks in V2.'
      };
    }
  };

  global.CitadelIdentity = CitadelIdentity;
})(window);
