'use strict';

// Keep the browser-audit helper at the requested E2E path while sharing the
// deterministic simulation harness used by the existing unit tests.
module.exports = require('../../helpers/game-harness.cjs');
