/**
 * Package and bundle validation for CI and prepublish. No dependencies.
 */
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'

const root = path.resolve(import.meta.dirname, '..')
const failures = []

function check(name, predicate, detail) {
  if (predicate) {
    console.log('[ok] ' + name)
    return
  }
  failures.push(name + (detail ? ' (' + detail + ')' : ''))
  console.log('[fail] ' + name + (detail ? ' -> ' + detail : ''))
}

function read(file) {
  return fs.readFileSync(path.join(root, file), 'utf8')
}

function exists(file) {
  return fs.existsSync(path.join(root, file))
}

const pkg = JSON.parse(read('package.json'))

check('package name', pkg.name === 'dsh-pdu-controller', pkg.name)
check('version is semver', /^\d+\.\d+\.\d+$/.test(pkg.version), pkg.version)
check('author is Zmang-Tech', pkg.author === 'Zmang-Tech', pkg.author)
check('license is Apache-2.0', pkg.license === 'Apache-2.0', pkg.license)
check('type is module', pkg.type === 'module', pkg.type)
check('publish access is public', pkg.publishConfig?.access === 'public')
check('repository points at the GitHub repo', String(pkg.repository?.url).includes('Zmang-Tech/dsh-pdu-controller'), String(pkg.repository?.url))

check('bundle patch declared', pkg.dsh?.bundle?.patch === './cordis.patch.yml')
check('client platform is web', pkg.dsh?.client?.platform === 'web')
check('client loads immediately', pkg.dsh?.client?.immediately === true)
check('client injects the sidebar and locale packages',
  Array.isArray(pkg.dsh?.client?.inject)
  && pkg.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-sidebar')
  && pkg.dsh.client.inject.includes('@deepseek-ai/dsh-client-locale'))

for (const entry of ['.', './client', './locale/*.json', './icon', './package.json']) {
  check('exports ' + entry, typeof pkg.exports?.[entry] === 'string', pkg.exports?.[entry])
}

for (const file of ['index.js', 'client.js', 'cordis.patch.yml', 'icon.svg', 'README.md', 'README.zh-CN.md', 'LICENSE', 'images/overview.png', 'lib/pdu-client.js', 'lib/service.js', 'lib/routes.js']) {
  check('file exists: ' + file, exists(file))
}

const client = read('client.js')
check('client module id matches package name', client.includes("id: '" + pkg.name + "'"))
check('client registers the sidebar panel', client.includes("name: 'sidebar.panellist'") && client.includes("name: 'main'"))
check('primary button label uses the theme-aware foreground token',
  /\.pdu-btn-primary\s*\{[^}]*color:\s*var\(--dsw-alias-label-primary-foreground/.test(client))
check('busy spinner follows the button label color',
  /\.pdu-spin\s*\{[^}]*border:\s*2px solid currentColor/.test(client))
check('danger busy spinner keeps neutral ink',
  /\.pdu-btn-danger \.pdu-spin\s*\{[^}]*color:\s*var\(--dsw-alias-label-primary\)/.test(client))
check('buttons and outlet switches expose a keyboard focus ring',
  client.includes('.pdu-btn:focus-visible') && client.includes('.pdu-switch:focus-visible'))

const patch = read('cordis.patch.yml')
check('patch inserts the package row', patch.includes('name: ' + pkg.name))
check('patch row id is pdu-controller', patch.includes('id: pdu-controller'))

for (const locale of ['locale/en.json', 'locale/zh.json']) {
  const value = JSON.parse(read(locale))
  check(locale + ' has a title', typeof value.meta?.title === 'string' && value.meta.title.length > 0)
  check(locale + ' has a description', typeof value.meta?.description === 'string' && value.meta.description.length > 0)
}

const icon = fs.readFileSync(path.join(root, 'icon.svg'))
check('icon is an svg', icon.subarray(0, 4).toString('ascii') === '<svg')
check('icon is under 256 KiB', icon.length < 256 * 1024, String(icon.length))

const readme = read('README.md')
const readmeZh = read('README.zh-CN.md')
check('English README links to Chinese', readme.includes('README.zh-CN.md'))
check('Chinese README links to English', readmeZh.includes('README.md'))
check('English README embeds the screenshot', readme.includes('images/overview.png'))
check('Chinese README embeds the screenshot', readmeZh.includes('images/overview.png'))

const required = ['index.js', 'lib', 'client.js', 'cordis.patch.yml', 'locale/*.json', 'icon.svg', 'images', 'README.md', 'README.zh-CN.md', 'CHANGELOG.md', 'LICENSE']
for (const entry of required) {
  check('files[] includes ' + entry, Array.isArray(pkg.files) && pkg.files.includes(entry))
}

if (failures.length) {
  console.error('\n' + failures.length + ' validation failure(s):')
  for (const failure of failures) console.error('- ' + failure)
  process.exit(1)
}
console.log('\nAll package checks passed.')
