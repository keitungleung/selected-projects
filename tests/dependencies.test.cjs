const test = require('node:test')
const assert = require('node:assert/strict')
const {packages} = require('../package-lock.json')
const {devDependencies} = require('../package.json')

test('every locked ws copy, including Miniflare’s, uses the patched client version', () => {
  const version = devDependencies.ws
  assert.match(version, /^8\.\d+\.\d+$/)
  const [, minor, patch] = version.split('.').map(Number)
  assert.ok(minor > 23 || (minor === 23 && patch >= 4), 'ws must be at least 8.23.4')
  assert.equal(packages['node_modules/ws'].version, version)
  for (const [path, pkg] of Object.entries(packages)) {
    if (path.endsWith('/node_modules/ws')) assert.equal(pkg.version, version, path)
  }
})
