import "dotenv/config";

export const config = {
  get env() {
    return process.env.NODE_ENV || "development";
  },
  get port() {
    return Number(process.env.PUERTO || process.env.PORT || 3000);
  },
  get mongoCnx() {
    return process.env.MONGODB_CNX;
  },
  jwt: {
    get secret() {
      return process.env.JWT_SECRET;
    },
    get expiresIn() {
      return process.env.JWT_EXPIRA || "4h";
    },
    get refreshExpiresIn() {
      return process.env.JWT_REFRESH_EXPIRA || "7d";
    },
  },
  auth: {
    get maxLoginAttempts() {
      return Number(process.env.MAX_LOGIN_ATTEMPTS || 5);
    },
    get loginWindowMinutes() {
      return Number(process.env.LOGIN_WINDOW_MINUTES || 15);
    },
    get lockMinutes() {
      return Number(process.env.LOGIN_LOCK_MINUTES || 15);
    },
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
