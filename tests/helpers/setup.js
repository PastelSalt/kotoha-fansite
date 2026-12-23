// Import this before any app module: it swaps the Neon driver for the in-memory database in ./fake-neon.js,
// so tests run the real lib/db.js and real SQL without touching a real database.
import { registerHooks } from 'node:module';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier !== '@neondatabase/serverless') return nextResolve(specifier, context);
    return { url: new URL('./fake-neon.js', import.meta.url).href, shortCircuit: true };
  },
});

process.env.DATABASE_URL = 'postgres://test.invalid/db';
delete process.env.VERCEL_ENV;

export const { db } = await import('./fake-neon.js');
