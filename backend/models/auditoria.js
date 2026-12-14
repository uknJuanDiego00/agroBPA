import mongoose from "mongoose";

const auditoriaSchema = new mongoose.Schema(
  {
    usuarioId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Usuario",
      default: null,
      index: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: null,
    },
    fincaId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Finca",
      default: null,
      index: true,
    },
    accion: {
      type: String,
      required: true,
      enum: [
        "LOGIN_EXITOSO",
        "LOGIN_FALLIDO",
        "LOGOUT",
        "REGISTRO_USUARIO",
        "TOKEN_REVOCADO",
        "ACCESO_DENEGADO_ROL",
        "ACCESO_DENEGADO_FINCA",
        "CONFLICTO_CONCURRENCIA",
        "CONSULTA_RECURSO",
        "CREACION_RECURSO",
        "MODIFICACION_RECURSO",
        "ELIMINACION_RECURSO",
        "ESTIMACION_SEMILLAS",
        "SIEMBRA_DIRECTA",
        "CREACION_SEMILLERO",
        "REGISTRO_GERMINACION",
        "TRASLADO_SEMILLERO",
        "ALERTA_TRASPLANTE",
      ],
      index: true,
    },
    recurso: {
      type: String,
      required: true,
      trim: true,
    },
    metodo: {
      type: String,
      required: true,
      trim: true,
    },
    ip: {
      type: String,
      trim: true,
    },
    userAgent: {
      type: String,
      trim: true,
    },
    detalles: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    fecha: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

auditoriaSchema.statics.registrarEvento = async function (datos, session = null) {
  try {
    if (session) {
      await this.create([datos], { session });
    } else {
      await this.create(datos);
    }
  } catch (error) {
    console.error("[Auditoría] Error al registrar evento:", error.message);
  }
};

export default mongoose.model("Auditoria", auditoriaSchema);
