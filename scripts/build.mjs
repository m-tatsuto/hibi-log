import { build, context } from 'esbuild';
import { cp, mkdir } from 'node:fs/promises';

await mkdir('dist', { recursive: true });
await cp('public', 'dist', { recursive: true });
const settings = {
  entryPoints: ['src/main.tsx'],
  bundle: true,
  outfile: 'dist/app.js',
  jsx: 'automatic',
  target: ['safari17', 'chrome120'],
  minify: true,
  define: { 'process.env.NODE_ENV': '"production"' },
};
if (process.argv.includes('--watch')) {
  const ctx = await context(settings);
  await ctx.rebuild();
  await ctx.watch();
} else await build(settings);
