import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import seo from './tools/seo.js';

export default defineConfig(({ mode }) => {
  // Every variable, VITE_ or not (Vercel's build env included), for the SEO step.
  const env = { ...process.env, ...loadEnv(mode, process.cwd(), '') };
  return {
    plugins: [react(), seo(env)],
    server: { port: 5173 },
    build: { chunkSizeWarningLimit: 900 },
  };
});
