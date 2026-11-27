// pre-commit hook runner: runs frontend/'s own Prettier or ESLint (the versions pinned in
// package-lock.json) on the staged files pre-commit passes in, from inside frontend/.
// Usage (see ../../.pre-commit-config.yaml): node frontend/scripts/precommit.mjs <prettier|eslint> files...
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const FRONTEND = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const [tool, ...files] = process.argv.slice(2)
const ARGS = {
  prettier: ['--write', '--ignore-unknown'],
  eslint: ['--fix', '--max-warnings=0', '--no-warn-ignored'],
}
if (!ARGS[tool]) {
  console.error(`usage: precommit.mjs <${Object.keys(ARGS).join('|')}> files...`)
  process.exit(2)
}
const bin = resolve(FRONTEND, 'node_modules', '.bin', tool)
if (!existsSync(bin) && !existsSync(`${bin}.cmd`)) {
  console.error(`${tool} is not installed: run "npm install" in frontend/ first.`)
  process.exit(1)
}
const targets = files.map((f) => relative(FRONTEND, resolve(f)))
if (targets.length === 0) process.exit(0)

const result = spawnSync(bin, [...ARGS[tool], ...targets], {
  cwd: FRONTEND,
  stdio: 'inherit',
  shell: process.platform === 'win32', // .cmd shims need a shell on Windows
})
process.exit(result.status ?? 1)
