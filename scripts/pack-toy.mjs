import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const files = readdirSync('dist-toy').sort();
if (
  !files.includes('index.html') ||
  !files.includes('app.js') ||
  files.some((name) => !['index.html', 'app.js', 'style.css'].includes(name)) ||
  statSync('dist-toy/index.html').size > 1024 * 1024
)
  throw new Error('Unexpected Toy output. Check entry point and asset paths.');
const { version } = JSON.parse(readFileSync('package.json', 'utf-8'));
const archive = resolve('itaroom-toy-' + version + '.zip');
execFileSync('zip', ['-X', '-q', '-FS', archive, ...files], { cwd: 'dist-toy' });
console.log(archive);
