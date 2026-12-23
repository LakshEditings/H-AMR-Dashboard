// Bot HMI dev server — Port 5001 with Embedded Sync Endpoint
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { resolve } from 'path';
import fs from 'fs';

const syncFilePath = resolve(__dirname, '.sync_state.json');

function sharedSyncPlugin() {
  return {
    name: 'shared-sync-plugin',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url === '/api/sync_state') {
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
          res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

          if (req.method === 'OPTIONS') {
            res.statusCode = 204;
            res.end();
            return;
          }

          if (req.method === 'POST') {
            let body = '';
            req.on('data', chunk => { body += chunk; });
            req.on('end', () => {
              try {
                fs.writeFileSync(syncFilePath, body, 'utf-8');
                res.statusCode = 200;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ success: true }));
              } catch (e) {
                res.statusCode = 500;
                res.end('Write error');
              }
            });
            return;
          }

          if (req.method === 'GET') {
            try {
              if (fs.existsSync(syncFilePath)) {
                const data = fs.readFileSync(syncFilePath, 'utf-8');
                res.statusCode = 200;
                res.setHeader('Content-Type', 'application/json');
                res.end(data);
                return;
              }
            } catch (e) {}
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end('{}');
            return;
          }
        }
        next();
      });
    }
  };
}

export default defineConfig({
  plugins: [
    react(),
    sharedSyncPlugin(),
    {
      name: 'rewrite-root-to-hmi',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url === '/' || req.url === '/index.html') {
            req.url = '/hmi.html';
          }
          next();
        });
      }
    }
  ],
  server: { port: 5001, strictPort: true },
  build: {
    rollupOptions: {
      input: resolve(__dirname, 'hmi.html'),
      output: { dir: 'dist-hmi' },
    }
  }
});
