import 'dotenv/config';
import { app } from './app.js';
import { config, assertConfig } from './config/env.js';
import { pool } from './database/pool.js';

assertConfig();

const server = app.listen(config.port, config.host, () => {
  console.log(`API listening on ${config.host}:${config.port}`);
});

async function shutdown() {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
