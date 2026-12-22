import { resolve } from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';

const projectRoot = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  // Keep your existing base, plugins, etc. here
  input: {
    main: resolve(projectRoot, 'index.html'),
    classic: resolve(projectRoot, 'classic.html'),
  },
});
