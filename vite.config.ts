import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

/**
 * 小红书模式 HTML 插件：
 * - 外置经典脚本 <script defer src="./app.js"></script>（禁止 type="module" 和内联 <script>）
 * - 移除 crossorigin 属性以兼容容器同源资源加载
 */
function xhsClassicHtmlPlugin(): Plugin {
  return {
    name: 'xhs-classic-html',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        let out = html.replace(
          /<link([^>]*?)\s+crossorigin(?:="[^"]*")?([^>]*?)>/gi,
          '<link$1$2>'
        );

        out = out.replace(
          /<script\b([^>]*?)type=["']module["']([^>]*?)><\/script>\s*/gi,
          (_full, before: string, after: string) => {
            const combined = `${before} ${after}`.replace(
              /\s+crossorigin(?:="[^"]*")?/gi,
              ''
            );
            const srcMatch = combined.match(/\bsrc=["']([^"']+)["']/i);
            const src = srcMatch ? srcMatch[1] : './app.js';
            return `<script defer src="${src}"></script>\n`;
          }
        );

        return out;
      },
    },
  };
}

/**
 * PC Web 模式单文件内联插件：
 * - 将 CSS 内联到 <style id="itaroom-styles">、JS 内联到 <script id="itaroom-runtime">
 * - 支持直接双击 dist-web/index.html 离线运行，及导出交互式 .html 动态壁纸
 */
function webStandaloneHtmlPlugin(): Plugin {
  return {
    name: 'web-standalone-html',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        let out = html.replace(
          /<link([^>]*?)\s+crossorigin(?:="[^"]*")?([^>]*?)>/gi,
          '<link$1$2>'
        );

        let hasStyleId = false;
        out = out.replace(/<link\b[^>]*>\s*/gi, (linkTag) => {
          if (!/\brel=["']stylesheet["']/i.test(linkTag)) return linkTag;
          const hrefMatch = linkTag.match(/\bhref=["']([^"']+)["']/i);
          if (!hrefMatch) return linkTag;
          const href = hrefMatch[1].replace(/^\.\//, '');
          const cssAsset = ctx.bundle?.[href];
          if (cssAsset && cssAsset.type === 'asset') {
            const rawCss =
              typeof cssAsset.source === 'string'
                ? cssAsset.source
                : Buffer.from(cssAsset.source).toString('utf-8');
            const safeCss = rawCss.replace(/<\/style/gi, () => '<\\/style');
            const idAttr = hasStyleId ? '' : ' id="itaroom-styles"';
            hasStyleId = true;
            return `  <style${idAttr}>\n${safeCss}\n  </style>\n`;
          }
          return linkTag;
        });

        const scriptMatch = out.match(
          /<script\b[^>]*type=["']module["'][^>]*><\/script>\s*/i
        );
        const srcMatch = scriptMatch?.[0].match(/\bsrc=["']([^"']+)["']/i);
        if (scriptMatch && srcMatch) {
          const src = srcMatch[1].replace(/^\.\//, '');
          const bundleAsset = ctx.bundle?.[src];
          if (bundleAsset && bundleAsset.type === 'chunk') {
            const safeJs = bundleAsset.code.replace(/<\/script/gi, () => '<\\/script');
            out = out.replace(scriptMatch[0], () => '');
            out = out.replace(
              '</body>',
              () => `  <script id="itaroom-runtime">\n${safeJs}\n  </script>\n  </body>`
            );
          } else {
            out = out.replace(scriptMatch[0], () => '');
            out = out.replace(
              '</body>',
              () => `  <script id="itaroom-runtime" src="${srcMatch[1]}"></script>\n  </body>`
            );
          }
        }

        return out;
      },
    },
  };
}

function devRuntimeExportPlugin(): Plugin {
  return {
    name: 'dev-runtime-export-endpoint',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__itaroom_runtime_bundle', (_req, res) => {
        const distHtmlPath = path.resolve(process.cwd(), 'dist-web/index.html');
        if (fs.existsSync(distHtmlPath)) {
          const html = fs.readFileSync(distHtmlPath, 'utf-8');
          const m = html.match(/<script id="itaroom-runtime">([\s\S]*?)<\/script>/);
          if (m?.[1]) {
            res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
            res.end(m[1]);
            return;
          }
        }
        res.statusCode = 404;
        res.end('Runtime bundle not built yet.');
      });

      server.middlewares.use('/__itaroom_runtime_css', (_req, res) => {
        const distHtmlPath = path.resolve(process.cwd(), 'dist-web/index.html');
        res.setHeader('Content-Type', 'text/css; charset=utf-8');
        if (fs.existsSync(distHtmlPath)) {
          const html = fs.readFileSync(distHtmlPath, 'utf-8');
          const headHtml = html.split('<script id="itaroom-runtime">')[0];
          const m = headHtml.match(/<style id="itaroom-styles">([\s\S]*?)<\/style>/);
          if (m?.[1]) {
            res.statusCode = 200;
            res.end(m[1]);
            return;
          }
        }
        res.statusCode = 200;
        res.end('');
      });
    },
  };
}

export default defineConfig(({ command, mode }) => {
  const isXhs = mode === 'xhs';
  const isToy = mode === 'toy';

  return {
    base: './',
    define: {
      __XHS_BUILD__: JSON.stringify(isXhs),
      __TOY_BUILD__:JSON.stringify(isToy),
      __WEB_BUILD__: JSON.stringify(!isXhs),
    },
    resolve: {
      alias: {
        '@platform/glbLoader': path.resolve(
          process.cwd(),
          isXhs ? 'src/platform/glbLoader.xhs.ts' : 'src/platform/glbLoader.web.ts'
        ),
        '@platform/desktopExport': path.resolve(
          process.cwd(),
          isXhs
            ? 'src/platform/desktopExport.xhs.ts'
            : 'src/platform/desktopExport.web.ts'
        ),
        '@platform/storage': path.resolve(
          process.cwd(),
          isXhs ? 'src/platform/storage.xhs.ts' : 'src/platform/storage.web.ts'
        ),
      },
    },
    plugins: [
      react(),
      ...(command === 'build'
        ? [isXhs || isToy ? xhsClassicHtmlPlugin() : webStandaloneHtmlPlugin()]
        : [devRuntimeExportPlugin()]),
    ],
    build:
      command === 'build'
        ? isXhs || isToy
          ? {
              outDir: isToy?'dist-toy':'dist',
              target: ['es2017', 'chrome61'],
              cssTarget: 'chrome61',
              sourcemap: false,
              assetsInlineLimit: 0,
              emptyOutDir: true,
              rollupOptions: {
                output: {
                  format: 'iife',
                  inlineDynamicImports: true,
                  entryFileNames: 'app.js',
                  assetFileNames: (assetInfo) => {
                    if (assetInfo.name && assetInfo.name.endsWith('.css')) {
                      return 'style.css';
                    }
                    return 'assets/[name]-[hash][extname]';
                  },
                },
              },
            }
          : {
              outDir: 'dist-web',
              sourcemap: false,
              emptyOutDir: true,
              rollupOptions: {
                output: {
                  format: 'iife',
                  inlineDynamicImports: true,
                },
              },
            }
        : undefined,
  };
});
