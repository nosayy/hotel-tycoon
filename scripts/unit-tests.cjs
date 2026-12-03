// node:test also runs imported tests without spawning a process per test file.
// Every game test still creates its own VM; no assertions are replaced.
const fs = require('node:fs');
const path = require('node:path');
for(const file of fs.readdirSync(path.join(__dirname, '../tests')).filter(name => name.endsWith('.test.js')).sort()){
  require(path.join(__dirname, '../tests', file));
}
