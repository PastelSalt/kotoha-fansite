// TeleMoe: this site's own visit statistics, running beside lib/analytics.js until the two have been compared.
// Setup notes: node_modules/telemoe/AGENTS.md
import { createTeleMoe } from 'telemoe/server';
import catalogue from '../telemoe.catalogue.json' with { type: 'json' };
import { environment } from './analytics.js';
import { getSession } from './auth.js';
import { query } from './db.js';
import { clientIp } from './http.js';

const ADMIN_COOKIE = /(?:^|;\s*)(?:__Host-kf_session|kf_session_dev)=/;
const plain = (headers) => Object.fromEntries(headers); // the site's helpers take Node-style headers

export const telemoe = createTeleMoe({
  catalogue,
  query: (text, params) => query(text, params),
  timeZone: 'Asia/Tokyo',
  environment: environment(),
  visitors: true, // a hash with a random salt for each day; the older tracker counts visitors too
  clientIp: (headers) => clientIp({ headers: plain(headers) }),
  country: (headers) => headers.get('x-vercel-ip-country'),
  exclude: (headers) => ADMIN_COOKIE.test(headers.get('cookie') ?? ''), // admins looking at their own site
  authorize: async (request) => {
    const auth = await getSession({ headers: plain(request.headers) });
    return Boolean(auth) && !auth.user.must_change_password;
  },
});
