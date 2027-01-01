import * as esbuild from 'esbuild';
import { cpSync, mkdirSync, rmSync } from 'node:fs';
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist', { recursive: true });
await esbuild.build({
  entryPoints: { tv: 'src/tv/main.js', phone: 'src/phone/main.js' },
  bundle: true,
  format: 'esm',
  splitting: true,
  outdir: 'dist',
  minify: true,
  target: ['es2021'],
  logLevel: 'warning',
});
cpSync('web', 'dist', { recursive: true });
cpSync('node_modules/@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2', 'dist/pixel.woff2');
console.log('built dist/');
