#!/usr/bin/env node
/**
 * fix-ajv.js — reconcile the ajv v6 / v8 split that npm 11 resolves wrongly here.
 *
 * schema-utils@4 (used by terser-webpack-plugin) needs ajv@8 (+ ajv-keywords@5,
 * ajv-formats@3, json-schema-traverse@1) and imports `require("ajv").default`,
 * which only exists on ajv@8.
 * eslint (top-level and the copy bundled under @tarojs/plugin-doctor) needs ajv@6
 * and resolves it from the top-level node_modules, so the top-level ajv must stay v6.
 *
 * We therefore install the v8 bundle directly under
 * node_modules/schema-utils/node_modules/ after every install.
 * Idempotent: no-op when versions are already correct.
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
    return major(pkgVersion(path.join(TARGET, name))) === wantMajor;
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
  console.warn('[fix-ajv] `npm run build:weapp` / `build:h5` may fail with "Ajv is not a constructor".');
  console.warn('[fix-ajv] Remedy: ensure the registry is reachable, then run `node scripts/fix-ajv.js` again.');
  process.exit(0);
}
