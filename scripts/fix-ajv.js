#!/usr/bin/env node
/**
 * fix-ajv.js — reconcile the ajv v6 / v8 split that npm 11's `overrides`
 * resolves incorrectly in this Taro 4.1.9 project.
 *
 * Why this exists
 * ---------------
 * Two groups of packages need *incompatible* ajv major versions:
 *
 *   • schema-utils@4 (consumed by terser-webpack-plugin and
 *     @pmmmwh/react-refresh-webpack-plugin) needs:
 *         ajv@^8 + ajv-keywords@^5 + ajv-formats@^3 + json-schema-traverse@^1
 *     It imports `require("ajv").default` — only present on ajv@8.
 *
 *   • eslint (the top-level copy AND the copy bundled under
 *     @tarojs/plugin-doctor) needs ajv@^6. It resolves ajv from the
 *     top-level node_modules, so the top-level ajv MUST stay at v6.
 *
 *   • webpack's nested schema-utils@3 and babel-loader's schema-utils@2
 *     also need ajv@^6 + ajv-keywords@^3, resolving from the top level.
 *
 * npm `overrides` cannot reliably place ajv@8 *only* under the top-level
 * schema-utils without also pulling it up to the root (which then breaks
 * eslint). So after every install we physically drop the correct v8 bundle
 * into `node_modules/schema-utils/node_modules/`, leaving the top-level
 * ajv@6 untouched for eslint.
 *
 * Idempotent: if the right versions are already in place, this is a no-op
 * (no network access). Run as a `postinstall` lifecycle script, or manually
 * with `node scripts/fix-ajv.js`.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const TARGET = path.join(ROOT, 'node_modules', 'schema-utils', 'node_modules');

const WANT = {
  ajv: 8,
  'ajv-keywords': 5,
  'ajv-formats': 3,
  'json-schema-traverse': 1,
};

function pkgVersion(dir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).version;
  } catch {
    return null;
  }
}

function major(v) {
  if (!v) return 0;
  const m = String(v).match(/^(\d+)/);
  return m ? parseInt(m[1], 10) : 0;
}

function alreadyCorrect() {
  return Object.entries(WANT).every(([name, wantMajor]) => {
    const v = pkgVersion(path.join(TARGET, name));
    return major(v) === wantMajor;
  });
}

function rmrf(p) {
  fs.rmSync(p, { recursive: true, force: true });
}

function stageInstall() {
  const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'fix-ajv-'));
  try {
    fs.writeFileSync(
      path.join(stage, 'package.json'),
      JSON.stringify({ name: 'fix-ajv-stage', version: '1.0.0', private: true })
    );
    execFileSync(
      'npm',
      [
        'install',
        '--prefix', stage,
        '--no-save',
        '--no-audit',
        '--no-fund',
        '--omit=peer',
        '--prefer-offline',
        'ajv@^8.20.0',
        'ajv-keywords@^5.1.0',
        'ajv-formats@^3.0.1',
        'json-schema-traverse@^1.0.0',
      ],
      { stdio: 'inherit' }
    );
    const src = path.join(stage, 'node_modules');
    fs.mkdirSync(TARGET, { recursive: true });
    for (const name of Object.keys(WANT)) {
      const from = path.join(src, name);
      if (!fs.existsSync(from)) {
        throw new Error('stage install did not produce ' + name);
      }
      const to = path.join(TARGET, name);
      rmrf(to);
      fs.cpSync(from, to, { recursive: true });
    }
  } finally {
    rmrf(stage);
  }
}

if (alreadyCorrect()) {
  console.log('[fix-ajv] schema-utils already has the ajv@8 bundle — nothing to do.');
  process.exit(0);
}

try {
  stageInstall();
  if (alreadyCorrect()) {
    console.log(
      '[fix-ajv] placed ajv@8 / ajv-keywords@5 / ajv-formats@3 / json-schema-traverse@1 ' +
      'under node_modules/schema-utils/node_modules (top-level ajv@6 left for eslint).'
    );
    process.exit(0);
  }
  throw new Error('placement verification failed');
} catch (e) {
  console.warn('[fix-ajv] WARNING: could not auto-place the ajv@8 bundle (' + e.message + ').');
  console.warn('[fix-ajv] `npm run build:weapp` will fail with "Ajv is not a constructor".');
  console.warn('[fix-ajv] Remedy: make sure npm can reach the registry (or has the cache),');
  console.warn('[fix-ajv]         then run `node scripts/fix-ajv.js` again.');
  // Never fail the install — let the build surface a clear, actionable error.
  process.exit(0);
}
