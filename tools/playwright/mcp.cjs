// The Playwright MCP server, from the copy of Playwright beside this file: no npm, no download.
const { version } = require('./playwright-core/package.json');
const { program } = require('./playwright-core/lib/utilsBundle');
const { tools } = require('./playwright-core/lib/coreBundle');

tools.decorateMCPCommand(program.version(`Version ${version}`).name('Playwright MCP'), version);
void program.parseAsync(process.argv);
