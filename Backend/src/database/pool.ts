import { Pool, type QueryResultRow } from 'pg';
import { config } from '../config/env.js';

export type SqlValue = string | number | boolean | Date | null;

export const pool = new Pool({
  connectionString: config.databaseUrl,
  max: 10,
});

export function query<T extends QueryResultRow>(
  text: string,
  params: SqlValue[] = [],
) {
  return pool.query<T>(text, params);
}
