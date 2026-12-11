import path from 'path';
import { existsSync, readFileSync } from 'fs';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// `vite build --mode viewer` (npm run build:html) writes the read-only app as this one file in release/.
const VIEWER_FILE = 'ProcureFlow.html';

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Inlines the bundled JS, CSS and favicon into the page so it opens straight from disk (file://). */
function singleFileHtml(fileName: string): Plugin {
  return {
    name: 'procureflow-single-file',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const iconTag = /<link rel="icon"[^>]*>/;
        const icon = path.resolve(__dirname, 'public', 'icon.svg');
        if (!existsSync(icon)) return html.replace(iconTag, '');
        const dataUri = `data:image/svg+xml;base64,${readFileSync(icon).toString('base64')}`;
        return html.replace(iconTag, `<link rel="icon" type="image/svg+xml" href="${dataUri}" />`);
      },
    },
    generateBundle(_options, bundle) {
      const page = bundle['index.html'];
      if (!page || page.type !== 'asset') this.error('single-file build: index.html is missing from the bundle');
      let html = String(page.source);
      const inline = (fileRef: string, tag: string, replacement: string) => {
        const re = new RegExp(`<${tag}[^>]*(?:src|href)="[^"]*${escapeRegExp(fileRef)}"[^>]*>(?:</${tag}>)?`);
        if (!re.test(html)) this.error(`single-file build: no <${tag}> tag found for ${fileRef}`);
        html = html.replace(re, () => replacement);
      };
      for (const [name, file] of Object.entries(bundle)) {
        if (file.type === 'chunk') {
          // "</script" or "<!--" inside the code would end or confuse the inline <script> element.
          const code = file.code.replace(/<(\/script|!--)/gi, '\\x3C$1');
          inline(name, 'script', `<script type="module">${code}</script>`);
        } else if (name.endsWith('.css')) {
          inline(name, 'link', `<style>${file.source}</style>`);
        } else {
          continue;
        }
        delete bundle[name];
      }
      delete bundle['index.html'];
      this.emitFile({ type: 'asset', fileName, source: html });
    },
  };
}

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    const isViewer = mode === 'viewer';
    return {
      // Relative base so the built app loads correctly from file:// inside Electron
      base: './',
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react(), ...(isViewer ? [singleFileHtml(VIEWER_FILE)] : [])],
      ...(isViewer ? {
        publicDir: false as const,
        build: {
          outDir: 'release',
          emptyOutDir: false, // keep the desktop installers that live in release/
          assetsInlineLimit: () => true, // fonts become data: URLs inside the CSS
          cssCodeSplit: false,
          modulePreload: false,
          chunkSizeWarningLimit: 4096,
          rollupOptions: { output: { inlineDynamicImports: true } },
        },
      } : {}),
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
