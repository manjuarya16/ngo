import { createClient } from 'redis';

const redisUrl = process.env.REDIS_URL;

let redisClient: any = null;

if (redisUrl) {
  redisClient = createClient({
    url: redisUrl,
  });

  redisClient.on('error', (err: Error) => {
    console.error('Redis Client Error:', err.message);
  });
}

export async function connectRedis(): Promise<void> {
  try {
    if (redisClient && !redisClient.isOpen) {
      await redisClient.connect();
      console.log('Redis connected');
    }
  } catch (error) {
    console.log(
      'Redis not running. Skipping Redis connection.'
    );
  }
}

export default redisClient;