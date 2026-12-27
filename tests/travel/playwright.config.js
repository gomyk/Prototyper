import base from '../../playwright.config.js';

export default {
  ...base,
  testDir: '.',
  timeout: 100000,
  workers: 2,
  fullyParallel: true,
  webServer: { ...base.webServer, cwd: process.cwd() },
  outputDir: '../../test-results/travel-' + base.use.channel,
};
