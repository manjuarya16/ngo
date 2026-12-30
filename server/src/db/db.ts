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

const sslMode = process.env.PGSSLMODE;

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
  ...(sslMode === 'require' || sslMode === 'verify-full' ? {
    ssl: {
      rejectUnauthorized: false,
      ...(sslMode === 'verify-full' ? { ca: process.env.PGSSLROOTCERT } : {}),
    },
  } : {}),
});

// Initial connection test (non-blocking)
// Note: Anonymous Donors are now seeded per-organization via fn_seed_organization_master_data
// when a new organization is created. No global anonymous donor is needed.
pool
  .connect()
  .then(async (client) => {
    logger.info("PostgreSQL connected successfully");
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

const isConnectionError = (err: any) => {
  if (!err) return false;
  const msg = (err.message || "").toLowerCase();
  const code = (err.code || "").toUpperCase();
  return (
    code === "ECONNRESET" ||
    code === "ETIMEDOUT" ||
    code === "ECONNREFUSED" ||
    code === "57P01" ||
    code === "57P02" ||
    code === "57P03" ||
    msg.includes("connection terminated") ||
    msg.includes("connection closed") ||
    msg.includes("socket closed") ||
    msg.includes("etimedout") ||
    msg.includes("econnreset")
  );
};

// Wrap query to log parameter details and auto-retry on transient disconnects
const _origQuery = pool.query.bind(pool);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(pool as any).query = async (text: any, params?: any) => {
  try {
    return await _origQuery(text, params);
  } catch (err: any) {
    if (isConnectionError(err)) {
      logger.warn({ err: err.message }, "Transient DB connection error; retrying query once...");
      return await _origQuery(text, params);
    }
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
