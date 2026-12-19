import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';

// Office add-ins must be served over HTTPS, even in development.
// basic-ssl generates a self-signed cert; on Windows you may need to
// trust it once (open https://localhost:3000 in Edge and accept), or
// replace this with office-addin-dev-certs (see README).
//
// Base path: localhost dev stays at '/', GitHub Pages project site is
// built with VITE_BASE=/excel-cad-viewer/ (see deploy-pages.yml).
// Code must reference public assets via import.meta.env.BASE_URL.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'VITE_');
  return {
    base: env.VITE_BASE ?? '/',
    plugins: [react(), basicSsl()],
    server: {
      host: 'localhost',
      port: 3000,
      strictPort: true,
    },
    preview: {
      host: 'localhost',
      port: 3000,
      strictPort: true,
    },
  };
});
