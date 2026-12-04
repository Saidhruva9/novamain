import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
// Single inlined index.html + relative paths so dist/ works from file:// and any static host.
export default defineConfig({ plugins: [react(), viteSingleFile()], base: './', build: { assetsInlineLimit: 100000000 } });
