// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development the browser talks to Vite (port 5173), and Vite forwards /api to Express.
// Same origin = the SameSite=Strict login cookie works without any CORS tricks.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:4000' } },
});
