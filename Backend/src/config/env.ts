export const config = {
  port: Number(process.env.PORT ?? 5000),
  host: process.env.HOST ?? '127.0.0.1',
  databaseUrl: process.env.DATABASE_URL ?? '',
  jwtSecret: process.env.JWT_SECRET ?? '',
  jwtAccessExpiresSeconds: Number(process.env.JWT_ACCESS_EXPIRES_SECONDS ?? 900),
  jwtRefreshExpiresSeconds: Number(process.env.JWT_REFRESH_EXPIRES_SECONDS ?? 604800),
  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  paymentSimulationEnabled: process.env.PAYMENT_SIMULATION_ENABLED === 'true',
};

export function assertConfig() {
  if (!config.databaseUrl) throw new Error('DATABASE_URL is required');
  if (config.jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must contain at least 32 characters');
  }
}
