import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import seo from './tools/seo.js';
import vercel from './vercel.json' with { type: 'json' };

// `vite preview` sends the same security headers as Vercel, so the policy is tested locally.
const siteHeaders = Object.fromEntries((vercel.headers.find((h) => h.source === '/(.*)')?.headers || []).map((h) => [h.key, h.value]));

export default defineConfig(({ mode }) => {
  // Every variable, VITE_ or not (Vercel's build env included), for the SEO step.
  const env = { ...process.env, ...loadEnv(mode, process.cwd(), '') };
  return {
    plugins: [react(), seo(env)],
    server: { port: 5173 },
    preview: { headers: siteHeaders },
    build: { chunkSizeWarningLimit: 900 },
  };
});
