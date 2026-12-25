import { createApp } from './app.js';
import { loadEnv } from './config/env.js';

const env = loadEnv();
const app = createApp();
const server = app.listen(env.API_PORT, env.API_HOST, () => {
  console.log(
    JSON.stringify({
      level: 'info',
      event: 'api_started',
      host: env.API_HOST,
      port: env.API_PORT,
      nodeEnv: env.NODE_ENV,
    }),
  );
});

const shutdown = (signal: NodeJS.Signals): void => {
  console.log(JSON.stringify({ level: 'info', event: 'shutdown_requested', signal }));
  server.close(() => {
    process.exit(0);
  });
  // Force exit if connections do not drain in time.
  const timer = setTimeout(() => process.exit(1), 10_000);
  timer.unref();
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
