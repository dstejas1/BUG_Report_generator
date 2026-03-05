import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react()],
    server: {
        port: 5173,
        proxy: {
            // Proxy /api calls to the local Vercel dev server (port 3000)
            // For local dev run: npx vercel dev (from project root)
            // Or run the Vite dev server alongside the deployed Vercel URL
            '/api': {
                target: 'http://localhost:3000',
                changeOrigin: true,
            },
        },
    },
});
