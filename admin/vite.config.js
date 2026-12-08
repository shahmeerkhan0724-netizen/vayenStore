import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    apply: 'serve',
  },
  server: {
    port: 5174,
    strictPort: true,
  },
  resolve: {
    // Prevents Rolldown/oxc_resolver from failing on Windows OneDrive reparse points
    preserveSymlinks: true,
  },
  plugins: [react(), tailwindcss()],
});
