import { resolve } from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';

const projectRoot = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  base: '/space-portfolio/',
  input: {
    main: resolve(projectRoot, 'index.html'),
    classic: resolve(projectRoot, 'classic.html'),
    ppp: resolve(projectRoot, 'ppp.html'),
  },
});
