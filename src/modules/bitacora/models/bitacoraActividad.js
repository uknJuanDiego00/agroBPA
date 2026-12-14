
const mongoose = require("mongoose");

const bitacoraActividadSchema = new mongoose.Schema(
  {
    usuarioId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Usuario",
      required: true,
      index: true
    },

    fincaId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Finca",
      required: true,
      index: true
    },

    loteId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lote",
      required: true,
      index: true
    },

    cicloId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Ciclo",
      default: null,
      index: true
    },

    tipoActividad: {
      type: String,
      required: true,
      trim: true
    },

    fechaActividad: {
      type: Date,
      required: true
    },

    descripcion: {
      type: String,
      required: true,
      trim: true
    },

    datos: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },

    estado: {
      type: String,
      enum: ["borrador", "confirmada", "anulada"],
      default: "borrador",
      index: true
    },

    idempotencyKey: {
      type: String,
      trim: true,
      default: null
    },

    creadoPor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Usuario",
      required: true
    },

    confirmadoPor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Usuario",
      default: null
    },

    fechaConfirmacion: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "bitacora_actividades"
  }
);

// Evitar duplicados cuando se reintenta una petición.
bitacoraActividadSchema.index(
  { usuarioId: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: {
      idempotencyKey: { $type: "string" }
    }
  }
);

// Consultas por finca, lote y fecha.
bitacoraActividadSchema.index({
  fincaId: 1,
  loteId: 1,
  fechaActividad: -1
});

module.exports =
  mongoose.models.BitacoraActividad ||
  mongoose.model("BitacoraActividad", bitacoraActividadSchema);
