// Syntax-check every ES module by importing it through Node's ESM loader (parses without executing DOM).
// Usage: node tools/check_js.mjs
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

const roots = ['js'];
const files = [];
for (const r of roots) {
  const walk = (d) => {
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (p.endsWith('.js')) files.push(p);
    }
  };
  walk(r);
}

let failed = 0;
for (const f of files) {
  const src = readFileSync(f, 'utf8');
  try {
    // Parse as a module (does not execute). vm.SourceTextModule needs a flag; use dynamic import with data URL + stub?
    // Simpler: strip import/export statements and parse as script to catch syntax errors.
    const stripped = src
      .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?/gm, '')
      .replace(/^\s*export\s+\{[^}]*\}\s*(from\s+['"][^'"]+['"])?;?/gm, '')
      .replace(/^\s*export\s+(async\s+)?(function|const|let|var|class)\s+/gm, '$1$2 ');
    new vm.Script(stripped, { filename: f });
    console.log('ok  ', f);
  } catch (e) {
    failed += 1;
    console.error('FAIL', f, '->', e.message);
  }
}
process.exit(failed ? 1 : 0);
