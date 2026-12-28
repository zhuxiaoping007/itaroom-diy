import { InteractiveWallpaperPayload } from '../types/room';

const CLOSING_SCRIPT_RE = new RegExp('<' + '/script', 'gi');
const CLOSING_STYLE_RE = new RegExp('<' + '/style', 'gi');
const ESCAPED_SCRIPT = '<\\' + '/script';
const ESCAPED_STYLE = '<\\' + '/style';

function formatTimestamp(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(
    now.getHours()
  )}${pad(now.getMinutes())}`;
}

async function resolveRuntimeBundle(): Promise<string> {
  const runtimeEl = document.getElementById('itaroom-runtime');
  if (runtimeEl && runtimeEl.textContent && runtimeEl.textContent.trim().length > 5000) {
    return runtimeEl.textContent;
  }

  if (runtimeEl?.getAttribute('src')) {
    const resp = await fetch(runtimeEl.getAttribute('src')!);
    if (resp.ok) return resp.text();
  }

  try {
    const resp = await fetch('/__itaroom_runtime_bundle');
    if (resp.ok) {
      return resp.text();
    }
  } catch {
    // Ignore
  }

  throw new Error(
    '请先运行一次 npm.cmd run build:web 或直接打开 dist-web/index.html，即可导出离线交互式 HTML 壁纸！'
  );
}

async function resolveRuntimeCss(): Promise<string> {
  const styleEl = document.getElementById('itaroom-styles');
  if (styleEl && styleEl.textContent && styleEl.textContent.trim().length > 0) {
    return styleEl.textContent;
  }

  try {
    const resp = await fetch('/__itaroom_runtime_css');
    if (resp.ok) {
      const cssText = await resp.text();
      if (cssText.trim().length > 0) return cssText;
    }
  } catch {
    // Ignore
  }

  const collected: string[] = [];
  for (let i = 0; i < document.styleSheets.length; i++) {
    try {
      const rules = document.styleSheets[i].cssRules;
      for (let j = 0; j < rules.length; j++) {
        collected.push(rules[j].cssText);
      }
    } catch {
      // Cross-origin or inaccessible stylesheet; skip safely
    }
  }
  return collected.join('\n');
}

export async function exportInteractiveWallpaperHtml(
  payload: InteractiveWallpaperPayload
): Promise<void> {
  const [runtimeJs, runtimeCss] = await Promise.all([
    resolveRuntimeBundle(),
    resolveRuntimeCss(),
  ]);
  const safePayloadJson = JSON.stringify(payload).replace(
    CLOSING_SCRIPT_RE,
    () => ESCAPED_SCRIPT
  );
  const safeRuntimeJs = runtimeJs.replace(CLOSING_SCRIPT_RE, () => ESCAPED_SCRIPT);
  const safeRuntimeCss = runtimeCss.replace(CLOSING_STYLE_RE, () => ESCAPED_STYLE);
  const inlinedStyleTag = safeRuntimeCss.trim()
    ? `\n    <style id="itaroom-exported-styles">\n${safeRuntimeCss}\n    </style>`
    : '';

  const html = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>ItaRoom 3D · 交互式二次元痛房桌面壁纸</title>${inlinedStyleTag}
    <style>
      html, body, #root { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; }
    </style>
  </head>
  <body>
    <div id="root"></div>
    <script>
      window.__ITAROOM_WALLPAPER_PAYLOAD__ = ${safePayloadJson};
    </script>
    <script>
${safeRuntimeJs}
    </script>
  </body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = `itaroom-interactive-wallpaper-${formatTimestamp()}.html`;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function downloadPngDataUrl(dataUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
