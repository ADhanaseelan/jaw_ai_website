import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' keeps the build working from any sub-folder (GitHub Pages, S3, Nginx).
export default defineConfig({ base: './', plugins: [react()] });
