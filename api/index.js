import { createApp } from '../server/app.js';

// On Vercel, static files in dist/ are served from the CDN; this serverless function handles /api/*.
export default createApp({ serveStatic: false });
