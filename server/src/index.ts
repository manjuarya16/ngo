import dotenv from "dotenv";
import path from "path";
dotenv.config();
dotenv.config({ path: path.resolve(__dirname, "../../.env") });
import "@src/db/db";
import { connectRedis } from "@src/config/redis";
import app from "@src/app";
import pino from "pino";
const logger = pino();
// Project inventory updated
const PORT = process.env.PORT || 5000;

// Validate critical environment variables
if (!process.env.jwt_secret_key) {
  logger.error("CRITICAL: jwt_secret_key not found in environment variables");
  process.exit(1);
}

// Try to connect Redis but don't block server startup
connectRedis()
  .then(() => logger.info("Redis connected successfully"))
  .catch((error) => {
    logger.warn("Redis not available - using .env fallback for JWT secret");
    logger.error("Redis connection details:", error.message);
  });

app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
  logger.info(`Environment: ${process.env.NODE_ENV}`);
  logger.info(`Database: ${process.env.PGDATABASE}@${process.env.PGHOST}`);
});
