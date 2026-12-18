const http = require('node:http');
const storage = require('./storage');
const { route } = require('./router');
const { HttpError, sendError } = require('./utils');

const PORT = Number(process.env.PORT) || 3000;

function logRequest(req, res) {
  const startedAt = new Date();
  res.on('finish', () => {
    const duration = Date.now() - startedAt.getTime();
    console.log(
      `[${startedAt.toISOString()}] ${req.method} ${req.url} ${res.statusCode} - ${duration}ms`,
    );
  });
}

function handleError(err, res) {
  if (res.headersSent) {
    console.error('Error after the response was started:', err);
    res.destroy();
    return;
  }

  if (err instanceof HttpError) {
    sendError(res, err.status, err.message, err.details, err.headers);
    return;
  }

  console.error('Unexpected error:', err);
  sendError(res, 500, 'Internal server error');
}

async function handleRequest(req, res) {
  logRequest(req, res);
  try {
    await route(req, res);
  } catch (err) {
    handleError(err, res);
  }
}

async function start() {
  await storage.readAll();
  const server = http.createServer(handleRequest);
  server.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start the server:', err);
  process.exit(1);
});
