import 'dotenv/config';
import { app } from './app.js';
import { config, assertConfig } from './config/env.js';
import { pool } from './database/pool.js';
import { runCustomerWorldCycle } from './routes/bots.js';

assertConfig();

const botCycle = setInterval(() => {
  void runCustomerWorldCycle(3).catch((error: unknown) => {
    console.error('Customer world cycle failed:', error);
  });
}, 60_000);
botCycle.unref();

const server = app.listen(config.port, config.host, () => {
  console.log(`API listening on ${config.host}:${config.port}`);
});

async function shutdown() {
  clearInterval(botCycle);
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
