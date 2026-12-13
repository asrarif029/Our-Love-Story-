import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

function isExpectedIdleDisconnect(err: Error): boolean {
  const msg = (err.message || '').toLowerCase();
  const code = (err as Error & { code?: string }).code?.toUpperCase() || '';
  return (
    msg.includes('connection terminated') ||
    msg.includes('connection ended unexpectedly') ||
    msg.includes('connection reset') ||
    msg.includes('terminating connection due to administrator command') ||
    code === 'ECONNRESET' ||
    code === 'EPIPE' ||
    code === 'ETIMEDOUT' ||
    code === '57P01'
  );
}

export const createPool = () => {
  if (!global._postgresPool) {
    global._postgresPool = new Pool({
      host: process.env['SQL_HOST'],
      user: process.env['SQL_USER'],
      password: process.env['SQL_PASSWORD'],
      database: process.env['SQL_DB_NAME'],
      max: 10,
      min: 0,
      idleTimeoutMillis: 3000,
      connectionTimeoutMillis: 20000,
      keepAlive: true,
      keepAliveInitialDelayMillis: 5000,
    });

    global._postgresPool.on('error', (err) => {
      if (isExpectedIdleDisconnect(err)) {
        // Cloud SQL scale-to-zero or proxy closed an idle socket; pg.Pool automatically drops and replaces it.
        return;
      }
      console.error('SQL pool client error:', err.message);
    });
  }
  return global._postgresPool;
};

const pool = createPool();
export const db = drizzle(pool, { schema });
