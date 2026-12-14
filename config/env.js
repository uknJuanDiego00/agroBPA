import "dotenv/config";

export const config = {
  env: process.env.NODE_ENV || "development",
  port: Number(process.env.PUERTO || 3000),
  mongoCnx: process.env.MONGODB_CNX,
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRA || "4h",
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRA || "7d",
  },
  auth: {
    maxLoginAttempts: Number(process.env.MAX_LOGIN_ATTEMPTS || 5),
    loginWindowMinutes: Number(process.env.LOGIN_WINDOW_MINUTES || 15),
    lockMinutes: Number(process.env.LOGIN_LOCK_MINUTES || 15),
  },
};

export function assertConfig() {
  const missing = [];
  if (!config.mongoCnx) missing.push("MONGODB_CNX");
  if (!config.jwt.secret) missing.push("JWT_SECRET");
  if (missing.length) {
    throw new Error(`Variables de entorno faltantes: ${missing.join(", ")}`);
  }
}
