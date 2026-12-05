import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import app from './app.js';

const rootDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const envPath = path.join(rootDir, '.env.local');
if (existsSync(envPath) && typeof process.loadEnvFile === 'function') {
  try {
    process.loadEnvFile(envPath);
  } catch { /* ignore invalid or unreadable .env.local */ }
}

const port = Number(process.env.PORT || 3000);
app.listen(port, () => {
  console.log(`Express server running at http://localhost:${port}`);
});
