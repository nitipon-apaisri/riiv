// Compiles native/blur.m into out/native. Node-API doesn't depend on Electron's version, so the
// headers of the Node that runs this script are the right ones.
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'

const headers = join(dirname(dirname(process.execPath)), 'include/node')
mkdirSync('out/native', { recursive: true })
execFileSync(
  '/usr/bin/clang',
  [
    ...['-bundle', '-undefined', 'dynamic_lookup', '-framework', 'AppKit'],
    ...['-fobjc-arc', '-O2', '-Wall', '-Wextra', '-Werror'],
    ...['-arch', 'arm64', '-mmacosx-version-min=15.0'],
    ...['-I', headers, 'native/blur.m', '-o', 'out/native/blur.node']
  ],
  { stdio: 'inherit' }
)
