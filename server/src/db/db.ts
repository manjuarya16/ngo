import { Pool } from "pg";
import dotenv from "dotenv";
import pino from "pino";
const logger = pino();

dotenv.config();

const POOL_MAX = process.env.PG_POOL_MAX
  ? parseInt(process.env.PG_POOL_MAX, 10)
  : 5;

const CONNECTION_TIMEOUT = process.env.PG_CONNECTION_TIMEOUT
  ? parseInt(process.env.PG_CONNECTION_TIMEOUT, 10)
  : 30000;

const IDLE_TIMEOUT = process.env.PG_IDLE_TIMEOUT
  ? parseInt(process.env.PG_IDLE_TIMEOUT, 10)
  : 10000;

const pool = new Pool({
  user: process.env.PGUSER,
  host: process.env.PGHOST,
  database: process.env.PGDATABASE,
  password: process.env.PGPASSWORD,
  port: process.env.PGPORT ? parseInt(process.env.PGPORT, 10) : undefined,
  max: POOL_MAX,
  min: 0,
  idleTimeoutMillis: IDLE_TIMEOUT,
  connectionTimeoutMillis: CONNECTION_TIMEOUT,
  allowExitOnIdle: true,
  keepAlive: true,
  keepAliveInitialDelayMillis: 10000,
  ...(process.env.PGSSLMODE === 'require' && { ssl: { rejectUnauthorized: false } }),
});

// Initial connection test (non-blocking)
pool
  .connect()
  .then(async (client) => {
    logger.info("PostgreSQL connected successfully");
    try {
      const checkResult = await client.query(
        "SELECT id FROM donors WHERE donor_name = 'Anonymous Donor' OR email = 'anonymous@example.com' LIMIT 1"
      );
      if (checkResult.rows.length === 0) {
        logger.info("Seeding Anonymous Donor...");
        await client.query(`
          INSERT INTO donors (
            donor_code, donor_name, email, mobile, address_id, is_anonymous, status, kyc_status, donor_since
          ) VALUES (
            'DON-ANON', 'Anonymous Donor', 'anonymous@example.com', '9999999999', NULL, true, 'Active', 'Verified', NOW()
          )
        `);
        logger.info("Anonymous Donor seeded successfully");
      }
    } catch (seedErr) {
      logger.error({ err: seedErr }, "Failed to seed Anonymous Donor");
    }
    client.release();
  })
  .catch((err) => {
    logger.error("Database connection failed on startup");
    logger.error(err);
    logger.warn(
      "Server will continue - connection will be retried on first query",
    );
    // Don't retry here - let the app start anyway
    // Pool will automatically create connections when needed
  });

// Handle pool errors to prevent crashes
pool.on("error", (err, client) => {
  logger.error({ err }, "Unexpected pool error - connection will be recreated");
  // Connection will be automatically recreated by the pool
});

// Graceful shutdown: ensure pool is closed when the process exits
const shutdown = async (signal: string) => {
  try {
    logger.info({ signal }, "Shutting down - closing DB pool");
    await pool.end();
    logger.info("DB pool closed");
    process.exit(0);
  } catch (e) {
    logger.error({ err: e }, "Error during pool shutdown");
    process.exit(1);
  }
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
process.once("SIGUSR2", () => shutdown("SIGUSR2"));
process.on("uncaughtException", (err) => {
  logger.error({ err }, "Uncaught exception - shutting down");
  shutdown("uncaughtException");
});

// Wrap pool.connect to automatically register error listeners on checked-out clients
const _origConnect = pool.connect.bind(pool);
pool.connect = async (...args: any[]) => {
  const client = await (_origConnect as any)(...args);
  if (client && !client[Symbol.for("error_listener_registered") as any]) {
    client[Symbol.for("error_listener_registered") as any] = true;
    client.on("error", (err: any) => {
      logger.error({ err }, "Unexpected client connection error");
    });
  }
  return client;
};

export default pool;

// Wrap query to log parameter details on certain DB errors (helps debug invalid UUID inputs)
const _origQuery = pool.query.bind(pool);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(pool as any).query = async (text: any, params?: any) => {
  try {
    return await _origQuery(text, params);
  } catch (err: any) {
    try {
      const msg = err && (err.message || err.toString());
      if (
        msg &&
        msg.toLowerCase().includes("invalid input syntax for type uuid")
      ) {
        logger.error({
          msg: "Invalid UUID input detected",
          query: text,
          params,
          error: err,
        });
      }
    } catch (e: any) {
      logger.error({ msg: "Error while logging DB error", error: e });
    }
    throw err;
  }
};
