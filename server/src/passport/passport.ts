import passport from "passport";
import { Strategy as JwtStrategy, ExtractJwt } from "passport-jwt";
import jwt from "jsonwebtoken";
import type { RequestHandler } from "express";
import { JwtPayload } from "jsonwebtoken";
import redisClient from "@src/config/redis";

interface JwtPayloadInterface extends Express.User {
  student_id?: string | number;
}

let cachedJwtSecret: string | null = null;

async function getJwtSecret(): Promise<string> {
  if (cachedJwtSecret) return cachedJwtSecret;

  const jwtSecret = redisClient
    ? await redisClient.get("env_var:jwt_secret_key")
    : process.env.jwt_secret_key;

  if (!jwtSecret) {
    throw new Error("JWT secret not found in Redis");
  }

  cachedJwtSecret = jwtSecret;
  return jwtSecret;
}
// JWT Strategy configuration
passport.use(
  new JwtStrategy(
    {
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),

      // Secret is cached after the first Redis lookup.
      secretOrKeyProvider: async (request, rawJwtToken, done) => {
        try {
          const jwtSecret = await getJwtSecret();
          return done(null, jwtSecret);
        } catch (err) {
          return done(err as Error, undefined);
        }
      },
    },
    (jwt_payload: JwtPayload, done) => {
      try {
        // Check if token is expired
        if (
          typeof jwt_payload.exp === "number" &&
          Date.now() >= jwt_payload.exp * 1000
        ) {
          return done(null, false, { message: "Token expired." });
        }
        return done(null, jwt_payload);
      } catch (error) {
        console.error("Error in Passport JWT strategy:", error);
        return done(error as Error);
      }
    },
  ),
);

const jwtAuth = passport.authenticate("jwt", {
  session: false,
}) as RequestHandler;

// Serialize user (for session-based auth, optional)
passport.serializeUser((user: Express.User, done) => {
  const newUser = user as JwtPayloadInterface;
  if (!newUser.student_id) {
    return done(new Error("Student not found"));
  }
  const typedUser = user as JwtPayloadInterface;
  done(null, typedUser.student_id);
});

// Utility to decode and verify JWT token manually
const getUserFromRequest = async (
  token: string,
): Promise<JwtPayload | null> => {
  try {
    const JWT_SECRET = await getJwtSecret();
    const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
    return decoded;
  } catch (err) {
    console.error("Invalid token:", err);
    return null;
  }
};

export default {
  passport,
  getUserFromRequest,
  jwtAuth,
};
