// playwright-cli, from the copy of Playwright beside this file: no npm, no download.
const { version } = require('./playwright-core/package.json');
const { program } = require('./playwright-core/lib/tools/cli-client/program');

Promise.resolve(program({ embedderVersion: version })).catch((error) => { console.error(error.message); process.exit(1); });
