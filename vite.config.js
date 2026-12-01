import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Serves the /api routes (server/router.js) inside `npm run dev` and `npm run preview`,
// so login, signup and progress saving work locally with a single command.
// On Vercel the same handlers run as serverless functions from the api/ folder.
function localApi() {
  const handle = (load) => async (req, res, next) => {
    if (!req.url || !req.url.startsWith('/api/')) return next();
    try {
      const { route } = await load();
      await route(req, res);
    } catch (err) {
      next(err);
    }
  };
  const routerPath = fileURLToPath(new URL('./server/router.js', import.meta.url));
  return {
    name: 'local-api',
    configureServer(server) {
      // ssrLoadModule picks up edits to server files without restarting
      server.middlewares.use(handle(() => server.ssrLoadModule(routerPath)));
    },
    configurePreviewServer(server) {
      server.middlewares.use(handle(() => import(pathToFileURL(routerPath).href)));
    }
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), localApi()],
  server: {
    port: 5173,
    host: true
  },
  ssr: {
    // keep the MongoDB driver as a normal Node dependency in dev
    external: ['mongodb']
  },
  build: {
    target: 'esnext',
    cssCodeSplit: true,
    sourcemap: false,
    minify: 'esbuild',
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-charts': ['recharts'],
          'vendor-icons': ['lucide-react'],
          'vendor-confetti': ['canvas-confetti']
        }
      }
    },
    chunkSizeWarningLimit: 2000
  }
});
