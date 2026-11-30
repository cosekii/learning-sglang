import { resolve } from 'node:path';
import base from '../../astro.config.mjs';

const root = process.cwd();

export default {
  ...base,
  vite: {
    ...base.vite,
    cacheDir: '.bot/out/vite-cache',
    server: { fs: { allow: [root, resolve(root, '../../learning-sglang/node_modules')] } },
  },
};
