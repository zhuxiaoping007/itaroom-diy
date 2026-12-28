import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT_DIR = process.cwd();
const DIST_DIR = path.resolve(ROOT_DIR, 'dist');
const ZIP_OUTPUT = path.resolve(ROOT_DIR, 'itaroom-xhs-minitool.zip');
const VERIFY_ONLY = process.argv.includes('--verify-only');

// §2.6 支持的文件类型白名单
const ALLOWED_EXTENSIONS = new Set([
  '.html',
  '.css',
  '.js',
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.svg',
  '.mp3',
  '.m4a',
  '.aac',
  '.wav',
  '.mp4',
  '.woff',
  '.woff2',
  '.json',
]);

// 允许存在于第三方库常量/错误文档链接中的非网络请求 URI
const ALLOWED_BENIGN_URLS = [
  'http://www.apache.org/licenses/LICENSE-2.0',
  'http://www.w3.org/',
  'https://reactjs.org/docs/',
  'https://react.dev/',
  'https://github.com/pmndrs/postprocessing',
  'https://github.com/react-spring/react-use-measure',
  'https://docs.pmnd.rs/',
  'https://feross.org',
];

function walkFiles(dir, baseDir = dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, baseDir));
    } else if (entry.isFile()) {
      const rel = path.relative(baseDir, full).replace(/\\/g, '/');
      results.push({ full, rel, size: fs.statSync(full).size });
    }
  }
  return results;
}

function verifyDist() {
  if (!fs.existsSync(DIST_DIR)) {
    throw new Error('dist/ 目录不存在，请先运行 vite build');
  }

  const files = walkFiles(DIST_DIR);
  const errors = [];
  const warnings = [];

  // 1. 入口文件校验：有且仅有一个 .html 且位于根目录 index.html
  const htmlFiles = files.filter((f) => f.rel.toLowerCase().endsWith('.html'));
  if (htmlFiles.length !== 1 || htmlFiles[0].rel !== 'index.html') {
    errors.push(
      `入口 HTML 必须有且仅有一个根目录 index.html，当前检测到: ${htmlFiles
        .map((f) => f.rel)
        .join(', ')}`
    );
  }

  // 2. 文件扩展名白名单校验
  for (const f of files) {
    const ext = path.extname(f.rel).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      errors.push(`存在不在白名单内的文件类型: ${f.rel} (${ext || '无扩展名'})`);
    }
  }

  // 3. index.html CSP 校验（零内联 script、零 type="module"、零行内事件、零外域资源）
  const indexPath = path.join(DIST_DIR, 'index.html');
  if (fs.existsSync(indexPath)) {
    const html = fs.readFileSync(indexPath, 'utf-8');
    const inlineScripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
    for (const m of inlineScripts) {
      const attrs = m[1] || '';
      const body = (m[2] || '').trim();
      if (!/\bsrc\s*=/i.test(attrs) || body.length > 0) {
        errors.push('index.html 包含内联 <script> 代码（容器 CSP 禁止）');
      }
      if (/\btype\s*=\s*["']module["']/i.test(attrs)) {
        errors.push('index.html 包含 type="module" 脚本（须转为经典外置脚本）');
      }
    }
    if (/\son[a-z]+\s*=/i.test(html)) {
      errors.push('index.html 包含行内事件处理器 onclick/onload 等（容器 CSP 禁止）');
    }
    if (/<iframe\b/i.test(html) || /<object\b/i.test(html)) {
      errors.push('index.html 包含禁用的 <iframe> / <object> 标签');
    }
    const htmlUrls = html.match(/https?:\/\/[a-zA-Z0-9._:/?&=%-]+/g) || [];
    for (const url of new Set(htmlUrls)) {
      const isBenign = ALLOWED_BENIGN_URLS.some((prefix) => url.startsWith(prefix));
      if (!isBenign) {
        errors.push(`index.html 包含外部 http(s):// 引用: ${url}`);
      }
    }
  }

  // 4. JS 产物静态规范与能力边界扫描
  const jsFiles = files.filter((f) => f.rel.toLowerCase().endsWith('.js'));
  for (const jf of jsFiles) {
    const code = fs.readFileSync(jf.full, 'utf-8');

    const forbiddenChecks = [
      { name: 'eval()', re: /\beval\s*\(/g },
      { name: 'new Function()', re: /\bnew\s+Function\s*\(/g },
      { name: 'WebAssembly', re: /\bWebAssembly\b/g },
      { name: 'localStorage', re: /\blocalStorage\b/g },
      { name: 'sessionStorage', re: /\bsessionStorage\b/g },
      { name: 'indexedDB', re: /\bindexedDB\b/g },
      { name: 'navigator.clipboard', re: /navigator\.clipboard\b/g },
      { name: 'document.execCommand', re: /document\.execCommand\s*\(/g },
      { name: 'window.open()', re: /window\.open\s*\(/g },
      { name: 'SharedWorker/ServiceWorker', re: /\b(?:SharedWorker|serviceWorker)\b/g },
      { name: 'navigator.geolocation', re: /navigator\.geolocation\b/g },
    ];

    for (const chk of forbiddenChecks) {
      const matches = code.match(chk.re);
      if (matches && matches.length > 0) {
        errors.push(`${jf.rel} 检测到禁用 API/行为 ${chk.name} (${matches.length} 处)`);
      }
    }

    const urlMatches = code.match(/https?:\/\/[a-zA-Z0-9._:/?&=%-]+/g) || [];
    const uniqueUrls = [...new Set(urlMatches)];
    for (const url of uniqueUrls) {
      const isBenign = ALLOWED_BENIGN_URLS.some((prefix) => url.startsWith(prefix));
      if (!isBenign) {
        warnings.push(`${jf.rel} 出现外部 URL 字符串（请确认非网络请求）: ${url}`);
      }
    }
  }

  console.log('\n📋 小红书小工具容器规范自检报告');
  console.log('────────────────────────────────────────');
  for (const f of files) {
    console.log(`  • ${f.rel} (${(f.size / 1024).toFixed(1)} KB)`);
  }
  if (warnings.length > 0) {
    console.log('\n⚠️ 提示项:');
    for (const w of warnings) console.log(`  - ${w}`);
  }

  if (errors.length > 0) {
    console.error('\n❌ 未通过规范自检:');
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }

  console.log('\n✅ 全部小红书《小工具容器能力清单》规范检查通过！');
  return files;
}

// CRC32 table for standard ZIP archive
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZipBuffer(files) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  for (const file of files) {
    const raw = fs.readFileSync(file.full);
    const compressed = zlib.deflateRawSync(raw, { level: 9 });
    const useStore = compressed.length >= raw.length;
    const payload = useStore ? raw : compressed;
    const method = useStore ? 0 : 8;
    const nameBuf = Buffer.from(file.rel, 'utf-8');
    const crc = crc32(raw);

    const localHeader = Buffer.alloc(30 + nameBuf.length);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 flag
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(raw.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);
    nameBuf.copy(localHeader, 30);

    localParts.push(localHeader, payload);

    const centralHeader = Buffer.alloc(46 + nameBuf.length);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(raw.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);
    nameBuf.copy(centralHeader, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + payload.length;
  }

  const centralSize = centralParts.reduce((s, b) => s + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, ...centralParts, eocd]);
}

const files = verifyDist();
if (!VERIFY_ONLY) {
  const zipBuf = buildZipBuffer(files);
  fs.writeFileSync(ZIP_OUTPUT, zipBuf);
  console.log(
    `\n📦 已生成小红书小工具上传包: ${path.basename(ZIP_OUTPUT)} (${(
      zipBuf.length /
      (1024 * 1024)
    ).toFixed(2)} MB)\n`
  );
}
