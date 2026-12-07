import path from 'node:path';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import base from '../../astro.config.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const dependencies = realpathSync(path.join(root, 'node_modules'));

export default defineConfig({
  ...base,
  vite: {
    ...base.vite,
    cacheDir: path.join(root, '.bot/out/vite-cache-d25'),
    server: { fs: { allow: [root, dependencies] } },
  },
});
