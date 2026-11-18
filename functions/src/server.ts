import { app } from './app';

// Standalone entry point used outside Firebase (OCI VM, behind Nginx).
const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 8080);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error(`Invalid PORT: ${process.env.PORT}`);
}

const server = app.listen(port, host, () => {
  console.log(`API listening on http://${host}:${port}`);
});

const shutdown = (signal: string) => {
  console.log(`${signal} received, closing server`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
};
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
