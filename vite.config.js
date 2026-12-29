import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Relative paths, so the site works at https://<user>.github.io/<any-repo-name>/
  base: './',
  plugins: [react()],
  test: { include: ['tests/**/*.test.js'], testTimeout: 30000, hookTimeout: 60000 },
});
