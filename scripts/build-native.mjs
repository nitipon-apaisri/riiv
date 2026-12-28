// Compiles native/blur.m into out/native, and gets node-pty ready. Node-API doesn't depend on Electron's version, so the
// headers of the Node that runs this script are the right ones.
import { execFileSync } from 'node:child_process'
import { chmodSync, mkdirSync } from 'node:fs'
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

// pnpm can unpack this without the execute bit, and then every shell fails to start with
// `posix_spawnp failed`. Done here, so that a packaged app has it too.
chmodSync('node_modules/node-pty/prebuilds/darwin-arm64/spawn-helper', 0o755)
