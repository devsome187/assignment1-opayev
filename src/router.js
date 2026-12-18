const handlers = require('./handlers');
const { HttpError } = require('./utils');

const routes = [
  { path: '/', methods: { GET: handlers.getInfo } },
  {
    path: '/api/contacts',
    methods: { GET: handlers.listContacts, POST: handlers.createContact },
  },
  {
    path: '/api/contacts/:id',
    methods: {
      GET: handlers.getContact,
      PUT: handlers.replaceContact,
      PATCH: handlers.updateContact,
      DELETE: handlers.deleteContact,
    },
  },
];

// Compares a pattern like /api/contacts/:id with a real path segment by segment.
// Returns the :params found, or null when the path does not match.
function matchPath(pattern, pathname) {
  const patternParts = pattern.split('/').filter(Boolean);
  const pathParts = pathname.split('/').filter(Boolean);
  if (patternParts.length !== pathParts.length) {
    return null;
  }

  const params = {};
  for (let i = 0; i < patternParts.length; i++) {
    if (patternParts[i].startsWith(':')) {
      params[patternParts[i].slice(1)] = pathParts[i];
    } else if (patternParts[i] !== pathParts[i]) {
      return null;
    }
  }
  return params;
}

async function route(req, res) {
  const url = new URL(req.url, 'http://localhost');

  for (const { path, methods } of routes) {
    const params = matchPath(path, url.pathname);
    if (!params) {
      continue;
    }

    const handler = methods[req.method];
    if (!handler) {
      throw new HttpError(405, `Method ${req.method} is not allowed on ${url.pathname}`, {
        headers: { Allow: Object.keys(methods).join(', ') },
      });
    }
    return handler(req, res, { params, query: url.searchParams });
  }

  throw new HttpError(404, `Route ${req.method} ${url.pathname} not found`);
}

module.exports = { route };
