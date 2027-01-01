import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packageFile = path.join(root, 'package.json');
const packageJson = JSON.parse(fs.readFileSync(packageFile, 'utf8'));
const missing = [];

for (const [name, command] of Object.entries(packageJson.scripts || {})) {
  const matches = String(command).matchAll(/(?:^|[\s"'&|;])((?:(?:scripts|src|public)\/[^\s"'&|;]+|server\.js))/g);
  for (const match of matches) {
    const relative = match[1];
    const target = path.join(root, ...relative.split('/'));
    if (!fs.existsSync(target)) missing.push({ name, relative });
  }
}

if (missing.length) {
  for (const item of missing) console.error(`Missing target: ${item.name} -> ${item.relative}`);
  process.exitCode = 1;
} else {
  console.log(`Script targets: PASS (${Object.keys(packageJson.scripts || {}).length} npm scripts checked)`);
}
