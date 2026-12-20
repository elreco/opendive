import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [svelte()],
  clearScreen: false,
  server: {
    watch: { ignored: ['**/src-tauri/**'] },
    fs: { allow: ['src', 'assets', 'node_modules', 'index.html'] },
  },
  build: { target: ['es2022', 'safari16', 'chrome110'] },
});
