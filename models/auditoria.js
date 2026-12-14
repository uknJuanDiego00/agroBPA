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

// Método auxiliar estático para registrar eventos de auditoría de forma segura y no bloqueante
auditoriaSchema.statics.registrarEvento = async function (datos) {
  try {
    await this.create(datos);
  } catch (error) {
    // La auditoría no debe tirar la petición principal si falla un log
    console.error("[Auditoría] Error al registrar evento:", error.message);
  }
};

export default mongoose.model("Auditoria", auditoriaSchema);
