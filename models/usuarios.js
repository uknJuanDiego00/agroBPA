import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { hashToken } from "../helpers/generar-jwt.js";

export const ROLES = ["Productor", "Operario", "Técnico"];

const tokenRevocadoSchema = new mongoose.Schema(
  {
    token: { type: String, required: true },
    tipo: { type: String, enum: ["access", "refresh", "legacy"], default: "access" },
    fecha: { type: Date, default: Date.now },
  },
  { _id: false }
);

const usuarioSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: [true, "El nombre es obligatorio"],
      trim: true,
      minlength: [2, "El nombre debe tener al menos 2 caracteres"],
      maxlength: [60, "El nombre no puede exceder 60 caracteres"],
    },
    email: {
      type: String,
      required: [true, "El email es obligatorio"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "La contraseña es obligatoria"],
      select: false,
    },
    rol: {
      type: String,
      enum: {
        values: ROLES,
        message: "El rol {VALUE} no es válido. Roles permitidos: Productor, Operario, Técnico",
      },
      default: "Productor",
    },
    fincas: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Finca",
      },
    ],
    estado: {
      type: Boolean,
      default: true,
    },
    // Lista de tokens revocados (para soportar cierre de sesión y revocación inmediata RNF003)
    tokensRevocados: [tokenRevocadoSchema],
    // Control de intentos fallidos para mitigar ataques de fuerza bruta (RNF003)
    intentosFallidos: {
      type: Number,
      default: 0,
    },
    bloqueadoHasta: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: "__v", // Control de concurrencia optimista
  }
);

// Hash de contraseña automático antes de guardar (bcryptjs)
usuarioSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  try {
    const rounds = Number(process.env.BCRYPT_SALT_ROUNDS || 10);
    const salt = await bcrypt.genSalt(rounds);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Comparación segura de contraseñas
usuarioSchema.methods.validarPassword = async function (password) {
  return bcrypt.compare(password, this.password);
};

usuarioSchema.methods.revocarToken = async function (token, tipo = "access") {
  const hashed = hashToken(token);
  const yaExiste = this.tokensRevocados.some((t) => t.token === hashed || t.token === token);
  if (!yaExiste) {
    this.tokensRevocados.push({ token: hashed, tipo, fecha: new Date() });
    await this.save();
  }
  return this;
};

usuarioSchema.methods.estaTokenRevocado = function (token) {
  const hashed = hashToken(token);
  return this.tokensRevocados.some((t) => t.token === hashed || t.token === token);
};

// Protección de datos sensibles en serialización (RNF003 y RNF023)
usuarioSchema.methods.toJSON = function () {
  const { _id, __v, password, tokensRevocados, intentosFallidos, bloqueadoHasta, ...usuario } = this.toObject();
  return { uid: _id, ...usuario };
};

export default mongoose.model("Usuario", usuarioSchema);
