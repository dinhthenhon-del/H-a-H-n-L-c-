// @ts-nocheck
import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';

function localLayoutPersistencePlugin(): Plugin {
  return {
    name: 'local-layout-persistence',
    configureServer(server) {
      const dataFile = path.resolve(__dirname, 'src/data/savedLayouts.json');
      const customVideoDir = path.resolve(__dirname, 'public/video/custom');

      const readSavedJson = () => {
        try {
          if (fs.existsSync(dataFile)) {
            return JSON.parse(fs.readFileSync(dataFile, 'utf-8'));
          }
        } catch {
          // ignore
        }
        return { transforms: {}, videos: {} };
      };

      const writeSavedJson = (data: unknown) => {
        fs.mkdirSync(path.dirname(dataFile), { recursive: true });
        fs.writeFileSync(dataFile, JSON.stringify(data, null, 2), 'utf-8');
      };

      server.middlewares.use('/api/save-layouts', (req, res, next) => {
        if (req.method !== 'POST') return next();
        const chunks: Buffer[] = [];
        req.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
        req.on('end', () => {
          try {
            const body = JSON.parse(Buffer.concat(chunks).toString('utf-8'));
            const current = readSavedJson();
            current.transforms = { ...(current.transforms || {}), ...(body.transforms || {}) };
            writeSavedJson(current);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true, count: Object.keys(current.transforms).length }));
          } catch (err) {
            res.statusCode = 500;
            res.end(JSON.stringify({ ok: false, error: String(err) }));
          }
        });
      });

      server.middlewares.use('/api/save-custom-video', (req, res, next) => {
        if (req.method !== 'POST') return next();
        const urlObj = new URL(req.url || '', 'http://localhost');
        const retainerId = (urlObj.searchParams.get('retainerId') || 'unknown').replace(/[^a-zA-Z0-9_-]/g, '');
        const keyMode = urlObj.searchParams.get('keyMode') || 'white';
        const skipStartSeconds = parseFloat(urlObj.searchParams.get('skipStartSeconds') || '0.2') || 0.2;
        const ext = (urlObj.searchParams.get('ext') || 'mp4').replace(/[^a-zA-Z0-9]/g, '') || 'mp4';

        const chunks: Buffer[] = [];
        req.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
        req.on('end', () => {
          try {
            fs.mkdirSync(customVideoDir, { recursive: true });
            const fileName = `${retainerId}.${ext}`;
            const targetPath = path.join(customVideoDir, fileName);
            fs.writeFileSync(targetPath, Buffer.concat(chunks));

            const current = readSavedJson();
            current.videos = current.videos || {};
            current.videos[retainerId] = {
              videoLoop: `/video/custom/${fileName}`,
              videoKeyMode: keyMode,
              skipStartSeconds,
            };
            writeSavedJson(current);

            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true, path: `/video/custom/${fileName}` }));
          } catch (err) {
            res.statusCode = 500;
            res.end(JSON.stringify({ ok: false, error: String(err) }));
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localLayoutPersistencePlugin()],
  server: {
    port: 5173,
    host: true,
  },
});
